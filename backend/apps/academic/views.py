from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.exceptions import PermissionDenied
from django.shortcuts import get_object_or_404

from apps.users.permissions import IsAdminUser, IsAdminOrDOS, IsTeacherOrAbove
from .models import (
    AcademicYear, Programme, Level, ProgrammeLevel, ClassDefinition,
    TeacherProfile, TeacherClass,
    Student, ParentGuardian, StudentGuardian,
    Enrolment, PromotionLog, Assessment, Mark,
    Subject, SubjectAssignment,
)
from .serializers import (
    AcademicYearSerializer, CloseAcademicYearSerializer,
    ProgrammeSerializer, LevelSerializer,
    ClassDefinitionSerializer, CopyClassesSerializer,
    TeacherProfileSerializer, TeacherClassSerializer,
    StudentSerializer, ParentGuardianSerializer, EnrolmentSerializer,
    PromotionRequestSerializer, PromotionLogSerializer,
    AssessmentSerializer, MarkSerializer,
    SubjectSerializer, SubjectAssignmentSerializer,
)
from .services import (
    close_academic_year, copy_classes_to_year, promote_students,
    calculate_positions, get_students_eligible_for_promotion,
    generate_student_number, generate_employee_number,
)


# ── Academic Year ─────────────────────────────────────────────
class AcademicYearViewSet(viewsets.ModelViewSet):
    queryset           = AcademicYear.objects.all()
    serializer_class   = AcademicYearSerializer
    permission_classes = [IsAdminOrDOS]

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [IsTeacherOrAbove()]
        return [IsAdminOrDOS()]

    def perform_create(self, serializer):
        # Validate no open year exists before saving
        from django.core.exceptions import ValidationError as DjangoValidationError
        instance = serializer.save(created_by=self.request.user)
        try:
            instance.clean()
        except DjangoValidationError as e:
            instance.delete()
            from rest_framework.exceptions import ValidationError
            raise ValidationError({'non_field_errors': e.messages})

    @action(detail=True, methods=['post'], url_path='close')
    def close_year(self, request, pk=None):
        """Close an academic year — requires typing the year label as confirmation."""
        year = get_object_or_404(AcademicYear, pk=pk)
        if not year.is_open:
            return Response({'detail': 'This year is already closed.'}, status=status.HTTP_400_BAD_REQUEST)

        serializer = CloseAcademicYearSerializer(data=request.data, context={'year': year})
        serializer.is_valid(raise_exception=True)

        close_academic_year(
            year=year,
            closed_by=request.user,
            closing_remarks=serializer.validated_data.get('closing_remarks', ''),
        )
        return Response(AcademicYearSerializer(year).data)

    @action(detail=True, methods=['post'], url_path='copy-classes')
    def copy_classes(self, request, pk=None):
        """Copy all classes from a source year into this year."""
        destination_year = get_object_or_404(AcademicYear, pk=pk)
        serializer = CopyClassesSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        source_year = get_object_or_404(AcademicYear, pk=serializer.validated_data['source_year_id'])
        log = copy_classes_to_year(source_year, destination_year, request.user)
        return Response({
            'detail': f'Copied {log.classes_copied} classes from {source_year.label} to {destination_year.label}.',
            'classes_copied': log.classes_copied,
            'summary': log.copy_summary,
        })

    @action(detail=True, methods=['get'], url_path='eligible-students')
    def eligible_students(self, request, pk=None):
        """List students eligible for promotion from a given programme+level."""
        programme_id = request.query_params.get('programme_id')
        level_id     = request.query_params.get('level_id')
        if not programme_id or not level_id:
            return Response({'detail': 'programme_id and level_id are required.'}, status=400)

        result = get_students_eligible_for_promotion(pk, programme_id, level_id)
        return Response(result)


# ── Programme ─────────────────────────────────────────────────
class ProgrammeViewSet(viewsets.ModelViewSet):
    queryset           = Programme.objects.prefetch_related('levels__level').all()
    serializer_class   = ProgrammeSerializer
    permission_classes = [IsAdminOrDOS]


# ── Programme Level ───────────────────────────────────────────
class ProgrammeLevelViewSet(viewsets.ModelViewSet):
    """
    Manage which levels belong to a programme.
    POST   /api/academic/programme-levels/        → add a level to a programme
    DELETE /api/academic/programme-levels/{id}/   → remove a level from a programme
    GET    /api/academic/programme-levels/?programme={id} → list levels for a programme
    """
    permission_classes = [IsAdminOrDOS]

    def get_queryset(self):
        from .models import ProgrammeLevel
        qs = ProgrammeLevel.objects.select_related('programme', 'level').all()
        programme_id = self.request.query_params.get('programme')
        if programme_id:
            qs = qs.filter(programme_id=programme_id)
        return qs

    def get_serializer_class(self):
        from .serializers import ProgrammeLevelSerializer
        return ProgrammeLevelSerializer

    def destroy(self, request, *args, **kwargs):
        from .models import ClassDefinition
        instance = self.get_object()
        # Block removal if classes already use this programme+level
        in_use = ClassDefinition.objects.filter(
            programme=instance.programme,
            level=instance.level,
        ).exists()
        if in_use:
            return Response(
                {'detail': f'Cannot remove {instance.level.code} — classes using this level exist. Delete those classes first.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return super().destroy(request, *args, **kwargs)


# ── Level ─────────────────────────────────────────────────────
class LevelViewSet(viewsets.ReadOnlyModelViewSet):
    queryset           = Level.objects.all()
    serializer_class   = LevelSerializer
    permission_classes = [IsTeacherOrAbove]


# ── Class Definition ──────────────────────────────────────────
class ClassDefinitionViewSet(viewsets.ModelViewSet):
    serializer_class   = ClassDefinitionSerializer
    permission_classes = [IsAdminOrDOS]

    def get_permissions(self):
        # Teachers can list/retrieve but not create/update/delete
        if self.action in ('list', 'retrieve'):
            return [IsTeacherOrAbove()]
        return [IsAdminOrDOS()]

    def get_queryset(self):
        qs = ClassDefinition.objects.select_related(
            'academic_year', 'programme', 'level'
        ).all()
        user = self.request.user
        # Teachers only see their assigned classes
        if hasattr(user, 'is_teacher') and user.is_teacher:
            assigned_class_ids = TeacherClass.objects.filter(
                teacher__user=user
            ).values_list('class_def_id', flat=True)
            qs = qs.filter(id__in=assigned_class_ids)
        year_id      = self.request.query_params.get('year_id')
        programme_id = self.request.query_params.get('programme_id')
        level_id     = self.request.query_params.get('level_id')
        if year_id:
            qs = qs.filter(academic_year_id=year_id)
        if programme_id:
            qs = qs.filter(programme_id=programme_id)
        if level_id:
            qs = qs.filter(level_id=level_id)
        return qs


# ── Teacher Profile ───────────────────────────────────────────
class TeacherProfileViewSet(viewsets.ModelViewSet):
    queryset           = TeacherProfile.objects.select_related('user').all()
    serializer_class   = TeacherProfileSerializer
    permission_classes = [IsAdminOrDOS]

    @action(detail=False, methods=['get'], url_path='next-employee-number')
    def next_employee_number(self, request):
        """Preview the next auto-generated employee number without saving."""
        return Response({'employee_number': generate_employee_number()})

    @action(detail=False, methods=['post'], url_path='create-with-account')
    def create_with_account(self, request):
        """
        Single endpoint that creates a User account and TeacherProfile
        in one atomic transaction.

        Expected payload:
        {
            "full_name": "...",
            "username": "...",
            "email": "...",
            "password": "...",
            "employee_number": "",   // optional
            "phone": "",             // optional
            "specialisation": ""     // optional
        }
        """
        from apps.users.models import User
        from django.db import transaction

        required = ['full_name', 'username', 'email', 'password']
        errors = {}
        for field in required:
            if not request.data.get(field, '').strip():
                errors[field] = [f'{field} is required.']
        if errors:
            return Response(errors, status=status.HTTP_400_BAD_REQUEST)

        try:
            with transaction.atomic():
                user = User.objects.create_user(
                    username  = request.data['username'].strip(),
                    email     = request.data['email'].strip(),
                    password  = request.data['password'],
                    full_name = request.data['full_name'].strip(),
                    role      = User.TEACHER,
                )
                # Use provided employee number or auto-generate one
                emp_number = request.data.get('employee_number', '').strip()
                if not emp_number:
                    emp_number = generate_employee_number()

                profile = TeacherProfile.objects.create(
                    user            = user,
                    employee_number = emp_number,
                    phone           = request.data.get('phone', ''),
                    specialisation  = request.data.get('specialisation', ''),
                )
        except Exception as exc:
            msg = str(exc)
            if 'username' in msg.lower():
                return Response({'username': ['This username is already taken.']},
                                status=status.HTTP_400_BAD_REQUEST)
            if 'email' in msg.lower():
                return Response({'email': ['This email is already in use.']},
                                status=status.HTTP_400_BAD_REQUEST)
            return Response({'detail': msg}, status=status.HTTP_400_BAD_REQUEST)

        serializer = self.get_serializer(profile)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class TeacherClassViewSet(viewsets.ModelViewSet):
    queryset           = TeacherClass.objects.select_related('teacher__user', 'class_def').all()
    serializer_class   = TeacherClassSerializer
    permission_classes = [IsAdminOrDOS]
    filterset_fields   = ['class_def', 'teacher']

    def get_permissions(self):
        # Teachers can list their own assignments (read-only)
        if self.action in ('list', 'retrieve'):
            return [IsTeacherOrAbove()]
        return [IsAdminOrDOS()]

    def get_queryset(self):
        qs   = TeacherClass.objects.select_related('teacher__user', 'class_def').all()
        user = self.request.user
        # Teachers only see their own assignments
        if user.is_teacher:
            qs = qs.filter(teacher__user=user)
        # Allow filtering by class_def and teacher from query params
        class_def = self.request.query_params.get('class_def')
        teacher   = self.request.query_params.get('teacher')
        if class_def:
            qs = qs.filter(class_def_id=class_def)
        if teacher:
            qs = qs.filter(teacher_id=teacher)
        return qs

    def perform_create(self, serializer):
        serializer.save(assigned_by=self.request.user)


# ── Student ───────────────────────────────────────────────────
class StudentViewSet(viewsets.ModelViewSet):
    queryset           = Student.objects.prefetch_related('guardians__guardian').all()
    serializer_class   = StudentSerializer
    permission_classes = [IsAdminOrDOS]
    search_fields      = ['full_name', 'student_number']
    filterset_fields   = ['status']

    @action(detail=False, methods=['get'], url_path='next-number')
    def next_number(self, request):
        """Preview the next auto-generated student number without saving."""
        return Response({'student_number': generate_student_number()})

    @action(detail=False, methods=['post'], url_path='register')
    def register(self, request):
        """
        Atomic endpoint: create Student + optional Guardian + optional Enrolment.

        Payload:
        {
            "student_number": "MTC-2027-001",
            "full_name": "Names Here",
            "gender": "Male",                   // optional
            "date_of_birth": "2005-01-15",      // optional

            // Guardian (all optional — can be added later)
            "guardian_name": "Parent Name",
            "guardian_phone": "+250788000000",
            "guardian_relationship": "Father",

            // Class enrolment (optional)
            "class_id": 5,                      // ClassDefinition id
            "enrolment_date": "2027-01-15"      // defaults to today
        }
        """
        from django.db import transaction
        from django.utils import timezone

        # Validate required fields
        errors = {}
        if not request.data.get('full_name', '').strip():
            errors['full_name'] = ['Full name is required.']
        if errors:
            return Response(errors, status=status.HTTP_400_BAD_REQUEST)

        # Auto-generate student number
        student_number = generate_student_number()

        try:
            with transaction.atomic():
                student = Student.objects.create(
                    student_number = student_number,
                    full_name      = request.data['full_name'].strip(),
                    gender         = request.data.get('gender', ''),
                    date_of_birth  = request.data.get('date_of_birth') or None,
                    status         = Student.STATUS_ACTIVE,
                )

                # Optional guardian
                g_name  = request.data.get('guardian_name', '').strip()
                g_phone = request.data.get('guardian_phone', '').strip()
                if g_name and g_phone:
                    guardian = ParentGuardian.objects.create(
                        full_name    = g_name,
                        phone        = g_phone,
                        email        = request.data.get('guardian_email', ''),
                        relationship = request.data.get('guardian_relationship', ''),
                    )
                    StudentGuardian.objects.create(
                        student=student, guardian=guardian, is_primary_contact=True
                    )

                # Optional enrolment
                class_id = request.data.get('class_id')
                if class_id:
                    enrolment_date = request.data.get('enrolment_date') or timezone.now().date()
                    Enrolment.objects.create(
                        student        = student,
                        class_def_id   = class_id,
                        enrolment_date = enrolment_date,
                        status         = Enrolment.STATUS_ACTIVE,
                        enrolled_by    = request.user,
                    )

        except Exception as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        serializer = StudentSerializer(student)
        return Response(serializer.data, status=status.HTTP_201_CREATED)



class ParentGuardianViewSet(viewsets.ModelViewSet):
    queryset           = ParentGuardian.objects.all()
    serializer_class   = ParentGuardianSerializer
    permission_classes = [IsAdminOrDOS]


# ── Enrolment ─────────────────────────────────────────────────
class EnrolmentViewSet(viewsets.ModelViewSet):
    serializer_class   = EnrolmentSerializer
    permission_classes = [IsAdminOrDOS]

    def get_queryset(self):
        qs = Enrolment.objects.select_related(
            'student', 'class_def__academic_year', 'class_def__programme', 'class_def__level'
        ).all()
        class_id = self.request.query_params.get('class_id')
        year_id  = self.request.query_params.get('year_id')
        if class_id:
            qs = qs.filter(class_def_id=class_id)
        if year_id:
            qs = qs.filter(class_def__academic_year_id=year_id)
        return qs

    def perform_create(self, serializer):
        serializer.save(enrolled_by=self.request.user)


# ── Promotion ─────────────────────────────────────────────────
class PromotionViewSet(viewsets.ReadOnlyModelViewSet):
    queryset           = PromotionLog.objects.prefetch_related('entries__student').all()
    serializer_class   = PromotionLogSerializer
    permission_classes = [IsAdminOrDOS]

    @action(detail=False, methods=['post'], url_path='run')
    def run_promotion(self, request):
        """Execute a student promotion batch."""
        serializer = PromotionRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        log = promote_students(serializer.validated_data, promoted_by=request.user)
        return Response(PromotionLogSerializer(log).data, status=status.HTTP_201_CREATED)


# ── Assessment ────────────────────────────────────────────────
class AssessmentViewSet(viewsets.ModelViewSet):
    serializer_class   = AssessmentSerializer
    permission_classes = [IsTeacherOrAbove]

    def get_queryset(self):
        user = self.request.user
        qs   = Assessment.objects.select_related('class_def').all()

        if user.is_teacher:
            # Teachers only see assessments for their assigned classes
            assigned_class_ids = TeacherClass.objects.filter(
                teacher__user=user
            ).values_list('class_def_id', flat=True)
            qs = qs.filter(class_def_id__in=assigned_class_ids)

        class_id = self.request.query_params.get('class_id')
        if class_id:
            qs = qs.filter(class_def_id=class_id)

        return qs

    def perform_create(self, serializer):
        # Verify teacher is assigned to the class
        user     = self.request.user
        class_id = serializer.validated_data['class_def'].id
        if user.is_teacher:
            assigned = TeacherClass.objects.filter(
                teacher__user=user, class_def_id=class_id
            ).exists()
            if not assigned:
                raise PermissionDenied('You are not assigned to this class.')
        serializer.save(created_by=user)


# ── Marks ─────────────────────────────────────────────────────
class MarkViewSet(viewsets.ModelViewSet):
    serializer_class   = MarkSerializer
    permission_classes = [IsTeacherOrAbove]

    def get_queryset(self):
        user = self.request.user
        qs   = Mark.objects.select_related('student', 'assessment').all()

        if user.is_teacher:
            assigned_class_ids = TeacherClass.objects.filter(
                teacher__user=user
            ).values_list('class_def_id', flat=True)
            qs = qs.filter(assessment__class_def_id__in=assigned_class_ids)

        assessment_id = self.request.query_params.get('assessment_id')
        if assessment_id:
            qs = qs.filter(assessment_id=assessment_id)

        return qs

    def perform_create(self, serializer):
        serializer.save(entered_by=self.request.user)

    def perform_update(self, serializer):
        from django.utils import timezone
        serializer.save(last_updated_by=self.request.user, last_updated_at=timezone.now())

    @action(detail=False, methods=['post'], url_path='recalculate-positions')
    def recalculate_positions(self, request):
        assessment_id = request.data.get('assessment_id')
        if not assessment_id:
            return Response({'detail': 'assessment_id is required.'}, status=400)
        calculate_positions(assessment_id)
        return Response({'detail': 'Positions recalculated.'})


# ── Subject ───────────────────────────────────────────────────
class SubjectViewSet(viewsets.ModelViewSet):
    serializer_class   = SubjectSerializer
    permission_classes = [IsAdminOrDOS]

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [IsTeacherOrAbove()]
        return [IsAdminOrDOS()]

    def get_queryset(self):
        qs = Subject.objects.prefetch_related('programmes').all()
        programme_id = self.request.query_params.get('programme')
        if programme_id:
            qs = qs.filter(programmes__id=programme_id)
        return qs


class SubjectAssignmentViewSet(viewsets.ModelViewSet):
    serializer_class   = SubjectAssignmentSerializer
    permission_classes = [IsAdminOrDOS]

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [IsTeacherOrAbove()]
        return [IsAdminOrDOS()]

    def get_queryset(self):
        qs = SubjectAssignment.objects.select_related(
            'subject', 'class_def', 'teacher__user'
        ).all()
        user = self.request.user
        # Teachers only see their own subject assignments
        if user.is_teacher:
            qs = qs.filter(teacher__user=user)
        # Filter params
        teacher_id  = self.request.query_params.get('teacher')
        class_id    = self.request.query_params.get('class_def')
        subject_id  = self.request.query_params.get('subject')
        if teacher_id:
            qs = qs.filter(teacher_id=teacher_id)
        if class_id:
            qs = qs.filter(class_def_id=class_id)
        if subject_id:
            qs = qs.filter(subject_id=subject_id)
        return qs

    def perform_create(self, serializer):
        serializer.save(assigned_by=self.request.user)


# ── Class Results (teacher marks + ranking + SMS) ─────────────
class ClassResultsViewSet(viewsets.ViewSet):
    """
    A single viewset that powers the teacher marks/results/SMS page.

    GET  /api/academic/class-results/programmes/
         → all programmes (with levels) accessible to this user

    GET  /api/academic/class-results/class-students/?class_id=X&assessment_id=Y
         → enrolments for class X with their marks for assessment Y

    POST /api/academic/class-results/save-marks/
         → { assessment_id, marks: [{student_id, mark_value}] }
         → saves marks + auto-recalculates positions

    POST /api/academic/class-results/send-sms/
         → { assessment_id, student_ids: [1,2,3] }
         → sends SMS to guardians of selected students
    """
    permission_classes = [IsTeacherOrAbove]

    @action(detail=False, methods=['get'], url_path='my-subjects')
    def my_subjects(self, request):
        """
        Returns all subject assignments for the logged-in teacher.
        Each item includes subject, class and assessment info so the teacher
        can enter marks per subject.
        """
        user = request.user
        assignments = SubjectAssignment.objects.filter(
            teacher__user=user
        ).select_related('subject', 'class_def__programme', 'class_def__level', 'class_def__academic_year')

        result = []
        for a in assignments:
            # Find or describe the latest open assessment for this class+subject
            assessment = Assessment.objects.filter(
                class_def=a.class_def,
                subject_ref=a.subject,
                status__in=['open', 'draft'],
            ).order_by('-created_at').first()

            result.append({
                'assignment_id': a.id,
                'subject_id':    a.subject.id,
                'subject_name':  a.subject.name,
                'subject_code':  a.subject.code,
                'max_marks':     a.subject.max_marks,
                'mark_mode':     a.subject.mark_mode,
                'class_id':      a.class_def.id,
                'class_label':   str(a.class_def),
                'year_label':    a.class_def.academic_year.label,
                'assessment_id': assessment.id if assessment else None,
                'assessment_status': assessment.status if assessment else None,
            })
        return Response(result)

    @action(detail=False, methods=['get'], url_path='pending-reviews')
    def pending_reviews(self, request):
        """
        For class teachers: returns all subject assessments submitted
        to them for review (status=submitted, submitted_to=this user).
        """
        user = request.user
        assessments = Assessment.objects.filter(
            submitted_to=user, status=Assessment.STATUS_OPEN,
        ).select_related('class_def', 'subject_ref', 'created_by')

        result = []
        for a in assessments:
            marks_count = a.marks.filter(mark_value__isnull=False).count()
            student_count = a.class_def.enrolments.filter(status='active').count()
            result.append({
                'assessment_id':   a.id,
                'assessment_name': a.name,
                'subject_name':    a.subject_ref.name if a.subject_ref else a.subject,
                'subject_code':    a.subject_ref.code if a.subject_ref else '',
                'max_marks':       a.subject_ref.max_marks if a.subject_ref else a.max_mark,
                'mark_mode':       a.subject_ref.mark_mode if a.subject_ref else 'direct',
                'class_id':        a.class_def.id,
                'class_label':     str(a.class_def),
                'submitted_at':    a.submitted_at.isoformat() if a.submitted_at else None,
                'submitted_by':    a.created_by.full_name,
                'marks_entered':   marks_count,
                'student_count':   student_count,
            })
        return Response(result)

    @action(detail=False, methods=['post'], url_path='submit-to-class-teacher')
    def submit_to_class_teacher(self, request):
        """
        Subject teacher submits marks to the class teacher for review.
        POST { assessment_id }
        Finds the class teacher for the class and sets submitted_to.
        """
        from django.utils import timezone as tz
        assessment_id = request.data.get('assessment_id')
        if not assessment_id:
            return Response({'detail': 'assessment_id is required.'}, status=400)

        assessment = Assessment.objects.select_related('class_def').get(pk=assessment_id)

        # Find the class teacher for this class
        class_teacher_assignment = TeacherClass.objects.filter(
            class_def=assessment.class_def, is_class_teacher=True
        ).select_related('teacher__user').first()

        if not class_teacher_assignment:
            return Response({'detail': 'No class teacher assigned to this class yet. Ask an administrator to assign a class teacher.'}, status=400)

        class_teacher_user = class_teacher_assignment.teacher.user

        assessment.status       = Assessment.STATUS_OPEN
        assessment.submitted_to = class_teacher_user
        assessment.submitted_at = tz.now()
        assessment.save(update_fields=['status', 'submitted_to', 'submitted_at'])

        return Response({
            'detail': f'Marks submitted to class teacher {class_teacher_user.full_name} for review.',
            'submitted_to': class_teacher_user.full_name,
        })

    @action(detail=False, methods=['post'], url_path='approve-subject-marks')
    def approve_subject_marks(self, request):
        """
        Class teacher approves subject marks (recalculates positions, marks as approved).
        POST { assessment_id }
        """
        assessment_id = request.data.get('assessment_id')
        if not assessment_id:
            return Response({'detail': 'assessment_id is required.'}, status=400)

        assessment = Assessment.objects.get(pk=assessment_id)

        # Verify this user is the submitted_to teacher
        if assessment.submitted_to != request.user and not request.user.role in ('system_admin', 'school_admin', 'dos'):
            return Response({'detail': 'You are not authorised to approve these marks.'}, status=403)

        calculate_positions(assessment_id)
        assessment.status = Assessment.STATUS_PUBLISHED
        assessment.save(update_fields=['status'])

        return Response({'detail': 'Marks approved and published. You can now send SMS.'})

    @action(detail=False, methods=['post'], url_path='save-component-marks')
    def save_component_marks(self, request):
        """
        Save component marks for a student (Mode B).
        POST {
          assessment_id,
          student_id,
          components: [{component: "CAT", score: 28, out_of: 40}, ...]
        }
        System sums components → saves total to Mark.mark_value.
        """
        from .models import MarkComponent
        from django.db import transaction
        from django.utils import timezone as tz

        assessment_id = request.data.get('assessment_id')
        student_id    = request.data.get('student_id')
        components    = request.data.get('components', [])

        if not assessment_id or not student_id:
            return Response({'detail': 'assessment_id and student_id are required.'}, status=400)

        assessment = Assessment.objects.get(pk=assessment_id)
        max_marks  = assessment.subject_ref.max_marks if assessment.subject_ref else assessment.max_mark

        with transaction.atomic():
            mark, _ = Mark.objects.get_or_create(
                assessment_id=assessment_id,
                student_id=student_id,
                defaults={
                    'entered_by':     request.user,
                    'approval_status': Mark.APPROVAL_DRAFT,
                },
            )

            # Delete old components for this mark
            MarkComponent.objects.filter(mark=mark).delete()

            total = 0
            for comp in components:
                score  = float(comp.get('score', 0))
                out_of = float(comp.get('out_of', 0))
                if out_of <= 0:
                    continue
                MarkComponent.objects.create(
                    mark=mark,
                    component=comp.get('component', ''),
                    score=score,
                    out_of=out_of,
                    entered_by=request.user,
                )
                total += score

            # Validate total doesn't exceed max_marks
            if total > max_marks:
                raise ValueError(f'Total {total} exceeds subject maximum {max_marks}.')

            mark.mark_value      = total
            mark.last_updated_by = request.user
            mark.last_updated_at = tz.now()
            mark.approval_status = Mark.APPROVAL_SUBMITTED
            mark.save()

        return Response({'detail': f'Components saved. Total: {total}/{max_marks}', 'total': total})

    @action(detail=False, methods=['get'], url_path='programmes')
    def programmes(self, request):
        from .models import Programme, TeacherClass, ClassDefinition, ProgrammeLevel
        from .serializers import ProgrammeLevelSerializer

        user = request.user
        if user.is_teacher:
            # Get the specific class IDs this teacher is assigned to
            assigned_class_ids = TeacherClass.objects.filter(
                teacher__user=user
            ).values_list('class_def_id', flat=True)

            # Get the programme+level combinations the teacher actually has classes in
            assigned_classes = ClassDefinition.objects.filter(
                id__in=assigned_class_ids
            ).values('programme_id', 'level_id').distinct()

            programme_ids = set(c['programme_id'] for c in assigned_classes)
            # Build a map: programme_id → set of level_ids teacher is assigned to
            teacher_level_map = {}
            for c in assigned_classes:
                teacher_level_map.setdefault(c['programme_id'], set()).add(c['level_id'])

            progs = Programme.objects.filter(
                id__in=programme_ids, is_active=True
            ).prefetch_related('levels__level')

            # Build custom response with only the teacher's levels
            result = []
            for prog in progs:
                allowed_level_ids = teacher_level_map.get(prog.id, set())
                levels = [
                    {
                        'id':         pl.id,
                        'level':      pl.level_id,
                        'level_code': pl.level.code,
                        'is_final':   pl.is_final,
                    }
                    for pl in prog.levels.all()
                    if pl.level_id in allowed_level_ids
                ]
                result.append({
                    'id':       prog.id,
                    'code':     prog.code,
                    'name':     prog.name,
                    'is_active': prog.is_active,
                    'levels':   levels,
                })
            return Response(result)
        else:
            # Admins/DOS see all programmes and all levels
            from .serializers import ProgrammeSerializer
            progs = Programme.objects.filter(is_active=True).prefetch_related('levels__level')
            serializer = ProgrammeSerializer(progs, many=True)
            return Response(serializer.data)

    @action(detail=False, methods=['get'], url_path='class-students')
    def class_students(self, request):
        from .models import Enrolment, Assessment, Mark, ClassDefinition
        from django.utils import timezone

        class_id = request.query_params.get('class_id')
        assessment_id = request.query_params.get('assessment_id')

        if not class_id:
            return Response({'detail': 'class_id is required.'}, status=400)

        # Permission check for teachers
        user = request.user
        if user.is_teacher:
            assigned = TeacherClass.objects.filter(
                teacher__user=user, class_def_id=class_id
            ).exists()
            if not assigned:
                return Response({'detail': 'You are not assigned to this class.'}, status=403)

        # Get or auto-create an assessment for this class
        class_def = ClassDefinition.objects.select_related('programme', 'level').get(pk=class_id)

        if assessment_id:
            try:
                assessment = Assessment.objects.get(pk=assessment_id, class_def_id=class_id)
            except Assessment.DoesNotExist:
                return Response({'detail': 'Assessment not found.'}, status=404)
        else:
            # Get the most recent open assessment, or create one
            assessment = Assessment.objects.filter(
                class_def_id=class_id, status__in=['open', 'draft']
            ).order_by('-created_at').first()

            if not assessment:
                assessment = Assessment.objects.create(
                    class_def_id = class_id,
                    name         = f'{class_def} — {timezone.now().year} Assessment',
                    max_mark     = 100,
                    status       = 'open',
                    created_by   = request.user,
                )

        # Get enrolments with marks
        enrolments = Enrolment.objects.filter(
            class_def_id=class_id, status='active'
        ).select_related('student').order_by('student__full_name')

        marks_map = {
            m.student_id: m
            for m in Mark.objects.filter(assessment=assessment)
        }

        students = []
        for enrolment in enrolments:
            mark_obj = marks_map.get(enrolment.student_id)
            # Get primary guardian
            guardian = None
            sg = enrolment.student.guardians.select_related('guardian').filter(is_primary_contact=True).first()
            if sg:
                guardian = {'name': sg.guardian.full_name, 'phone': sg.guardian.phone}

            students.append({
                'student_id':     enrolment.student.id,
                'student_number': enrolment.student.student_number,
                'full_name':      enrolment.student.full_name,
                'gender':         enrolment.student.gender,
                'mark_id':        mark_obj.id if mark_obj else None,
                'mark_value':     float(mark_obj.mark_value) if mark_obj and mark_obj.mark_value is not None else None,
                'position':       mark_obj.position if mark_obj else None,
                'has_guardian':   guardian is not None,
                'guardian_phone': guardian['phone'] if guardian else None,
            })

        return Response({
            'assessment_id':   assessment.id,
            'assessment_name': assessment.name,
            'class_id':        class_def.id,
            'class_label':     str(class_def),
            'students':        students,
        })

    @action(detail=False, methods=['post'], url_path='save-marks')
    def save_marks(self, request):
        from .models import Assessment, Mark
        from django.utils import timezone as tz

        assessment_id = request.data.get('assessment_id')
        marks_data    = request.data.get('marks', [])

        if not assessment_id:
            return Response({'detail': 'assessment_id is required.'}, status=400)

        assessment = Assessment.objects.get(pk=assessment_id)

        # Permission check
        user = request.user
        if user.is_teacher:
            assigned = TeacherClass.objects.filter(
                teacher__user=user, class_def=assessment.class_def
            ).exists()
            if not assigned:
                return Response({'detail': 'Not assigned to this class.'}, status=403)

        from django.db import transaction
        with transaction.atomic():
            for entry in marks_data:
                student_id = entry.get('student_id')
                raw_val    = entry.get('mark_value')
                mark_value = float(raw_val) if raw_val is not None and raw_val != '' else None

                if mark_value is not None and not (0 <= mark_value <= 100):
                    return Response(
                        {'detail': f'Mark {mark_value} is out of range (0–100).'},
                        status=400
                    )

                mark, created = Mark.objects.update_or_create(
                    assessment_id=assessment_id,
                    student_id=student_id,
                    defaults={
                        'mark_value':     mark_value,
                        'entered_by':     request.user,
                        'last_updated_by': request.user,
                        'last_updated_at': tz.now(),
                        'approval_status': 'submitted',
                    },
                )

        # Auto-recalculate positions after saving
        calculate_positions(assessment_id)
        return Response({'detail': 'Marks saved and positions recalculated.'})

    @action(detail=False, methods=['post'], url_path='send-sms')
    def send_sms(self, request):
        from .models import Assessment, Mark, StudentGuardian
        from apps.sms.models import SMSLog, SMSTemplate
        from apps.sms.services import build_message
        import uuid
        from django.utils import timezone as tz

        assessment_id = request.data.get('assessment_id')
        student_ids   = request.data.get('student_ids', [])

        if not assessment_id:
            return Response({'detail': 'assessment_id is required.'}, status=400)
        if not student_ids:
            return Response({'detail': 'No students selected.'}, status=400)

        assessment = Assessment.objects.select_related('class_def').get(pk=assessment_id)
        template   = SMSTemplate.objects.filter(is_active=True).order_by('-created_at').first()

        if not template:
            return Response(
                {'detail': 'No SMS template configured. Please add one in the SMS settings.'},
                status=400
            )

        batch_ref = str(uuid.uuid4())
        sent = failed = skipped = 0

        for student_id in student_ids:
            mark_obj = Mark.objects.filter(
                assessment=assessment, student_id=student_id,
                mark_value__isnull=False
            ).first()

            if not mark_obj:
                skipped += 1
                continue

            guardian_links = StudentGuardian.objects.filter(
                student_id=student_id
            ).select_related('guardian')

            primary = guardian_links.filter(is_primary_contact=True).first() or guardian_links.first()
            if not primary or not primary.guardian.phone:
                skipped += 1
                continue

            guardian = primary.guardian
            # Avoid duplicate sends
            already_sent = SMSLog.objects.filter(
                assessment=assessment,
                student_id=student_id,
                guardian=guardian,
                status__in=[SMSLog.STATUS_SENT, SMSLog.STATUS_DELIVERED],
            ).exists()
            if already_sent:
                skipped += 1
                continue

            message = build_message(
                template,
                student_name=mark_obj.student.full_name,
                class_name=str(assessment.class_def),
                mark=mark_obj.mark_value,
                position=mark_obj.position or 0,
            )

            log = SMSLog.objects.create(
                assessment=assessment,
                student_id=student_id,
                guardian=guardian,
                template=template,
                message_text=message,
                phone_number=guardian.phone,
                send_batch_ref=batch_ref,
                sent_by=request.user,
            )

            try:
                import requests as req_lib
                resp = req_lib.post(
                    settings.SMS_PROVIDER_URL,
                    json={'to': guardian.phone, 'message': message, 'sender_id': settings.SMS_SENDER_ID},
                    headers={'Authorization': f'Bearer {settings.SMS_PROVIDER_API_KEY}'},
                    timeout=10,
                )
                resp.raise_for_status()
                log.status = SMSLog.STATUS_SENT
                log.sent_at = tz.now()
                log.provider_msg_id = resp.json().get('message_id', '')
                sent += 1
            except Exception:
                log.status = SMSLog.STATUS_FAILED
                failed += 1

            log.save()

        return Response({
            'detail': f'Sent: {sent}, Failed: {failed}, Skipped (no mark/guardian): {skipped}',
            'sent': sent, 'failed': failed, 'skipped': skipped,
            'batch_ref': batch_ref,
        })

