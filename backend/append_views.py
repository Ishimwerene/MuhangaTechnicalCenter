NEW_CODE = '''

# ── Term ──────────────────────────────────────────────────────
class TermViewSet(viewsets.ModelViewSet):
    """
    Manage terms (1st, 2nd, 3rd) for each academic year.
    Admin opens/closes terms. Only one term should be open at a time.
    """
    permission_classes = [IsTeacherOrAbove]

    def get_serializer_class(self):
        from .serializers import TermSerializer
        return TermSerializer

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [IsTeacherOrAbove()]
        return [IsAdminOrDOS()]

    def get_queryset(self):
        from .models import Term
        qs = Term.objects.select_related('academic_year', 'opened_by', 'closed_by').all()
        year_id = self.request.query_params.get('year_id')
        if year_id:
            qs = qs.filter(academic_year_id=year_id)
        return qs

    @action(detail=True, methods=['post'], url_path='open')
    def open_term(self, request, pk=None):
        from .models import Term
        term = self.get_object()
        if term.is_open:
            return Response({'detail': 'Term is already open.'}, status=400)
        # Close any other open term in the same year
        Term.objects.filter(academic_year=term.academic_year, status='open').update(
            status='closed', closed_by=request.user
        )
        term.status    = 'open'
        term.opened_by = request.user
        term.save(update_fields=['status', 'opened_by'])
        from .serializers import TermSerializer
        return Response(TermSerializer(term).data)

    @action(detail=True, methods=['post'], url_path='close')
    def close_term(self, request, pk=None):
        term = self.get_object()
        if not term.is_open:
            return Response({'detail': 'Term is already closed.'}, status=400)
        term.status    = 'closed'
        term.closed_by = request.user
        term.save(update_fields=['status', 'closed_by'])
        from .serializers import TermSerializer
        return Response(TermSerializer(term).data)


# ── Report Card ───────────────────────────────────────────────
class ReportCardViewSet(viewsets.ViewSet):
    """
    Generate the full Learner Assessment Report for one student.
    GET /api/academic/report-card/student/?student_id=X&class_id=Y
    Returns all terms with Formative, Integrated, Comprehensive marks per subject.
    """
    permission_classes = [IsTeacherOrAbove]

    @action(detail=False, methods=['get'], url_path='student')
    def student_report(self, request):
        student_id = request.query_params.get('student_id')
        class_id   = request.query_params.get('class_id')
        if not student_id or not class_id:
            return Response({'detail': 'student_id and class_id are required.'}, status=400)

        from .models import (
            Student, ClassDefinition, SubjectAssignment, SubjectMarkRecord,
            Term, Enrolment, TeacherClass
        )

        student   = get_object_or_404(Student, pk=student_id)
        class_def = get_object_or_404(ClassDefinition.objects.select_related(
            'academic_year', 'programme', 'level'
        ), pk=class_id)

        # Class teacher
        class_teacher_assignment = TeacherClass.objects.filter(
            class_def=class_def, is_class_teacher=True
        ).select_related('teacher__user').first()
        class_teacher_name = (
            class_teacher_assignment.teacher.user.full_name
            if class_teacher_assignment else ''
        )

        # All terms for this year
        terms = list(Term.objects.filter(
            academic_year=class_def.academic_year
        ).order_by('number'))

        # All subject assignments for this class
        assignments = list(SubjectAssignment.objects.filter(
            class_def=class_def
        ).select_related('subject', 'teacher__user').order_by('subject__name'))

        # All mark records for this student in this class
        all_records = SubjectMarkRecord.objects.filter(
            student_id=student_id,
            subject_assignment__class_def=class_def,
        ).select_related('term', 'subject_assignment__subject')

        # Index: (assignment_id, term_number) → record
        record_index = {}
        for r in all_records:
            term_num = r.term.number if r.term else 1
            record_index[(r.subject_assignment_id, term_num)] = r

        submitted_statuses = ['cat_submitted','exam_draft','exam_submitted','approved','published']

        # Build subject rows
        subject_rows = []
        for a in assignments:
            term_data = {}
            for t in terms:
                rec = record_index.get((a.id, t.number))
                if rec and rec.status in submitted_statuses:
                    term_data[t.number] = {
                        'formative':    float(rec.cat_mark)        if rec.cat_mark        is not None else None,
                        'integrated':   float(rec.integrated_mark) if rec.integrated_mark is not None else None,
                        'comprehensive':float(rec.exam_mark)       if rec.exam_mark       is not None else None,
                        'cat_max':      rec.cat_max,
                        'exam_max':     rec.exam_max,
                        'integrated_max': rec.integrated_max,
                        'average':      float(rec.total_on_100) if rec.total_on_100 is not None else None,
                        'status':       rec.status,
                    }
                else:
                    term_data[t.number] = None

            # Annual average = average of term averages that have data
            term_avgs = [
                term_data[t.number]['average']
                for t in terms
                if term_data.get(t.number) and term_data[t.number]['average'] is not None
            ]
            annual_avg = round(sum(term_avgs) / len(term_avgs), 2) if term_avgs else None

            subject_rows.append({
                'assignment_id': a.id,
                'subject_name':  a.subject.name,
                'subject_code':  a.subject.code,
                'subject_max':   a.cat_max,
                'teacher_name':  a.teacher.user.full_name,
                'terms':         term_data,
                'annual_avg':    annual_avg,
                'annual_pct':    annual_avg,   # already /100
                'decision':      _get_decision(annual_avg),
            })

        # Per-term totals (sum of averages across all subjects)
        total_subjects = len(assignments)
        class_max_per_term = total_subjects * 100

        term_totals = {}
        for t in terms:
            avgs = [
                row['terms'][t.number]['average']
                for row in subject_rows
                if row['terms'].get(t.number) and row['terms'][t.number]['average'] is not None
            ]
            # All subjects use class_max (missing = 0)
            total_pts = sum(avgs)
            pct       = round(total_pts / class_max_per_term * 100, 2) if class_max_per_term > 0 else None
            term_totals[t.number] = {
                'total_points': round(total_pts, 2),
                'class_max':    class_max_per_term,
                'percentage':   pct,
            }

        # Annual totals
        all_annual_avgs = [row['annual_avg'] for row in subject_rows if row['annual_avg'] is not None]
        annual_total_pts = sum(all_annual_avgs)
        annual_pct       = round(annual_total_pts / class_max_per_term * 100, 2) if class_max_per_term > 0 else None

        # Guardian
        guardian_link = student.guardians.select_related('guardian').filter(
            is_primary_contact=True
        ).first() or student.guardians.select_related('guardian').first()

        return Response({
            'student': {
                'id':             student.id,
                'full_name':      student.full_name,
                'student_number': student.student_number,
                'gender':         student.gender,
                'guardian_phone': guardian_link.guardian.phone if guardian_link else None,
            },
            'class': {
                'id':              class_def.id,
                'label':           class_def.label,
                'programme_name':  class_def.programme.name,
                'programme_code':  class_def.programme.code,
                'level_code':      class_def.level.code,
                'year_label':      class_def.academic_year.label,
                'class_teacher':   class_teacher_name,
            },
            'terms': [
                {'number': t.number, 'label': t.label, 'status': t.status}
                for t in terms
            ],
            'subjects':       subject_rows,
            'term_totals':    term_totals,
            'annual_total_points': round(annual_total_pts, 2),
            'annual_class_max':   class_max_per_term,
            'annual_percentage':  annual_pct,
            'total_subjects':     total_subjects,
        })

    @action(detail=False, methods=['get'], url_path='class')
    def class_report(self, request):
        """List all students in a class with their annual percentage — for class teacher."""
        class_id = request.query_params.get('class_id')
        if not class_id:
            return Response({'detail': 'class_id is required.'}, status=400)
        from .models import Enrolment
        enrolments = Enrolment.objects.filter(
            class_def_id=class_id, status='active'
        ).select_related('student')
        result = [
            {'student_id': e.student_id, 'student_number': e.student.student_number,
             'full_name': e.student.full_name}
            for e in enrolments
        ]
        return Response(result)


def _get_decision(annual_pct):
    """C = Competent (>=50%), NYC = Not Yet Competent (<50%), None = no data."""
    if annual_pct is None:
        return None
    return 'C' if annual_pct >= 50 else 'NYC'
'''

with open('apps/academic/views.py', 'r', encoding='utf-8') as f:
    content = f.read()

content = content + NEW_CODE

with open('apps/academic/views.py', 'w', encoding='utf-8') as f:
    f.write(content)

print('Appended TermViewSet and ReportCardViewSet to views.py')
