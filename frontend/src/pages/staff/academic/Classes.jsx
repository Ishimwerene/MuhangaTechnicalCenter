import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import {
  BookOpen, Plus, Search, X, UserCheck, Trash2,
  Users, ChevronDown, ChevronUp, Layers, Edit2,
  AlertTriangle, CheckCircle2, Hash, Tag, PlusCircle, MinusCircle,
} from 'lucide-react'
import {
  getYears, getProgrammes, getLevels, getClasses,
  createClass, deleteClass, assignTeacher, getTeachers,
  createProgramme, updateProgramme, deleteProgramme,
  getProgrammeLevels, addProgrammeLevel, removeProgrammeLevel,
} from '@/api/academic'
import clsx from 'clsx'

// ═══════════════════════════════════════════════════════════════
//  PROGRAMME MODALS
// ═══════════════════════════════════════════════════════════════

function AddProgrammeModal({ onClose }) {
  const qc = useQueryClient()
  const { data: levelsData } = useQuery({ queryKey: ['levels'], queryFn: getLevels })
  const levels = levelsData?.data?.results || levelsData?.data || []

  const { register, handleSubmit, formState: { errors } } = useForm()

  const mutation = useMutation({
    mutationFn: (data) => createProgramme({
      code:      data.code.toUpperCase().trim(),
      name:      data.name.trim(),
      is_active: true,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['programmes'] })
      toast.success('Programme added.')
      onClose()
    },
    onError: (err) => {
      const d = err?.response?.data
      toast.error(d?.code?.[0] || d?.name?.[0] || d?.detail || 'Failed to add programme.')
    },
  })

  return (
    <div className="modal-overlay">
      <div className="modal-box max-w-md">
        <div className="modal-header">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-teal-50 flex items-center justify-center">
              <Plus size={18} className="text-teal-600" />
            </div>
            <div>
              <div className="font-bold text-navy">Add Programme</div>
              <div className="text-xs text-slate-400">Create a new academic programme</div>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit(d => mutation.mutate(d))}>
          <div className="modal-body space-y-4">
            <div>
              <label className="field-label">Programme Code *</label>
              <input
                className={`input ${errors.code ? 'input-error' : ''}`}
                placeholder="e.g. SOD, NIT, BCT, AUT"
                maxLength={20}
                {...register('code', {
                  required: 'Code is required',
                  pattern: { value: /^[A-Za-z0-9]+$/, message: 'Letters and numbers only' },
                })}
              />
              {errors.code && <p className="text-red-500 text-xs mt-1">{errors.code.message}</p>}
              <p className="text-xs text-slate-400 mt-1">Short abbreviation used in class labels (e.g. SOD → SOD L4 A)</p>
            </div>

            <div>
              <label className="field-label">Full Programme Name *</label>
              <input
                className={`input ${errors.name ? 'input-error' : ''}`}
                placeholder="e.g. Software Development"
                {...register('name', { required: 'Programme name is required' })}
              />
              {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
            </div>

            <div className="alert-info flex gap-2">
              <CheckCircle2 size={15} className="flex-shrink-0 mt-0.5 text-blue-500" />
              <span>
                After adding the programme you can create classes for it using any of the
                available levels (L1–L5) in the class creation form.
              </span>
            </div>
          </div>

          <div className="modal-footer">
            <button type="submit" disabled={mutation.isPending} className="btn-primary">
              {mutation.isPending ? 'Adding…' : 'Add Programme'}
            </button>
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}

function EditProgrammeModal({ programme, onClose }) {
  const qc = useQueryClient()

  // ── Basic info form ──
  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: { code: programme.code, name: programme.name, is_active: programme.is_active },
  })

  const updateMutation = useMutation({
    mutationFn: (data) => updateProgramme(programme.id, {
      code:      data.code.toUpperCase().trim(),
      name:      data.name.trim(),
      is_active: data.is_active,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['programmes'] })
      toast.success('Programme updated.')
    },
    onError: () => toast.error('Update failed.'),
  })

  // ── Levels ──
  const { data: allLevelsData } = useQuery({ queryKey: ['levels'], queryFn: getLevels })
  const { data: progLevelsData, isLoading: loadingProgLevels } = useQuery({
    queryKey: ['programme-levels', programme.id],
    queryFn:  () => getProgrammeLevels(programme.id),
  })

  const allLevels  = allLevelsData?.data?.results  || allLevelsData?.data  || []
  const progLevels = progLevelsData?.data?.results || progLevelsData?.data || []
  // Map: level_id → { id (ProgrammeLevel id), is_final }
  const assignedMap = Object.fromEntries(progLevels.map(pl => [pl.level, { id: pl.id, is_final: pl.is_final }]))

  const addLevelMutation = useMutation({
    mutationFn: ({ levelId, isFinal }) => addProgrammeLevel({
      programme: programme.id,
      level:     levelId,
      is_final:  isFinal,
    }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['programme-levels', programme.id] }),
    onError:   (err) => {
      const d = err?.response?.data
      const msg = d?.detail || d?.non_field_errors?.[0] || d?.level?.[0] || d?.programme?.[0] || 'Failed to add level.'
      toast.error(msg)
    },
  })

  const removeLevelMutation = useMutation({
    mutationFn: (progLevelId) => removeProgrammeLevel(progLevelId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['programme-levels', programme.id] }),
    onError:   (err) => toast.error(err?.response?.data?.detail || 'Cannot remove — classes using this level exist.'),
  })

  const toggleLevel = (level) => {
    const existing = assignedMap[level.id]
    if (existing) {
      removeLevelMutation.mutate(existing.id)
    } else {
      addLevelMutation.mutate({ levelId: level.id, isFinal: false })
    }
  }

  const toggleFinal = (level) => {
    const existing = assignedMap[level.id]
    if (!existing) return
    // Remove and re-add with toggled is_final
    removeLevelMutation.mutate(existing.id, {
      onSuccess: () => addLevelMutation.mutate({ levelId: level.id, isFinal: !existing.is_final }),
    })
  }

  const isBusy = addLevelMutation.isPending || removeLevelMutation.isPending

  return (
    <div className="modal-overlay">
      <div className="modal-box max-w-lg">
        <div className="modal-header">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center">
              <Edit2 size={16} className="text-blue-600" />
            </div>
            <div>
              <div className="font-bold text-navy">Edit Programme</div>
              <div className="text-xs text-slate-400">{programme.code} — {programme.name}</div>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
        </div>

        <div className="modal-body space-y-6">

          {/* ── Basic info ── */}
          <form onSubmit={handleSubmit(d => updateMutation.mutate(d))} className="space-y-4">
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Programme Details
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="field-label">Code *</label>
                <input className={`input ${errors.code ? 'input-error' : ''}`}
                  {...register('code', { required: 'Required' })} />
                {errors.code && <p className="text-red-500 text-xs mt-1">{errors.code.message}</p>}
              </div>
              <div>
                <label className="field-label">Full Name *</label>
                <input className={`input ${errors.name ? 'input-error' : ''}`}
                  {...register('name', { required: 'Required' })} />
                {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <input type="checkbox" id="prog_active" className="w-4 h-4 accent-teal-500"
                {...register('is_active')} />
              <label htmlFor="prog_active" className="text-sm text-slate-700">Programme is active</label>
            </div>
            <button type="submit" disabled={updateMutation.isPending} className="btn-primary btn-sm">
              {updateMutation.isPending ? 'Saving…' : 'Save Details'}
            </button>
          </form>

          <div className="border-t border-slate-100" />

          {/* ── Level assignment ── */}
          <div>
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
              <Tag size={13} />
              Levels for {programme.code}
            </div>
            <p className="text-xs text-slate-500 mb-4 leading-relaxed">
              Tick the levels this programme offers. Mark one as <strong>Final</strong> —
              students at that level will be graduated instead of promoted further.
            </p>

            {loadingProgLevels ? (
              <div className="animate-pulse space-y-2">
                {[1,2,3].map(i => <div key={i} className="h-10 bg-slate-100 rounded" />)}
              </div>
            ) : (
              <div className="space-y-2">
                {allLevels.map(level => {
                  const assigned = !!assignedMap[level.id]
                  const isFinal  = assignedMap[level.id]?.is_final

                  return (
                    <div key={level.id}
                      className={clsx(
                        'flex items-center justify-between px-4 py-2.5 rounded-lg border transition-colors',
                        assigned
                          ? 'border-teal-200 bg-teal-50/50'
                          : 'border-slate-100 bg-white hover:border-slate-200'
                      )}>

                      {/* Left — checkbox + level code */}
                      <label className="flex items-center gap-3 cursor-pointer flex-1">
                        <input
                          type="checkbox"
                          checked={assigned}
                          disabled={isBusy}
                          onChange={() => toggleLevel(level)}
                          className="w-4 h-4 accent-teal-500"
                        />
                        <span className={clsx(
                          'font-bold text-sm px-2.5 py-0.5 rounded',
                          assigned ? 'bg-teal-500 text-white' : 'bg-slate-100 text-slate-500'
                        )}>
                          {level.code}
                        </span>
                        {assigned && (
                          <span className="text-xs text-teal-600 font-medium">Assigned</span>
                        )}
                      </label>

                      {/* Right — Final level toggle */}
                      {assigned && (
                        <button
                          onClick={() => toggleFinal(level)}
                          disabled={isBusy}
                          title={isFinal ? 'Mark as not final' : 'Mark as final level'}
                          className={clsx(
                            'flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full border transition-colors',
                            isFinal
                              ? 'bg-gold/15 border-gold/40 text-gold-dark hover:bg-gold/25'
                              : 'bg-white border-slate-200 text-slate-400 hover:border-slate-300 hover:text-slate-600'
                          )}>
                          {isFinal ? '★ Final Level' : '☆ Set as Final'}
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
            )}

            {progLevels.length === 0 && !loadingProgLevels && (
              <div className="alert-warn flex gap-2 mt-3">
                <AlertTriangle size={14} className="flex-shrink-0 mt-0.5" />
                <span>No levels assigned yet. Tick the levels this programme offers above.</span>
              </div>
            )}
          </div>
        </div>

        <div className="modal-footer pt-0">
          <button onClick={onClose} className="btn-secondary">Done</button>
        </div>
      </div>
    </div>
  )
}

function DeleteProgrammeModal({ programme, onClose }) {
  const qc = useQueryClient()
  const [confirm, setConfirm] = useState('')

  const mutation = useMutation({
    mutationFn: () => deleteProgramme(programme.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['programmes'] })
      toast.success(`Programme "${programme.code}" deleted.`)
      onClose()
    },
    onError: (err) => {
      toast.error(
        err?.response?.status === 400 || err?.response?.status === 409
          ? 'Cannot delete — this programme has existing classes. Remove all classes first.'
          : 'Delete failed.'
      )
    },
  })

  return (
    <div className="modal-overlay">
      <div className="modal-box max-w-md">
        <div className="modal-header">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-red-50 flex items-center justify-center">
              <Trash2 size={16} className="text-red-600" />
            </div>
            <div>
              <div className="font-bold text-navy">Delete Programme</div>
              <div className="text-xs text-red-500 font-medium">This cannot be undone</div>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
        </div>

        <div className="modal-body space-y-4">
          <div className="alert-danger flex gap-2">
            <AlertTriangle size={15} className="flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold mb-1">You are about to delete:</p>
              <p className="font-bold text-red-800">{programme.code} — {programme.name}</p>
              <p className="mt-2 text-sm">
                This will permanently remove the programme. If any classes exist under this
                programme, deletion will be blocked — remove those classes first.
              </p>
            </div>
          </div>

          <div>
            <label className="field-label">
              Type <span className="text-red-600 font-bold">{programme.code}</span> to confirm
            </label>
            <input
              className="input"
              placeholder={programme.code}
              value={confirm}
              onChange={e => setConfirm(e.target.value)}
            />
          </div>
        </div>

        <div className="modal-footer">
          <button
            onClick={() => mutation.mutate()}
            disabled={confirm !== programme.code || mutation.isPending}
            className="btn-danger"
          >
            <Trash2 size={15} />
            {mutation.isPending ? 'Deleting…' : 'Delete Programme'}
          </button>
          <button onClick={onClose} className="btn-secondary">Cancel</button>
        </div>
      </div>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════
//  PROGRAMMES TAB
// ═══════════════════════════════════════════════════════════════

function ProgrammesTab() {
  const [showAdd,   setShowAdd]   = useState(false)
  const [editing,   setEditing]   = useState(null)
  const [deleting,  setDeleting]  = useState(null)
  const [search,    setSearch]    = useState('')

  const { data, isLoading } = useQuery({ queryKey: ['programmes'], queryFn: getProgrammes })
  const programmes = data?.data?.results || data?.data || []

  const filtered = programmes.filter(p =>
    !search ||
    p.code.toLowerCase().includes(search.toLowerCase()) ||
    p.name.toLowerCase().includes(search.toLowerCase())
  )

  const active = programmes.filter(p => p.is_active !== false).length

  return (
    <div className="space-y-5">

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Total Programmes', value: programmes.length, color: 'bg-navy' },
          { label: 'Active',           value: active,            color: 'bg-teal-500' },
          { label: 'Inactive',         value: programmes.length - active, color: 'bg-slate-400' },
        ].map(s => (
          <div key={s.label} className="card-tight flex items-center gap-3">
            <div className={`w-9 h-9 rounded-lg ${s.color} flex items-center justify-center`}>
              <Layers size={16} className="text-white" />
            </div>
            <div>
              <div className="text-xl font-bold text-navy">{s.value}</div>
              <div className="text-xs text-slate-400">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className="input pl-9 py-1.5 text-sm"
              placeholder="Search programmes…"
              value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <button onClick={() => setShowAdd(true)} className="btn-primary ml-auto">
            <Plus size={15} /> Add Programme
          </button>
        </div>

        {isLoading ? (
          <div className="p-8">
            <div className="animate-pulse space-y-3">
              {[1,2,3].map(i => <div key={i} className="h-12 bg-slate-100 rounded" />)}
            </div>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Programme Name</th>
                <th>Levels Available</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(p => (
                <tr key={p.id}>
                  <td>
                    <span className="inline-flex items-center gap-1.5">
                      <Hash size={12} className="text-slate-300" />
                      <span className="font-bold text-navy font-mono text-sm">{p.code}</span>
                    </span>
                  </td>
                  <td className="font-semibold text-slate-700">{p.name}</td>
                  <td>
                    <div className="flex gap-1 flex-wrap">
                      {p.levels?.length > 0
                        ? p.levels.map(pl => (
                            <span key={pl.id}
                              className={clsx(
                                'inline-flex items-center gap-1 px-2 py-0.5 text-xs font-bold rounded',
                                pl.is_final
                                  ? 'bg-gold/20 text-gold-dark border border-gold/40'
                                  : 'bg-teal-50 text-teal-700 border border-teal-200'
                              )}>
                              {pl.level_code}
                              {pl.is_final && <span className="text-gold-dark">★</span>}
                            </span>
                          ))
                        : <span className="text-xs text-slate-300 italic">No levels — click Edit</span>
                      }
                    </div>
                  </td>
                  <td>
                    {p.is_active !== false
                      ? <span className="badge badge-green"><CheckCircle2 size={10} /> Active</span>
                      : <span className="badge badge-slate">Inactive</span>
                    }
                  </td>
                  <td>
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => setEditing(p)}
                        className="btn-secondary btn-sm flex items-center gap-1">
                        <Edit2 size={12} /> Edit
                      </button>
                      <button onClick={() => setDeleting(p)}
                        className="btn-secondary btn-sm text-red-500 hover:bg-red-50 flex items-center gap-1">
                        <Trash2 size={12} /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-center py-16">
                    <Layers size={36} className="mx-auto text-slate-200 mb-3" />
                    <div className="font-semibold text-slate-400">No programmes found</div>
                    <p className="text-xs text-slate-300 mt-1">
                      {search ? 'Try a different search.' : 'Add your first programme to get started.'}
                    </p>
                    {!search && (
                      <button onClick={() => setShowAdd(true)} className="btn-primary mx-auto mt-4">
                        <Plus size={15} /> Add Programme
                      </button>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {showAdd  && <AddProgrammeModal    onClose={() => setShowAdd(false)} />}
      {editing  && <EditProgrammeModal   programme={editing}  onClose={() => setEditing(null)} />}
      {deleting && <DeleteProgrammeModal programme={deleting} onClose={() => setDeleting(null)} />}
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════
//  CLASS MODALS
// ═══════════════════════════════════════════════════════════════

function NewClassModal({ onClose }) {
  const qc = useQueryClient()
  const { register, handleSubmit, watch, formState: { errors } } = useForm()

  const { data: yearsData }      = useQuery({ queryKey: ['years'],      queryFn: getYears })
  const { data: programmesData } = useQuery({ queryKey: ['programmes'], queryFn: getProgrammes })
  const { data: levelsData }     = useQuery({ queryKey: ['levels'],     queryFn: getLevels })

  const years      = (yearsData?.data?.results      || yearsData?.data      || []).filter(y => y.status === 'open')
  const programmes = (programmesData?.data?.results || programmesData?.data  || []).filter(p => p.is_active !== false)
  const levels     = levelsData?.data?.results      || levelsData?.data      || []

  const watchProg   = watch('programme')
  const watchLevel  = watch('level')
  const watchStream = watch('stream', '')

  const progCode  = programmes.find(p => p.id === parseInt(watchProg))?.code  || ''
  const levelCode = levels.find(l => l.id     === parseInt(watchLevel))?.code || ''
  const preview   = progCode && levelCode && watchStream?.trim()
    ? `${progCode} ${levelCode} ${watchStream.trim().toUpperCase()}`
    : ''

  const mutation = useMutation({
    mutationFn: (data) => createClass({
      academic_year: parseInt(data.academic_year),
      programme:     parseInt(data.programme),
      level:         parseInt(data.level),
      stream:        data.stream.trim().toUpperCase(),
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

            {/* Year */}
            <div>
              <label className="field-label">Academic Year *</label>
              <select className={`input ${errors.academic_year ? 'input-error' : ''}`}
                {...register('academic_year', { required: 'Required' })}>
                <option value="">— Select open year —</option>
                {years.map(y => <option key={y.id} value={y.id}>{y.label}</option>)}
              </select>
              {errors.academic_year && <p className="text-red-500 text-xs mt-1">{errors.academic_year.message}</p>}
              {years.length === 0 && (
                <p className="text-amber-600 text-xs mt-1 flex items-center gap-1">
                  <AlertTriangle size={12} /> No open academic year found. Create one first.
                </p>
              )}
            </div>

            {/* Programme */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="field-label mb-0">Programme *</label>
                {programmes.length === 0 && (
                  <span className="text-xs text-amber-600 flex items-center gap-1">
                    <AlertTriangle size={11} /> No programmes — add one in the Programmes tab
                  </span>
                )}
              </div>
              <select className={`input ${errors.programme ? 'input-error' : ''}`}
                {...register('programme', { required: 'Required' })}>
                <option value="">— Select programme —</option>
                {programmes.map(p => <option key={p.id} value={p.id}>{p.code} — {p.name}</option>)}
              </select>
              {errors.programme && <p className="text-red-500 text-xs mt-1">{errors.programme.message}</p>}
            </div>

            {/* Level + Stream */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="field-label">Level *</label>
                <select className={`input ${errors.level ? 'input-error' : ''}`}
                  {...register('level', { required: 'Required' })}>
                  <option value="">— Select level —</option>
                  {levels.map(l => <option key={l.id} value={l.id}>{l.code}</option>)}
                </select>
                {errors.level && <p className="text-red-500 text-xs mt-1">{errors.level.message}</p>}
              </div>
              <div>
                <label className="field-label">Stream *</label>
                <input className={`input ${errors.stream ? 'input-error' : ''}`}
                  placeholder="A"
                  maxLength={5}
                  {...register('stream', { required: 'Required' })} />
                {errors.stream && <p className="text-red-500 text-xs mt-1">{errors.stream.message}</p>}
                <p className="text-xs text-slate-400 mt-1">Single letter — A, B, C…</p>
              </div>
            </div>

            {/* Live preview */}
            {preview ? (
              <div className="bg-teal-50 border border-teal-200 rounded-lg px-4 py-3 flex items-center gap-3">
                <BookOpen size={16} className="text-teal-600 flex-shrink-0" />
                <div>
                  <div className="text-xs text-teal-600 font-medium">Class label preview</div>
                  <div className="font-bold text-navy text-lg">{preview}</div>
                </div>
              </div>
            ) : (
              <div className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 flex items-center gap-3">
                <BookOpen size={16} className="text-slate-300 flex-shrink-0" />
                <div className="text-xs text-slate-400">Fill in programme, level and stream to see the class label preview</div>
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

function AssignTeacherModal({ classItem, onClose }) {
  const qc = useQueryClient()
  const { register, handleSubmit, watch } = useForm()

  const { data: teachersData } = useQuery({ queryKey: ['teachers'], queryFn: getTeachers })
  const teachers = teachersData?.data?.results || teachersData?.data || []

  // Load current assignments for this class
  const { data: assignmentsData, isLoading: loadingAssignments } = useQuery({
    queryKey: ['teacher-classes', classItem.id],
    queryFn:  () => getTeacherClasses({ class_def: classItem.id }),
  })
  const assignments = assignmentsData?.data?.results || assignmentsData?.data || []

  // IDs already assigned — exclude from dropdown
  const assignedTeacherIds = assignments.map(a => a.teacher)

  // Available teachers = all teachers minus already assigned
  const availableTeachers = teachers.filter(t => !assignedTeacherIds.includes(t.id))

  const selectedId = parseInt(watch('teacher') || '0')

  const assignMutation = useMutation({
    mutationFn: (data) => assignTeacher({
      teacher:          parseInt(data.teacher),
      class_def:        classItem.id,
      is_class_teacher: !!data.is_class_teacher,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['teacher-classes', classItem.id] })
      qc.invalidateQueries({ queryKey: ['classes'] })
      toast.success('Teacher assigned successfully.')
    },
    onError: (err) => {
      const d = err?.response?.data
      toast.error(d?.non_field_errors?.[0] || d?.detail || 'Assignment failed.')
    },
  })

  const removeMutation = useMutation({
    mutationFn: (assignmentId) => removeAssignment(assignmentId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['teacher-classes', classItem.id] })
      qc.invalidateQueries({ queryKey: ['classes'] })
      toast.success('Teacher removed from class.')
    },
    onError: () => toast.error('Failed to remove teacher.'),
  })

  return (
    <div className="modal-overlay">
      <div className="modal-box max-w-md">
        <div className="modal-header">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-teal-50 flex items-center justify-center">
              <UserCheck size={18} className="text-teal-600" />
            </div>
            <div>
              <div className="font-bold text-navy">Manage Class Teachers</div>
              <div className="text-xs text-slate-400">{classItem.label}</div>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
        </div>

        <div className="modal-body space-y-5">

          {/* ── Currently assigned ── */}
          <div>
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Currently Assigned
            </div>
            {loadingAssignments ? (
              <div className="animate-pulse h-10 bg-slate-100 rounded" />
            ) : assignments.length === 0 ? (
              <div className="text-sm text-slate-400 italic py-2">
                No teachers assigned to this class yet.
              </div>
            ) : (
              <div className="space-y-2">
                {assignments.map(a => (
                  <div key={a.id}
                    className="flex items-center justify-between bg-teal-50 border border-teal-100 px-3 py-2 rounded-lg">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-teal-500 flex items-center justify-center
                                      text-white text-xs font-bold">
                        {a.teacher_name?.[0]?.toUpperCase()}
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-navy">{a.teacher_name}</div>
                        {a.is_class_teacher && (
                          <span className="text-xs text-teal-600 font-medium">★ Class Teacher</span>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => removeMutation.mutate(a.id)}
                      disabled={removeMutation.isPending}
                      className="btn-secondary btn-sm text-red-500 hover:bg-red-50 flex items-center gap-1">
                      <Trash2 size={12} /> Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ── Add new teacher ── */}
          <div className="border-t border-slate-100 pt-4">
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
              Add Another Teacher
            </div>

            {availableTeachers.length === 0 ? (
              <div className="alert-info flex gap-2">
                <CheckCircle2 size={14} className="text-blue-500 flex-shrink-0 mt-0.5" />
                <span className="text-sm">
                  All teachers are already assigned to this class.
                </span>
              </div>
            ) : (
              <form onSubmit={handleSubmit(d => assignMutation.mutate(d))} className="space-y-3">
                <div>
                  <label className="field-label">Select Teacher *</label>
                  <select className="input" {...register('teacher', { required: true })}>
                    <option value="">— Select teacher —</option>
                    {availableTeachers.map(t => (
                      <option key={t.id} value={t.id}>{t.full_name}</option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-3">
                  <input type="checkbox" id="class_teacher_new"
                    className="w-4 h-4 accent-teal-500"
                    {...register('is_class_teacher')} />
                  <label htmlFor="class_teacher_new" className="text-sm text-slate-700">
                    Set as Class Teacher (form teacher)
                  </label>
                </div>
                <button
                  type="submit"
                  disabled={assignMutation.isPending || !selectedId}
                  className="btn-primary w-full justify-center">
                  {assignMutation.isPending ? 'Assigning…' : 'Assign Teacher'}
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="modal-footer pt-0">
          <button onClick={onClose} className="btn-secondary">Done</button>
        </div>
      </div>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════
//  CLASSES TAB
// ═══════════════════════════════════════════════════════════════

function ClassesTab() {
  const [showNew,    setShowNew]    = useState(false)
  const [assigning,  setAssigning]  = useState(null)
  const [filterYear, setFilterYear] = useState('')
  const [filterProg, setFilterProg] = useState('')
  const [search,     setSearch]     = useState('')
  const [expanded,   setExpanded]   = useState(null)
  const qc = useQueryClient()

  const { data: yearsData }      = useQuery({ queryKey: ['years'],      queryFn: getYears })
  const { data: programmesData } = useQuery({ queryKey: ['programmes'], queryFn: getProgrammes })
  const { data: classesData, isLoading } = useQuery({
    queryKey: ['classes', filterYear],
    queryFn:  () => getClasses(filterYear || undefined),
  })

  // Load ALL teacher-class assignments once so we can display them per row
  const { data: allAssignmentsData } = useQuery({
    queryKey: ['teacher-classes-all'],
    queryFn:  () => getTeacherClasses({}),
  })
  const allAssignments = allAssignmentsData?.data?.results || allAssignmentsData?.data || []

  const years      = yearsData?.data?.results      || yearsData?.data      || []
  const programmes = programmesData?.data?.results || programmesData?.data  || []
  const classes    = classesData?.data?.results    || classesData?.data     || []

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteClass(id),
    onSuccess:  () => { qc.invalidateQueries({ queryKey: ['classes'] }); toast.success('Class deleted.') },
    onError:    () => toast.error('Cannot delete — this class has enrolled students.'),
  })

  const filtered = classes.filter(c => {
    const matchProg   = !filterProg || c.programme === parseInt(filterProg)
    const matchSearch = !search || c.label?.toLowerCase().includes(search.toLowerCase())
    return matchProg && matchSearch
  })

  const totalStudents = classes.reduce((sum, c) => sum + (c.student_count || 0), 0)

  // Helper: get teachers assigned to a specific class
  const getClassTeachers = (classId) =>
    allAssignments.filter(a => a.class_def === classId)

  return (
    <div className="space-y-5">

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="card-tight flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-teal-500 flex items-center justify-center">
            <BookOpen size={18} className="text-white" />
          </div>
          <div>
            <div className="text-xl font-bold text-navy">{classes.length}</div>
            <div className="text-xs text-slate-400">Total Classes</div>
          </div>
        </div>
        <div className="card-tight flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-indigo-500 flex items-center justify-center">
            <Users size={18} className="text-white" />
          </div>
          <div>
            <div className="text-xl font-bold text-navy">{totalStudents}</div>
            <div className="text-xs text-slate-400">Students Enrolled</div>
          </div>
        </div>
      </div>

      {/* Filters + Table */}
      <div className="card p-0 overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-wrap items-center gap-3">
          <select className="input max-w-[180px] py-1.5 text-sm"
            value={filterYear} onChange={e => setFilterYear(e.target.value)}>
            <option value="">All Academic Years</option>
            {years.map(y => <option key={y.id} value={y.id}>{y.label}</option>)}
          </select>

          <select className="input max-w-[200px] py-1.5 text-sm"
            value={filterProg} onChange={e => setFilterProg(e.target.value)}>
            <option value="">All Programmes</option>
            {programmes.map(p => <option key={p.id} value={p.id}>{p.code} — {p.name}</option>)}
          </select>

          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className="input pl-8 py-1.5 text-sm w-44"
              placeholder="Search classes…"
              value={search} onChange={e => setSearch(e.target.value)} />
          </div>

          <button onClick={() => setShowNew(true)} className="btn-primary ml-auto">
            <Plus size={15} /> New Class
          </button>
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
                <th>Teachers</th>
                <th>Students</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(c => {
                const classTeachers = getClassTeachers(c.id)
                return (
                  <>
                    <tr key={c.id}
                      className={clsx(expanded === c.id && 'bg-teal-50/40')}>
                      <td>
                        <span className="font-bold text-navy text-base">{c.label}</span>
                      </td>
                      <td>
                        <span className="badge badge-slate text-xs">{c.year_label}</span>
                      </td>
                      <td className="text-slate-600">{c.programme_name}</td>
                      <td><span className="badge badge-blue">{c.level_code}</span></td>

                      {/* ── Teachers column ── */}
                      <td>
                        {classTeachers.length === 0 ? (
                          <span className="text-xs text-amber-500 flex items-center gap-1">
                            <AlertTriangle size={11} /> No teacher
                          </span>
                        ) : (
                          <div className="flex flex-col gap-0.5">
                            {classTeachers.map(a => (
                              <span key={a.id} className="text-xs text-slate-600 flex items-center gap-1">
                                <CheckCircle2 size={11} className="text-teal-500 flex-shrink-0" />
                                {a.teacher_name}
                                {a.is_class_teacher && (
                                  <span className="text-gold text-xs">★</span>
                                )}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>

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
                            <UserCheck size={12} />
                            {classTeachers.length === 0 ? 'Assign' : 'Manage'}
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
                      <tr key={`exp-${c.id}`} className="bg-teal-50/30">
                        <td colSpan={7} className="px-6 py-3">
                          <div className="grid grid-cols-3 gap-4 text-xs">
                            <div><span className="text-slate-400">Class ID:</span> <span className="font-semibold text-navy">{c.id}</span></div>
                            <div><span className="text-slate-400">Programme:</span> <span className="font-semibold text-navy">{c.programme_name} ({c.programme_code})</span></div>
                            <div><span className="text-slate-400">Level:</span> <span className="font-semibold text-navy">{c.level_code}</span></div>
                            <div><span className="text-slate-400">Stream:</span> <span className="font-semibold text-navy">{c.stream}</span></div>
                            <div><span className="text-slate-400">Academic Year:</span> <span className="font-semibold text-navy">{c.year_label}</span></div>
                            <div><span className="text-slate-400">Students:</span> <span className="font-semibold text-navy">{c.student_count ?? 0}</span></div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                )
              })}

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
                    {!search && !filterYear && !filterProg && (
                      <button onClick={() => setShowNew(true)} className="btn-primary mx-auto mt-4">
                        <Plus size={15} /> New Class
                      </button>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {showNew   && <NewClassModal       onClose={() => setShowNew(false)} />}
      {assigning && <AssignTeacherModal  classItem={assigning} onClose={() => { setAssigning(null); qc.invalidateQueries({ queryKey: ['teacher-classes-all'] }) }} />}
    </div>
  )
}
  const [filterYear, setFilterYear] = useState('')
  const [filterProg, setFilterProg] = useState('')
  const [search,     setSearch]     = useState('')
  const [expanded,   setExpanded]   = useState(null)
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
    onError:    () => toast.error('Cannot delete — this class has enrolled students.'),
  })

  const filtered = classes.filter(c => {
    const matchProg   = !filterProg || c.programme === parseInt(filterProg)
    const matchSearch = !search || c.label?.toLowerCase().includes(search.toLowerCase())
    return matchProg && matchSearch
  })

  const totalStudents = classes.reduce((sum, c) => sum + (c.student_count || 0), 0)

  return (
    <div className="space-y-5">

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="card-tight flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-teal-500 flex items-center justify-center">
            <BookOpen size={18} className="text-white" />
          </div>
          <div>
            <div className="text-xl font-bold text-navy">{classes.length}</div>
            <div className="text-xs text-slate-400">Total Classes</div>
          </div>
        </div>
        <div className="card-tight flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-indigo-500 flex items-center justify-center">
            <Users size={18} className="text-white" />
          </div>
          <div>
            <div className="text-xl font-bold text-navy">{totalStudents}</div>
            <div className="text-xs text-slate-400">Students Enrolled</div>
          </div>
        </div>
      </div>

      {/* Filters + Table */}
      <div className="card p-0 overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-wrap items-center gap-3">
          <select className="input max-w-[180px] py-1.5 text-sm"
            value={filterYear} onChange={e => setFilterYear(e.target.value)}>
            <option value="">All Academic Years</option>
            {years.map(y => <option key={y.id} value={y.id}>{y.label}</option>)}
          </select>

          <select className="input max-w-[200px] py-1.5 text-sm"
            value={filterProg} onChange={e => setFilterProg(e.target.value)}>
            <option value="">All Programmes</option>
            {programmes.map(p => <option key={p.id} value={p.id}>{p.code} — {p.name}</option>)}
          </select>

          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className="input pl-8 py-1.5 text-sm w-44"
              placeholder="Search classes…"
              value={search} onChange={e => setSearch(e.target.value)} />
          </div>

          <button onClick={() => setShowNew(true)} className="btn-primary ml-auto">
            <Plus size={15} /> New Class
          </button>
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
                    className={clsx(expanded === c.id && 'bg-teal-50/40')}>
                    <td>
                      <span className="font-bold text-navy text-base">{c.label}</span>
                    </td>
                    <td>
                      <span className="badge badge-slate text-xs">{c.year_label}</span>
                    </td>
                    <td className="text-slate-600">{c.programme_name}</td>
                    <td><span className="badge badge-blue">{c.level_code}</span></td>
                    <td>
                      <span className="font-mono font-bold text-teal-600">{c.stream}</span>
                    </td>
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
                          <UserCheck size={12} /> Assign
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
                    <tr key={`exp-${c.id}`} className="bg-teal-50/30">
                      <td colSpan={7} className="px-6 py-3">
                        <div className="grid grid-cols-3 gap-4 text-xs">
                          <div><span className="text-slate-400">Class ID:</span> <span className="font-semibold text-navy">{c.id}</span></div>
                          <div><span className="text-slate-400">Programme:</span> <span className="font-semibold text-navy">{c.programme_name} ({c.programme_code})</span></div>
                          <div><span className="text-slate-400">Level:</span> <span className="font-semibold text-navy">{c.level_code}</span></div>
                          <div><span className="text-slate-400">Stream:</span> <span className="font-semibold text-navy">{c.stream}</span></div>
                          <div><span className="text-slate-400">Academic Year:</span> <span className="font-semibold text-navy">{c.year_label}</span></div>
                          <div><span className="text-slate-400">Students:</span> <span className="font-semibold text-navy">{c.student_count ?? 0}</span></div>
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
                    {!search && !filterYear && !filterProg && (
                      <button onClick={() => setShowNew(true)} className="btn-primary mx-auto mt-4">
                        <Plus size={15} /> New Class
                      </button>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {showNew   && <NewClassModal       onClose={() => setShowNew(false)} />}
      {assigning && <AssignTeacherModal  classItem={assigning} onClose={() => setAssigning(null)} />}
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════
//  MAIN PAGE  — tabbed
// ═══════════════════════════════════════════════════════════════

export default function Classes() {
  const [tab, setTab] = useState('classes')

  return (
    <div className="space-y-5 max-w-6xl">

      {/* Page header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Classes & Programmes</h1>
          <p className="page-subtitle">Manage academic programmes and class definitions</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200">
        {[
          { key: 'classes',    label: 'Classes',    icon: BookOpen },
          { key: 'programmes', label: 'Programmes', icon: Layers   },
        ].map(({ key, label, icon: Icon }) => (
          <button key={key} onClick={() => setTab(key)}
            className={clsx(
              'flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-colors',
              tab === key
                ? 'border-teal-500 text-teal-600'
                : 'border-transparent text-slate-500 hover:text-navy hover:border-slate-300'
            )}>
            <Icon size={16} />
            {label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === 'classes'    && <ClassesTab />}
      {tab === 'programmes' && <ProgrammesTab />}
    </div>
  )
}
