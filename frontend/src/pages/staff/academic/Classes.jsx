import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import {
  BookOpen, Plus, Search, X, UserCheck, Trash2,
  Users, ChevronDown, ChevronUp,
} from 'lucide-react'
import {
  getYears, getProgrammes, getLevels, getClasses,
  createClass, deleteClass, assignTeacher, getTeachers,
} from '@/api/academic'
import clsx from 'clsx'

// ── New Class Modal ─────────────────────────────────────────────
function NewClassModal({ onClose }) {
  const qc = useQueryClient()
  const { register, handleSubmit, watch, formState: { errors } } = useForm()

  const { data: yearsData }      = useQuery({ queryKey: ['years'],      queryFn: getYears })
  const { data: programmesData } = useQuery({ queryKey: ['programmes'], queryFn: getProgrammes })
  const { data: levelsData }     = useQuery({ queryKey: ['levels'],     queryFn: getLevels })

  const years      = (yearsData?.data?.results      || yearsData?.data      || []).filter(y => y.status === 'open')
  const programmes = programmesData?.data?.results  || programmesData?.data  || []
  const levels     = levelsData?.data?.results      || levelsData?.data      || []

  const watchProg   = watch('programme')
  const watchLevel  = watch('level')
  const watchStream = watch('stream')
  const watchYear   = watch('academic_year')

  const progName  = programmes.find(p => p.id === parseInt(watchProg))?.code || ''
  const levelName = levels.find(l => l.id === parseInt(watchLevel))?.code || ''
  const preview   = progName && levelName && watchStream ? `${progName} ${levelName} ${watchStream.toUpperCase()}` : ''

  const mutation = useMutation({
    mutationFn: (data) => createClass({
      academic_year: parseInt(data.academic_year),
      programme:     parseInt(data.programme),
      level:         parseInt(data.level),
      stream:        data.stream.toUpperCase(),
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['classes'] })
      toast.success('Class created.')
      onClose()
    },
    onError: (err) => toast.error(err?.response?.data?.non_field_errors?.[0] || 'Failed to create class.'),
  })

  return (
    <div className="modal-overlay">
      <div className="modal-box">
        <div className="modal-header">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-teal-50 flex items-center justify-center">
              <BookOpen size={18} className="text-teal-600" />
            </div>
            <div>
              <div className="font-bold text-navy">Create New Class</div>
              <div className="text-xs text-slate-400">Select year, programme, level and stream</div>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit(d => mutation.mutate(d))}>
          <div className="modal-body space-y-4">
            <div>
              <label className="field-label">Academic Year *</label>
              <select className={`input ${errors.academic_year ? 'input-error' : ''}`}
                {...register('academic_year', { required: 'Required' })}>
                <option value="">— Select open year —</option>
                {years.map(y => <option key={y.id} value={y.id}>{y.label}</option>)}
              </select>
              {years.length === 0 && (
                <p className="text-amber-600 text-xs mt-1">No open academic year. Create one first.</p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="field-label">Programme *</label>
                <select className={`input ${errors.programme ? 'input-error' : ''}`}
                  {...register('programme', { required: 'Required' })}>
                  <option value="">— Select —</option>
                  {programmes.map(p => <option key={p.id} value={p.id}>{p.code} – {p.name}</option>)}
                </select>
              </div>
              <div>
                <label className="field-label">Level *</label>
                <select className={`input ${errors.level ? 'input-error' : ''}`}
                  {...register('level', { required: 'Required' })}>
                  <option value="">— Select —</option>
                  {levels.map(l => <option key={l.id} value={l.id}>{l.code}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="field-label">Stream *</label>
              <input className={`input ${errors.stream ? 'input-error' : ''}`}
                placeholder="e.g. A or B"
                maxLength={5}
                {...register('stream', { required: 'Required' })} />
              <p className="text-xs text-slate-400 mt-1">Single letter — A, B, C, etc.</p>
            </div>

            {preview && (
              <div className="bg-teal-50 border border-teal-200 rounded-lg px-4 py-3 flex items-center gap-2">
                <BookOpen size={15} className="text-teal-600" />
                <span className="text-sm text-teal-800">Class label preview:</span>
                <span className="font-bold text-navy text-sm">{preview}</span>
              </div>
            )}
          </div>
          <div className="modal-footer">
            <button type="submit" disabled={mutation.isPending || years.length === 0} className="btn-primary">
              {mutation.isPending ? 'Creating…' : 'Create Class'}
            </button>
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Assign Teacher Modal ────────────────────────────────────────
function AssignTeacherModal({ classItem, onClose }) {
  const qc = useQueryClient()
  const { register, handleSubmit } = useForm()

  const { data: teachersData } = useQuery({ queryKey: ['teachers'], queryFn: getTeachers })
  const teachers = teachersData?.data?.results || teachersData?.data || []

  const mutation = useMutation({
    mutationFn: (data) => assignTeacher({
      teacher:          parseInt(data.teacher),
      class_def:        classItem.id,
      is_class_teacher: data.is_class_teacher === true || data.is_class_teacher === 'true',
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['classes'] })
      toast.success('Teacher assigned.')
      onClose()
    },
    onError: (err) => toast.error(err?.response?.data?.non_field_errors?.[0] || 'Assignment failed.'),
  })

  return (
    <div className="modal-overlay">
      <div className="modal-box max-w-sm">
        <div className="modal-header">
          <div className="flex items-center gap-3">
            <UserCheck size={18} className="text-teal-600" />
            <div>
              <div className="font-bold text-navy">Assign Teacher</div>
              <div className="text-xs text-slate-400">{classItem.label}</div>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit(d => mutation.mutate(d))}>
          <div className="modal-body space-y-4">
            <div>
              <label className="field-label">Teacher *</label>
              <select className="input" {...register('teacher', { required: true })}>
                <option value="">— Select teacher —</option>
                {teachers.map(t => (
                  <option key={t.id} value={t.id}>{t.full_name}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-3">
              <input type="checkbox" id="class_teacher" className="w-4 h-4 accent-teal-500"
                {...register('is_class_teacher')} />
              <label htmlFor="class_teacher" className="text-sm text-slate-700">
                Set as Class Teacher (form teacher)
              </label>
            </div>
          </div>
          <div className="modal-footer">
            <button type="submit" disabled={mutation.isPending} className="btn-primary">
              {mutation.isPending ? 'Assigning…' : 'Assign Teacher'}
            </button>
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Main Page ───────────────────────────────────────────────────
export default function Classes() {
  const [showNew,       setShowNew]       = useState(false)
  const [assigning,     setAssigning]     = useState(null)
  const [filterYear,    setFilterYear]    = useState('')
  const [filterProg,    setFilterProg]    = useState('')
  const [search,        setSearch]        = useState('')
  const [expanded,      setExpanded]      = useState(null)

  const qc = useQueryClient()

  const { data: yearsData }      = useQuery({ queryKey: ['years'],      queryFn: getYears })
  const { data: programmesData } = useQuery({ queryKey: ['programmes'], queryFn: getProgrammes })

  const { data: classesData, isLoading } = useQuery({
    queryKey: ['classes', filterYear],
    queryFn:  () => getClasses(filterYear || undefined),
  })

  const years      = yearsData?.data?.results      || yearsData?.data      || []
  const programmes = programmesData?.data?.results || programmesData?.data  || []
  const classes    = classesData?.data?.results    || classesData?.data     || []

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteClass(id),
    onSuccess:  () => { qc.invalidateQueries({ queryKey: ['classes'] }); toast.success('Class deleted.') },
    onError:    () => toast.error('Cannot delete class with enrolled students.'),
  })

  const filtered = classes.filter(c => {
    const matchProg   = !filterProg || c.programme === parseInt(filterProg)
    const matchSearch = !search || c.label?.toLowerCase().includes(search.toLowerCase())
    return matchProg && matchSearch
  })

  const totalStudents = classes.reduce((sum, c) => sum + (c.student_count || 0), 0)

  return (
    <div className="space-y-5 max-w-6xl">

      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Classes</h1>
          <p className="page-subtitle">Class definitions by academic year, programme and stream</p>
        </div>
        <button onClick={() => setShowNew(true)} className="btn-primary">
          <Plus size={15} /> New Class
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="card-tight flex items-center gap-3">
          <div className="stat-icon bg-teal-500 w-10 h-10 rounded-lg">
            <BookOpen size={18} className="text-white" />
          </div>
          <div>
            <div className="text-xl font-bold text-navy">{classes.length}</div>
            <div className="text-xs text-slate-400">Total Classes</div>
          </div>
        </div>
        <div className="card-tight flex items-center gap-3">
          <div className="stat-icon bg-indigo-500 w-10 h-10 rounded-lg">
            <Users size={18} className="text-white" />
          </div>
          <div>
            <div className="text-xl font-bold text-navy">{totalStudents}</div>
            <div className="text-xs text-slate-400">Students Enrolled</div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="card p-0 overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-wrap items-center gap-3">
          <select className="input max-w-[200px] py-1.5 text-sm"
            value={filterYear} onChange={e => setFilterYear(e.target.value)}>
            <option value="">All Academic Years</option>
            {years.map(y => <option key={y.id} value={y.id}>{y.label}</option>)}
          </select>

          <select className="input max-w-[200px] py-1.5 text-sm"
            value={filterProg} onChange={e => setFilterProg(e.target.value)}>
            <option value="">All Programmes</option>
            {programmes.map(p => <option key={p.id} value={p.id}>{p.code} – {p.name}</option>)}
          </select>

          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className="input pl-8 py-1.5 text-sm w-48"
              placeholder="Search classes…"
              value={search} onChange={e => setSearch(e.target.value)} />
          </div>

          <span className="text-xs text-slate-400 ml-auto">{filtered.length} classes</span>
        </div>

        {isLoading ? (
          <div className="p-8">
            <div className="animate-pulse space-y-3">
              {[1,2,3,4].map(i => <div key={i} className="h-12 bg-slate-100 rounded" />)}
            </div>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Class</th>
                <th>Academic Year</th>
                <th>Programme</th>
                <th>Level</th>
                <th>Stream</th>
                <th>Students</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(c => (
                <>
                  <tr key={c.id}
                    className={clsx('cursor-pointer', expanded === c.id && 'bg-teal-50/50')}>
                    <td>
                      <span className="font-bold text-navy text-base">{c.label}</span>
                    </td>
                    <td>
                      <span className={`badge ${c.year_label?.includes('open') ? 'badge-green' : 'badge-slate'}`}>
                        {c.year_label}
                      </span>
                    </td>
                    <td>{c.programme_name}</td>
                    <td><span className="badge badge-blue">{c.level_code}</span></td>
                    <td className="font-mono font-bold text-teal-600">{c.stream}</td>
                    <td>
                      <span className="flex items-center gap-1.5">
                        <Users size={13} className="text-slate-300" />
                        <span className="font-semibold">{c.student_count ?? 0}</span>
                      </span>
                    </td>
                    <td>
                      <div className="flex items-center gap-1.5">
                        <button onClick={() => setAssigning(c)}
                          className="btn-secondary btn-sm flex items-center gap-1">
                          <UserCheck size={12} /> Assign Teacher
                        </button>
                        <button
                          onClick={() => setExpanded(expanded === c.id ? null : c.id)}
                          className="btn-secondary btn-sm">
                          {expanded === c.id ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                        </button>
                        {(c.student_count ?? 0) === 0 && (
                          <button
                            onClick={() => window.confirm(`Delete class ${c.label}?`) && deleteMutation.mutate(c.id)}
                            className="btn-secondary btn-sm text-red-500 hover:bg-red-50">
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>

                  {expanded === c.id && (
                    <tr key={`exp-${c.id}`} className="bg-teal-50/40">
                      <td colSpan={7} className="px-6 py-3">
                        <div className="text-xs text-slate-500 space-y-1">
                          <div><span className="font-semibold text-navy">Class ID:</span> {c.id}</div>
                          <div><span className="font-semibold text-navy">Full Label:</span> {c.label}</div>
                          <div><span className="font-semibold text-navy">Programme:</span> {c.programme_name} ({c.programme_code})</div>
                          <div><span className="font-semibold text-navy">Level:</span> {c.level_code}</div>
                          <div><span className="font-semibold text-navy">Academic Year:</span> {c.year_label}</div>
                          <div><span className="font-semibold text-navy">Students Enrolled:</span> {c.student_count ?? 0}</div>
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              ))}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-16">
                    <BookOpen size={36} className="mx-auto text-slate-200 mb-3" />
                    <div className="font-semibold text-slate-400">No classes found</div>
                    <p className="text-xs text-slate-300 mt-1">
                      {search || filterYear || filterProg
                        ? 'Try adjusting your filters.'
                        : 'Create your first class to get started.'}
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {showNew  && <NewClassModal onClose={() => setShowNew(false)} />}
      {assigning && <AssignTeacherModal classItem={assigning} onClose={() => setAssigning(null)} />}
    </div>
  )
}
