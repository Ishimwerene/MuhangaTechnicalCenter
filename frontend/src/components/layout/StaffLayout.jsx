import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import useAuthStore from '@/store/authStore'
import { useQuery } from '@tanstack/react-query'
import api from '@/api/client'
import {
  LayoutDashboard, CalendarDays, BookOpen, Users, TrendingUp,
  MessageSquare, LogOut, Menu, X, Bell,
  GraduationCap, UserCheck, UserCog, FileText, Image, Award, BookMarked,
  ChevronRight,
} from 'lucide-react'
import clsx from 'clsx'
import logo from '@/assets/mtc-logo.png'

const ROLE_LABELS = {
  system_admin: 'System Administrator',
  school_admin: 'School Administrator',
  dos:          'Director of Studies',
  teacher:      'Teacher',
}

// ── Admin nav groups (always shown to admin/dos/school_admin) ──
const ADMIN_NAV = [
  {
    label: 'Overview',
    items: [
      { label: 'Dashboard', to: '/staff', icon: LayoutDashboard, end: true },
    ],
  },
  {
    label: 'Academic',
    items: [
      { label: 'Academic Years',  to: '/staff/academic-years',  icon: CalendarDays },
      { label: 'Classes',         to: '/staff/classes',          icon: BookOpen },
      { label: 'Terms',           to: '/staff/terms',            icon: CalendarDays },
      { label: 'Marks & Results', to: '/staff/marks-results',    icon: Award },
      { label: 'Report Cards',    to: '/staff/report-cards',     icon: FileText },
    ],
  },
  {
    label: 'Students',
    items: [
      { label: 'All Students',     to: '/staff/students',         icon: Users },
      { label: 'Promote Students', to: '/staff/students/promote', icon: TrendingUp },
    ],
  },
  {
    label: 'Staff',
    items: [
      { label: 'Teachers',      to: '/staff/teachers',  icon: UserCheck },
      { label: 'User Accounts', to: '/staff/users',     icon: UserCog },
      { label: 'Subjects',      to: '/staff/subjects',  icon: BookMarked },
    ],
  },
  {
    label: 'Communication',
    items: [
      { label: 'SMS History', to: '/staff/sms', icon: MessageSquare },
    ],
  },
  {
    label: 'Website',
    items: [
      { label: 'Content Manager', to: '/staff/content',        icon: FileText },
      { label: 'Gallery Manager', to: '/staff/gallery-manager', icon: Image },
    ],
  },
]

function NavItem({ item }) {
  return (
    <NavLink to={item.to} end={item.end}
      className={({ isActive }) =>
        clsx(
          'flex items-center gap-3 px-3 py-2.5 text-sm font-medium transition-all duration-150 group',
          isActive ? 'bg-teal-500 text-white' : 'text-white/60 hover:text-white hover:bg-white/8'
        )
      }>
      {({ isActive }) => (
        <>
          <item.icon size={16} strokeWidth={2}
            className={isActive ? 'text-white' : 'text-white/50 group-hover:text-white'} />
          <span className="flex-1">{item.label}</span>
          {isActive && <ChevronRight size={12} className="text-white/60" />}
        </>
      )}
    </NavLink>
  )
}

// ── Teacher nav — built dynamically based on assignments ───────
function TeacherNav({ userId }) {
  // Check if teacher has any class assignments (class teacher or subject)
  const { data: classAssignData } = useQuery({
    queryKey: ['my-class-assignments'],
    queryFn:  () => api.get('/academic/teacher-classes/'),
    staleTime: 60000,
  })
  const { data: subjectAssignData } = useQuery({
    queryKey:  ['my-subject-assignments'],
    queryFn:   () => api.get('/academic/subject-assignments/'),
    staleTime: 60000,
  })

  const classAssignments   = classAssignData?.data?.results   || classAssignData?.data   || []
  const subjectAssignments = subjectAssignData?.data?.results || subjectAssignData?.data || []

  const hasClassAssignment   = classAssignments.length > 0
  const hasSubjectAssignment = subjectAssignments.length > 0

  const groups = [
    {
      label: 'Overview',
      items: [{ label: 'Dashboard', to: '/staff', icon: LayoutDashboard, end: true }],
    },
    // Only show if teacher has a class assigned
    ...(hasClassAssignment ? [{
      label: 'My Classes',
      items: [
        { label: 'Marks & Results', to: '/staff/marks-results', icon: Award },
      ],
    }] : []),
    // Only show if teacher has subject assignments
    ...(hasSubjectAssignment ? [{
      label: 'My Subjects',
      items: [
        { label: 'Subject Marks', to: '/staff/subject-marks', icon: BookMarked },
      ],
    }] : []),
    {
      label: 'Communication',
      items: [
        { label: 'SMS History', to: '/staff/sms', icon: MessageSquare },
      ],
    },
  ]

  return (
    <>
      {groups.map(group => (
        <div key={group.label}>
          <div className="text-white/25 text-xs font-semibold uppercase tracking-widest px-3 mb-1.5">
            {group.label}
          </div>
          <div className="space-y-0.5">
            {group.items.map(item => <NavItem key={item.to} item={item} />)}
          </div>
        </div>
      ))}
    </>
  )
}

export default function StaffLayout() {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const handleLogout = () => { logout(); navigate('/MTCstaff-login') }

  const isTeacher = user?.role === 'teacher'
  const isAdmin   = ['system_admin', 'school_admin', 'dos'].includes(user?.role)

  const initials = user?.full_name
    ?.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase() || 'U'

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">

      {/* ── Sidebar ── */}
      <aside className={clsx(
        'fixed inset-y-0 left-0 z-30 w-64 flex flex-col transition-transform duration-200 bg-navy',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full',
        'md:relative md:translate-x-0'
      )}>
        <div className="h-0.5 w-full bg-gold flex-shrink-0" />

        {/* Logo */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-white/10 flex-shrink-0">
          <div className="w-9 h-9 rounded-full bg-white flex items-center justify-center flex-shrink-0">
            <img src={logo} alt="MTC" className="w-8 h-8 object-contain" />
          </div>
          <div className="min-w-0">
            <div className="text-white font-semibold text-sm leading-tight truncate">MTC Staff Portal</div>
            <div className="text-gold text-xs font-medium">Muhanga Technical Center</div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-4">
          {isTeacher ? (
            <TeacherNav userId={user?.id} />
          ) : (
            ADMIN_NAV.map(group => (
              <div key={group.label}>
                <div className="text-white/25 text-xs font-semibold uppercase tracking-widest px-3 mb-1.5">
                  {group.label}
                </div>
                <div className="space-y-0.5">
                  {group.items.map(item => <NavItem key={item.to} item={item} />)}
                </div>
              </div>
            ))
          )}
        </nav>

        {/* User footer */}
        <div className="border-t border-white/10 p-4 flex-shrink-0">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-full bg-teal-500 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-white text-sm font-medium truncate">{user?.full_name}</div>
              <div className="text-white/40 text-xs truncate">{ROLE_LABELS[user?.role] ?? user?.role}</div>
            </div>
          </div>
          <button onClick={handleLogout}
            className="w-full flex items-center gap-2 text-xs text-white/40 hover:text-white hover:bg-white/8 px-3 py-2 transition-colors">
            <LogOut size={13} /> Sign out
          </button>
        </div>
      </aside>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-20 bg-black/50 md:hidden"
          onClick={() => setSidebarOpen(false)} />
      )}

      {/* ── Main area ── */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <header className="h-14 bg-white border-b border-slate-100 flex items-center px-4 md:px-6 gap-4 flex-shrink-0">
          <button className="md:hidden text-slate-500 hover:text-navy transition-colors"
            onClick={() => setSidebarOpen(!sidebarOpen)}>
            {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
          <div className="hidden md:flex items-center gap-2">
            <GraduationCap size={18} className="text-teal-500" />
            <span className="text-sm font-semibold text-navy">Muhanga Technical Center</span>
            <span className="text-slate-300 text-sm">— Academic Management</span>
          </div>
          <div className="ml-auto flex items-center gap-3">
            <button className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-400 hover:text-navy transition-colors">
              <Bell size={16} />
            </button>
            <div className="hidden md:flex items-center gap-2 pl-3 border-l border-slate-100">
              <div className="w-7 h-7 rounded-full bg-teal-500 flex items-center justify-center text-white text-xs font-bold">
                {initials}
              </div>
              <div>
                <div className="text-sm font-medium text-navy leading-tight">{user?.full_name}</div>
                <div className="text-xs text-slate-400">{ROLE_LABELS[user?.role] ?? user?.role}</div>
              </div>
            </div>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
