from rest_framework.routers import DefaultRouter
from django.urls import path
from .views import (
    AcademicYearViewSet, ProgrammeViewSet, ProgrammeLevelViewSet, LevelViewSet,
    ClassDefinitionViewSet,
    TeacherProfileViewSet, TeacherClassViewSet,
    StudentViewSet, ParentGuardianViewSet, StudentGuardianViewSet, EnrolmentViewSet,
    PromotionViewSet,
    AssessmentViewSet, MarkViewSet,
    SubjectViewSet, SubjectAssignmentViewSet,
    SubjectMarkRecordViewSet,
    ClassResultsViewSet,
    TermViewSet, ReportCardViewSet,
    public_report_by_token,
)

router = DefaultRouter()
router.register('years',               AcademicYearViewSet,      basename='academic-year')
router.register('programmes',          ProgrammeViewSet,          basename='programme')
router.register('programme-levels',    ProgrammeLevelViewSet,     basename='programme-level')
router.register('levels',              LevelViewSet,              basename='level')
router.register('classes',             ClassDefinitionViewSet,    basename='class')
router.register('teachers',            TeacherProfileViewSet,     basename='teacher')
router.register('teacher-classes',     TeacherClassViewSet,       basename='teacher-class')
router.register('students',            StudentViewSet,            basename='student')
router.register('guardians',           ParentGuardianViewSet,     basename='guardian')
router.register('student-guardians',   StudentGuardianViewSet,    basename='student-guardian')
router.register('enrolments',          EnrolmentViewSet,          basename='enrolment')
router.register('promotions',          PromotionViewSet,          basename='promotion')
router.register('assessments',         AssessmentViewSet,         basename='assessment')
router.register('marks',               MarkViewSet,               basename='mark')
router.register('subjects',            SubjectViewSet,            basename='subject')
router.register('subject-assignments', SubjectAssignmentViewSet,  basename='subject-assignment')
router.register('subject-marks',       SubjectMarkRecordViewSet,  basename='subject-mark')
router.register('class-results',       ClassResultsViewSet,       basename='class-results')
router.register('terms',               TermViewSet,               basename='term')
router.register('report-card',         ReportCardViewSet,         basename='report-card')

urlpatterns = router.urls + [
    # Public — no auth — parent views report via SMS link
    path('report-by-token/<uuid:token>/', public_report_by_token, name='report-by-token'),
]
