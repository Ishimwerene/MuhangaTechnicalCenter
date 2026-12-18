import { Routes, Route, Navigate } from 'react-router-dom'
import useAuthStore from '@/store/authStore'

// ── Public ────────────────────────────────────────────────────
import HomePage       from '@/pages/public/HomePage'
import AboutPage      from '@/pages/public/AboutPage'
import AcademicsPage  from '@/pages/public/AcademicsPage'
import AdmissionsPage from '@/pages/public/AdmissionsPage'
import NewsPage       from '@/pages/public/NewsPage'
import GalleryPage    from '@/pages/public/GalleryPage'
import ContactPage    from '@/pages/public/ContactPage'
import SchoolLifePage from '@/pages/public/SchoolLifePage'
import PublicReportCard from '@/pages/public/PublicReportCard'

// ── Auth ──────────────────────────────────────────────────────
import StaffLogin     from '@/pages/StaffLogin'

// ── Staff layout ──────────────────────────────────────────────
import StaffLayout    from '@/components/layout/StaffLayout'

// ── Staff pages ───────────────────────────────────────────────
import Dashboard          from '@/pages/staff/Dashboard'
import AcademicYears      from '@/pages/staff/academic/AcademicYears'
import AcademicYearDetail from '@/pages/staff/academic/AcademicYearDetail'
import Classes            from '@/pages/staff/academic/Classes'
import Students           from '@/pages/staff/students/Students'
import StudentDetail      from '@/pages/staff/students/StudentDetail'
import PromoteStudents    from '@/pages/staff/students/PromoteStudents'
import MarksAndResults    from '@/pages/staff/academic/MarksAndResults'
import SubjectMarks       from '@/pages/staff/academic/SubjectMarks'
import Terms              from '@/pages/staff/academic/Terms'
import ReportCard         from '@/pages/staff/academic/ReportCard'

// ── Admin pages ───────────────────────────────────────────────
import Teachers           from '@/pages/staff/admin/Teachers'
import UserAccounts       from '@/pages/staff/admin/UserAccounts'
import Subjects           from '@/pages/staff/admin/Subjects'

// ── Communication & Website ───────────────────────────────────
import SmsHistory         from '@/pages/staff/SmsHistory'
import ContentManager     from '@/pages/staff/website/ContentManager'
import GalleryManager     from '@/pages/staff/website/GalleryManager'

function RequireAuth({ children }) {
  const user = useAuthStore(s => s.user)
  return user ? children : <Navigate to="/MTCstaff-login" replace />
}

export default function App() {
  return (
    <Routes>

      {/* ── Public ── */}
      <Route path="/"            element={<HomePage />} />
      <Route path="/about"       element={<AboutPage />} />
      <Route path="/academics"   element={<AcademicsPage />} />
      <Route path="/admissions"  element={<AdmissionsPage />} />
      <Route path="/news"        element={<NewsPage />} />
      <Route path="/news/:id"    element={<NewsPage />} />
      <Route path="/gallery"     element={<GalleryPage />} />
      <Route path="/contact"     element={<ContactPage />} />
      <Route path="/school-life" element={<SchoolLifePage />} />
      <Route path="/report/:token" element={<PublicReportCard />} />

      {/* ── Staff login ── */}
      <Route path="/MTCstaff-login" element={<StaffLogin />} />

      {/* ── Protected staff portal ── */}
      <Route path="/staff" element={<RequireAuth><StaffLayout /></RequireAuth>}>
        <Route index                     element={<Dashboard />} />
        <Route path="academic-years"     element={<AcademicYears />} />
        <Route path="academic-years/:id" element={<AcademicYearDetail />} />
        <Route path="classes"            element={<Classes />} />
        <Route path="students"           element={<Students />} />
        <Route path="students/promote"   element={<PromoteStudents />} />
        <Route path="students/:id"       element={<StudentDetail />} />
        <Route path="marks-results"      element={<MarksAndResults />} />
        <Route path="subject-marks"      element={<SubjectMarks />} />
        <Route path="terms"              element={<Terms />} />
        <Route path="report-cards"       element={<ReportCard />} />
        <Route path="teachers"           element={<Teachers />} />
        <Route path="users"              element={<UserAccounts />} />
        <Route path="subjects"           element={<Subjects />} />
        <Route path="sms"                element={<SmsHistory />} />
        <Route path="content"            element={<ContentManager />} />
        <Route path="gallery-manager"    element={<GalleryManager />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
