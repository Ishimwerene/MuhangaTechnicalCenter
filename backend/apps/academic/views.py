from rest_framework import viewsets, status
from rest_framework.decorators import action, api_view, permission_classes as drf_permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.exceptions import PermissionDenied
from django.shortcuts import get_object_or_404

from apps.users.permissions import IsAdminUser, IsAdminOrDOS, IsTeacherOrAbove
from .models import (
    AcademicYear, Programme, Level, ProgrammeLevel, ClassDefinition,
    TeacherProfile, TeacherClass,
    Student, ParentGuardian, StudentGuardian,
    Enrolment, PromotionLog, Assessment, Mark,
    Subject, SubjectAssignment, SubjectMarkRecord, Term,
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
    SubjectMarkRecordSerializer,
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
    pagination_class   = None   # return all — frontend paginates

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
    pagination_class   = None   # return all — frontend paginates


# ── Programme Level ───────────────────────────────────────────
class ProgrammeLevelViewSet(viewsets.ModelViewSet):
    """
    Manage which levels belong to a programme.
    POST   /api/academic/programme-levels/        → add a level to a programme
    DELETE /api/academic/programme-levels/{id}/   → remove a level from a programme
    GET    /api/academic/programme-levels/?programme={id} → list levels for a programme
    """
    permission_classes = [IsAdminOrDOS]
    pagination_class   = None   # return all — frontend paginates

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
    pagination_class   = None   # return all classes — frontend paginates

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
    pagination_class   = None   # return all teachers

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
    pagination_class   = None   # return all teacher-class assignments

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
    queryset           = Student.objects.prefetch_related('guardians__guardian').order_by('full_name')
    serializer_class   = StudentSerializer
    permission_classes = [IsAdminOrDOS]
    search_fields      = ['full_name', 'student_number']
    filterset_fields   = ['status']
    pagination_class   = None   # return all students — frontend paginates

    @action(detail=False, methods=['get'], url_path='next-number')
    def next_number(self, request):
        """Preview the next auto-generated student number without saving."""
        return Response({'student_number': generate_student_number()})

    def destroy(self, request, *args, **kwargs):
        """
        Permanently delete a student and ALL their related records:
        enrolments, mark records, marks, SMS logs, promotion log entries.
        Requires admin/DOS permission (enforced by permission_classes).
        """
        from django.db import transaction
        from apps.sms.models import SMSLog

        student = self.get_object()

        with transaction.atomic():
            # Delete in dependency order (children before parents)
            # 1. SMS logs
            SMSLog.objects.filter(student=student).delete()

            # 2. Mark records (SubjectMarkRecord)
            from .models import SubjectMarkRecord
            SubjectMarkRecord.objects.filter(student=student).delete()

            # 3. Assessment marks (Mark)
            from .models import Mark
            Mark.objects.filter(student=student).delete()

            # 4. Promotion log entries
            from .models import PromotionLogEntry
            PromotionLogEntry.objects.filter(student=student).delete()

            # 5. Enrolments
            from .models import Enrolment
            Enrolment.objects.filter(student=student).delete()

            # 6. Guardian links (StudentGuardian) — orphaned guardians are kept
            from .models import StudentGuardian
            StudentGuardian.objects.filter(student=student).delete()

            # 7. Finally delete the student
            student.delete()

        return Response(
            {'detail': f'Student {student.full_name} ({student.student_number}) permanently deleted.'},
            status=status.HTTP_204_NO_CONTENT,
        )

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
        import re

        # Validate required fields
        errors = {}
        if not request.data.get('full_name', '').strip():
            errors['full_name'] = ['Full name is required.']

        # Guardian phone is mandatory and must be a valid Rwanda mobile
        g_name  = request.data.get('guardian_name', '').strip()
        g_phone = request.data.get('guardian_phone', '').strip()

        if not g_phone:
            errors['guardian_phone'] = ['Guardian phone number is required.']
        else:
            rwanda_phone = re.compile(r'^\+2507[2389]\d{7}$')
            if not rwanda_phone.match(g_phone):
                errors['guardian_phone'] = [
                    'Enter a valid Rwandan mobile number: +2507X followed by 7 digits '
                    '(e.g. +250789468031). Must be exactly 12 characters.'
                ]

        if not g_name:
            errors['guardian_name'] = ['Guardian name is required.']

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

                # Guardian — always created (phone is mandatory, validated above)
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
    pagination_class   = None   # return all — frontend paginates


class StudentGuardianViewSet(viewsets.ModelViewSet):
    """Link between student and guardian — for editing primary contact etc."""
    permission_classes = [IsAdminOrDOS]
    pagination_class   = None   # return all — frontend paginates

    def get_queryset(self):
        from .models import StudentGuardian
        qs = StudentGuardian.objects.select_related('student', 'guardian').all()
        student  = self.request.query_params.get('student')
        guardian = self.request.query_params.get('guardian')
        if student:
            qs = qs.filter(student_id=student)
        if guardian:
            qs = qs.filter(guardian_id=guardian)
        return qs

    def get_serializer_class(self):
        from rest_framework import serializers as drf_serializers
        class SGSerializer(drf_serializers.ModelSerializer):
            class Meta:
                from .models import StudentGuardian
                model  = StudentGuardian
                fields = ['id', 'student', 'guardian', 'is_primary_contact']
        return SGSerializer


# ── Enrolment ─────────────────────────────────────────────────
class EnrolmentViewSet(viewsets.ModelViewSet):
    serializer_class   = EnrolmentSerializer
    permission_classes = [IsAdminOrDOS]
    pagination_class   = None   # all enrolments returned — frontend handles paging

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [IsTeacherOrAbove()]
        return [IsAdminOrDOS()]

    def get_queryset(self):
        qs = Enrolment.objects.select_related(
            'student', 'class_def__academic_year', 'class_def__programme', 'class_def__level'
        ).all()
        user       = self.request.user
        class_id   = self.request.query_params.get('class_id')
        year_id    = self.request.query_params.get('year_id')
        student_id = self.request.query_params.get('student')
        status     = self.request.query_params.get('status')

        # Teachers can only see enrolments for classes they are assigned to
        # (either as class teacher or subject teacher)
        if user.is_teacher:
            from .models import TeacherClass, SubjectAssignment
            class_teacher_ids = TeacherClass.objects.filter(
                teacher__user=user
            ).values_list('class_def_id', flat=True)
            subject_class_ids = SubjectAssignment.objects.filter(
                teacher__user=user
            ).values_list('class_def_id', flat=True)
            allowed_class_ids = set(list(class_teacher_ids) + list(subject_class_ids))
            qs = qs.filter(class_def_id__in=allowed_class_ids)

        if class_id:
            qs = qs.filter(class_def_id=class_id)
        if year_id:
            qs = qs.filter(class_def__academic_year_id=year_id)
        if student_id:
            qs = qs.filter(student_id=student_id)
        if status:
            qs = qs.filter(status=status)
        return qs.order_by('student__full_name')

    def perform_create(self, serializer):
        serializer.save(enrolled_by=self.request.user)

    def create(self, request, *args, **kwargs):
        """
        Prevent duplicate active enrolments.
        If student already has an active enrolment in this class → error.
        If student has an active enrolment in a DIFFERENT class → error with hint to use transfer.
        """
        student_id = request.data.get('student')
        class_id   = request.data.get('class_def')

        if student_id and class_id:
            # Same class — block duplicate
            same = Enrolment.objects.filter(
                student_id=student_id, class_def_id=class_id, status='active'
            ).exists()
            if same:
                return Response(
                    {'detail': 'Student is already actively enrolled in this class.'},
                    status=400,
                )
            # Different class — warn but allow (admin may want multiple year enrolments)
            # We block SAME YEAR different class only
            other = Enrolment.objects.filter(
                student_id=student_id,
                status='active',
                class_def__academic_year=Enrolment.objects.filter(
                    class_def_id=class_id
                ).values('class_def__academic_year').first()['class_def__academic_year']
                if Enrolment.objects.filter(class_def_id=class_id).exists() else None,
            ).exclude(class_def_id=class_id)

            if other.exists():
                other_class = other.first().class_def.label
                return Response({
                    'detail': (
                        f'Student is already actively enrolled in {other_class} '
                        f'for this academic year. Use "Transfer to Class" to move them.'
                    ),
                    'has_active_enrolment': True,
                    'current_class':        other_class,
                    'current_enrolment_id': other.first().id,
                }, status=400)

        return super().create(request, *args, **kwargs)

    @action(detail=False, methods=['post'], url_path='transfer')
    def transfer(self, request):
        """
        Transfer a student from one class to another atomically.
        POST { student_id, from_enrolment_id, to_class_id, enrolment_date }
        - Withdraws the from_enrolment
        - Creates a new active enrolment in to_class_id
        """
        from django.db import transaction
        from django.utils import timezone as tz

        student_id       = request.data.get('student_id')
        from_enrolment_id = request.data.get('from_enrolment_id')
        to_class_id      = request.data.get('to_class_id')
        enrolment_date   = request.data.get('enrolment_date') or tz.now().date()

        if not all([student_id, from_enrolment_id, to_class_id]):
            return Response({'detail': 'student_id, from_enrolment_id and to_class_id are required.'}, status=400)

        try:
            from_enrolment = Enrolment.objects.get(pk=from_enrolment_id, student_id=student_id)
        except Enrolment.DoesNotExist:
            return Response({'detail': 'Source enrolment not found.'}, status=404)

        if from_enrolment.status != 'active':
            return Response({'detail': 'Source enrolment is not active.'}, status=400)

        # Check target class exists
        from .models import ClassDefinition
        try:
            to_class = ClassDefinition.objects.get(pk=to_class_id)
        except ClassDefinition.DoesNotExist:
            return Response({'detail': 'Target class not found.'}, status=404)

        # Check student not already in target class
        already = Enrolment.objects.filter(
            student_id=student_id, class_def_id=to_class_id, status='active'
        ).exists()
        if already:
            return Response({'detail': f'Student is already enrolled in {to_class.label}.'}, status=400)

        with transaction.atomic():
            # 1. Withdraw from old class
            from_enrolment.status = 'withdrawn'
            from_enrolment.save(update_fields=['status'])

            # 2. Enrol in new class
            new_enrolment = Enrolment.objects.create(
                student_id     = student_id,
                class_def      = to_class,
                enrolment_date = enrolment_date,
                status         = 'active',
                enrolled_by    = request.user,
            )

        from .serializers import EnrolmentSerializer
        return Response({
            'detail':         f'Student transferred from {from_enrolment.class_def.label} to {to_class.label}.',
            'new_enrolment':  EnrolmentSerializer(new_enrolment).data,
        }, status=201)


# ── Promotion ─────────────────────────────────────────────────
class PromotionViewSet(viewsets.ReadOnlyModelViewSet):
    queryset           = PromotionLog.objects.prefetch_related('entries__student').all()
    serializer_class   = PromotionLogSerializer
    permission_classes = [IsAdminOrDOS]
    pagination_class   = None   # return all — frontend paginates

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
    pagination_class   = None   # return all — frontend paginates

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
    pagination_class   = None   # return all — frontend paginates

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
    pagination_class   = None   # return ALL subjects — no pagination limit

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [IsTeacherOrAbove()]
        return [IsAdminOrDOS()]

    def get_queryset(self):
        qs = Subject.objects.prefetch_related('programmes').filter(is_active=True).order_by('name')
        programme_id = self.request.query_params.get('programme')
        if programme_id:
            qs = qs.filter(programmes__id=programme_id)
        return qs


class SubjectAssignmentViewSet(viewsets.ModelViewSet):
    serializer_class   = SubjectAssignmentSerializer
    permission_classes = [IsAdminOrDOS]
    pagination_class   = None   # return all assignments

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

    def perform_update(self, serializer):
        """Keep cat_max and exam_max always equal — sync whichever was provided."""
        data    = serializer.validated_data
        new_max = data.get('cat_max') or data.get('exam_max')
        if new_max:
            data['cat_max']  = new_max
            data['exam_max'] = new_max
        serializer.save()

    def create(self, request, *args, **kwargs):
        """
        If assignment already exists, update cat_max/exam_max instead of erroring.
        cat_max and exam_max are always set equal — both CAT and Exam use the same
        subject maximum (e.g. /120 means CAT is out of 120 AND Exam is out of 120).
        """
        subject_id = request.data.get('subject')
        class_id   = request.data.get('class_def')
        teacher_id = request.data.get('teacher')
        # Use a single max for both CAT and Exam — prefer 'max_marks' shorthand,
        # fall back to cat_max, default 100.
        raw_max  = request.data.get('max_marks') or request.data.get('cat_max') or 100
        cat_max  = int(raw_max)
        exam_max = cat_max   # always equal

        existing = SubjectAssignment.objects.filter(
            subject_id=subject_id,
            class_def_id=class_id,
            teacher_id=teacher_id,
        ).first()

        if existing:
            existing.cat_max  = cat_max
            existing.exam_max = exam_max
            existing.save(update_fields=['cat_max', 'exam_max'])
            serializer = self.get_serializer(existing)
            return Response(serializer.data, status=status.HTTP_200_OK)

        return super().create(request, *args, **kwargs)


# ── Subject Mark Record ───────────────────────────────────────

class SubjectMarkRecordViewSet(viewsets.ModelViewSet):
    """
    CAT + Exam marks per student per subject.
    - Teacher can ALWAYS edit marks regardless of status (no lock on teacher side).
    - Validation uses assignment.cat_max as the authoritative max (ignores client value).
    - Submitting sends marks to class teacher / admin for approval.
    """
    permission_classes = [IsTeacherOrAbove]
    pagination_class   = None   # return ALL mark records — frontend handles display

    def get_serializer_class(self):
        from .serializers import SubjectMarkRecordSerializer
        return SubjectMarkRecordSerializer

    def get_queryset(self):
        qs = SubjectMarkRecord.objects.select_related(
            'subject_assignment__subject',
            'subject_assignment__class_def',
            'subject_assignment__teacher__user',
            'student', 'entered_by', 'approved_by', 'rejected_by',
        ).all()
        user = self.request.user

        assignment_id = self.request.query_params.get('assignment')
        class_id      = self.request.query_params.get('class_def')
        student_id    = self.request.query_params.get('student')
        term_id       = self.request.query_params.get('term')   # optional term filter

        if assignment_id:
            qs = qs.filter(subject_assignment_id=assignment_id)
        if term_id:
            qs = qs.filter(term_id=term_id)
        if class_id:
            qs = qs.filter(subject_assignment__class_def_id=class_id)
        if student_id:
            qs = qs.filter(student_id=student_id)

        if user.is_teacher:
            qs = qs.filter(subject_assignment__teacher__user=user)

        return qs

    def perform_create(self, serializer):
        serializer.save(entered_by=self.request.user)

    # ── Helper: get assignment, check ownership ───────────────────
    def _get_assignment(self, request, assignment_id):
        try:
            a = SubjectAssignment.objects.select_related(
                'class_def', 'teacher__user', 'subject'
            ).get(pk=assignment_id)
        except SubjectAssignment.DoesNotExist:
            return None, Response({'detail': 'Assignment not found.'}, status=404)
        if request.user.is_teacher and a.teacher.user != request.user:
            return None, Response({'detail': 'Not your assignment.'}, status=403)
        return a, None

    # ── Helper: get currently open term for a class ───────────────
    def _get_open_term(self, class_def):
        """Return the open Term for the class's academic year, or None."""
        from .models import Term
        return Term.objects.filter(
            academic_year=class_def.academic_year,
            status='open'
        ).first()

    # ── Helper: upsert a single record ───────────────────────────
    def _upsert_record(self, assignment, student_id, cat_mark=None, cat_att=None,
                       exam_mark=None, exam_att=None, entered_by=None):
        subject_max = assignment.cat_max  # authoritative; cat_max == exam_max
        obj, _ = SubjectMarkRecord.objects.get_or_create(
            subject_assignment=assignment,
            student_id=student_id,
            defaults={
                'entered_by':     entered_by,
                'cat_max':        subject_max,
                'exam_max':       subject_max,
                'cat_attendance': 'not_entered',
                'exam_attendance': 'not_entered',
                'status':         SubjectMarkRecord.STATUS_CAT_DRAFT,
            },
        )
        # Always sync maxes from assignment
        obj.cat_max  = subject_max
        obj.exam_max = subject_max
        if cat_mark is not None or cat_att is not None:
            if cat_mark is not None:
                obj.cat_mark = cat_mark
            if cat_att is not None:
                obj.cat_attendance = cat_att
        if exam_mark is not None or exam_att is not None:
            if exam_mark is not None:
                obj.exam_mark = exam_mark
            if exam_att is not None:
                obj.exam_attendance = exam_att
        obj.compute_total()
        obj.save()
        return obj

    # ── Helper: check if assignment is fully published ────────────
    def _is_published(self, assignment_id):
        """Returns True if ALL records for this assignment are published."""
        records = SubjectMarkRecord.objects.filter(subject_assignment_id=assignment_id)
        if not records.exists():
            return False
        return records.filter(status=SubjectMarkRecord.STATUS_PUBLISHED).count() == records.count()

    # ── save-cat: save CAT marks (blocked if published) ─
    @action(detail=False, methods=['post'], url_path='save-cat')
    def save_cat(self, request):
        from django.db import transaction

        assignment_id = request.data.get('assignment_id')
        records_data  = request.data.get('records', [])
        if not assignment_id:
            return Response({'detail': 'assignment_id is required.'}, status=400)

        assignment, err = self._get_assignment(request, assignment_id)
        if err:
            return err

        if self._is_published(assignment_id):
            return Response({'detail': 'These marks are published and locked. Ask admin to unpublish before editing.'}, status=403)

        subject_max = assignment.cat_max
        # Get the currently open term — marks are always saved to the open term
        current_term = self._get_open_term(assignment.class_def)
        if not current_term:
            return Response({'detail': 'No term is currently open. Ask admin to open a term first.'}, status=400)

        # Validate first (using authoritative subject_max)
        errors = []
        for rec in records_data:
            raw = rec.get('cat_mark')
            if raw not in (None, '') and rec.get('cat_attendance') != 'absent':
                try:
                    val = float(raw)
                    if val < 0 or val > subject_max:
                        errors.append(
                            f'Student {rec.get("student_id")}: {val} out of range 0–{subject_max}.'
                        )
                except (ValueError, TypeError):
                    errors.append(f'Student {rec.get("student_id")}: invalid mark.')
        if errors:
            return Response({'detail': ' | '.join(errors)}, status=400)

        saved = 0
        with transaction.atomic():
            for rec in records_data:
                sid      = rec.get('student_id')
                raw      = rec.get('cat_mark')
                is_abs   = rec.get('cat_attendance') == 'absent'
                cat_mark = None if (is_abs or raw in (None, '')) else float(raw)
                cat_att  = 'absent' if is_abs else ('present' if cat_mark is not None else 'not_entered')

                obj, _ = SubjectMarkRecord.objects.get_or_create(
                    subject_assignment=assignment,
                    student_id=sid,
                    term=current_term,
                    defaults={
                        'entered_by':     request.user,
                        'cat_max':        subject_max,
                        'exam_max':       subject_max,
                        'cat_attendance': 'not_entered',
                        'exam_attendance': 'not_entered',
                        'status':         SubjectMarkRecord.STATUS_CAT_DRAFT,
                    },
                )
                obj.cat_mark       = cat_mark
                obj.cat_max        = subject_max
                obj.exam_max       = subject_max
                obj.cat_attendance = cat_att
                # Reset to draft if previously rejected so teacher can resubmit
                if obj.status == SubjectMarkRecord.STATUS_REJECTED:
                    obj.status = SubjectMarkRecord.STATUS_CAT_DRAFT
                obj.compute_total()
                obj.save()
                saved += 1

        return Response({'detail': f'CAT marks saved. {saved} records updated.', 'saved': saved, 'skipped': 0})

    # ── save-exam: save Exam marks (always allowed, no status gate) ─
    @action(detail=False, methods=['post'], url_path='save-exam')
    def save_exam(self, request):
        from django.db import transaction

        assignment_id = request.data.get('assignment_id')
        records_data  = request.data.get('records', [])
        if not assignment_id:
            return Response({'detail': 'assignment_id is required.'}, status=400)

        assignment, err = self._get_assignment(request, assignment_id)
        if err:
            return err

        if self._is_published(assignment_id):
            return Response({'detail': 'These marks are published and locked. Ask admin to unpublish before editing.'}, status=403)

        subject_max = assignment.cat_max
        current_term = self._get_open_term(assignment.class_def)
        if not current_term:
            return Response({'detail': 'No term is currently open. Ask admin to open a term first.'}, status=400)

        errors = []
        for rec in records_data:
            raw = rec.get('exam_mark')
            if raw not in (None, '') and rec.get('exam_attendance') != 'absent':
                try:
                    val = float(raw)
                    if val < 0 or val > subject_max:
                        errors.append(
                            f'Student {rec.get("student_id")}: {val} out of range 0–{subject_max}.'
                        )
                except (ValueError, TypeError):
                    errors.append(f'Student {rec.get("student_id")}: invalid mark.')
        if errors:
            return Response({'detail': ' | '.join(errors)}, status=400)

        saved = 0
        with transaction.atomic():
            for rec in records_data:
                sid       = rec.get('student_id')
                raw       = rec.get('exam_mark')
                is_abs    = rec.get('exam_attendance') == 'absent'
                exam_mark = None if (is_abs or raw in (None, '')) else float(raw)
                exam_att  = 'absent' if is_abs else ('present' if exam_mark is not None else 'not_entered')

                try:
                    obj = SubjectMarkRecord.objects.get(
                        subject_assignment=assignment, student_id=sid, term=current_term
                    )
                except SubjectMarkRecord.DoesNotExist:
                    # Create a new record for this term if it doesn't exist yet
                    obj = SubjectMarkRecord.objects.create(
                        subject_assignment=assignment,
                        student_id=sid,
                        term=current_term,
                        entered_by=request.user,
                        cat_max=subject_max,
                        exam_max=subject_max,
                        cat_attendance='not_entered',
                        exam_attendance='not_entered',
                        status=SubjectMarkRecord.STATUS_CAT_DRAFT,
                    )

                obj.exam_mark        = exam_mark
                obj.exam_max         = subject_max
                obj.cat_max          = subject_max
                obj.exam_attendance  = exam_att
                # Move to exam_draft (or keep if already further along)
                if obj.status in (SubjectMarkRecord.STATUS_CAT_SUBMITTED,
                                  SubjectMarkRecord.STATUS_EXAM_DRAFT,
                                  SubjectMarkRecord.STATUS_REJECTED):
                    obj.status = SubjectMarkRecord.STATUS_EXAM_DRAFT
                obj.compute_total()
                obj.save()
                saved += 1

        return Response({'detail': f'Exam marks saved. {saved} records updated.', 'saved': saved, 'skipped': 0})

    # ── save-and-submit: inline per-student save+submit ───────────
    @action(detail=False, methods=['post'], url_path='save-and-submit')
    def save_and_submit(self, request):
        """
        Save one student's CAT or Exam mark and immediately submit it.
        Teacher can call this repeatedly to update — always allowed.
        POST { assignment_id, student_id, mark_type, mark_value, is_absent }
        """
        from django.db import transaction
        from django.utils import timezone as tz

        assignment_id = request.data.get('assignment_id')
        student_id    = request.data.get('student_id')
        mark_type     = request.data.get('mark_type', 'cat')
        raw_mark      = request.data.get('mark_value')
        is_absent     = bool(request.data.get('is_absent', False))

        if not assignment_id or not student_id:
            return Response({'detail': 'assignment_id and student_id are required.'}, status=400)

        assignment, err = self._get_assignment(request, assignment_id)
        if err:
            return err

        if self._is_published(assignment_id):
            return Response({'detail': 'These marks are published and locked. Ask admin to unpublish before editing.'}, status=403)

        subject_max = assignment.cat_max  # authoritative
        current_term = self._get_open_term(assignment.class_def)
        if not current_term:
            return Response({'detail': 'No term is currently open. Ask admin to open a term first.'}, status=400)

        # Validate
        mark_val = None
        if not is_absent and raw_mark not in (None, ''):
            try:
                mark_val = float(raw_mark)
                if mark_val < 0 or mark_val > subject_max:
                    return Response(
                        {'detail': f'Mark must be 0–{subject_max} for this subject.'},
                        status=400,
                    )
            except (ValueError, TypeError):
                return Response({'detail': 'Invalid mark value.'}, status=400)

        attendance = 'absent' if is_absent else ('present' if mark_val is not None else 'not_entered')

        with transaction.atomic():
            obj, _ = SubjectMarkRecord.objects.get_or_create(
                subject_assignment=assignment,
                student_id=student_id,
                term=current_term,
                defaults={
                    'entered_by':     request.user,
                    'cat_max':        subject_max,
                    'exam_max':       subject_max,
                    'cat_attendance': 'not_entered',
                    'exam_attendance': 'not_entered',
                    'status':         SubjectMarkRecord.STATUS_CAT_DRAFT,
                },
            )
            obj.cat_max  = subject_max
            obj.exam_max = subject_max

            if mark_type == 'cat':
                obj.cat_mark        = mark_val
                obj.cat_attendance  = attendance
                obj.status          = SubjectMarkRecord.STATUS_CAT_SUBMITTED
                obj.cat_submitted_at = tz.now()
            else:
                obj.exam_mark         = mark_val
                obj.exam_attendance   = attendance
                # Promote status appropriately
                if obj.status in (SubjectMarkRecord.STATUS_CAT_SUBMITTED,
                                  SubjectMarkRecord.STATUS_EXAM_DRAFT,
                                  SubjectMarkRecord.STATUS_REJECTED,
                                  SubjectMarkRecord.STATUS_CAT_DRAFT):
                    obj.status = SubjectMarkRecord.STATUS_EXAM_SUBMITTED
                elif obj.status not in (SubjectMarkRecord.STATUS_EXAM_SUBMITTED,
                                        SubjectMarkRecord.STATUS_APPROVED,
                                        SubjectMarkRecord.STATUS_PUBLISHED):
                    obj.status = SubjectMarkRecord.STATUS_EXAM_SUBMITTED
                obj.exam_submitted_at = tz.now()

            obj.compute_total()
            obj.save()

        self._recalc_positions(assignment_id)

        from .serializers import SubjectMarkRecordSerializer
        return Response({
            'detail': 'Mark saved and submitted.',
            'record': SubjectMarkRecordSerializer(
                SubjectMarkRecord.objects.get(pk=obj.pk)
            ).data,
        })

    # ── check-completion ─────────────────────────────────────────
    @action(detail=False, methods=['post'], url_path='check-completion')
    def check_completion(self, request):
        assignment_id = request.data.get('assignment_id')
        mark_type     = request.data.get('mark_type', 'cat')
        if not assignment_id:
            return Response({'detail': 'assignment_id is required.'}, status=400)

        assignment, err = self._get_assignment(request, assignment_id)
        if err:
            return err

        from .models import Enrolment
        enrolments = Enrolment.objects.filter(
            class_def=assignment.class_def, status='active'
        ).select_related('student')

        records = {
            r.student_id: r
            for r in SubjectMarkRecord.objects.filter(subject_assignment_id=assignment_id)
        }
        not_entered = []; absent_list = []; entered = []
        for e in enrolments:
            rec = records.get(e.student_id)
            att  = (rec.cat_attendance  if mark_type == 'cat' else rec.exam_attendance)  if rec else None
            mark = (rec.cat_mark        if mark_type == 'cat' else rec.exam_mark)         if rec else None
            info = {'student_id': e.student_id, 'full_name': e.student.full_name, 'student_number': e.student.student_number}
            if rec is None or att in (None, 'not_entered') and mark is None:
                not_entered.append(info)
            elif att == 'absent':
                absent_list.append(info)
            else:
                entered.append(e.student_id)

        return Response({
            'total_students':  enrolments.count(),
            'entered':         len(entered),
            'absent':          len(absent_list),
            'not_entered':     len(not_entered),
            'can_submit':      len(not_entered) == 0,
            'not_entered_list': not_entered,
            'absent_list':     absent_list,
        })

    # ── submit-cat ───────────────────────────────────────────────
    @action(detail=False, methods=['post'], url_path='submit-cat')
    def submit_cat(self, request):
        from django.utils import timezone as tz

        assignment_id = request.data.get('assignment_id')
        if not assignment_id:
            return Response({'detail': 'assignment_id is required.'}, status=400)

        assignment, err = self._get_assignment(request, assignment_id)
        if err:
            return err

        updated = SubjectMarkRecord.objects.filter(
            subject_assignment_id=assignment_id,
            cat_mark__isnull=False,
        ).exclude(cat_attendance='absent').update(
            status=SubjectMarkRecord.STATUS_CAT_SUBMITTED,
            cat_submitted_at=tz.now(),
        )
        # Also submit absent records
        SubjectMarkRecord.objects.filter(
            subject_assignment_id=assignment_id,
            cat_attendance='absent',
        ).update(status=SubjectMarkRecord.STATUS_CAT_SUBMITTED, cat_submitted_at=tz.now())

        class_teacher = TeacherClass.objects.filter(
            class_def=assignment.class_def, is_class_teacher=True
        ).select_related('teacher__user').first()
        name = class_teacher.teacher.user.full_name if class_teacher else 'class teacher'
        return Response({'detail': f'CAT marks submitted to {name}.', 'submitted': updated})

    # ── submit-exam ──────────────────────────────────────────────
    @action(detail=False, methods=['post'], url_path='submit-exam')
    def submit_exam(self, request):
        from django.utils import timezone as tz

        assignment_id = request.data.get('assignment_id')
        if not assignment_id:
            return Response({'detail': 'assignment_id is required.'}, status=400)

        assignment, err = self._get_assignment(request, assignment_id)
        if err:
            return err

        updated = SubjectMarkRecord.objects.filter(
            subject_assignment_id=assignment_id,
            status=SubjectMarkRecord.STATUS_EXAM_DRAFT,
        ).update(
            status=SubjectMarkRecord.STATUS_EXAM_SUBMITTED,
            exam_submitted_at=tz.now(),
        )
        self._recalc_positions(assignment_id)
        return Response({'detail': f'Exam marks submitted. {updated} records locked.'})

    # ── reject ───────────────────────────────────────────────────
    @action(detail=False, methods=['post'], url_path='reject')
    def reject_marks(self, request):
        assignment_id = request.data.get('assignment_id')
        mark_type     = request.data.get('mark_type', 'exam')
        reason        = request.data.get('reason', '')
        if not assignment_id:
            return Response({'detail': 'assignment_id is required.'}, status=400)

        qs = SubjectMarkRecord.objects.filter(subject_assignment_id=assignment_id)
        if mark_type == 'cat':
            qs = qs.filter(status=SubjectMarkRecord.STATUS_CAT_SUBMITTED)
        else:
            qs = qs.filter(status__in=[
                SubjectMarkRecord.STATUS_EXAM_SUBMITTED,
                SubjectMarkRecord.STATUS_APPROVED,
            ])
        updated = qs.update(
            status=SubjectMarkRecord.STATUS_REJECTED,
            rejection_reason=reason,
            rejected_by=request.user,
        )
        return Response({'detail': f'{updated} records rejected. Teacher can now edit.', 'rejected': updated})

    # ── approve ──────────────────────────────────────────────────
    @action(detail=False, methods=['post'], url_path='approve')
    def approve_marks(self, request):
        from django.utils import timezone as tz
        from django.db.models import Q
        assignment_id = request.data.get('assignment_id')
        if not assignment_id:
            return Response({'detail': 'assignment_id is required.'}, status=400)

        # Approve ALL records that have any marks entered (any status except already approved/published).
        # This covers cat_draft, exam_draft, cat_submitted, exam_submitted — all are approvable.
        updated = SubjectMarkRecord.objects.filter(
            subject_assignment_id=assignment_id,
        ).exclude(
            status__in=[SubjectMarkRecord.STATUS_APPROVED, SubjectMarkRecord.STATUS_PUBLISHED]
        ).filter(
            # Must have at least CAT or Exam mark (or be absent)
            Q(cat_mark__isnull=False) | Q(cat_attendance='absent') |
            Q(exam_mark__isnull=False) | Q(exam_attendance='absent')
        ).update(
            status=SubjectMarkRecord.STATUS_APPROVED,
            approved_by=request.user,
            approved_at=tz.now(),
        )
        self._recalc_positions(assignment_id)
        return Response({'detail': f'{updated} records approved.', 'approved': updated})

    # ── dos-publish ──────────────────────────────────────────────
    @action(detail=False, methods=['post'], url_path='dos-publish')
    def dos_publish(self, request):
        assignment_id = request.data.get('assignment_id')
        if not assignment_id:
            return Response({'detail': 'assignment_id is required.'}, status=400)
        if request.user.role not in ('system_admin', 'school_admin', 'dos'):
            return Response({'detail': 'Only DOS or Admin can publish.'}, status=403)
        # Publish all approved records; unentered draft records are left as-is.
        updated = SubjectMarkRecord.objects.filter(
            subject_assignment_id=assignment_id,
            status=SubjectMarkRecord.STATUS_APPROVED,
        ).update(status=SubjectMarkRecord.STATUS_PUBLISHED)
        return Response({'detail': f'{updated} records published.', 'published': updated})

    # ── dos-unpublish ─────────────────────────────────────────────
    @action(detail=False, methods=['post'], url_path='dos-unpublish')
    def dos_unpublish(self, request):
        """Admin unpublishes a subject — returns records to approved so teacher can edit."""
        assignment_id = request.data.get('assignment_id')
        if not assignment_id:
            return Response({'detail': 'assignment_id is required.'}, status=400)
        if request.user.role not in ('system_admin', 'school_admin', 'dos'):
            return Response({'detail': 'Only DOS or Admin can unpublish.'}, status=403)
        updated = SubjectMarkRecord.objects.filter(
            subject_assignment_id=assignment_id,
            status=SubjectMarkRecord.STATUS_PUBLISHED,
        ).update(status=SubjectMarkRecord.STATUS_APPROVED)
        return Response({'detail': f'{updated} records unpublished. Teachers can now edit.', 'unpublished': updated})

    # ── class-summary ────────────────────────────────────────────
    @action(detail=False, methods=['get'], url_path='class-summary')
    def class_summary(self, request):
        """
        Returns all subjects for a class with all their mark records.
        Shows any subject that has at least one record (any status).
        """
        class_id = request.query_params.get('class_id')
        if not class_id:
            return Response({'detail': 'class_id is required.'}, status=400)

        assignments = SubjectAssignment.objects.filter(
            class_def_id=class_id
        ).select_related('subject', 'teacher__user')

        result = []
        for assignment in assignments:
            subject_max = assignment.cat_max

            # Include subjects with any records (even drafts for class teacher view)
            records = SubjectMarkRecord.objects.filter(
                subject_assignment=assignment
            ).select_related('student').order_by('-total_on_100')

            submitted_statuses = (
                SubjectMarkRecord.STATUS_EXAM_SUBMITTED,
                SubjectMarkRecord.STATUS_APPROVED,
                SubjectMarkRecord.STATUS_PUBLISHED,
            )
            # Subject counts as "submitted" if it has ANY marks entered (any status)
            from django.db.models import Q
            has_submissions = records.filter(
                Q(cat_mark__isnull=False) | Q(cat_attendance='absent') |
                Q(exam_mark__isnull=False) | Q(exam_attendance='absent')
            ).exists()

            result.append({
                'assignment_id':  assignment.id,
                'subject_name':   assignment.subject.name,
                'subject_code':   assignment.subject.code,
                'teacher_name':   assignment.teacher.user.full_name,
                'cat_max':        subject_max,
                'exam_max':       subject_max,
                'subject_max':    subject_max,
                'records': [
                    {
                        'record_id':        r.id,
                        'student_id':       r.student.id,
                        'student_number':   r.student.student_number,
                        'student_name':     r.student.full_name,
                        'cat_mark':         float(r.cat_mark)     if r.cat_mark     is not None else None,
                        'cat_attendance':   r.cat_attendance,
                        'exam_mark':        float(r.exam_mark)    if r.exam_mark    is not None else None,
                        'exam_attendance':  r.exam_attendance,
                        'total_mark':       float(r.total_mark)   if r.total_mark   is not None else None,
                        'total_on_100':     float(r.total_on_100) if r.total_on_100 is not None else None,
                        'position':         r.position,
                        'status':           r.status,
                        'rejection_reason': r.rejection_reason,
                    }
                    for r in records
                ],
                'all_exam_submitted': has_submissions,
            })

        return Response(result)

    # ── class-teacher-submit ─────────────────────────────────────
    @action(detail=False, methods=['post'], url_path='class-teacher-submit')
    def class_teacher_submit(self, request):
        from django.utils import timezone as tz
        class_id = request.data.get('class_id')
        if not class_id:
            return Response({'detail': 'class_id is required.'}, status=400)

        assignments = SubjectAssignment.objects.filter(class_def_id=class_id)
        if not assignments.exists():
            return Response({'detail': 'No subjects assigned to this class.'}, status=400)

        not_submitted = []
        for a in assignments:
            # Subject counts as submitted if it has any records with actual marks
            from django.db.models import Q
            has_marks = SubjectMarkRecord.objects.filter(
                subject_assignment=a,
            ).filter(
                Q(cat_mark__isnull=False) | Q(cat_attendance='absent') |
                Q(exam_mark__isnull=False) | Q(exam_attendance='absent')
            ).exists()
            if not has_marks:
                not_submitted.append(a.subject.name)

        if not_submitted:
            return Response({
                'detail': f'Cannot submit — no marks entered for: {", ".join(not_submitted)}',
                'pending_subjects': not_submitted,
            }, status=400)

        from django.db.models import Q
        updated = SubjectMarkRecord.objects.filter(
            subject_assignment__class_def_id=class_id,
        ).exclude(
            status__in=['approved', 'published']
        ).filter(
            Q(cat_mark__isnull=False) | Q(cat_attendance='absent') |
            Q(exam_mark__isnull=False) | Q(exam_attendance='absent')
        ).update(status='approved', approved_by=request.user, approved_at=tz.now())

        for a in assignments:
            self._recalc_positions(a.id)

        return Response({
            'detail': f'All subjects submitted to admin. {updated} records updated.',
            'approved': updated,
        })

    # ── _recalc_positions ────────────────────────────────────────
    def _recalc_positions(self, assignment_id):
        records = list(
            SubjectMarkRecord.objects.filter(
                subject_assignment_id=assignment_id,
                total_on_100__isnull=False,
            ).order_by('-total_on_100')
        )
        position = 1
        for i, rec in enumerate(records):
            if i > 0 and rec.total_on_100 < records[i-1].total_on_100:
                position = i + 1
            rec.position = position
        SubjectMarkRecord.objects.bulk_update(records, ['position'])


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
    pagination_class   = None   # return all — frontend paginates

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
                'cat_max':       a.cat_max,
                'exam_max':      a.exam_max,
                'class_id':      a.class_def.id,
                'class_label':   str(a.class_def),
                'year_label':    a.class_def.academic_year.label,
                'assessment_id': assessment.id if assessment else None,
                'assessment_status': assessment.status if assessment else None,
            })
        return Response(result)

    @action(detail=False, methods=['get'], url_path='class-totals')
    def class_totals(self, request):
        """
        Compute total marks for each student in a class.
        Totals use the raw per-subject averages (same rule as the report card
        'Average Marks' column); ranking uses the normalised /100 scores so it
        stays fair across subjects with different max marks.
        Missing subjects count as 0.
        """
        class_id = request.query_params.get('class_id')
        if not class_id:
            return Response({'detail': 'class_id is required.'}, status=400)

        # All assignments for this class — same list for every student
        assignments = list(
            SubjectAssignment.objects.filter(class_def_id=class_id)
            .select_related('subject')
            .order_by('subject__name')
        )
        total_subjects = len(assignments)
        # Max attainable per subject for the raw average: mean of component maxes
        avg_max_by_assignment = {
            a.id: round((float(a.cat_max or 0) + float(a.exam_max or 0)) / 2, 2)
            for a in assignments
        }
        # Matches the raw averages being summed (NOT normalised /100 scores)
        class_max = round(sum(avg_max_by_assignment.values()), 2)

        # All enrolments
        enrolments = Enrolment.objects.filter(
            class_def_id=class_id, status='active'
        ).select_related('student')

        submitted_statuses = [
            'cat_submitted', 'exam_draft', 'exam_submitted', 'approved', 'published'
        ]

        results = []
        for enrolment in enrolments:
            student = enrolment.student

            # All submitted records for this student in this class
            records_qs = SubjectMarkRecord.objects.filter(
                student=student,
                subject_assignment__class_def_id=class_id,
                status__in=submitted_statuses,
            ).select_related('subject_assignment__subject')

            record_by_assignment = {r.subject_assignment_id: r for r in records_qs}

            # Build full breakdown for EVERY subject — missing = 0
            subject_breakdown = []
            grand_total   = 0.0
            rank_total    = 0.0   # normalised /100 sum — used for ranking only
            subjects_done = 0

            for a in assignments:
                rec = record_by_assignment.get(a.id)
                if rec:
                    raw_avg = _raw_component_average(rec)
                    score   = float(rec.total_on_100) if rec.total_on_100 is not None else 0.0
                    grand_total  += (raw_avg or 0.0)
                    rank_total   += score
                    subjects_done += 1
                    subject_breakdown.append({
                        'subject_name':    a.subject.name,
                        'subject_code':    a.subject.code,
                        'cat_mark':        float(rec.cat_mark)   if rec.cat_mark   is not None else None,
                        'cat_max':         rec.cat_max,
                        'cat_attendance':  rec.cat_attendance,
                        'exam_mark':       float(rec.exam_mark)  if rec.exam_mark  is not None else None,
                        'exam_max':        rec.exam_max,
                        'exam_attendance': rec.exam_attendance,
                        'total_mark':      float(rec.total_mark) if rec.total_mark is not None else None,
                        'average':         raw_avg,
                        'total_on_100':    score,
                        'has_record':      True,
                    })
                else:
                    # No marks yet — counts as 0 in the class formula
                    subject_breakdown.append({
                        'subject_name':    a.subject.name,
                        'subject_code':    a.subject.code,
                        'cat_mark':        None,
                        'cat_max':         a.cat_max,
                        'cat_attendance':  'not_entered',
                        'exam_mark':       None,
                        'exam_max':        a.exam_max,
                        'exam_attendance': 'not_entered',
                        'total_mark':      None,
                        'average':         None,
                        'total_on_100':    0.0,
                        'has_record':      False,
                    })

            grand_total = round(grand_total, 2)

            # Percentage: same denominator for EVERY student in this class
            percentage = round(grand_total / class_max * 100, 2) if class_max > 0 else None

            # Guardian
            guardian = (
                student.guardians.select_related('guardian')
                .filter(is_primary_contact=True).first()
                or student.guardians.select_related('guardian').first()
            )

            results.append({
                'student_id':        student.id,
                'student_number':    student.student_number,
                'full_name':         student.full_name,
                'gender':            student.gender,
                'grand_total':       grand_total,
                'normalized_total':  round(rank_total, 2),
                'class_max':         class_max,
                'percentage':        percentage,
                'subjects_done':     subjects_done,
                'total_subjects':    total_subjects,
                'is_complete':       subjects_done >= total_subjects and total_subjects > 0,
                'has_guardian':      guardian is not None,
                'guardian_phone':    guardian.guardian.phone if guardian else None,
                'subject_breakdown': subject_breakdown,
                'position':          None,
            })

        # Sort and assign positions using percentage — this matches what is
        # displayed on screen and ensures the visible order is always consistent
        # with the rank number. Standard competition ranking: ties share a
        # position; the next distinct score jumps to the actual 1-based rank.
        results.sort(key=lambda x: x['percentage'] or 0, reverse=True)
        for i, r in enumerate(results):
            if i == 0:
                r['position'] = 1
            elif r['percentage'] == results[i - 1]['percentage']:
                r['position'] = results[i - 1]['position']   # tie — same position
            else:
                r['position'] = i + 1   # jump to actual 1-based rank

        return Response({
            'class_id':       int(class_id),
            'total_students': len(results),
            'class_max':      class_max,
            'students':       results,
        })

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

        return Response({'detail': 'Marks approved and published. The administrator can now send SMS to parents.'})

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
        # ── Admin/DOS only ──────────────────────────────────────
        if request.user.role not in ('system_admin', 'school_admin', 'dos'):
            return Response(
                {'detail': 'Only administrators can send SMS notifications to parents.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        from apps.sms.services import send_sms_to_students, send_sms_batch, send_class_total_sms

        assessment_id = request.data.get('assessment_id')
        student_ids   = request.data.get('student_ids', [])
        force         = request.data.get('force', False)
        use_totals    = request.data.get('use_totals', False)
        class_id      = request.data.get('class_id')

        # ── New flow: class-based totals with report card link ──
        if use_totals and class_id:
            if not student_ids:
                return Response({'detail': 'Select at least one student.'}, status=400)
            try:
                result = send_class_total_sms(class_id, student_ids, sent_by=request.user, force=force)
            except Exception as e:
                return Response({'detail': f'SMS failed: {str(e)}'}, status=400)

            if 'error' in result and result['error']:
                return Response({'detail': result['error']}, status=400)

            sent    = result.get('sent', 0)
            failed  = result.get('failed', 0)
            skipped = result.get('skipped', 0)
            if sent > 0 and failed == 0:
                detail = f"SMS sent successfully to {sent} parent(s)."
            elif sent > 0:
                detail = f"{sent} sent, {failed} failed, {skipped} skipped."
            elif failed > 0:
                detail = f"SMS failed for all {failed} student(s). Check SMS settings or provider status."
            elif skipped > 0 and sent == 0 and failed == 0:
                detail = f"All {skipped} already sent — use Force Resend to send again."
            else:
                detail = "No SMS was sent."
            return Response({
                'detail':    detail,
                'sent':      sent,
                'failed':    failed,
                'skipped':   skipped,
                'batch_ref': result.get('batch_ref', ''),
            })

        # ── Legacy flow: assessment-based ──
        if not assessment_id:
            return Response({'detail': 'assessment_id or (use_totals + class_id) is required.'}, status=400)

        if not student_ids:
            result = send_sms_batch(assessment_id, sent_by=request.user)
        else:
            result = send_sms_to_students(assessment_id, student_ids, sent_by=request.user, force=force)

        if 'error' in result and result['error']:
            return Response({'detail': result['error']}, status=400)

        detail = f"SMS sent: {result['sent']} sent, {result['failed']} failed, {result['skipped']} skipped."
        if result['skipped'] > 0 and result['sent'] == 0:
            detail += " All were skipped — they may have been sent already. Use force resend to send again."

        return Response({
            'detail':    detail,
            'sent':      result['sent'],
            'failed':    result['failed'],
            'skipped':   result['skipped'],
            'batch_ref': result.get('batch_ref', ''),
        })



# ── Term ──────────────────────────────────────────────────────
class TermViewSet(viewsets.ModelViewSet):
    """
    Manage terms (1st, 2nd, 3rd) for each academic year.
    Admin opens/closes terms. Only one term should be open at a time.
    """
    permission_classes = [IsTeacherOrAbove]
    pagination_class   = None   # return all — frontend paginates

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
    pagination_class   = None   # return all — frontend paginates

    @action(detail=False, methods=['get'], url_path='student')
    def student_report(self, request):
        student_id  = request.query_params.get('student_id')
        class_id    = request.query_params.get('class_id')
        # term_number: 1, 2, or 3 — which term's report to generate
        # If not provided, defaults to the highest open/closed term that has marks
        term_number = request.query_params.get('term_number')
        if term_number:
            term_number = int(term_number)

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

        # All terms for this year (1, 2, 3)
        all_terms = list(Term.objects.filter(
            academic_year=class_def.academic_year
        ).order_by('number'))

        # Determine which terms to show on the report:
        # Always show all 3 terms. Fill data for terms that have marks, leave others blank.
        terms_to_show = all_terms
        report_term   = 3    # always show Annual column (blank if no data)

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

        # Build subject rows — only for terms_to_show
        subject_rows = []
        for a in assignments:
            term_data = {}
            for t in terms_to_show:
                rec = record_index.get((a.id, t.number))
                if rec and rec.status in submitted_statuses:
                    term_data[t.number] = {
                        'formative':    float(rec.cat_mark)        if rec.cat_mark        is not None else None,
                        'integrated':   float(rec.integrated_mark) if rec.integrated_mark is not None else None,
                        'comprehensive':float(rec.exam_mark)       if rec.exam_mark       is not None else None,
                        'cat_max':      rec.cat_max,
                        'exam_max':     rec.exam_max,
                        'integrated_max': rec.integrated_max,
                        # Raw average of entered marks — displayed in the report card
                        # 'Average Marks' column (e.g. (44 + 44) / 2 = 44).
                        'average':      _raw_component_average(rec),
                        # Normalised /100 score — kept for ranking only, not display.
                        'average_on_100': float(rec.total_on_100) if rec.total_on_100 is not None else None,
                        'status':       rec.status,
                    }
                else:
                    term_data[t.number] = None

            # Max attainable for this subject's Average column (mean of component maxes)
            rec_for_max = next(
                (record_index[(a.id, t.number)] for t in terms_to_show
                 if (a.id, t.number) in record_index),
                None,
            )
            subject_avg_max = _average_max(rec=rec_for_max, assignment=a)

            # Annual average only if ALL 3 terms have data for this subject
            term_avgs_all = [
                term_data[t.number]['average']
                for t in terms_to_show
                if term_data.get(t.number) and term_data[t.number]['average'] is not None
            ]
            # Only compute annual if we have data for all 3 terms
            annual_avg = round(sum(term_avgs_all) / len(term_avgs_all), 2) if len(term_avgs_all) == len(terms_to_show) and len(terms_to_show) == 3 else None
            # Annual % = annual raw average against the subject's average max
            annual_pct = round(annual_avg / subject_avg_max * 100, 2) if (annual_avg is not None and subject_avg_max) else None

            subject_rows.append({
                'assignment_id': a.id,
                'subject_name':  a.subject.name,
                'subject_code':  a.subject.code,
                'subject_max':   subject_avg_max,
                'teacher_name':  a.teacher.user.full_name,
                'terms':         term_data,
                'annual_avg':    annual_avg,
                'annual_pct':    annual_pct,
                'decision':      _get_decision(annual_pct),
            })

        # Per-term totals — only for terms_to_show
        total_subjects = len(assignments)
        # Real sum of per-subject average maxes — matches the raw averages being summed
        class_max_per_term = round(sum(r['subject_max'] or 0 for r in subject_rows), 2)

        submitted_statuses = [
            'cat_submitted', 'exam_draft', 'exam_submitted', 'approved', 'published'
        ]

        term_totals = {}
        for t in terms_to_show:
            avgs = [
                row['terms'][t.number]['average']
                for row in subject_rows
                if row['terms'].get(t.number) and row['terms'][t.number]['average'] is not None
            ]
            has_data = len(avgs) > 0
            total_pts = sum(avgs) if has_data else None
            pct = round(total_pts / class_max_per_term * 100, 2) if (has_data and class_max_per_term > 0) else None
            term_totals[t.number] = {
                'total_points': round(total_pts, 2) if total_pts is not None else None,
                'class_max':    class_max_per_term,
                'percentage':   pct,
                'position':     None,
            }

        # Annual totals — only if all subjects have data in all 3 terms
        all_annual_avgs = [row['annual_avg'] for row in subject_rows if row['annual_avg'] is not None]
        all_3_terms_complete = len(all_annual_avgs) == len(assignments) and len(assignments) > 0
        annual_total_pts = round(sum(all_annual_avgs), 2) if all_3_terms_complete else 0
        annual_percentage_overall = round(annual_total_pts / class_max_per_term * 100, 2) if (class_max_per_term > 0 and all_3_terms_complete) else None

        # Per-term + annual positions — ranking still uses normalised /100 scores
        term_positions, student_position, total_students_in_class = _compute_positions(
            class_def, assignments, terms_to_show, submitted_statuses, student,
            annual_complete=all_3_terms_complete,
        )
        for t_number, pos in term_positions.items():
            term_totals[t_number]['position'] = pos

        # Guardian
        guardian_link = student.guardians.select_related('guardian').filter(
            is_primary_contact=True
        ).first() or student.guardians.select_related('guardian').first()

        return Response({
            'student': {
                'id':              student.id,
                'full_name':       student.full_name,
                'student_number':  student.student_number,
                'gender':          student.gender,
                'guardian_phone':  guardian_link.guardian.phone if guardian_link else None,
            },
            'class': {
                'id':              class_def.id,
                'label':           class_def.label,
                'programme_name':  class_def.programme.name,
                'programme_code':  class_def.programme.code,
                'level_code':      class_def.level.code,
                'year_label':      class_def.academic_year.label,
                'class_teacher':   class_teacher_name,
                'total_students':  total_students_in_class,
            },
            'terms': [
                {'number': t.number, 'label': t.label, 'status': t.status}
                for t in terms_to_show
            ],
            'report_term':         report_term,
            'show_annual':         True,   # always show Annual column; data blank until all 3 terms done
            'subjects':            subject_rows,
            'term_totals':         term_totals,
            'annual_total_points': round(annual_total_pts, 2),
            'annual_class_max':    class_max_per_term,
            'annual_percentage':   annual_percentage_overall,
            'total_subjects':      total_subjects,
            'position':            student_position,
            'total_students':      total_students_in_class,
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


def _raw_component_average(rec):
    """
    Raw average of the entered component marks (Formative / Integrated / Comprehensive).
    This is what the report card 'Average Marks' column shows — NOT the normalised
    total_on_100 (which is only used for ranking / percentages).
    Absent attendance counts as 0 for that component, same as compute_total().
    """
    comps = []
    if rec.cat_attendance == 'absent':
        comps.append(0.0)
    elif rec.cat_mark is not None:
        comps.append(float(rec.cat_mark))
    if rec.integrated_mark is not None and rec.integrated_max:
        comps.append(float(rec.integrated_mark))
    if rec.exam_attendance == 'absent':
        comps.append(0.0)
    elif rec.exam_mark is not None:
        comps.append(float(rec.exam_mark))
    return round(sum(comps) / len(comps), 2) if comps else None


def _average_max(rec=None, assignment=None):
    """
    Maximum attainable value of the raw component average for one subject:
    mean of the component max marks (e.g. CAT 40 + Exam 60 → average max 50).
    Uses the record's maxes when a record exists, else the assignment's.
    """
    if rec is not None:
        parts = [float(rec.cat_max or 0), float(rec.exam_max or 0)]
        if rec.integrated_mark is not None and rec.integrated_max:
            parts.append(float(rec.integrated_max))
        return round(sum(parts) / len(parts), 2) if parts else None
    if assignment is not None:
        return round((float(assignment.cat_max or 0) + float(assignment.exam_max or 0)) / 2, 2)
    return None


def _compute_positions(class_def, assignments, terms, submitted_statuses, student, annual_complete):
    """
    Class positions per term + annual position.
    Ranking uses the normalised total_on_100 scores (fair across subjects with
    different max marks). Returns (term_positions, annual_position, total_students).
    """
    from .models import SubjectMarkRecord, Enrolment
    enrolments = Enrolment.objects.filter(
        class_def=class_def, status='active'
    ).select_related('student')
    total_students = enrolments.count()

    def _rank(scores):
        scores.sort(key=lambda x: x[1], reverse=True)
        found = None
        for i, (sid, sc) in enumerate(scores):
            if i == 0:
                pos = 1
            elif sc == scores[i - 1][1]:
                pos = scores[i - 1][2]   # tie — carry previous position
            else:
                pos = i + 1              # jumped rank after tie group
            scores[i] = (sid, sc, pos)   # attach position to tuple
            if sid == student.id:
                found = pos
        return found

    term_positions = {}
    for t in terms:
        has_data = SubjectMarkRecord.objects.filter(
            subject_assignment__class_def=class_def,
            term__number=t.number,
            status__in=submitted_statuses,
        ).exists()
        if not has_data:
            continue
        scores = []
        for e in enrolments:
            recs = SubjectMarkRecord.objects.filter(
                student=e.student,
                subject_assignment__class_def=class_def,
                term__number=t.number,
                status__in=submitted_statuses,
            )
            rm = {r.subject_assignment_id: r for r in recs}
            pts = sum(
                float(rm[a.id].total_on_100) if a.id in rm and rm[a.id].total_on_100 else 0
                for a in assignments
            )
            scores.append((e.student_id, round(pts, 2)))
        pos = _rank(scores)
        if pos:
            term_positions[t.number] = pos

    annual_position = None
    if annual_complete:
        scores = []
        for e in enrolments:
            recs = SubjectMarkRecord.objects.filter(
                student=e.student,
                subject_assignment__class_def=class_def,
                status__in=submitted_statuses,
            )
            rm = {}
            for r in recs:
                tn = r.term.number if r.term else 1
                rm.setdefault(r.subject_assignment_id, {})[tn] = r
            pts = 0.0
            for a in assignments:
                vals = [
                    float(r.total_on_100)
                    for r in rm.get(a.id, {}).values()
                    if r.total_on_100 is not None
                ]
                if vals:
                    pts += sum(vals) / len(vals)
            scores.append((e.student_id, round(pts, 2)))
        annual_position = _rank(scores)

    return term_positions, annual_position, total_students


# Public report card by token (no auth required)
@api_view(['GET'])
@drf_permission_classes([AllowAny])
def public_report_by_token(request, token):
    """Parent opens SMS link to see student report without login."""
    from .models import ReportToken, SubjectAssignment, SubjectMarkRecord, Term, Enrolment, TeacherClass
    try:
        rt = ReportToken.objects.select_related(
            'student', 'class_def__academic_year',
            'class_def__programme', 'class_def__level'
        ).get(token=token)
    except ReportToken.DoesNotExist:
        return Response({'detail': 'Report link not found.'}, status=404)

    student   = rt.student
    class_def = rt.class_def

    ct = TeacherClass.objects.filter(class_def=class_def, is_class_teacher=True).select_related('teacher__user').first()
    class_teacher_name = ct.teacher.user.full_name if ct else ''

    all_terms   = list(Term.objects.filter(academic_year=class_def.academic_year).order_by('number'))
    assignments = list(SubjectAssignment.objects.filter(class_def=class_def).select_related('subject','teacher__user').order_by('subject__name'))
    all_records = SubjectMarkRecord.objects.filter(
        student=student, subject_assignment__class_def=class_def
    ).select_related('term', 'subject_assignment__subject')

    record_index = {}
    for r in all_records:
        tn = r.term.number if r.term else 1
        record_index[(r.subject_assignment_id, tn)] = r

    submitted = ['cat_submitted','exam_draft','exam_submitted','approved','published']
    subject_rows = []
    for a in assignments:
        td = {}
        for t in all_terms:
            rec = record_index.get((a.id, t.number))
            if rec and rec.status in submitted:
                td[t.number] = {
                    'formative':     float(rec.cat_mark)        if rec.cat_mark        is not None else None,
                    'integrated':    float(rec.integrated_mark) if rec.integrated_mark is not None else None,
                    'comprehensive': float(rec.exam_mark)      if rec.exam_mark       is not None else None,
                    # Raw average of entered marks — same as the staff report card
                    'average':       _raw_component_average(rec),
                    'average_on_100': float(rec.total_on_100)  if rec.total_on_100    is not None else None,
                    'cat_max':       rec.cat_max,
                    'exam_max':      rec.exam_max,
                }
            else:
                td[t.number] = None
        rec_for_max = next((record_index[(a.id, t.number)] for t in all_terms
                            if (a.id, t.number) in record_index), None)
        subject_avg_max = _average_max(rec=rec_for_max, assignment=a)
        avgs = [td[t.number]['average'] for t in all_terms if td.get(t.number) and td[t.number]['average'] is not None]
        annual = round(sum(avgs)/len(avgs), 2) if len(avgs) == 3 else None
        annual_pct = round(annual / subject_avg_max * 100, 2) if (annual is not None and subject_avg_max) else None
        subject_rows.append({
            'subject_name': a.subject.name, 'subject_code': a.subject.code,
            'subject_max':  subject_avg_max, 'terms': td,
            'annual_avg':   annual, 'annual_pct': annual_pct,
            'decision':     _get_decision(annual_pct),
        })

    # Real sum of per-subject average maxes — matches the raw averages being summed
    class_max = round(sum(r['subject_max'] or 0 for r in subject_rows), 2)
    term_totals = {}
    for t in all_terms:
        avgs2 = [row['terms'][t.number]['average'] for row in subject_rows if row['terms'].get(t.number) and row['terms'][t.number]['average'] is not None]
        pts = round(sum(avgs2), 2) if avgs2 else None
        pct = round(pts / class_max * 100, 2) if pts is not None and class_max > 0 else None
        term_totals[t.number] = {'total_points': pts, 'class_max': class_max, 'percentage': pct, 'position': None}

    # Annual totals + positions — same rules as the staff report card
    all_annual = [r['annual_avg'] for r in subject_rows if r['annual_avg'] is not None]
    annual_complete = len(all_annual) == len(assignments) and len(assignments) > 0
    annual_pts = round(sum(all_annual), 2) if annual_complete else 0
    annual_pct_overall = round(annual_pts / class_max * 100, 2) if (annual_complete and class_max > 0) else None
    term_positions, annual_position, total_students = _compute_positions(
        class_def, assignments, all_terms, submitted, student, annual_complete=annual_complete,
    )
    for t_number, pos in term_positions.items():
        term_totals[t_number]['position'] = pos

    return Response({
        'student': {
            'id': student.id, 'full_name': student.full_name,
            'student_number': student.student_number, 'gender': student.gender,
        },
        'class': {
            'label': class_def.label, 'programme_name': class_def.programme.name,
            'programme_code': class_def.programme.code, 'level_code': class_def.level.code,
            'year_label': class_def.academic_year.label, 'class_teacher': class_teacher_name,
            'total_students': total_students,
        },
        'terms':   [{'number': t.number, 'label': t.label, 'status': t.status} for t in all_terms],
        'subjects': subject_rows,
        'term_totals': term_totals,
        'annual_total_points': annual_pts,
        'annual_class_max': class_max,
        'annual_percentage': annual_pct_overall,
        'position': annual_position,
        'total_students': total_students,
        'show_annual': True,
        'report_term': 3,
        'is_public': True,
    })
