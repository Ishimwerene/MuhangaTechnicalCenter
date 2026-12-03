import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom'
import { useState } from 'react'
import useAuthStore from '@/store/authStore'
import {
  LayoutDashboard, CalendarDays, BookOpen, Users,
  TrendingUp, ClipboardList, MessageSquare, Settings,
  LogOut, Menu, X, ChevronRight, Bell, GraduationCap,
} from 'lucide-react'
import clsx from 'clsx'
import logo from '@/assets/mtc-logo.png'

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { label: 'Dashboard',      to: '/staff',                    icon: LayoutDashboard, end: true },
    ],
  },
  {
    label: 'Academic',
    items: [
      { label: 'Academic Years', to: '/staff/academic-years',     icon: CalendarDays },
      { label: 'Classes',        to: '/staff/classes',            icon: BookOpen },
      { label: 'Assessments',    to: '/staff/assessments',        icon: ClipboardList },
    ],
  },
  {
    label: 'Students',
    items: [
      { label: 'All Students',   to: '/staff/students',           icon: Users },
      { label: 'Promote',        to: '/staff/students/promote',   icon: TrendingUp },
    ],
  },
  {
    label: 'Communication',
    items: [
      { label: 'SMS History',    to: '/staff/sms',                icon: MessageSquare },
    ],
  },
]

function NavItem({ item }) {
  return (
    <NavLink
      to={item.to}
      end={item.end}
      className={({ isActive }) =>
        clsx('nav-link', isActive && 'active')
      }
    >
      <item.icon size={17} strokeWidth={2} />
      <span>{item.label}</span>
    </NavLink>
  )
}

export default function StaffLayout() {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const handleLogout = () => { logout(); navigate('/MTCstaff-login') }

  const roleLabel = {
    system_admin: 'System Administrator',
    school_admin: 'School Administrator',
    dos:          'Director of Studies',
    teacher:      'Teacher',
  }[user?.role] ?? user?.role

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">

      {/* ── Sidebar ── */}
      <aside className={clsx(
        'fixed inset-y-0 left-0 z-30 w-64 flex flex-col transition-transform duration-200',
        'bg-navy-800',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full',
        'md:relative md:translate-x-0'
      )}>

        {/* Logo */}
        <div className="flex items-center gap-3 px-5 py-5 border-b border-white/10">
          <img src={logo} alt="MTC Logo" className="w-10 h-10 object-contain" />
          <div>
            <div className="text-white font-bold text-sm leading-tight">MTC Portal</div>
            <div className="text-slate-400 text-xs">Academic Management</div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-widest px-3 mb-2">
                {group.label}
              </div>
              <div className="space-y-0.5">
                {group.items.map(item => <NavItem key={item.to} item={item} />)}
              </div>
            </div>
          ))}
        </nav>

        {/* User footer */}
        <div className="p-4 border-t border-white/10">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-full bg-teal-500 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
              {user?.full_name?.[0]?.toUpperCase() ?? 'U'}
            </div>
            <div className="min-w-0">
              <div className="text-white text-sm font-medium truncate">{user?.full_name}</div>
              <div className="text-slate-400 text-xs truncate">{roleLabel}</div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 text-sm text-slate-400 hover:text-white px-3 py-2 rounded-lg hover:bg-white/10 transition-colors"
          >
            <LogOut size={15} /> Sign out
          </button>
        </div>
      </aside>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/50 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Main area ── */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">

        {/* Top bar */}
        <header className="h-14 bg-white border-b border-slate-100 flex items-center px-4 md:px-6 gap-4 flex-shrink-0 shadow-sm">
          <button
            className="md:hidden text-slate-500 hover:text-slate-800"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
          </button>

          <div className="flex items-center gap-2 hidden md:flex">
            <GraduationCap size={18} className="text-teal-500" />
            <span className="text-sm font-semibold text-navy-800">Muhanga Technical Center</span>
          </div>

          <div className="ml-auto flex items-center gap-3">
            <button className="relative w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-500 transition-colors">
              <Bell size={17} />
            </button>
            <div className="hidden md:flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-teal-500 flex items-center justify-center text-white text-xs font-bold">
                {user?.full_name?.[0]?.toUpperCase() ?? 'U'}
              </div>
              <span className="text-sm font-medium text-slate-700">{user?.full_name}</span>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
