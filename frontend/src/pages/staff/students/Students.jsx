import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import {
  Users, Plus, Search, TrendingUp, X, Eye,
  CheckCircle2, AlertCircle, BookOpen, Phone,
  User, Hash, Calendar, GraduationCap, Sparkles,
} from 'lucide-react'
import {
  getStudents, registerStudent, getYears, getClasses,
  getNextStudentNumber,
} from '@/api/academic'
import clsx from 'clsx'

const STATUS_BADGE = {
  active:      'badge-green',
  graduated:   'badge-blue',
  transferred: 'badge-amber',
  withdrawn:   'badge-red',
}

// ── Add Student Modal ───────────────────────────────────────────
function AddStudentModal({ onClose }) {
  const qc = useQueryClient()
  const [enrolInClass, setEnrolInClass] = useState(false)
  const [addGuardian,  setAddGuardian]  = useState(true)
  const [selectedYear, setSelectedYear] = useState('')

  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: { gender: '', guardian_relationship: 'Father' },
  })

  // Fetch the next auto-generated student number for preview
  const { data: nextNumData } = useQuery({
    queryKey: ['next-student-number'],
    queryFn:  getNextStudentNumber,
    staleTime: 0,
  })
  const previewNumber = nextNumData?.data?.student_number ?? '…'

  // Fetch open years and classes for enrolment
  const { data: yearsData } = useQuery({ queryKey: ['years'], queryFn: getYears })
  const years = (yearsData?.data?.results || yearsData?.data || []).filter(y => y.status === 'open')
  const openYear = years[0]

  const { data: classesData } = useQuery({
    queryKey: ['classes', selectedYear || openYear?.id],
    queryFn:  () => getClasses(selectedYear || openYear?.id),
    enabled:  !!(selectedYear || openYear?.id),
  })
  const classes = classesData?.data?.results || classesData?.data || []

  const mutation = useMutation({
    mutationFn: (data) => registerStudent({
      student_number:        data.student_number.trim(),
      full_name:             data.full_name.trim(),
      gender:                data.gender || '',
      date_of_birth:         data.date_of_birth || null,
      // Guardian
      guardian_name:         addGuardian ? data.guardian_name?.trim()  || '' : '',
      guardian_phone:        addGuardian ? data.guardian_phone?.trim() || '' : '',
      guardian_email:        addGuardian ? data.guardian_email?.trim() || '' : '',
      guardian_relationship: addGuardian ? data.guardian_relationship  || '' : '',
      // Enrolment
      class_id:       enrolInClass ? parseInt(data.class_id) : null,
      enrolment_date: enrolInClass ? (data.enrolment_date || new Date().toISOString().split('T')[0]) : null,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['students'] })
      toast.success('Student registered successfully.')
      onClose()
    },
    onError: (err) => {
      const d = err?.response?.data
      if (d?.student_number) toast.error(`Student number: ${d.student_number[0]}`)
      else if (d?.full_name) toast.error(`Name: ${d.full_name[0]}`)
      else                   toast.error(d?.detail || 'Registration failed. Please check the details.')
    },
  })

  return (
    <div className="modal-overlay">
      <div className="modal-box max-w-2xl">
        <div className="modal-header">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-teal-50 flex items-center justify-center">
              <GraduationCap size={18} className="text-teal-600" />
            </div>
            <div>
              <div className="font-bold text-navy">Register New Student</div>
              <div className="text-xs text-slate-400">
                Add student details, parent contact and optional class enrolment
              </div>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit(d => mutation.mutate(d))}>
          <div className="modal-body space-y-5 max-h-[65vh] overflow-y-auto">

            {/* ── Student Details ── */}
            <div>
              <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                <User size={12} /> Student Details
              </div>
              <div className="grid grid-cols-2 gap-4">
                {/* Auto-generated student number — read only */}
                <div className="col-span-2">
                  <label className="field-label">Student Number</label>
                  <div className="flex items-center gap-3 bg-teal-50 border border-teal-200 px-4 py-2.5 rounded-lg">
                    <Sparkles size={15} className="text-teal-500 flex-shrink-0" />
                    <div>
                      <span className="font-bold text-navy text-lg font-mono tracking-wider">
                        {previewNumber}
                      </span>
                      <span className="text-teal-600 text-xs ml-3 font-medium">
                        Auto-generated · assigned on save
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Format: <code className="bg-slate-100 px-1 rounded">YYMTCnnn</code> — e.g. 26MTC001, 26MTC002…
                  </p>
                </div>
                <div>
                  <label className="field-label">Full Name *</label>
                  <input
                    className={`input ${errors.full_name ? 'input-error' : ''}`}
                    placeholder="e.g. Uwimana Jean"
                    {...register('full_name', { required: 'Full name is required' })}
                  />
                  {errors.full_name && (
                    <p className="text-red-500 text-xs mt-1">{errors.full_name.message}</p>
                  )}
                </div>
                <div>
                  <label className="field-label">Gender</label>
                  <select className="input" {...register('gender')}>
                    <option value="">— Not specified —</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>
                <div>
                  <label className="field-label">Date of Birth</label>
                  <input
                    type="date"
                    className="input"
                    {...register('date_of_birth')}
                  />
                </div>
              </div>
            </div>

            {/* ── Parent / Guardian ── */}
            <div className="border-t border-slate-100 pt-5">
              <div className="flex items-center justify-between mb-3">
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                  <Phone size={12} /> Parent / Guardian
                </div>
                <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={addGuardian}
                    onChange={e => setAddGuardian(e.target.checked)}
                    className="w-4 h-4 accent-teal-500"
                  />
                  Add parent contact now
                </label>
              </div>

              {addGuardian ? (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="field-label">Guardian Full Name *</label>
                    <input
                      className={`input ${errors.guardian_name ? 'input-error' : ''}`}
                      placeholder="Parent or guardian name"
                      {...register('guardian_name', {
                        validate: v => !addGuardian || v?.trim() ? true : 'Guardian name is required',
                      })}
                    />
                    {errors.guardian_name && (
                      <p className="text-red-500 text-xs mt-1">{errors.guardian_name.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="field-label">Phone Number *</label>
                    <input
                      className={`input ${errors.guardian_phone ? 'input-error' : ''}`}
                      placeholder="+250 7XX XXX XXX"
                      {...register('guardian_phone', {
                        validate: v => !addGuardian || v?.trim() ? true : 'Phone is required',
                      })}
                    />
                    {errors.guardian_phone && (
                      <p className="text-red-500 text-xs mt-1">{errors.guardian_phone.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="field-label">Relationship</label>
                    <select className="input" {...register('guardian_relationship')}>
                      <option value="Father">Father</option>
                      <option value="Mother">Mother</option>
                      <option value="Guardian">Guardian</option>
                      <option value="Sibling">Sibling</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="field-label">Guardian Email</label>
                    <input
                      type="email"
                      className="input"
                      placeholder="optional"
                      {...register('guardian_email')}
                    />
                  </div>
                </div>
              ) : (
                <div className="alert-info flex gap-2">
                  <AlertCircle size={14} className="flex-shrink-0 mt-0.5 text-blue-500" />
                  <span>You can add a parent/guardian contact later from the student detail page.</span>
                </div>
              )}
            </div>

            {/* ── Class Enrolment ── */}
            <div className="border-t border-slate-100 pt-5">
              <div className="flex items-center justify-between mb-3">
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                  <BookOpen size={12} /> Class Enrolment
                </div>
                <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enrolInClass}
                    onChange={e => setEnrolInClass(e.target.checked)}
                    className="w-4 h-4 accent-teal-500"
                  />
                  Enrol in a class now
                </label>
              </div>

              {enrolInClass ? (
                <div className="grid grid-cols-2 gap-4">
                  {years.length > 1 && (
                    <div className="col-span-2">
                      <label className="field-label">Academic Year</label>
                      <select className="input"
                        value={selectedYear}
                        onChange={e => setSelectedYear(e.target.value)}>
                        {years.map(y => (
                          <option key={y.id} value={y.id}>{y.label} (Open)</option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div className="col-span-2">
                    <label className="field-label">Class *</label>
                    <select
                      className={`input ${errors.class_id ? 'input-error' : ''}`}
                      {...register('class_id', {
                        validate: v => !enrolInClass || v ? true : 'Please select a class',
                      })}
                    >
                      <option value="">— Select class —</option>
                      {classes.map(c => (
                        <option key={c.id} value={c.id}>
                          {c.label} ({c.student_count ?? 0} students)
                        </option>
                      ))}
                    </select>
                    {errors.class_id && (
                      <p className="text-red-500 text-xs mt-1">{errors.class_id.message}</p>
                    )}
                    {classes.length === 0 && (
                      <p className="text-amber-600 text-xs mt-1 flex items-center gap-1">
                        <AlertCircle size={12} />
                        No classes in the current year. Create classes first.
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="field-label">Enrolment Date</label>
                    <input
                      type="date"
                      className="input"
                      defaultValue={new Date().toISOString().split('T')[0]}
                      {...register('enrolment_date')}
                    />
                  </div>
                </div>
              ) : (
                <div className="alert-info flex gap-2">
                  <AlertCircle size={14} className="flex-shrink-0 mt-0.5 text-blue-500" />
                  <span>You can assign this student to a class later from the student detail page.</span>
                </div>
              )}
            </div>
          </div>

          <div className="modal-footer">
            <button type="submit" disabled={mutation.isPending} className="btn-primary">
              {mutation.isPending ? 'Registering…' : 'Register Student'}
            </button>
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Main Page ───────────────────────────────────────────────────
export default function Students() {
  const [showAdd,  setShowAdd]  = useState(false)
  const [search,   setSearch]   = useState('')
  const [statusF,  setStatusF]  = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['students'],
    queryFn:  () => getStudents({}),
  })
  const students = data?.data?.results || data?.data || []

  const filtered = students.filter(s => {
    const matchSearch = !search ||
      s.full_name?.toLowerCase().includes(search.toLowerCase()) ||
      s.student_number?.toLowerCase().includes(search.toLowerCase())
    const matchStatus = !statusF || s.status === statusF
    return matchSearch && matchStatus
  })

  const counts = {
    active:      students.filter(s => s.status === 'active').length,
    graduated:   students.filter(s => s.status === 'graduated').length,
    transferred: students.filter(s => s.status === 'transferred').length,
    withdrawn:   students.filter(s => s.status === 'withdrawn').length,
  }

  return (
    <div className="space-y-5 max-w-6xl">

      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Students</h1>
          <p className="page-subtitle">Register students, assign to classes and manage records</p>
        </div>
        <div className="flex gap-3">
          <Link to="/staff/students/promote"
            className="btn-secondary flex items-center gap-2">
            <TrendingUp size={15} /> Promote
          </Link>
          <button onClick={() => setShowAdd(true)} className="btn-primary">
            <Plus size={15} /> Add Student
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Active',      value: counts.active,      color: 'bg-teal-500',   status: 'active' },
          { label: 'Graduated',   value: counts.graduated,   color: 'bg-blue-500',   status: 'graduated' },
          { label: 'Transferred', value: counts.transferred, color: 'bg-amber-500',  status: 'transferred' },
          { label: 'Withdrawn',   value: counts.withdrawn,   color: 'bg-slate-400',  status: 'withdrawn' },
        ].map(s => (
          <button key={s.label}
            onClick={() => setStatusF(statusF === s.status ? '' : s.status)}
            className={clsx(
              'card-tight flex items-center gap-3 text-left transition-all',
              statusF === s.status && 'ring-2 ring-teal-500'
            )}>
            <div className={`w-9 h-9 rounded-lg ${s.color} flex items-center justify-center`}>
              <Users size={16} className="text-white" />
            </div>
            <div>
              <div className="text-xl font-bold text-navy">{s.value}</div>
              <div className="text-xs text-slate-400">{s.label}</div>
            </div>
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              className="input pl-9 py-1.5 text-sm"
              placeholder="Search by name or student number…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          {statusF && (
            <button
              onClick={() => setStatusF('')}
              className="flex items-center gap-1.5 text-xs text-teal-600 font-semibold
                         bg-teal-50 border border-teal-200 px-3 py-1.5 hover:bg-teal-100 transition-colors">
              <X size={12} /> Clear filter: {statusF}
            </button>
          )}
          <span className="text-xs text-slate-400 ml-auto">
            {filtered.length} student{filtered.length !== 1 ? 's' : ''}
          </span>
        </div>

        {isLoading ? (
          <div className="p-8">
            <div className="animate-pulse space-y-3">
              {[1,2,3,4,5].map(i => <div key={i} className="h-12 bg-slate-100 rounded" />)}
            </div>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Student No.</th>
                <th>Full Name</th>
                <th>Gender</th>
                <th>Guardians</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(s => (
                <tr key={s.id}>
                  <td className="font-mono text-xs text-slate-500">{s.student_number}</td>
                  <td>
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center
                                      justify-center text-indigo-700 text-xs font-bold flex-shrink-0">
                        {s.full_name?.[0]?.toUpperCase() ?? '?'}
                      </div>
                      <span className="font-semibold text-navy">{s.full_name}</span>
                    </div>
                  </td>
                  <td className="text-slate-500 text-sm">{s.gender || '—'}</td>
                  <td>
                    {s.guardians?.length > 0 ? (
                      <div className="flex items-center gap-1.5">
                        <CheckCircle2 size={13} className="text-emerald-500" />
                        <span className="text-xs text-slate-500">
                          {s.guardians.length} contact{s.guardians.length > 1 ? 's' : ''}
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <AlertCircle size={13} className="text-amber-400" />
                        <span className="text-xs text-amber-600">No guardian</span>
                      </div>
                    )}
                  </td>
                  <td>
                    <span className={`badge ${STATUS_BADGE[s.status] ?? 'badge-slate'} capitalize`}>
                      {s.status}
                    </span>
                  </td>
                  <td>
                    <Link
                      to={`/staff/students/${s.id}`}
                      className="btn-secondary btn-sm flex items-center gap-1">
                      <Eye size={12} /> View
                    </Link>
                  </td>
                </tr>
              ))}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-16">
                    <Users size={36} className="mx-auto text-slate-200 mb-3" />
                    <div className="font-semibold text-slate-400">No students found</div>
                    <p className="text-xs text-slate-300 mt-1">
                      {search || statusF
                        ? 'Try adjusting your search or filter.'
                        : 'Register your first student to get started.'}
                    </p>
                    {!search && !statusF && (
                      <button onClick={() => setShowAdd(true)} className="btn-primary mx-auto mt-4">
                        <Plus size={15} /> Register Student
                      </button>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {showAdd && <AddStudentModal onClose={() => setShowAdd(false)} />}
    </div>
  )
}
