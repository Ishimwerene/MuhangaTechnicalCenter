import { useState, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
// @ts-ignore
import Pagination, { usePagination } from '@/components/ui/Pagination'
import {
  Users, Plus, Search, TrendingUp, X, Eye,
  CheckCircle2, AlertCircle, BookOpen, Phone,
  User, GraduationCap, Sparkles, ChevronRight,
  ArrowLeft, Building2, Hash,
} from 'lucide-react'
import {
  getStudents, registerStudent, getYears, getClasses,
  getNextStudentNumber, getEnrolments,
} from '@/api/academic'
import api from '@/api/client'
import clsx from 'clsx'

const STATUS_BADGE = {
  active:      'badge-green',
  graduated:   'badge-blue',
  transferred: 'badge-amber',
  withdrawn:   'badge-red',
}

// ── Phone validation ───────────────────────────────────────────
// Valid Rwanda mobile: +2507X xxxxxxx  (total 12 chars, starts +2507 then 2,3,8,9)
const PHONE_REGEX = /^\+2507[2389]\d{7}$/
function validatePhone(value) {
  if (!value || !value.trim()) return 'Phone number is required'
  const v = value.trim()
  if (!v.startsWith('+250')) return 'Must start with +250 (e.g. +250789468031)'
  if (!PHONE_REGEX.test(v))  return 'Enter a valid Rwandan mobile: +2507X xxxxxxx (12 digits total)'
  return true
}

// ── Add Student Modal ──────────────────────────────────────────
function AddStudentModal({ onClose, preselectedClass }) {
  const qc = useQueryClient()
  const scrollRef = useRef(null)

  // If a class is preselected, enrolment is ON and class is locked
  const [enrolInClass, setEnrolInClass] = useState(!!preselectedClass)
  const [selectedYear, setSelectedYear] = useState('')

  const { register, handleSubmit, formState: { errors }, watch } = useForm({
    defaultValues: {
      gender:                '',
      guardian_relationship: 'Father',
      class_id:              preselectedClass?.id ? String(preselectedClass.id) : '',
      enrolment_date:        new Date().toISOString().split('T')[0],
    },
  })

  const onError = () => {
    scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
    toast.error('Please fill in the required fields.')
  }

  const { data: nextNumData } = useQuery({
    queryKey: ['next-student-number'],
    queryFn:  getNextStudentNumber,
    staleTime: 0,
  })
  const previewNumber = nextNumData?.data?.student_number ?? '…'

  const { data: yearsData } = useQuery({ queryKey: ['years'], queryFn: getYears })
  const years    = (yearsData?.data?.results || yearsData?.data || []).filter(y => y.status === 'open')
  const openYear = years[0]

  const { data: classesData } = useQuery({
    queryKey: ['classes', selectedYear || openYear?.id],
    queryFn:  () => getClasses(selectedYear || openYear?.id),
    enabled:  !!(selectedYear || openYear?.id) && !preselectedClass,
  })
  const classes = classesData?.data?.results || classesData?.data || []

  const mutation = useMutation({
    mutationFn: (data) => registerStudent({
      full_name:             data.full_name.trim(),
      gender:                data.gender || '',
      date_of_birth:         data.date_of_birth || null,
      guardian_name:         data.guardian_name?.trim()  || '',
      guardian_phone:        data.guardian_phone?.trim() || '',
      guardian_email:        data.guardian_email?.trim() || '',
      guardian_relationship: data.guardian_relationship  || '',
      class_id:       enrolInClass ? parseInt(data.class_id) : null,
      enrolment_date: enrolInClass ? (data.enrolment_date || new Date().toISOString().split('T')[0]) : null,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['students'] })
      qc.invalidateQueries({ queryKey: ['next-student-number'] })
      qc.invalidateQueries({ queryKey: ['class-students', preselectedClass?.id] })
      qc.invalidateQueries({ queryKey: ['classes'] })
      toast.success('Student registered successfully.')
      onClose()
    },
    onError: (err) => {
      const d = err?.response?.data
      const msg = d?.full_name?.[0] || d?.guardian_phone?.[0] || d?.detail
      toast.error(msg || 'Registration failed. Check all required fields.')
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
                {preselectedClass
                  ? <>Adding to class <strong>{preselectedClass.label}</strong></>
                  : 'Fill in student details, guardian contact and optional class enrolment'}
              </div>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
        </div>

        <form onSubmit={handleSubmit(d => mutation.mutate(d), onError)}>
          <div ref={scrollRef} className="modal-body space-y-5 max-h-[65vh] overflow-y-auto">

            {/* ── Student Details ── */}
            <div>
              <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                <User size={12} /> Student Details
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="field-label">Student Number</label>
                  <div className="flex items-center gap-3 bg-teal-50 border border-teal-200 px-4 py-2.5 rounded-lg">
                    <Sparkles size={15} className="text-teal-500 flex-shrink-0" />
                    <span className="font-bold text-navy text-lg font-mono tracking-wider">{previewNumber}</span>
                    <span className="text-teal-600 text-xs ml-1 font-medium">Auto-generated on save</span>
                  </div>
                </div>
                <div>
                  <label className="field-label">Full Name *</label>
                  <input
                    className={`input ${errors.full_name ? 'input-error' : ''}`}
                    placeholder="e.g. Uwimana Jean"
                    {...register('full_name', { required: 'Full name is required' })}
                  />
                  {errors.full_name && <p className="text-red-500 text-xs mt-1">{errors.full_name.message}</p>}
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
                  <input type="date" className="input" {...register('date_of_birth')} />
                </div>
              </div>
            </div>

            {/* ── Parent / Guardian — always shown, phone MANDATORY ── */}
            <div className="border-t border-slate-100 pt-5">
              <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                <Phone size={12} /> Parent / Guardian
                <span className="text-red-500 text-xs font-normal normal-case">(required)</span>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="field-label">Guardian Full Name *</label>
                  <input
                    className={`input ${errors.guardian_name ? 'input-error' : ''}`}
                    placeholder="Parent or guardian name"
                    {...register('guardian_name', { required: 'Guardian name is required' })}
                  />
                  {errors.guardian_name && <p className="text-red-500 text-xs mt-1">{errors.guardian_name.message}</p>}
                </div>
                <div>
                  <label className="field-label">
                    Phone Number *
                    <span className="text-slate-400 font-normal ml-1 text-xs">+2507XXXXXXXX (12 digits)</span>
                  </label>
                  <input
                    className={`input font-mono ${errors.guardian_phone ? 'input-error' : ''}`}
                    placeholder="+250789468031"
                    {...register('guardian_phone', { validate: validatePhone })}
                  />
                  {errors.guardian_phone
                    ? <p className="text-red-500 text-xs mt-1">{errors.guardian_phone.message}</p>
                    : <p className="text-slate-400 text-xs mt-1">Must be +2507X followed by 7 digits (e.g. +250789468031)</p>
                  }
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
                  <label className="field-label">Guardian Email <span className="text-slate-400 font-normal">(optional)</span></label>
                  <input type="email" className="input" placeholder="optional" {...register('guardian_email')} />
                </div>
              </div>
            </div>

            {/* ── Class Enrolment ── */}
            <div className="border-t border-slate-100 pt-5">
              <div className="flex items-center justify-between mb-3">
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                  <BookOpen size={12} /> Class Enrolment
                </div>
                {!preselectedClass && (
                  <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={enrolInClass}
                      onChange={e => setEnrolInClass(e.target.checked)}
                      className="w-4 h-4 accent-teal-500"
                    />
                    Enrol in a class now
                  </label>
                )}
              </div>

              {/* Preselected class — locked, can't change */}
              {preselectedClass ? (
                <div className="flex items-center gap-3 bg-teal-50 border border-teal-200 rounded-xl p-4">
                  <div className="w-10 h-10 rounded-lg bg-teal-500 flex items-center justify-center flex-shrink-0">
                    <Building2 size={18} className="text-white" />
                  </div>
                  <div>
                    <div className="font-bold text-navy text-base">{preselectedClass.label}</div>
                    <div className="text-xs text-teal-600 mt-0.5">Student will be enrolled in this class</div>
                  </div>
                  <input type="hidden" value={preselectedClass.id} {...register('class_id')} />
                </div>
              ) : enrolInClass ? (
                <div className="grid grid-cols-2 gap-4">
                  {years.length > 1 && (
                    <div className="col-span-2">
                      <label className="field-label">Academic Year</label>
                      <select className="input" value={selectedYear} onChange={e => setSelectedYear(e.target.value)}>
                        {years.map(y => <option key={y.id} value={y.id}>{y.label}</option>)}
                      </select>
                    </div>
                  )}
                  <div className="col-span-2">
                    <label className="field-label">Class *</label>
                    <select
                      className={`input ${errors.class_id ? 'input-error' : ''}`}
                      {...register('class_id', { validate: v => !enrolInClass || v ? true : 'Select a class' })}
                    >
                      <option value="">— Select class —</option>
                      {classes.map(c => (
                        <option key={c.id} value={c.id}>{c.label} ({c.student_count ?? 0} students)</option>
                      ))}
                    </select>
                    {errors.class_id && <p className="text-red-500 text-xs mt-1">{errors.class_id.message}</p>}
                    {classes.length === 0 && (
                      <p className="text-amber-600 text-xs mt-1 flex items-center gap-1">
                        <AlertCircle size={12} /> No classes found. Create classes first.
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="field-label">Enrolment Date</label>
                    <input type="date" className="input" defaultValue={new Date().toISOString().split('T')[0]} {...register('enrolment_date')} />
                  </div>
                </div>
              ) : (
                <div className="alert-info flex gap-2">
                  <AlertCircle size={14} className="flex-shrink-0 mt-0.5 text-blue-500" />
                  <span className="text-sm">You can assign this student to a class later from the student detail page.</span>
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

// ── Class Card ─────────────────────────────────────────────────
function ClassCard({ cls, onClick }) {
  const count = cls.student_count ?? 0
  return (
    <button
      onClick={onClick}
      className="card hover:shadow-card-hover transition-all duration-200 text-left group w-full"
    >
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-xl bg-navy flex items-center justify-center flex-shrink-0 group-hover:bg-teal-500 transition-colors">
          <Building2 size={22} className="text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-bold text-navy text-xl">{cls.label}</div>
          <div className="flex items-center gap-3 mt-1 flex-wrap">
            <span className="text-xs text-slate-500 flex items-center gap-1">
              <Users size={11} /> {count} student{count !== 1 ? 's' : ''}
            </span>
            <span className="text-xs text-slate-400">{cls.year_label}</span>
          </div>
        </div>
        <ChevronRight size={18} className="text-slate-300 group-hover:text-teal-500 flex-shrink-0" />
      </div>
    </button>
  )
}

// ── Students in a class ────────────────────────────────────────
function ClassStudentsView({ cls, onBack }) {
  const [showAdd, setShowAdd] = useState(false)
  const [search,  setSearch]  = useState('')

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['class-students', cls.id],
    queryFn:  () => api.get('/academic/enrolments/', { params: { class_id: cls.id, status: 'active' } }),
  })

  const enrolments = data?.data?.results || data?.data || []

  const filtered = enrolments.filter(e =>
    !search ||
    e.student_name?.toLowerCase().includes(search.toLowerCase()) ||
    e.student_no?.toLowerCase().includes(search.toLowerCase())
  )

  const { page, setPage, pageCount, paginated: pagedEnrol } = usePagination(filtered, 30)

  return (
    <div className="space-y-5 max-w-6xl">
      {/* Header */}
      <div className="page-header">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="btn-secondary flex items-center gap-1.5">
            <ArrowLeft size={14} /> All Classes
          </button>
          <div>
            <h1 className="page-title">Class {cls.label}</h1>
            <p className="page-subtitle">{cls.year_label} · {enrolments.length} student{enrolments.length !== 1 ? 's' : ''}</p>
          </div>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-primary">
          <Plus size={15} /> Add Student to {cls.label}
        </button>
      </div>

      {/* Search + table */}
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
          <span className="text-xs text-slate-400 ml-auto">{filtered.length} student{filtered.length !== 1 ? 's' : ''}</span>
        </div>

        {isLoading ? (
          <div className="p-8 animate-pulse space-y-3">{[1,2,3,4,5].map(i => <div key={i} className="h-12 bg-slate-100 rounded" />)}</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Student No.</th>
                <th>Full Name</th>
                <th>Gender</th>
                <th>Enrolled</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {pagedEnrol.map((e, idx) => (
                <tr key={e.id}>
                  <td className="text-slate-400 text-xs">{(page - 1) * 30 + idx + 1}</td>
                  <td className="font-mono text-xs text-slate-500">{e.student_no}</td>
                  <td>
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 text-xs font-bold flex-shrink-0">
                        {e.student_name?.[0]?.toUpperCase() ?? '?'}
                      </div>
                      <span className="font-semibold text-navy">{e.student_name}</span>
                    </div>
                  </td>
                  <td className="text-slate-500 text-sm">—</td>
                  <td className="text-xs text-slate-400">{e.enrolment_date || '—'}</td>
                  <td>
                    <Link to={`/staff/students/${e.student}`} className="btn-secondary btn-sm flex items-center gap-1">
                      <Eye size={12} /> View
                    </Link>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-14">
                    <Users size={32} className="mx-auto text-slate-200 mb-3" />
                    <div className="font-semibold text-slate-400">
                      {search ? 'No students match your search.' : 'No students in this class yet.'}
                    </div>
                    {!search && (
                      <button onClick={() => setShowAdd(true)} className="btn-primary mx-auto mt-4">
                        <Plus size={15} /> Add First Student
                      </button>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
        <div className="px-4">
          <Pagination page={page} pageCount={pageCount} onPage={setPage} total={filtered.length} pageSize={30} />
        </div>
      </div>

      {showAdd && (
        <AddStudentModal
          onClose={() => { setShowAdd(false); refetch() }}
          preselectedClass={cls}
        />
      )}
    </div>
  )
}

// ── Main Page ───────────────────────────────────────────────────
export default function Students() {
  const [view,       setView]      = useState('classes')  // 'classes' | 'all'
  const [showAdd,    setShowAdd]   = useState(false)
  const [search,     setSearch]    = useState('')
  const [statusF,    setStatusF]   = useState('')
  const [selectedCls, setSelectedCls] = useState(null)

  // All students (for flat view)
  const { data: studentsData, isLoading: loadingStudents } = useQuery({
    queryKey: ['students'],
    queryFn:  () => getStudents({}),
    enabled:  view === 'all',
  })
  const students = studentsData?.data?.results || studentsData?.data || []

  // All classes with student counts
  const { data: classesData, isLoading: loadingClasses } = useQuery({
    queryKey: ['classes-with-counts'],
    queryFn:  () => api.get('/academic/classes/'),
    enabled:  view === 'classes',
  })
  const allClasses = classesData?.data?.results || classesData?.data || []

  // Filtered + paged — MUST be called before any early return (Rules of Hooks)
  const filtered = students.filter(s => {
    const matchSearch = !search ||
      s.full_name?.toLowerCase().includes(search.toLowerCase()) ||
      s.student_number?.toLowerCase().includes(search.toLowerCase())
    const matchStatus = !statusF || s.status === statusF
    return matchSearch && matchStatus
  })
  const { page: sPage, setPage: setSPage, pageCount: sPageCount, paginated: pagedStudents } = usePagination(filtered, 30)

  const counts = {
    active:      students.filter(s => s.status === 'active').length,
    graduated:   students.filter(s => s.status === 'graduated').length,
    transferred: students.filter(s => s.status === 'transferred').length,
    withdrawn:   students.filter(s => s.status === 'withdrawn').length,
  }

  // If a class is selected, show its students (after all hooks)
  if (selectedCls) {
    return <ClassStudentsView cls={selectedCls} onBack={() => setSelectedCls(null)} />
  }

  return (
    <div className="space-y-5 max-w-6xl">

      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Students</h1>
          <p className="page-subtitle">Browse by class or view all students</p>
        </div>
        <div className="flex items-center gap-3">
          {/* View toggle */}
          <div className="flex border border-slate-200 rounded-lg overflow-hidden">
            <button
              onClick={() => setView('classes')}
              className={clsx('px-3 py-1.5 text-sm font-semibold transition-colors flex items-center gap-1.5',
                view === 'classes' ? 'bg-navy text-white' : 'bg-white text-slate-500 hover:bg-slate-50')}
            >
              <Building2 size={13} /> By Class
            </button>
            <button
              onClick={() => setView('all')}
              className={clsx('px-3 py-1.5 text-sm font-semibold transition-colors flex items-center gap-1.5',
                view === 'all' ? 'bg-navy text-white' : 'bg-white text-slate-500 hover:bg-slate-50')}
            >
              <Users size={13} /> All Students
            </button>
          </div>
          <Link to="/staff/students/promote" className="btn-secondary flex items-center gap-2">
            <TrendingUp size={15} /> Promote
          </Link>
          <button onClick={() => setShowAdd(true)} className="btn-primary">
            <Plus size={15} /> Add Student
          </button>
        </div>
      </div>

      {/* ── BY CLASS VIEW ── */}
      {view === 'classes' && (
        <>
          {loadingClasses ? (
            <div className="animate-pulse space-y-3">{[1,2,3].map(i => <div key={i} className="h-20 bg-slate-100 rounded-xl" />)}</div>
          ) : allClasses.length === 0 ? (
            <div className="card text-center py-16">
              <Building2 size={36} className="mx-auto text-slate-200 mb-3" />
              <div className="font-semibold text-slate-400">No classes yet</div>
              <p className="text-xs text-slate-300 mt-1">Create classes in the Classes page first.</p>
            </div>
          ) : (
            <>
              <div className="alert-info flex gap-2">
                <AlertCircle size={15} className="text-blue-500 flex-shrink-0 mt-0.5" />
                <span className="text-sm">
                  Click a class to view its students and add new ones directly into that class.
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {allClasses.map(cls => (
                  <ClassCard key={cls.id} cls={cls} onClick={() => setSelectedCls(cls)} />
                ))}
              </div>
            </>
          )}
        </>
      )}

      {/* ── ALL STUDENTS VIEW ── */}
      {view === 'all' && (
        <>
          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Active',      value: counts.active,      color: 'bg-teal-500',  status: 'active' },
              { label: 'Graduated',   value: counts.graduated,   color: 'bg-blue-500',  status: 'graduated' },
              { label: 'Transferred', value: counts.transferred, color: 'bg-amber-500', status: 'transferred' },
              { label: 'Withdrawn',   value: counts.withdrawn,   color: 'bg-slate-400', status: 'withdrawn' },
            ].map(s => (
              <button key={s.label}
                onClick={() => setStatusF(statusF === s.status ? '' : s.status)}
                className={clsx('card-tight flex items-center gap-3 text-left transition-all',
                  statusF === s.status && 'ring-2 ring-teal-500')}>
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
                <button onClick={() => setStatusF('')}
                  className="flex items-center gap-1.5 text-xs text-teal-600 font-semibold bg-teal-50 border border-teal-200 px-3 py-1.5 hover:bg-teal-100 transition-colors">
                  <X size={12} /> Clear: {statusF}
                </button>
              )}
              <span className="text-xs text-slate-400 ml-auto">{filtered.length} students</span>
            </div>

            {loadingStudents ? (
              <div className="p-8 animate-pulse space-y-3">{[1,2,3,4,5].map(i => <div key={i} className="h-12 bg-slate-100 rounded" />)}</div>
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
                  {pagedStudents.map(s => (
                    <tr key={s.id}>
                      <td className="font-mono text-xs text-slate-500">{s.student_number}</td>
                      <td>
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 text-xs font-bold flex-shrink-0">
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
                            <span className="text-xs text-slate-500">{s.guardians.length} contact{s.guardians.length > 1 ? 's' : ''}</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <AlertCircle size={13} className="text-amber-400" />
                            <span className="text-xs text-amber-600">No guardian</span>
                          </div>
                        )}
                      </td>
                      <td>
                        <span className={`badge ${STATUS_BADGE[s.status] ?? 'badge-slate'} capitalize`}>{s.status}</span>
                      </td>
                      <td>
                        <Link to={`/staff/students/${s.id}`} className="btn-secondary btn-sm flex items-center gap-1">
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
            <div className="px-4">
              <Pagination page={sPage} pageCount={sPageCount} onPage={setSPage} total={filtered.length} pageSize={30} />
            </div>
          </div>
        </>
      )}

      {showAdd && <AddStudentModal onClose={() => setShowAdd(false)} />}
    </div>
  )
}
