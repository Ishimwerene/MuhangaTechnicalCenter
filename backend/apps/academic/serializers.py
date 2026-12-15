from rest_framework import serializers
from django.utils import timezone
from .models import (
    AcademicYear, Programme, Level, ProgrammeLevel,
    ClassDefinition, ClassCopyLog,
    TeacherProfile, TeacherClass,
    Student, ParentGuardian, StudentGuardian,
    Enrolment, PromotionLog, PromotionLogEntry,
    Assessment, Mark,
    Subject, SubjectAssignment, SubjectMarkRecord, Term,
)


# ── Term ──────────────────────────────────────────────────────
class TermSerializer(serializers.ModelSerializer):
    year_label    = serializers.CharField(source='academic_year.label', read_only=True)
    opened_by_name = serializers.CharField(source='opened_by.full_name', read_only=True)
    closed_by_name = serializers.CharField(source='closed_by.full_name', read_only=True)
    label         = serializers.CharField(read_only=True)

    class Meta:
        model  = Term
        fields = [
            'id', 'academic_year', 'year_label', 'number', 'label',
            'status', 'start_date', 'end_date',
            'opened_by_name', 'closed_by_name', 'created_at',
        ]
        read_only_fields = ['created_at']


# ── Subject ───────────────────────────────────────────────────
class SubjectSerializer(serializers.ModelSerializer):
    programmes      = serializers.PrimaryKeyRelatedField(
        many=True, queryset=Programme.objects.all(), required=False
    )
    programme_names = serializers.SerializerMethodField()

    class Meta:
        model  = Subject
        fields = ['id', 'name', 'code', 'description', 'is_active',
                  'max_marks', 'mark_mode',
                  'programmes', 'programme_names', 'created_at']
        read_only_fields = ['created_at']

    def get_programme_names(self, obj):
        return [{'id': p.id, 'code': p.code, 'name': p.name}
                for p in obj.programmes.all()]

    def create(self, validated_data):
        programmes = validated_data.pop('programmes', [])
        subject    = Subject.objects.create(**validated_data)
        subject.programmes.set(programmes)
        return subject

    def update(self, instance, validated_data):
        programmes = validated_data.pop('programmes', None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        if programmes is not None:
            instance.programmes.set(programmes)
        return instance


class SubjectAssignmentSerializer(serializers.ModelSerializer):
    subject_name  = serializers.CharField(source='subject.name',              read_only=True)
    subject_code  = serializers.CharField(source='subject.code',              read_only=True)
    class_label   = serializers.CharField(source='class_def.label',           read_only=True)
    teacher_name  = serializers.CharField(source='teacher.user.full_name',    read_only=True)

    class Meta:
        model  = SubjectAssignment
        fields = [
            'id', 'subject', 'subject_name', 'subject_code',
            'class_def', 'class_label',
            'teacher', 'teacher_name',
            'cat_max', 'exam_max',
            'assigned_at',
        ]
        read_only_fields = ['assigned_at']


class SubjectMarkRecordSerializer(serializers.ModelSerializer):
    student_name     = serializers.CharField(source='student.full_name',         read_only=True)
    student_number   = serializers.CharField(source='student.student_number',    read_only=True)
    subject_name     = serializers.CharField(source='subject_assignment.subject.name', read_only=True)
    subject_code     = serializers.CharField(source='subject_assignment.subject.code', read_only=True)
    class_label      = serializers.CharField(source='subject_assignment.class_def.label', read_only=True)
    term_number      = serializers.IntegerField(source='term.number', read_only=True)
    entered_by_name  = serializers.SerializerMethodField()
    approved_by_name = serializers.SerializerMethodField()
    rejected_by_name = serializers.SerializerMethodField()

    def get_entered_by_name(self, obj):
        return obj.entered_by.full_name if obj.entered_by_id else None

    def get_approved_by_name(self, obj):
        return obj.approved_by.full_name if obj.approved_by_id else None

    def get_rejected_by_name(self, obj):
        return obj.rejected_by.full_name if obj.rejected_by_id else None

    class Meta:
        model  = SubjectMarkRecord
        fields = [
            'id', 'subject_assignment', 'student', 'student_name', 'student_number',
            'subject_name', 'subject_code', 'class_label',
            'term', 'term_number',
            'cat_mark', 'cat_max', 'cat_attendance', 'cat_submitted_at',
            'integrated_mark', 'integrated_max', 'integrated_attendance',
            'exam_mark', 'exam_max', 'exam_attendance', 'exam_submitted_at',
            'total_mark', 'total_on_100', 'position',
            'status', 'rejection_reason',
            'entered_by_name', 'approved_by_name', 'rejected_by_name', 'approved_at',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['total_mark', 'total_on_100', 'position', 'cat_submitted_at',
                            'exam_submitted_at', 'approved_at', 'created_at', 'updated_at']


# ── Academic Year ─────────────────────────────────────────────
class AcademicYearSerializer(serializers.ModelSerializer):
    created_by_name = serializers.CharField(source='created_by.full_name', read_only=True)
    closed_by_name  = serializers.CharField(source='closed_by.full_name',  read_only=True)
    class_count     = serializers.IntegerField(source='classes.count', read_only=True)

    class Meta:
        model  = AcademicYear
        fields = [
            'id', 'label', 'start_date', 'end_date', 'status',
            'close_date', 'closed_by_name', 'closing_remarks',
            'created_by_name', 'created_at', 'class_count',
        ]
        read_only_fields = ['status', 'close_date', 'closed_by_name', 'created_at', 'class_count']


class CloseAcademicYearSerializer(serializers.Serializer):
    confirm_label   = serializers.CharField()
    closing_remarks = serializers.CharField(required=False, allow_blank=True)

    def validate_confirm_label(self, value):
        year = self.context['year']
        if value != year.label:
            raise serializers.ValidationError(
                f'You must type the exact year label "{year.label}" to confirm closure.'
            )
        return value


# ── Programme & Level ─────────────────────────────────────────
class LevelSerializer(serializers.ModelSerializer):
    class Meta:
        model  = Level
        fields = ['id', 'code', 'sort_order']


class ProgrammeLevelSerializer(serializers.ModelSerializer):
    level_code = serializers.CharField(source='level.code', read_only=True)

    class Meta:
        model  = ProgrammeLevel
        fields = ['id', 'programme', 'level', 'level_code', 'is_final']


class ProgrammeSerializer(serializers.ModelSerializer):
    levels = ProgrammeLevelSerializer(many=True, read_only=True)

    class Meta:
        model  = Programme
        fields = ['id', 'code', 'name', 'is_active', 'levels']


# ── Class Definition ──────────────────────────────────────────
class ClassDefinitionSerializer(serializers.ModelSerializer):
    programme_code  = serializers.CharField(source='programme.code',       read_only=True)
    programme_name  = serializers.CharField(source='programme.name',       read_only=True)
    level_code      = serializers.CharField(source='level.code',           read_only=True)
    year_label      = serializers.CharField(source='academic_year.label',  read_only=True)
    student_count   = serializers.IntegerField(source='enrolments.count',  read_only=True)
    label           = serializers.CharField(read_only=True)

    class Meta:
        model  = ClassDefinition
        fields = [
            'id', 'academic_year', 'year_label',
            'programme', 'programme_code', 'programme_name',
            'level', 'level_code', 'stream',
            'label', 'is_active', 'student_count', 'created_at',
        ]
        read_only_fields = ['created_at']


# ── Copy classes request ──────────────────────────────────────
class CopyClassesSerializer(serializers.Serializer):
    source_year_id = serializers.IntegerField()

    def validate_source_year_id(self, value):
        try:
            AcademicYear.objects.get(pk=value)
        except AcademicYear.DoesNotExist:
            raise serializers.ValidationError('Source academic year not found.')
        return value


# ── Teacher ───────────────────────────────────────────────────
class TeacherProfileSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(source='user.full_name', read_only=True)
    email     = serializers.CharField(source='user.email',     read_only=True)
    username  = serializers.CharField(source='user.username',  read_only=True)

    class Meta:
        model  = TeacherProfile
        fields = ['id', 'user', 'full_name', 'username', 'email', 'employee_number', 'phone', 'specialisation', 'is_active']


class TeacherClassSerializer(serializers.ModelSerializer):
    teacher_name  = serializers.CharField(source='teacher.user.full_name', read_only=True)
    class_label   = serializers.CharField(source='class_def.label',        read_only=True)

    class Meta:
        model  = TeacherClass
        fields = ['id', 'teacher', 'teacher_name', 'class_def', 'class_label', 'is_class_teacher', 'assigned_at']
        read_only_fields = ['assigned_at']


# ── Student ───────────────────────────────────────────────────
class ParentGuardianSerializer(serializers.ModelSerializer):
    class Meta:
        model  = ParentGuardian
        fields = ['id', 'full_name', 'phone', 'phone_verified', 'email', 'relationship']


class StudentSerializer(serializers.ModelSerializer):
    guardians = serializers.SerializerMethodField()

    class Meta:
        model  = Student
        fields = ['id', 'student_number', 'full_name', 'gender', 'date_of_birth', 'status', 'guardians', 'created_at']

    def get_guardians(self, obj):
        links = obj.guardians.select_related('guardian').all()
        return [
            {
                'guardian_id': link.guardian.id,
                'full_name':   link.guardian.full_name,
                'phone':       link.guardian.phone,
                'relationship': link.guardian.relationship,
                'is_primary':  link.is_primary_contact,
            }
            for link in links
        ]


# ── Enrolment ─────────────────────────────────────────────────
class EnrolmentSerializer(serializers.ModelSerializer):
    student_name  = serializers.CharField(source='student.full_name',    read_only=True)
    student_no    = serializers.CharField(source='student.student_number', read_only=True)
    class_label   = serializers.CharField(source='class_def.label',      read_only=True)

    class Meta:
        model  = Enrolment
        fields = [
            'id', 'student', 'student_name', 'student_no',
            'class_def', 'class_label',
            'enrolment_date', 'status',
            'promoted_from', 'promotion_batch',
            'created_at',
        ]
        read_only_fields = ['created_at']


# ── Promotion ─────────────────────────────────────────────────
class PromotionEntryInputSerializer(serializers.Serializer):
    student_id           = serializers.IntegerField()
    source_enrolment_id  = serializers.IntegerField()
    destination_class_id = serializers.IntegerField()
    included             = serializers.BooleanField(default=True)
    exclusion_reason     = serializers.CharField(required=False, allow_blank=True)


class PromotionRequestSerializer(serializers.Serializer):
    source_year_id       = serializers.IntegerField()
    destination_year_id  = serializers.IntegerField()
    source_programme_id  = serializers.IntegerField()
    source_level_id      = serializers.IntegerField()
    destination_level_id = serializers.IntegerField()
    notes                = serializers.CharField(required=False, allow_blank=True)
    entries              = PromotionEntryInputSerializer(many=True)


class PromotionLogEntrySerializer(serializers.ModelSerializer):
    student_name   = serializers.CharField(source='student.full_name',    read_only=True)
    student_no     = serializers.CharField(source='student.student_number', read_only=True)
    dest_class     = serializers.CharField(source='destination_class.label', read_only=True)

    class Meta:
        model  = PromotionLogEntry
        fields = ['id', 'student', 'student_name', 'student_no', 'dest_class', 'included', 'exclusion_reason']


class PromotionLogSerializer(serializers.ModelSerializer):
    entries             = PromotionLogEntrySerializer(many=True, read_only=True)
    source_year_label   = serializers.CharField(source='source_year.label',       read_only=True)
    dest_year_label     = serializers.CharField(source='destination_year.label',  read_only=True)
    programme_code      = serializers.CharField(source='source_programme.code',   read_only=True)
    source_level_code   = serializers.CharField(source='source_level.code',       read_only=True)
    dest_level_code     = serializers.CharField(source='destination_level.code',  read_only=True)
    promoted_by_name    = serializers.CharField(source='promoted_by.full_name',   read_only=True)

    class Meta:
        model  = PromotionLog
        fields = [
            'id', 'source_year_label', 'dest_year_label',
            'programme_code', 'source_level_code', 'dest_level_code',
            'promoted_by_name', 'promoted_at', 'notes', 'entries',
        ]


# ── Assessment & Marks ────────────────────────────────────────
class AssessmentSerializer(serializers.ModelSerializer):
    class_label = serializers.CharField(source='class_def.label', read_only=True)

    class Meta:
        model  = Assessment
        fields = ['id', 'class_def', 'class_label', 'name', 'subject', 'assessment_date', 'max_mark', 'status', 'created_at']
        read_only_fields = ['created_at']


class MarkSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.full_name',      read_only=True)
    student_no   = serializers.CharField(source='student.student_number', read_only=True)

    class Meta:
        model  = Mark
        fields = [
            'id', 'assessment', 'student', 'student_name', 'student_no',
            'mark_value', 'position', 'approval_status',
            'entered_at', 'last_updated_at',
        ]
        read_only_fields = ['position', 'entered_at', 'last_updated_at']

    def validate_mark_value(self, value):
        if value is not None and not (0 <= value <= 100):
            raise serializers.ValidationError('Mark must be between 0 and 100.')
        return value
