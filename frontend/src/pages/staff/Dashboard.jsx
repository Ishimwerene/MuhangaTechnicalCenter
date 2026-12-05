import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  CalendarDays, BookOpen, Users, TrendingUp,
  ArrowRight, CheckCircle2, AlertCircle, GraduationCap,
  UserCheck, MessageSquare, Plus, UserCog, Award,
} from 'lucide-react'
import { getYears, getClasses, getStudents, getTeachers } from '@/api/academic'
import api from '@/api/client'
import useAuthStore from '@/store/authStore'
import logo from '@/assets/mtc-logo.png'

const ROLE_LABELS = {
  system_admin: 'System Administrator',
  school_admin: 'School Administrator',
  dos:          'Director of Studies',
  teacher:      'Teacher',
}

function Skeleton() {
  return <div className="animate-pulse h-8 w-12 bg-slate-100 rounded" />
}

function StatCard({ icon: Icon, label, value, color, to, loading }) {
  const inner = (
    <div className="stat-card group cursor-pointer">
      <div className={`stat-icon ${color}`}>
        <Icon size={22} className="text-white" />
      </div>
      <div className="flex-1 min-w-0">
        {loading ? <Skeleton /> : <div className="text-2xl font-bold text-navy">{value ?? '—'}</div>}
        <div className="text-xs text-slate-400 font-medium mt-0.5">{label}</div>
      </div>
      <ArrowRight size={15} className="text-slate-200 group-hover:text-teal-500 transition-colors flex-shrink-0" />
    </div>
  )
  return to ? <Link to={to} className="block">{inner}</Link> : inner
}

function QuickAction({ icon: Icon, label, to, color, desc }) {
  return (
    <Link to={to}
      className="flex items-start gap-3 p-4 bg-white border border-slate-100
                 hover:border-teal-200 hover:shadow-sm transition-all duration-200 group rounded-xl">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}
                       group-hover:scale-110 transition-transform flex-shrink-0`}>
        <Icon size={19} className="text-white" />
      </div>
      <div className="min-w-0">
        <div className="text-sm font-semibold text-navy group-hover:text-teal-600 transition-colors">{label}</div>
        <div className="text-xs text-slate-400 mt-0.5 leading-tight">{desc}</div>
      </div>
    </Link>
  )
}

// ── Teacher dashboard ──────────────────────────────────────────
function TeacherDashboard({ user, openYear }) {
  const { data: assignedData } = useQuery({
    queryKey: ['my-teacher-classes'],
    queryFn:  () => api.get('/academic/teacher-classes/'),
    // Backend auto-filters to only this teacher's assignments when role=teacher
  })
  const assigned = assignedData?.data?.results || assignedData?.data || []

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Welcome */}
      <div className="relative bg-navy overflow-hidden rounded-2xl">
        <div className="absolute inset-0 opacity-[0.04]"
          style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '28px 28px' }} />
        <div className="absolute top-0 left-0 right-0 h-0.5 bg-gold" />
        <div className="relative p-6 flex items-center justify-between gap-6">
          <div>
            <div className="text-white/50 text-sm mb-1">Welcome,</div>
            <div className="font-display text-2xl font-bold text-white leading-tight">{user?.full_name}</div>
            <div className="text-gold text-sm font-medium mt-1">Teacher</div>
            <div className="mt-4 flex items-center gap-3 flex-wrap">
              {openYear ? (
                <div className="flex items-center gap-2 bg-white/10 px-3 py-1.5 text-sm">
                  <CheckCircle2 size={14} className="text-emerald-400" />
                  <span className="text-white/70">Academic year:</span>
                  <span className="text-white font-bold">{openYear.label}</span>
                </div>
              ) : (
                <div className="flex items-center gap-2 bg-amber-500/20 px-3 py-1.5 text-sm">
                  <AlertCircle size={14} className="text-amber-300" />
                  <span className="text-white/70">No open academic year</span>
                </div>
              )}
            </div>
          </div>
          <img src={logo} alt="MTC" className="w-20 h-20 object-contain opacity-20 hidden sm:block flex-shrink-0" />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4">
        <StatCard icon={BookOpen}     label="My Assigned Classes" value={assigned.length} color="bg-teal-500" to="/staff/marks-results" />
        <StatCard icon={MessageSquare} label="SMS History"        value={null}            color="bg-indigo-500" to="/staff/sms" />
      </div>

      {/* Quick actions */}
      <div>
        <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <QuickAction icon={Award}         label="Enter Marks"   desc="Record marks and rank students"       to="/staff/marks-results" color="bg-teal-500" />
          <QuickAction icon={MessageSquare} label="SMS History"   desc="View sent parent notifications"      to="/staff/sms"           color="bg-indigo-500" />
        </div>
      </div>

      {/* My assigned classes */}
      {assigned.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">My Assigned Classes</h2>
            <Link to="/staff/marks-results" className="text-xs text-teal-500 font-semibold hover:underline flex items-center gap-1">
              Enter marks <ArrowRight size={12} />
            </Link>
          </div>
          <div className="card p-0 overflow-hidden">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Class</th>
                  <th>Role</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {assigned.map(a => (
                  <tr key={a.id}>
                    <td className="font-bold text-navy">{a.class_label}</td>
                    <td>
                      {a.is_class_teacher
                        ? <span className="badge badge-teal">★ Class Teacher</span>
                        : <span className="badge badge-slate">Teacher</span>
                      }
                    </td>
                    <td>
                      <Link to="/staff/marks-results" className="btn-secondary btn-sm flex items-center gap-1">
                        <Award size={12} /> Enter Marks
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {assigned.length === 0 && (
        <div className="card text-center py-10">
          <BookOpen size={36} className="mx-auto text-slate-200 mb-3" />
          <div className="font-semibold text-slate-400">No classes assigned yet</div>
          <p className="text-xs text-slate-300 mt-1">Ask an administrator to assign you to a class.</p>
        </div>
      )}
    </div>
  )
}

// ── Admin / DOS dashboard ──────────────────────────────────────
function AdminDashboard({ user, openYear }) {
  const isAdmin   = ['system_admin', 'school_admin'].includes(user?.role)
  const isAdminOrDOS = [...['system_admin', 'school_admin'], 'dos'].includes(user?.role)

  const { data: yearsData,      isLoading: loadingYears }    = useQuery({ queryKey: ['years'],     queryFn: getYears })
  const { data: teachersData,   isLoading: loadingTeachers } = useQuery({ queryKey: ['teachers'],  queryFn: getTeachers, enabled: isAdminOrDOS })
  const { data: studentsData,   isLoading: loadingStudents } = useQuery({ queryKey: ['students'],  queryFn: () => getStudents({}) })
  const { data: allClassesData, isLoading: loadingClasses }  = useQuery({ queryKey: ['classes-all'], queryFn: () => getClasses(undefined) })

  const years    = yearsData?.data?.results       || yearsData?.data       || []
  const teachers = teachersData?.data?.results    || teachersData?.data    || []
  const students = studentsData?.data?.results    || studentsData?.data    || []
  const classes  = allClassesData?.data?.results  || allClassesData?.data  || []

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Welcome */}
      <div className="relative bg-navy overflow-hidden rounded-2xl">
        <div className="absolute inset-0 opacity-[0.04]"
          style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '28px 28px' }} />
        <div className="absolute top-0 left-0 right-0 h-0.5 bg-gold" />
        <div className="relative p-6 flex items-center justify-between gap-6">
          <div>
            <div className="text-white/50 text-sm mb-1">{greeting},</div>
            <div className="font-display text-2xl font-bold text-white leading-tight">{user?.full_name}</div>
            <div className="text-gold text-sm font-medium mt-1">{ROLE_LABELS[user?.role]}</div>
            <div className="mt-4 flex items-center gap-3 flex-wrap">
              {openYear ? (
                <div className="flex items-center gap-2 bg-white/10 px-3 py-1.5 text-sm">
                  <CheckCircle2 size={14} className="text-emerald-400" />
                  <span className="text-white/70">Current year:</span>
                  <span className="text-white font-bold">{openYear.label}</span>
                </div>
              ) : (
                <div className="flex items-center gap-2 bg-amber-500/20 px-3 py-1.5 text-sm">
                  <AlertCircle size={14} className="text-amber-300" />
                  <span className="text-white/70">No open academic year —</span>
                  <Link to="/staff/academic-years" className="text-amber-300 font-semibold hover:underline">Create one</Link>
                </div>
              )}
            </div>
          </div>
          <img src={logo} alt="MTC" className="w-20 h-20 object-contain opacity-20 hidden sm:block flex-shrink-0" />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={CalendarDays} label="Academic Years" value={years.length}    color="bg-navy"         to="/staff/academic-years" loading={loadingYears} />
        <StatCard icon={BookOpen}     label="Total Classes"  value={classes.length}  color="bg-teal-500"     to="/staff/classes"         loading={loadingClasses} />
        <StatCard icon={Users}        label="Total Students" value={students.length} color="bg-indigo-500"   to="/staff/students"        loading={loadingStudents} />
        <StatCard icon={UserCheck}    label="Teachers"       value={teachers.length} color="bg-amber-500"    to="/staff/teachers"        loading={loadingTeachers} />
      </div>

      {/* Quick actions */}
      <div>
        <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <QuickAction icon={CalendarDays}  label="Academic Years"    desc="Create or manage academic years"      to="/staff/academic-years"    color="bg-navy" />
          <QuickAction icon={BookOpen}      label="Manage Classes"    desc="View and create class definitions"    to="/staff/classes"           color="bg-teal-500" />
          <QuickAction icon={Plus}          label="Add Student"       desc="Register a new student"               to="/staff/students"          color="bg-indigo-500" />
          <QuickAction icon={TrendingUp}    label="Promote Students"  desc="Move students to next level"          to="/staff/students/promote"  color="bg-amber-500" />
          <QuickAction icon={Award}         label="Marks & Results"   desc="Enter marks and send SMS"             to="/staff/marks-results"     color="bg-purple-500" />
          <QuickAction icon={MessageSquare} label="SMS History"       desc="View parent notification logs"        to="/staff/sms"               color="bg-rose-500" />
        </div>
      </div>

      {/* Admin-only actions */}
      {isAdmin && (
        <div>
          <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Administration</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <QuickAction icon={UserCheck} label="Teacher Management" desc="Add, edit and assign teachers to classes" to="/staff/teachers" color="bg-cyan-600" />
            <QuickAction icon={UserCog}   label="User Accounts"      desc="Manage staff login accounts and roles"    to="/staff/users"    color="bg-slate-600" />
          </div>
        </div>
      )}

      {/* Academic years table */}
      {years.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Academic Years</h2>
            <Link to="/staff/academic-years" className="text-xs text-teal-500 font-semibold hover:underline flex items-center gap-1">
              View all <ArrowRight size={12} />
            </Link>
          </div>
          <div className="card p-0 overflow-hidden">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Year</th>
                  <th>Start Date</th>
                  <th>End Date</th>
                  <th>Classes</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {years.slice(0, 5).map(y => (
                  <tr key={y.id}>
                    <td className="font-semibold text-navy">{y.label}</td>
                    <td className="text-slate-500">{y.start_date}</td>
                    <td className="text-slate-500">{y.end_date}</td>
                    <td className="text-slate-500">{y.class_count ?? '—'}</td>
                    <td>
                      {y.status === 'open'
                        ? <span className="badge badge-green"><CheckCircle2 size={10} /> Open</span>
                        : <span className="badge badge-slate">Closed</span>
                      }
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Main Dashboard — switches by role ──────────────────────────
export default function Dashboard() {
  const user = useAuthStore(s => s.user)
  const isTeacher = user?.role === 'teacher'

  const { data: yearsData } = useQuery({ queryKey: ['years'], queryFn: getYears })
  const years    = yearsData?.data?.results || yearsData?.data || []
  const openYear = years.find(y => y.status === 'open')

  if (isTeacher) {
    return <TeacherDashboard user={user} openYear={openYear} />
  }
  return <AdminDashboard user={user} openYear={openYear} />
}
