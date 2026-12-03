import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  CalendarDays, BookOpen, Users, TrendingUp,
  ClipboardList, ArrowRight, CheckCircle2,
  AlertCircle, Clock, GraduationCap,
} from 'lucide-react'
import { getYears, getClasses, getStudents } from '@/api/academic'
import useAuthStore from '@/store/authStore'

function StatCard({ icon: Icon, label, value, color, to }) {
  const content = (
    <div className="stat-card group">
      <div className={`stat-icon ${color}`}>
        <Icon size={22} className="text-white" strokeWidth={2} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-2xl font-bold text-navy-800">{value ?? '—'}</div>
        <div className="text-xs text-slate-400 font-medium mt-0.5">{label}</div>
      </div>
      {to && (
        <ArrowRight size={16} className="text-slate-300 group-hover:text-teal-500 transition-colors flex-shrink-0" />
      )}
    </div>
  )
  return to ? <Link to={to} className="block hover:no-underline">{content}</Link> : content
}

function QuickAction({ icon: Icon, label, to, color }) {
  return (
    <Link to={to}
      className="flex flex-col items-center gap-2 p-4 bg-white rounded-xl border border-slate-100
                 hover:border-teal-200 hover:shadow-card-hover transition-all duration-200 group">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color} group-hover:scale-110 transition-transform`}>
        <Icon size={20} className="text-white" strokeWidth={2} />
      </div>
      <span className="text-xs font-semibold text-slate-600 text-center leading-tight">{label}</span>
    </Link>
  )
}

export default function Dashboard() {
  const user = useAuthStore(s => s.user)

  const { data: yearsData }   = useQuery({ queryKey: ['years'],    queryFn: getYears })
  const years    = yearsData?.data?.results || yearsData?.data || []
  const openYear = years.find(y => y.status === 'open')

  const { data: classesData } = useQuery({
    queryKey: ['classes', openYear?.id],
    queryFn:  () => getClasses(openYear?.id),
    enabled:  !!openYear,
  })
  const { data: studentsData } = useQuery({
    queryKey: ['students'],
    queryFn:  () => getStudents({}),
  })

  const classCount   = (classesData?.data?.results  || classesData?.data  || []).length
  const studentCount = (studentsData?.data?.results || studentsData?.data || []).length

  const roleLabel = {
    system_admin: 'System Administrator',
    school_admin: 'School Administrator',
    dos:          'Director of Studies',
    teacher:      'Teacher',
  }[user?.role] ?? user?.role

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <div className="space-y-6">

      {/* Welcome banner */}
      <div className="bg-gradient-to-r from-navy-800 to-navy-700 rounded-2xl p-6 text-white relative overflow-hidden">
        <div className="absolute right-0 top-0 w-48 h-48 opacity-5"
          style={{ background: 'radial-gradient(circle, white 0%, transparent 70%)' }} />
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-white/15 flex items-center justify-center">
            <GraduationCap size={28} className="text-white" />
          </div>
          <div>
            <div className="text-white/70 text-sm">{greeting},</div>
            <div className="text-xl font-bold">{user?.full_name}</div>
            <div className="text-teal-300 text-sm font-medium mt-0.5">{roleLabel}</div>
          </div>
        </div>

        {/* Current year badge */}
        <div className="mt-5 flex items-center gap-3">
          {openYear ? (
            <div className="flex items-center gap-2 bg-white/10 rounded-lg px-3 py-2 text-sm">
              <CheckCircle2 size={15} className="text-emerald-400" />
              <span className="text-white/80">Current year:</span>
              <span className="text-white font-bold">{openYear.label}</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 bg-amber-500/20 rounded-lg px-3 py-2 text-sm">
              <AlertCircle size={15} className="text-amber-300" />
              <span className="text-white/80">No open academic year.</span>
              <Link to="/staff/academic-years" className="text-amber-300 font-semibold hover:underline">
                Create one
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={CalendarDays} label="Academic Years"  value={years.length}  color="bg-navy-700"      to="/staff/academic-years" />
        <StatCard icon={BookOpen}     label="Active Classes"  value={classCount}    color="bg-teal-500"      to="/staff/classes" />
        <StatCard icon={Users}        label="Total Students"  value={studentCount}  color="bg-indigo-500"    to="/staff/students" />
        <StatCard icon={ClipboardList} label="Assessments"   value={null}          color="bg-amber-500"     to="/staff/assessments" />
      </div>

      {/* Quick actions */}
      <div>
        <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">Quick Actions</h2>
        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          <QuickAction icon={CalendarDays} label="New Year"       to="/staff/academic-years"   color="bg-navy-700" />
          <QuickAction icon={BookOpen}     label="New Class"      to="/staff/classes"           color="bg-teal-500" />
          <QuickAction icon={Users}        label="Students"       to="/staff/students"          color="bg-indigo-500" />
          <QuickAction icon={TrendingUp}   label="Promote"        to="/staff/students/promote"  color="bg-gold-500" />
          <QuickAction icon={ClipboardList} label="Assessments"  to="/staff/assessments"       color="bg-amber-500" />
          <QuickAction icon={Clock}        label="SMS History"    to="/staff/sms"               color="bg-rose-500" />
        </div>
      </div>

      {/* Recent years */}
      {years.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Academic Years</h2>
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
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {years.slice(0, 4).map(y => (
                  <tr key={y.id}>
                    <td className="font-semibold text-navy-800">{y.label}</td>
                    <td>{y.start_date}</td>
                    <td>{y.end_date}</td>
                    <td>
                      {y.status === 'open'
                        ? <span className="badge badge-green"><CheckCircle2 size={11} /> Open</span>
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
