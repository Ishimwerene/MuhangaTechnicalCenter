import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import {
  BookMarked, Plus, Search, X, Edit2, Trash2,
  UserCheck, CheckCircle2, XCircle, Hash, ChevronDown, ChevronUp,
} from 'lucide-react'
import api from '@/api/client'
import { getTeachers, getClasses, getYears } from '@/api/academic'
import clsx from 'clsx'

const getSubjects    = ()     => api.get('/academic/subjects/')
const getAssignments = ()     => api.get('/academic/subject-assignments/')

// ── Add / Edit Subject Modal ────────────────────────────────────
function SubjectModal({ item, onClose }) {
  const qc = useQueryClient()
  const isEdit = !!item
  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: item
      ? { name: item.name, code: item.code || '', description: item.description || '', is_active: item.is_active }
      : { is_active: true },
  })

  const mutation = useMutation({
    mutationFn: (data) => isEdit
      ? api.patch(`/academic/subjects/${item.id}/`, data)
      : api.post('/academic/subjects/', data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['subjects'] })
      toast.success(isEdit ? 'Subject updated.' : 'Subject added.')
      onClose()
    },
    onError: (err) => toast.error(err?.response?.data?.detail || 'Save failed.'),
  })

  return (
    <div className="modal-overlay">
      <div className="modal-box max-w-md">
        <div className="modal-header">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-teal-50 flex items-center justify-center">
              <BookMarked size={16} className="text-teal-600" />
            </div>
            <div>
              <div className="font-bold text-navy">{isEdit ? 'Edit Subject' : 'Add Subject'}</div>
              <div className="text-xs text-slate-400">Subject or module taught in a class</div>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit(d => mutation.mutate(d))}>
          <div className="modal-body space-y-4">
            <div>
              <label className="field-label">Subject Name *</label>
              <input className={`input ${errors.name ? 'input-error' : ''}`}
                placeholder="e.g. Web Development"
                {...register('name', { required: 'Subject name is required' })} />
              {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
            </div>
            <div>
              <label className="field-label">Subject Code</label>
              <input className="input" placeholder="e.g. WD101 (optional)"
                {...register('code')} />
            </div>
            <div>
              <label className="field-label">Description</label>
              <textarea rows={3} className="input resize-none"
                placeholder="Brief description of the subject…"
                {...register('description')} />
            </div>
            <div className="flex items-center gap-3">
              <input type="checkbox" id="subj_active" className="w-4 h-4 accent-teal-500"
                {...register('is_active')} />
              <label htmlFor="subj_active" className="text-sm text-slate-700">Subject is active</label>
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
  const [selectedYear, setSelectedYear] = useState('')
  const { register, handleSubmit, formState: { errors } } = useForm()

  const { data: subjectsData } = useQuery({ queryKey: ['subjects'],  queryFn: getSubjects })
  const { data: teachersData } = useQuery({ queryKey: ['teachers'],  queryFn: getTeachers })
  const { data: yearsData }    = useQuery({ queryKey: ['years'],     queryFn: () => api.get('/academic/years/') })
  const { data: classesData }  = useQuery({
    queryKey: ['classes', selectedYear],
    queryFn:  () => getClasses(selectedYear || undefined),
    enabled:  true,
  })

  const subjects = subjectsData?.data?.results || subjectsData?.data || []
  const teachers = teachersData?.data?.results || teachersData?.data || []
  const years    = yearsData?.data?.results    || yearsData?.data    || []
  const classes  = classesData?.data?.results  || classesData?.data  || []

  const mutation = useMutation({
    mutationFn: (data) => api.post('/academic/subject-assignments/', {
      subject:   parseInt(data.subject),
      class_def: parseInt(data.class_def),
      teacher:   parseInt(data.teacher),
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['subject-assignments'] })
      toast.success('Subject assigned to teacher.')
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
            <div>
              <label className="field-label">Subject *</label>
              <select className={`input ${errors.subject ? 'input-error' : ''}`}
                {...register('subject', { required: 'Required' })}>
                <option value="">— Select subject —</option>
                {subjects.filter(s => s.is_active !== false).map(s => (
                  <option key={s.id} value={s.id}>{s.code ? `${s.code} — ` : ''}{s.name}</option>
                ))}
              </select>
            </div>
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

// ── Main Page ───────────────────────────────────────────────────
export default function Subjects() {
  const [tab,         setTab]        = useState('subjects')
  const [showNew,     setShowNew]    = useState(false)
  const [editing,     setEditing]    = useState(null)
  const [showAssign,  setShowAssign] = useState(false)
  const [search,      setSearch]     = useState('')
  const qc = useQueryClient()

  const { data: subjectsData, isLoading: loadingSubjects } = useQuery({ queryKey: ['subjects'],            queryFn: getSubjects })
  const { data: assignData,   isLoading: loadingAssign }   = useQuery({ queryKey: ['subject-assignments'], queryFn: getAssignments })

  const subjects    = subjectsData?.data?.results || subjectsData?.data || []
  const assignments = assignData?.data?.results   || assignData?.data   || []

  const filteredSubjects    = subjects.filter(s => !search || s.name.toLowerCase().includes(search.toLowerCase()) || s.code?.toLowerCase().includes(search.toLowerCase()))
  const filteredAssignments = assignments.filter(a => !search || a.subject_name?.toLowerCase().includes(search.toLowerCase()) || a.teacher_name?.toLowerCase().includes(search.toLowerCase()) || a.class_label?.toLowerCase().includes(search.toLowerCase()))

  const deleteSubject = useMutation({
    mutationFn: (id) => api.delete(`/academic/subjects/${id}/`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['subjects'] }); toast.success('Subject deleted.') },
    onError: () => toast.error('Cannot delete — subject has assignments. Remove assignments first.'),
  })

  const removeAssignment = useMutation({
    mutationFn: (id) => api.delete(`/academic/subject-assignments/${id}/`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['subject-assignments'] }); toast.success('Assignment removed.') },
    onError: () => toast.error('Remove failed.'),
  })

  return (
    <div className="space-y-5 max-w-6xl">

      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Subjects & Assignments</h1>
          <p className="page-subtitle">Manage subjects/modules and assign them to teachers per class</p>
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

      {/* Search bar */}
      <div className="relative max-w-sm">
        <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input className="input pl-9 py-1.5 text-sm" placeholder="Search…"
          value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {/* ── Subjects tab ── */}
      {tab === 'subjects' && (
        <div className="card p-0 overflow-hidden">
          {loadingSubjects ? (
            <div className="p-8 animate-pulse space-y-3">{[1,2,3].map(i => <div key={i} className="h-12 bg-slate-100 rounded" />)}</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Subject Name</th>
                  <th>Code</th>
                  <th>Description</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filteredSubjects.map(s => (
                  <tr key={s.id}>
                    <td className="font-semibold text-navy">{s.name}</td>
                    <td>
                      {s.code
                        ? <span className="flex items-center gap-1 text-slate-500"><Hash size={11} />{s.code}</span>
                        : <span className="text-slate-300">—</span>
                      }
                    </td>
                    <td className="text-slate-500 text-sm max-w-xs truncate">{s.description || '—'}</td>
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
                    <td colSpan={5} className="text-center py-14">
                      <BookMarked size={32} className="mx-auto text-slate-200 mb-3" />
                      <div className="font-semibold text-slate-400">No subjects found</div>
                      {!search && (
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
                  <th>Class</th>
                  <th>Teacher</th>
                  <th>Assigned</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filteredAssignments.map(a => (
                  <tr key={a.id}>
                    <td>
                      <div className="font-semibold text-navy">{a.subject_name}</div>
                      {a.subject_code && <div className="text-xs text-slate-400">{a.subject_code}</div>}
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
                    <td className="text-slate-400 text-xs">
                      {a.assigned_at ? new Date(a.assigned_at).toLocaleDateString() : '—'}
                    </td>
                    <td>
                      <button
                        onClick={() => window.confirm('Remove this subject assignment?') && removeAssignment.mutate(a.id)}
                        className="btn-secondary btn-sm text-red-500 hover:bg-red-50 flex items-center gap-1">
                        <Trash2 size={12} /> Remove
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredAssignments.length === 0 && (
                  <tr>
                    <td colSpan={5} className="text-center py-14">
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
        </div>
      )}

      {showNew    && <SubjectModal onClose={() => setShowNew(false)} />}
      {editing    && <SubjectModal item={editing} onClose={() => setEditing(null)} />}
      {showAssign && <AssignSubjectModal onClose={() => setShowAssign(false)} />}
    </div>
  )
}
