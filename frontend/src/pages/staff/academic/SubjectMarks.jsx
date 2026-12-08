import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import {
  BookMarked, ArrowLeft, Save, Send, CheckSquare, Square,
  Users, AlertCircle, CheckCircle2, Medal, Plus, Trash2,
} from 'lucide-react'
import api from '@/api/client'
import clsx from 'clsx'

const getMySubjects    = ()              => api.get('/academic/class-results/my-subjects/')
const getClassStudents = (classId, assId)=> api.get('/academic/class-results/class-students/', {
  params: { class_id: classId, ...(assId ? { assessment_id: assId } : {}) },
})
const saveMarksDirect    = (data) => api.post('/academic/class-results/save-marks/', data)
const saveComponents     = (data) => api.post('/academic/class-results/save-component-marks/', data)
const submitToClassTeacher = (assessmentId) =>
  api.post('/academic/class-results/submit-to-class-teacher/', { assessment_id: assessmentId })

function PositionBadge({ pos }) {
  if (!pos) return <span className="text-slate-300 text-sm">—</span>
  const colors = { 1: 'bg-yellow-400 text-yellow-900', 2: 'bg-slate-300 text-slate-700', 3: 'bg-amber-500 text-white' }
  return (
    <span className={clsx('inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold',
      colors[pos] ?? 'bg-blue-100 text-blue-700')}>
      {pos <= 3 && <Medal size={10} />}
      {pos}{pos === 1 ? 'st' : pos === 2 ? 'nd' : pos === 3 ? 'rd' : 'th'}
    </span>
  )
}

// ── Component marks editor for a single student ───────────────
function ComponentEditor({ student, maxMarks, onSave, isSaving }) {
  const [rows, setRows] = useState([
    { component: '', score: '', out_of: '' },
  ])

  const addRow    = () => setRows(r => [...r, { component: '', score: '', out_of: '' }])
  const removeRow = (i) => setRows(r => r.filter((_, idx) => idx !== i))
  const update    = (i, field, val) => setRows(r => r.map((row, idx) => idx === i ? { ...row, [field]: val } : row))

  const total = rows.reduce((sum, r) => sum + (parseFloat(r.score) || 0), 0)
  const valid = rows.every(r => r.component.trim() && r.score !== '' && r.out_of !== '')

  return (
    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-3">
      <div className="text-xs font-semibold text-blue-700 uppercase tracking-wide">
        Component Marks — {student.full_name}
      </div>

      {rows.map((row, i) => (
        <div key={i} className="grid grid-cols-12 gap-2 items-center">
          <input className="input col-span-5 text-sm" placeholder="Component (e.g. CAT)"
            value={row.component} onChange={e => update(i, 'component', e.target.value)} />
          <input type="number" className="input col-span-3 text-sm text-center" placeholder="Score"
            value={row.score} onChange={e => update(i, 'score', e.target.value)} />
          <div className="col-span-1 text-center text-slate-400 text-sm">/</div>
          <input type="number" className="input col-span-2 text-sm text-center" placeholder="Out of"
            value={row.out_of} onChange={e => update(i, 'out_of', e.target.value)} />
          <button onClick={() => removeRow(i)} disabled={rows.length === 1}
            className="col-span-1 text-red-400 hover:text-red-600 disabled:opacity-30">
            <Trash2 size={14} />
          </button>
        </div>
      ))}

      <div className="flex items-center justify-between pt-2">
        <button onClick={addRow} className="btn-secondary btn-sm flex items-center gap-1">
          <Plus size={12} /> Add Component
        </button>
        <div className="text-sm font-semibold">
          Total: <span className={clsx('font-bold', total > maxMarks ? 'text-red-600' : 'text-teal-600')}>
            {total}
          </span>
          <span className="text-slate-400">/{maxMarks}</span>
          {total > maxMarks && <span className="text-red-500 text-xs ml-2">Exceeds maximum!</span>}
        </div>
        <button
          onClick={() => onSave(rows)}
          disabled={!valid || total > maxMarks || isSaving}
          className="btn-primary btn-sm">
          {isSaving ? 'Saving…' : 'Save Components'}
        </button>
      </div>
    </div>
  )
}

// ── Subject Class View ────────────────────────────────────────
function SubjectClassView({ assignment, onBack }) {
  const [localMarks,     setLocalMarks]     = useState({})
  const [assessmentId,   setAssessmentId]   = useState(assignment.assessment_id)
  const [dirty,          setDirty]          = useState(false)
  const [expandedComp,   setExpandedComp]   = useState(null)  // student_id with open component editor
  const [savingComp,     setSavingComp]     = useState(null)

  const isComponents = assignment.mark_mode === 'components'
  const maxMarks     = assignment.max_marks || 100

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['subject-class-students', assignment.class_id, assignment.subject_id, assessmentId],
    queryFn:  () => getClassStudents(assignment.class_id, assessmentId),
    onSuccess: (res) => {
      const d = res.data
      if (d.assessment_id && !assessmentId) setAssessmentId(d.assessment_id)
      if (!isComponents) {
        const init = {}
        d.students.forEach(s => {
          init[s.student_id] = s.mark_value !== null && s.mark_value !== undefined ? String(s.mark_value) : ''
        })
        setLocalMarks(init)
      }
      setDirty(false)
    },
  })

  const result   = data?.data
  const students = result?.students || []
  const sorted   = isComponents ? students : [...students].sort((a, b) => {
    const ma = parseFloat(localMarks[a.student_id] ?? a.mark_value ?? -1)
    const mb = parseFloat(localMarks[b.student_id] ?? b.mark_value ?? -1)
    return mb - ma
  })
  const marked = isComponents
    ? students.filter(s => s.mark_value !== null && s.mark_value !== undefined).length
    : students.filter(s => localMarks[s.student_id] !== '' && localMarks[s.student_id] !== undefined).length

  const saveMutation = useMutation({
    mutationFn: () => saveMarksDirect({
      assessment_id: assessmentId || result?.assessment_id,
      marks: students.map(s => ({
        student_id: s.student_id,
        mark_value: localMarks[s.student_id] !== '' && localMarks[s.student_id] !== undefined
          ? parseFloat(localMarks[s.student_id]) : null,
      })),
    }),
    onSuccess: () => { toast.success('Marks saved.'); setDirty(false); refetch() },
    onError:   (err) => toast.error(err?.response?.data?.detail || 'Save failed.'),
  })

  const submitMutation = useMutation({
    mutationFn: () => submitToClassTeacher(assessmentId || result?.assessment_id),
    onSuccess: (res) => {
      toast.success(res.data.detail)
      refetch()
    },
    onError: (err) => toast.error(err?.response?.data?.detail || 'Submission failed.'),
  })

  const handleComponentSave = async (studentId, rows) => {
    setSavingComp(studentId)
    try {
      await saveComponents({
        assessment_id: assessmentId || result?.assessment_id,
        student_id:    studentId,
        components:    rows.map(r => ({
          component: r.component,
          score:     parseFloat(r.score),
          out_of:    parseFloat(r.out_of),
        })),
      })
      toast.success('Component marks saved.')
      setExpandedComp(null)
      refetch()
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Save failed.')
    } finally {
      setSavingComp(null)
    }
  }

  const isSubmitted = result?.assessment_status === 'open' && !!result?.submitted_to

  if (isLoading) return (
    <div className="p-8 animate-pulse space-y-3">
      {[1,2,3,4,5].map(i => <div key={i} className="h-12 bg-slate-100 rounded" />)}
    </div>
  )

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="btn-secondary flex items-center gap-1.5">
            <ArrowLeft size={14} /> Back
          </button>
          <div>
            <h2 className="text-lg font-bold text-navy">{assignment.subject_name}</h2>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-xs text-slate-400">{assignment.class_label} · {assignment.year_label}</span>
              <span className="badge badge-slate text-xs">{maxMarks} marks</span>
              <span className={clsx('badge text-xs', isComponents ? 'badge-blue' : 'badge-slate')}>
                {isComponents ? 'Component Mode' : 'Direct Mode'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-xs text-slate-400">{marked}/{students.length} marks entered</span>

          {/* Save — only for direct mode */}
          {!isComponents && (
            <button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending || !dirty} className="btn-primary flex items-center gap-2">
              <Save size={15} /> {saveMutation.isPending ? 'Saving…' : 'Save Marks'}
            </button>
          )}

          {/* Submit to class teacher — no SMS button here */}
          <button
            onClick={() => submitMutation.mutate()}
            disabled={submitMutation.isPending || marked === 0}
            className="btn-navy-staff flex items-center gap-2">
            <Send size={15} />
            {submitMutation.isPending ? 'Submitting…' : 'Submit to Class Teacher'}
          </button>
        </div>
      </div>

      {/* Info banner */}
      <div className="alert-info flex gap-2">
        <AlertCircle size={15} className="flex-shrink-0 mt-0.5 text-blue-500" />
        <span className="text-sm">
          {isComponents
            ? 'Enter marks per component for each student. Click the student row to open the component editor.'
            : `Enter each student's total mark out of ${maxMarks}.`
          }
          {' '}When all marks are ready, click <strong>Submit to Class Teacher</strong>. The class teacher will review and send SMS to parents.
        </span>
      </div>

      {dirty && !isComponents && (
        <div className="alert-warn flex gap-2">
          <AlertCircle size={15} className="flex-shrink-0 mt-0.5" />
          <span>You have unsaved marks. Click <strong>Save Marks</strong> before submitting.</span>
        </div>
      )}

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        <table className="data-table">
          <thead>
            <tr>
              <th>Rank</th>
              <th>Student No.</th>
              <th>Full Name</th>
              <th>
                {isComponents ? `Total (/${maxMarks})` : `Mark (0–${maxMarks})`}
              </th>
              <th>Status</th>
              {isComponents && <th></th>}
            </tr>
          </thead>
          <tbody>
            {sorted.map((s, idx) => {
              const markVal    = isComponents
                ? (s.mark_value !== null && s.mark_value !== undefined ? String(s.mark_value) : '')
                : (localMarks[s.student_id] ?? '')
              const displayPos = s.position ?? (markVal !== '' ? idx + 1 : null)
              const isExpanded = expandedComp === s.student_id

              return (
                <>
                  <tr key={s.student_id}
                    className={clsx('transition-colors', isExpanded && 'bg-blue-50/50')}>
                    <td><PositionBadge pos={displayPos} /></td>
                    <td className="font-mono text-xs text-slate-500">{s.student_number}</td>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 text-xs font-bold flex-shrink-0">
                          {s.full_name?.[0]?.toUpperCase()}
                        </div>
                        <span className="font-semibold text-navy">{s.full_name}</span>
                      </div>
                    </td>
                    <td>
                      {isComponents ? (
                        <span className={clsx('font-bold text-sm', markVal !== '' ? 'text-teal-600' : 'text-slate-300')}>
                          {markVal !== '' ? `${markVal}/${maxMarks}` : '—'}
                        </span>
                      ) : (
                        <input type="number" min={0} max={maxMarks} step={0.5}
                          value={markVal}
                          onChange={e => { setLocalMarks(p => ({ ...p, [s.student_id]: e.target.value })); setDirty(true) }}
                          placeholder="—"
                          className={clsx(
                            'w-24 border rounded px-3 py-1.5 text-sm text-center font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500/30',
                            markVal !== '' ? 'border-teal-300 bg-teal-50 text-navy' : 'border-slate-200 bg-white text-slate-400'
                          )} />
                      )}
                    </td>
                    <td>
                      {markVal !== ''
                        ? <span className="badge badge-green"><CheckCircle2 size={10} /> Entered</span>
                        : <span className="badge badge-slate">Not entered</span>
                      }
                    </td>
                    {isComponents && (
                      <td>
                        <button
                          onClick={() => setExpandedComp(isExpanded ? null : s.student_id)}
                          className="btn-secondary btn-sm flex items-center gap-1">
                          {isExpanded ? '▲ Close' : '▼ Enter Components'}
                        </button>
                      </td>
                    )}
                  </tr>

                  {isComponents && isExpanded && (
                    <tr key={`comp-${s.student_id}`}>
                      <td colSpan={6} className="px-4 py-3 bg-blue-50/40">
                        <ComponentEditor
                          student={s}
                          maxMarks={maxMarks}
                          isSaving={savingComp === s.student_id}
                          onSave={(rows) => handleComponentSave(s.student_id, rows)}
                        />
                      </td>
                    </tr>
                  )}
                </>
              )
            })}

            {students.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center py-14">
                  <Users size={32} className="mx-auto text-slate-200 mb-3" />
                  <div className="font-semibold text-slate-400">No students enrolled in this class</div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ── Main Page ─────────────────────────────────────────────────
export default function SubjectMarks() {
  const [selected, setSelected] = useState(null)

  const { data, isLoading } = useQuery({
    queryKey: ['my-subjects'],
    queryFn:  getMySubjects,
  })
  const subjects = data?.data || []

  if (selected) {
    return (
      <div className="max-w-6xl">
        <div className="page-header mb-5">
          <div>
            <h1 className="page-title">Subject Marks</h1>
            <p className="page-subtitle">{selected.subject_name} · {selected.class_label}</p>
          </div>
        </div>
        <SubjectClassView assignment={selected} onBack={() => setSelected(null)} />
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Subject Assignments</h1>
          <p className="page-subtitle">Enter marks and submit to class teacher for review</p>
        </div>
      </div>

      <div className="alert-info flex gap-2">
        <AlertCircle size={15} className="text-blue-500 flex-shrink-0 mt-0.5" />
        <span className="text-sm">
          Enter marks for your assigned subjects, then click <strong>Submit to Class Teacher</strong>.
          The class teacher will review, approve and send SMS notifications to parents.
        </span>
      </div>

      {isLoading ? (
        <div className="animate-pulse space-y-3">{[1,2,3].map(i => <div key={i} className="h-16 bg-slate-100 rounded-xl" />)}</div>
      ) : subjects.length === 0 ? (
        <div className="card text-center py-16">
          <BookMarked size={36} className="mx-auto text-slate-200 mb-3" />
          <div className="font-semibold text-slate-400">No subject assignments yet</div>
          <p className="text-xs text-slate-300 mt-1">Ask an administrator to assign subjects to you.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {subjects.map(a => (
            <button key={a.assignment_id} onClick={() => setSelected(a)}
              className="card hover:shadow-card-hover transition-all duration-200 text-left group">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-xl bg-indigo-500 flex items-center justify-center flex-shrink-0 group-hover:bg-navy transition-colors">
                  <BookMarked size={20} className="text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-navy text-base leading-tight">{a.subject_name}</div>
                  {a.subject_code && <div className="text-xs text-slate-400 mt-0.5">{a.subject_code}</div>}
                  <div className="mt-2 flex items-center gap-2 flex-wrap">
                    <span className="badge badge-blue text-xs">{a.class_label}</span>
                    <span className="badge badge-slate text-xs">{a.max_marks} marks</span>
                    <span className={clsx('badge text-xs', a.mark_mode === 'components' ? 'badge-blue' : 'badge-slate')}>
                      {a.mark_mode === 'components' ? 'Components' : 'Direct'}
                    </span>
                  </div>
                  {a.assessment_status && (
                    <div className="mt-1.5">
                      <span className={clsx('badge text-xs',
                        a.assessment_status === 'published' ? 'badge-green' :
                        a.assessment_status === 'open' ? 'badge-amber' : 'badge-slate')}>
                        {a.assessment_status === 'published' ? '✓ Approved' :
                         a.assessment_status === 'open' ? '⏳ Submitted' : 'Draft'}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
