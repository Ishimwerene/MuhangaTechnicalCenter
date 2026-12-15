import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm, Controller } from 'react-hook-form'
import toast from 'react-hot-toast'
import {
  BookMarked, Plus, Search, X, Edit2, Trash2,
  UserCheck, CheckCircle2, Hash, Layers,
} from 'lucide-react'
import api from '@/api/client'
import { getTeachers, getClasses, getProgrammes } from '@/api/academic'
import clsx from 'clsx'
import Pagination, { usePagination } from '@/components/ui/Pagination'

const getSubjects    = (programmeId) => api.get('/academic/subjects/', { params: programmeId ? { programme: programmeId } : {} })
const getAssignments = ()            => api.get('/academic/subject-assignments/')

// ── Add / Edit Subject Modal ────────────────────────────────────
function SubjectModal({ item, onClose }) {
  const qc = useQueryClient()
  const isEdit = !!item

  const { data: progsData } = useQuery({ queryKey: ['programmes'], queryFn: getProgrammes })
  const programmes = progsData?.data?.results || progsData?.data || []

  // Current programme IDs for this subject — ensure they are integers
  const defaultProgIds = (item?.programmes || []).map(id => parseInt(id))

  const { register, handleSubmit, control, formState: { errors } } = useForm({
    defaultValues: {
      name:        item?.name        || '',
      code:        item?.code        || '',
      description: item?.description || '',
      is_active:   item?.is_active   !== false,
      max_marks:   item?.max_marks   || 100,
      mark_mode:   item?.mark_mode   || 'direct',
      programmes:  defaultProgIds,
    },
  })

  const mutation = useMutation({
    mutationFn: (data) => {
      const payload = {
        name:        data.name.trim(),
        code:        data.code?.trim() || '',
        description: data.description?.trim() || '',
        is_active:   data.is_active === true || data.is_active === 'true',
        max_marks:   parseInt(data.max_marks) || 100,
        mark_mode:   data.mark_mode || 'direct',
        programmes:  (data.programmes || []).map(id => parseInt(id)).filter(Boolean),
      }
      return isEdit
        ? api.patch(`/academic/subjects/${item.id}/`, payload)
        : api.post('/academic/subjects/', payload)
    },
    onSuccess: () => {
      // Invalidate ALL subject queries regardless of programme filter
      qc.invalidateQueries({ queryKey: ['subjects'], exact: false })
      toast.success(isEdit ? 'Subject updated.' : 'Subject added.')
      onClose()
    },
    onError: (err) => {
      const d = err?.response?.data
      console.error('Subject save error:', err?.response?.status, d)
      if (d && typeof d === 'object') {
        const firstKey = Object.keys(d)[0]
        const msg = Array.isArray(d[firstKey]) ? d[firstKey][0] : (typeof d[firstKey] === 'string' ? d[firstKey] : JSON.stringify(d[firstKey]))
        toast.error(`Error (${firstKey}): ${msg}`)
      } else if (err?.response?.status === 500) {
        toast.error('Server error (500) — the migration may not have run. Run: python manage.py migrate')
      } else {
        toast.error(`Save failed (${err?.response?.status || 'network error'})`)
      }
    },
  })

  return (
    <div className="modal-overlay">
      <div className="modal-box max-w-lg">
        <div className="modal-header">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-teal-50 flex items-center justify-center">
              <BookMarked size={16} className="text-teal-600" />
            </div>
            <div>
              <div className="font-bold text-navy">{isEdit ? 'Edit Subject' : 'Add Subject'}</div>
              <div className="text-xs text-slate-400">Subject or module — select which programmes offer it</div>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
        </div>

        <form onSubmit={handleSubmit(d => mutation.mutate(d))}>
          <div className="modal-body space-y-4">

            {/* Name + Code */}
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="field-label">Subject Name *</label>
                <input className={`input ${errors.name ? 'input-error' : ''}`}
                  placeholder="e.g. Python Programming"
                  {...register('name', { required: 'Subject name is required' })} />
                {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
              </div>
              <div>
                <label className="field-label">Code * <span className="text-slate-400 font-normal">(e.g. PY101, JS001)</span></label>
                <input className={`input ${errors.code ? 'input-error' : ''}`} placeholder="e.g. PY101"
                  {...register('code', { required: 'Subject code is required' })} />
                {errors.code && <p className="text-red-500 text-xs mt-1">{errors.code.message}</p>}
              </div>
              <div className="flex items-center gap-3 mt-6">
                <input type="checkbox" id="subj_active" className="w-4 h-4 accent-teal-500"
                  {...register('is_active')} />
                <label htmlFor="subj_active" className="text-sm text-slate-700">Subject is active</label>
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="field-label">Description</label>
              <textarea rows={2} className="input resize-none"
                placeholder="Brief description…"
                {...register('description')} />
            </div>

            {/* Max Marks + Mark Mode */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="field-label">Maximum Marks *</label>
                <input type="number" min={1} max={1000} className="input"
                  {...register('max_marks', { required: true, min: 1 })} />
                <p className="text-xs text-slate-400 mt-1">Total marks for this subject (e.g. 100, 120, 80)</p>
              </div>
              <div>
                <label className="field-label">Mark Recording Mode</label>
                <select className="input" {...register('mark_mode')}>
                  <option value="direct">Direct Total</option>
                  <option value="components">Component Marks</option>
                </select>
                <p className="text-xs text-slate-400 mt-1">
                  {`Direct: teacher enters one final mark. Components: CAT + Exam + etc.`}
                </p>
              </div>
            </div>

            {/* Programmes (multi-select checkboxes) */}
            <div>
              <label className="field-label flex items-center gap-2">
                <Layers size={12} /> Programmes that offer this subject
              </label>
              <p className="text-xs text-slate-400 mb-2">
                A subject can belong to multiple programmes. e.g. "Python" can be in both SOD and NIT.
              </p>
              <Controller
                name="programmes"
                control={control}
                render={({ field }) => (
                  <div className="space-y-1.5 max-h-48 overflow-y-auto border border-slate-200 rounded-lg p-3">
                    {programmes.length === 0 && (
                      <p className="text-xs text-slate-400 text-center py-2">
                        No programmes yet. Add programmes first in Classes → Programmes.
                      </p>
                    )}
                    {programmes.map(p => {
                      const checked = (field.value || []).map(id => parseInt(id)).includes(p.id)
                      return (
                        <label key={p.id}
                          className={clsx(
                            'flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer transition-colors',
                            checked ? 'bg-teal-50 border border-teal-200' : 'hover:bg-slate-50 border border-transparent'
                          )}>
                          <input
                            type="checkbox"
                            className="w-4 h-4 accent-teal-500"
                            checked={checked}
                            onChange={e => {
                              const current = (field.value || []).map(id => parseInt(id))
                              if (e.target.checked) {
                                field.onChange([...current, p.id])
                              } else {
                                field.onChange(current.filter(id => id !== p.id))
                              }
                            }}
                          />
                          <span className={clsx('font-mono font-bold text-sm px-2 py-0.5 rounded',
                            checked ? 'bg-teal-500 text-white' : 'bg-slate-100 text-slate-500')}>
                            {p.code}
                          </span>
                          <span className="text-sm text-slate-700">{p.name}</span>
                        </label>
                      )
                    })}
                  </div>
                )}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="submit" disabled={mutation.isPending} className="btn-primary">
              {mutation.isPending ? 'Saving…' : isEdit ? 'Save Changes' : 'Add Subject'}
            </button>
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Assign Subject Modal ────────────────────────────────────────
function AssignSubjectModal({ onClose }) {
  const qc = useQueryClient()
  const [selectedProg, setSelectedProg] = useState('')
  const [selectedYear, setSelectedYear] = useState('')

  const { register, handleSubmit, watch, formState: { errors } } = useForm()
  const watchSubject = watch('subject')

  const { data: progsData }    = useQuery({ queryKey: ['programmes'],          queryFn: getProgrammes })
  const { data: subjectsData } = useQuery({ queryKey: ['subjects-all'],        queryFn: () => api.get('/academic/subjects/') })
  const { data: teachersData } = useQuery({ queryKey: ['teachers'],            queryFn: getTeachers })
  const { data: yearsData }    = useQuery({ queryKey: ['years'],               queryFn: () => api.get('/academic/years/') })
  const { data: classesData }  = useQuery({
    queryKey: ['classes', selectedYear, selectedProg],
    queryFn:  () => api.get('/academic/classes/', {
      params: {
        ...(selectedYear ? { year_id: selectedYear } : {}),
        ...(selectedProg ? { programme_id: selectedProg } : {}),
      },
    }),
  })
  // Get already-assigned subjects for the selected class
  const watchClassId = watch('class_def')
  const { data: existingAssignData } = useQuery({
    queryKey: ['existing-assignments', watchClassId],
    queryFn:  () => api.get('/academic/subject-assignments/', { params: { class_def: watchClassId } }),
    enabled:  !!watchClassId,
  })

  const programmes     = progsData?.data?.results    || progsData?.data    || []
  const allSubjects    = (subjectsData?.data?.results || subjectsData?.data || []).filter(s => s.is_active !== false)
  const teachers       = teachersData?.data?.results  || teachersData?.data  || []
  const years          = yearsData?.data?.results     || yearsData?.data     || []
  const classes        = classesData?.data?.results   || classesData?.data   || []
  const existingSubIds = new Set((existingAssignData?.data?.results || existingAssignData?.data || []).map(a => a.subject))

  // Filter by programme selection AND hide already-assigned subjects for the chosen class
  const subjects = allSubjects.filter(s => {
    const matchProg = !selectedProg || s.programme_names?.some(p => String(p.id) === String(selectedProg))
    const notAssigned = !watchClassId || !existingSubIds.has(s.id)
    return matchProg && notAssigned
  })

  const mutation = useMutation({
    mutationFn: (data) => api.post('/academic/subject-assignments/', {
      subject:    parseInt(data.subject),
      class_def:  parseInt(data.class_def),
      teacher:    parseInt(data.teacher),
      // CAT and Exam always use the same subject max
      cat_max:    parseInt(data.subject_max) || 100,
      exam_max:   parseInt(data.subject_max) || 100,
    }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['subject-assignments'] })
      if (res.status === 200) {
        toast.success('Assignment already existed — CAT/Exam marks updated.')
      } else {
        toast.success('Subject assigned to teacher.')
      }
      onClose()
    },
    onError: (err) => {
      const d = err?.response?.data
      toast.error(d?.non_field_errors?.[0] || d?.detail || 'Assignment failed.')
    },
  })

  return (
    <div className="modal-overlay">
      <div className="modal-box max-w-md">
        <div className="modal-header">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center">
              <UserCheck size={16} className="text-blue-600" />
            </div>
            <div>
              <div className="font-bold text-navy">Assign Subject to Teacher</div>
              <div className="text-xs text-slate-400">Link a subject, class and teacher</div>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
        </div>

        <form onSubmit={handleSubmit(d => mutation.mutate(d))}>
          <div className="modal-body space-y-4">

            {/* Filter by programme */}
            <div>
              <label className="field-label">Filter by Programme</label>
              <select className="input" value={selectedProg} onChange={e => setSelectedProg(e.target.value)}>
                <option value="">All programmes</option>
                {programmes.map(p => <option key={p.id} value={p.id}>{p.code} — {p.name}</option>)}
              </select>
              <p className="text-xs text-slate-400 mt-1">Narrows the subject list to subjects linked to this programme.</p>
            </div>

            {/* Subject */}
            <div>
              <label className="field-label">Subject *</label>
              <select className={`input ${errors.subject ? 'input-error' : ''}`}
                {...register('subject', { required: 'Required' })}>
                <option value="">— Select subject —</option>
                {subjects.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.code ? `${s.code} — ` : ''}{s.name}
                  </option>
                ))}
              </select>
              {subjects.length === 0 && (
                <p className="text-xs text-amber-600 mt-1">
                  {watchClassId
                    ? 'All subjects are already assigned to this class, or no subjects linked to this programme.'
                    : selectedProg
                      ? 'No subjects linked to this programme. Edit the subject and add this programme.'
                      : 'No subjects found.'}
                </p>
              )}
            </div>

            {/* Filter by year + class */}
            <div>
              <label className="field-label">Academic Year (filter)</label>
              <select className="input" value={selectedYear} onChange={e => setSelectedYear(e.target.value)}>
                <option value="">All years</option>
                {years.map(y => <option key={y.id} value={y.id}>{y.label}</option>)}
              </select>
            </div>

            <div>
              <label className="field-label">Class *</label>
              <select className={`input ${errors.class_def ? 'input-error' : ''}`}
                {...register('class_def', { required: 'Required' })}>
                <option value="">— Select class —</option>
                {classes.map(c => <option key={c.id} value={c.id}>{c.label} ({c.year_label})</option>)}
              </select>
            </div>

            <div>
              <label className="field-label">Teacher *</label>
              <select className={`input ${errors.teacher ? 'input-error' : ''}`}
                {...register('teacher', { required: 'Required' })}>
                <option value="">— Select teacher —</option>
                {teachers.map(t => <option key={t.id} value={t.id}>{t.full_name}</option>)}
              </select>
            </div>

            {/* Subject maximum marks — applies to both CAT and Exam */}
            <div className="border-t border-slate-100 pt-4">
              <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
                Mark Allocation
              </div>
              <div>
                <label className="field-label">Subject Maximum Marks *</label>
                <input type="number" min={1} max={1000} className="input"
                  defaultValue={100}
                  {...register('subject_max', { required: true, min: 1 })} />
                <p className="text-xs text-slate-400 mt-1">
                  Both CAT and Exam are marked out of this value (e.g. 100, 120, 80).
                  The combined score is automatically normalised to /100 for ranking.
                </p>
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="submit" disabled={mutation.isPending} className="btn-primary">
              {mutation.isPending ? 'Assigning…' : 'Assign Subject'}
            </button>
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Edit Assignment Modal ───────────────────────────────────────
function EditAssignmentModal({ assignment, onClose }) {
  const qc = useQueryClient()
  const { register, handleSubmit } = useForm({
    defaultValues: {
      subject_max: assignment.cat_max ?? 100,
    },
  })

  const mutation = useMutation({
    mutationFn: (data) => api.patch(`/academic/subject-assignments/${assignment.id}/`, {
      cat_max:  parseInt(data.subject_max),
      exam_max: parseInt(data.subject_max),
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['subject-assignments'] })
      toast.success('Assignment updated.')
      onClose()
    },
    onError: () => toast.error('Update failed.'),
  })

  return (
    <div className="modal-overlay">
      <div className="modal-box max-w-sm">
        <div className="modal-header">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center">
              <Edit2 size={16} className="text-blue-600" />
            </div>
            <div>
              <div className="font-bold text-navy">Edit Assignment</div>
              <div className="text-xs text-slate-400">
                {assignment.subject_name} → {assignment.class_label}
              </div>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit(d => mutation.mutate(d))}>
          <div className="modal-body space-y-4">
            <div className="alert-info flex gap-2">
              <CheckCircle2 size={14} className="text-blue-500 flex-shrink-0 mt-0.5" />
              <span className="text-sm">
                Teacher: <strong>{assignment.teacher_name}</strong><br />
                Both CAT and Exam use the same subject maximum.
              </span>
            </div>
            <div>
              <label className="field-label">Subject Maximum Marks</label>
              <input type="number" min={1} max={1000} className="input"
                {...register('subject_max', { required: true, min: 1 })} />
              <p className="text-xs text-slate-400 mt-1">
                CAT and Exam are each marked out of this value. Combined score normalises to /100.
              </p>
            </div>
          </div>
          <div className="modal-footer">
            <button type="submit" disabled={mutation.isPending} className="btn-primary">
              {mutation.isPending ? 'Saving…' : 'Save Changes'}
            </button>
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Main Page ───────────────────────────────────────────────────
export default function Subjects() {
  const [tab,               setTab]               = useState('subjects')
  const [showNew,           setShowNew]            = useState(false)
  const [editing,           setEditing]            = useState(null)
  const [showAssign,        setShowAssign]         = useState(false)
  const [editingAssignment, setEditingAssignment]  = useState(null)
  const [search,            setSearch]             = useState('')
  const [filterProg,        setFilterProg]         = useState('')
  const qc = useQueryClient()

  const { data: progsData }     = useQuery({ queryKey: ['programmes'], queryFn: getProgrammes })
  const { data: subjectsData, isLoading: loadingSubjects } = useQuery({
    queryKey: ['subjects', filterProg],
    queryFn:  () => getSubjects(filterProg),
  })
  const { data: assignData, isLoading: loadingAssign } = useQuery({
    queryKey: ['subject-assignments'],
    queryFn:  getAssignments,
  })

  const programmes  = progsData?.data?.results    || progsData?.data    || []
  const subjects    = subjectsData?.data?.results || subjectsData?.data || []
  const assignments = assignData?.data?.results   || assignData?.data   || []

  const filteredSubjects = subjects.filter(s =>
    !search ||
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.code?.toLowerCase().includes(search.toLowerCase())
  )
  const filteredAssignments = assignments.filter(a =>
    !search ||
    a.subject_name?.toLowerCase().includes(search.toLowerCase()) ||
    a.teacher_name?.toLowerCase().includes(search.toLowerCase()) ||
    a.class_label?.toLowerCase().includes(search.toLowerCase())
  )

  // ── Pagination ──
  const subjPag   = usePagination(filteredSubjects,   30)
  const assignPag = usePagination(filteredAssignments, 30)

  const deleteSubject = useMutation({
    mutationFn: (id) => api.delete(`/academic/subjects/${id}/`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['subjects'] })
      toast.success('Subject deleted.')
    },
    onError: () => toast.error('Cannot delete — subject has assignments. Remove assignments first.'),
  })

  const removeAssignment = useMutation({
    mutationFn: (id) => api.delete(`/academic/subject-assignments/${id}/`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['subject-assignments'] })
      toast.success('Assignment removed.')
    },
    onError: () => toast.error('Remove failed.'),
  })

  return (
    <div className="space-y-5 max-w-6xl">

      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Subjects & Assignments</h1>
          <p className="page-subtitle">Manage subjects/modules per programme and assign them to teachers</p>
        </div>
        <div className="flex gap-2">
          {tab === 'subjects' && (
            <button onClick={() => setShowNew(true)} className="btn-primary">
              <Plus size={15} /> Add Subject
            </button>
          )}
          {tab === 'assignments' && (
            <button onClick={() => setShowAssign(true)} className="btn-primary">
              <UserCheck size={15} /> Assign Subject
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200">
        {[
          { key: 'subjects',    label: 'Subjects / Modules', icon: BookMarked },
          { key: 'assignments', label: 'Teacher Assignments', icon: UserCheck },
        ].map(({ key, label, icon: Icon }) => (
          <button key={key} onClick={() => setTab(key)}
            className={clsx(
              'flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-colors',
              tab === key ? 'border-teal-500 text-teal-600' : 'border-transparent text-slate-500 hover:text-navy'
            )}>
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>

      {/* Filters row */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Programme filter — subjects tab only */}
        {tab === 'subjects' && (
          <div className="flex gap-1.5 overflow-x-auto">
            <button onClick={() => setFilterProg('')}
              className={clsx('flex-shrink-0 px-3 py-1.5 text-xs font-semibold transition-colors',
                !filterProg ? 'bg-navy text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-navy hover:text-navy')}>
              All Programmes
            </button>
            {programmes.map(p => (
              <button key={p.id} onClick={() => setFilterProg(filterProg === String(p.id) ? '' : String(p.id))}
                className={clsx('flex-shrink-0 px-3 py-1.5 text-xs font-semibold transition-colors',
                  filterProg === String(p.id) ? 'bg-navy text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-navy hover:text-navy')}>
                {p.code}
              </button>
            ))}
          </div>
        )}
        <div className="relative ml-auto">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input pl-9 py-1.5 text-sm w-52" placeholder="Search…"
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </div>

      {/* ── Subjects tab ── */}
      {tab === 'subjects' && (
        <div className="card p-0 overflow-hidden">
          {loadingSubjects ? (
            <div className="p-8 animate-pulse space-y-3">{[1,2,3].map(i => <div key={i} className="h-14 bg-slate-100 rounded" />)}</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Subject Name</th>
                  <th>Code</th>
                  <th>Max Marks</th>
                  <th>Mode</th>
                  <th>Programmes</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {subjPag.paginated.map(s => (
                  <tr key={s.id}>
                    <td>
                      <div className="font-semibold text-navy">{s.name}</div>
                      {s.description && (
                        <div className="text-xs text-slate-400 mt-0.5 line-clamp-1">{s.description}</div>
                      )}
                    </td>
                    <td>
                      {s.code
                        ? <span className="flex items-center gap-1 text-slate-500 font-mono text-xs"><Hash size={11} />{s.code}</span>
                        : <span className="text-slate-300">—</span>
                      }
                    </td>
                    <td>
                      <span className="font-bold text-navy">{s.max_marks ?? 100}</span>
                      <span className="text-xs text-slate-400 ml-1">marks</span>
                    </td>
                    <td>
                      {s.mark_mode === 'components'
                        ? <span className="badge badge-blue text-xs">Components</span>
                        : <span className="badge badge-slate text-xs">Direct</span>
                      }
                    </td>
                    <td>
                      <div className="flex gap-1 flex-wrap">
                        {s.programme_names?.length > 0
                          ? s.programme_names.map(p => (
                              <span key={p.id}
                                className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-navy/10 text-navy border border-navy/20">
                                {p.code}
                              </span>
                            ))
                          : <span className="text-xs text-amber-500">No programme linked</span>
                        }
                      </div>
                    </td>
                    <td>
                      {s.is_active !== false
                        ? <span className="badge badge-green"><CheckCircle2 size={10} /> Active</span>
                        : <span className="badge badge-slate">Inactive</span>
                      }
                    </td>
                    <td>
                      <div className="flex items-center gap-1.5">
                        <button onClick={() => setEditing(s)} className="btn-secondary btn-sm flex items-center gap-1">
                          <Edit2 size={12} /> Edit
                        </button>
                        <button
                          onClick={() => window.confirm(`Delete subject "${s.name}"?`) && deleteSubject.mutate(s.id)}
                          className="btn-secondary btn-sm text-red-500 hover:bg-red-50">
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredSubjects.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center py-14">
                      <BookMarked size={32} className="mx-auto text-slate-200 mb-3" />
                      <div className="font-semibold text-slate-400">No subjects found</div>
                      {!search && !filterProg && (
                        <button onClick={() => setShowNew(true)} className="btn-primary mx-auto mt-4">
                          <Plus size={15} /> Add First Subject
                        </button>
                      )}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
          <div className="px-4">
            <Pagination
              page={subjPag.page} pageCount={subjPag.pageCount}
              onPage={subjPag.setPage} total={filteredSubjects.length} pageSize={30}
            />
          </div>
        </div>
      )}

      {/* ── Assignments tab ── */}
      {tab === 'assignments' && (
        <div className="card p-0 overflow-hidden">
          {loadingAssign ? (
            <div className="p-8 animate-pulse space-y-3">{[1,2,3].map(i => <div key={i} className="h-12 bg-slate-100 rounded" />)}</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Subject</th>
                  <th>Programme</th>
                  <th>Class</th>
                  <th>Teacher</th>
                  <th>Subject Max</th>
                  <th>Assigned</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {assignPag.paginated.map(a => (
                  <tr key={a.id}>
                    <td>
                      <div className="font-semibold text-navy">{a.subject_name}</div>
                      {a.subject_code && <div className="text-xs text-slate-400">{a.subject_code}</div>}
                    </td>
                    <td>
                      <span className="badge badge-slate text-xs">
                        {a.class_label?.split(' ')[0] || '—'}
                      </span>
                    </td>
                    <td><span className="badge badge-blue">{a.class_label}</span></td>
                    <td>
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-teal-100 flex items-center justify-center text-teal-700 text-xs font-bold">
                          {a.teacher_name?.[0]?.toUpperCase()}
                        </div>
                        <span className="font-medium text-slate-700">{a.teacher_name}</span>
                      </div>
                    </td>
                    <td>
                      <span className="font-semibold text-navy">{a.cat_max ?? 100}</span>
                      <span className="text-slate-400 text-xs"> marks → /100</span>
                    </td>
                    <td className="text-slate-400 text-xs">
                      {a.assigned_at ? new Date(a.assigned_at).toLocaleDateString() : '—'}
                    </td>
                    <td>
                      <div className="flex items-center gap-1.5">
                        <button onClick={() => setEditingAssignment(a)}
                          className="btn-secondary btn-sm flex items-center gap-1">
                          <Edit2 size={12} /> Edit
                        </button>
                        <button
                          onClick={() => window.confirm('Remove this subject assignment?') && removeAssignment.mutate(a.id)}
                          className="btn-secondary btn-sm text-red-500 hover:bg-red-50 flex items-center gap-1">
                          <Trash2 size={12} /> Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredAssignments.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center py-14">
                      <UserCheck size={32} className="mx-auto text-slate-200 mb-3" />
                      <div className="font-semibold text-slate-400">No subject assignments yet</div>
                      {!search && (
                        <button onClick={() => setShowAssign(true)} className="btn-primary mx-auto mt-4">
                          <UserCheck size={15} /> Assign First Subject
                        </button>
                      )}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
          <div className="px-4">
            <Pagination
              page={assignPag.page} pageCount={assignPag.pageCount}
              onPage={assignPag.setPage} total={filteredAssignments.length} pageSize={30}
            />
          </div>
        </div>
      )}

      {showNew    && <SubjectModal onClose={() => setShowNew(false)} />}
      {editing    && <SubjectModal item={{ ...editing, programmes: editing.programmes || [] }} onClose={() => setEditing(null)} />}
      {showAssign && <AssignSubjectModal onClose={() => setShowAssign(false)} />}
      {editingAssignment && <EditAssignmentModal assignment={editingAssignment} onClose={() => setEditingAssignment(null)} />}
    </div>
  )
}
