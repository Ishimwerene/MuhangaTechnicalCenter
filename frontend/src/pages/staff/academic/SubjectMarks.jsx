import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import {
  BookMarked, ArrowLeft, Save, Send, CheckSquare, Square,
  Users, Award, AlertCircle, CheckCircle2, MessageSquare, Medal,
} from 'lucide-react'
import api from '@/api/client'
import clsx from 'clsx'

const getMySubjects    = ()              => api.get('/academic/class-results/my-subjects/')
const getClassStudents = (classId, assId)=> api.get('/academic/class-results/class-students/', {
  params: { class_id: classId, ...(assId ? { assessment_id: assId } : {}) },
})
const saveMarks = (data) => api.post('/academic/class-results/save-marks/', data)
const sendSMS   = (data) => api.post('/academic/class-results/send-sms/', data)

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

// ── Marks table for a subject assignment ──────────────────────
function SubjectClassView({ assignment, onBack }) {
  const [localMarks,   setLocalMarks]   = useState({})
  const [selectedIds,  setSelectedIds]  = useState(new Set())
  const [assessmentId, setAssessmentId] = useState(assignment.assessment_id)
  const [dirty,        setDirty]        = useState(false)

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['subject-class-students', assignment.class_id, assignment.subject_id, assessmentId],
    queryFn:  () => getClassStudents(assignment.class_id, assessmentId),
    onSuccess: (res) => {
      const d = res.data
      if (d.assessment_id && !assessmentId) setAssessmentId(d.assessment_id)
      const init = {}
      d.students.forEach(s => {
        init[s.student_id] = s.mark_value !== null && s.mark_value !== undefined ? String(s.mark_value) : ''
      })
      setLocalMarks(init)
      setDirty(false)
    },
  })

  const result   = data?.data
  const students = result?.students || []
  const sorted   = [...students].sort((a, b) => {
    const ma = parseFloat(localMarks[a.student_id] ?? a.mark_value ?? -1)
    const mb = parseFloat(localMarks[b.student_id] ?? b.mark_value ?? -1)
    return mb - ma
  })
  const marked = students.filter(s => localMarks[s.student_id] !== '' && localMarks[s.student_id] !== undefined).length

  const saveMutation = useMutation({
    mutationFn: () => saveMarks({
      assessment_id: assessmentId || result?.assessment_id,
      marks: students.map(s => ({
        student_id: s.student_id,
        mark_value: localMarks[s.student_id] !== '' && localMarks[s.student_id] !== undefined
          ? parseFloat(localMarks[s.student_id]) : null,
      })),
    }),
    onSuccess: () => { toast.success('Marks saved and positions calculated.'); setDirty(false); refetch() },
    onError: (err) => toast.error(err?.response?.data?.detail || 'Save failed.'),
  })

  const smsMutation = useMutation({
    mutationFn: (ids) => sendSMS({ assessment_id: assessmentId || result?.assessment_id, student_ids: ids }),
    onSuccess: (res) => {
      const d = res.data
      toast.success(`SMS: ${d.sent} sent, ${d.failed} failed, ${d.skipped} skipped.`)
      setSelectedIds(new Set())
    },
    onError: (err) => toast.error(err?.response?.data?.detail || 'SMS failed.'),
  })

  const handleMark = (id, val) => {
    if (val !== '' && (isNaN(parseFloat(val)) || parseFloat(val) < 0 || parseFloat(val) > 100)) return
    setLocalMarks(p => ({ ...p, [id]: val }))
    setDirty(true)
  }

  const toggle    = (id) => setSelectedIds(p => { const s = new Set(p); s.has(id) ? s.delete(id) : s.add(id); return s })
  const toggleAll = ()   => setSelectedIds(selectedIds.size === students.length ? new Set() : new Set(students.map(s => s.student_id)))

  if (isLoading) return <div className="p-8 animate-pulse space-y-3">{[1,2,3,4,5].map(i => <div key={i} className="h-12 bg-slate-100 rounded" />)}</div>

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
            <p className="text-xs text-slate-400">{assignment.class_label} · {assignment.year_label}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-xs text-slate-400">{marked}/{students.length} marks entered</span>
          <button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending || !dirty} className="btn-primary flex items-center gap-2">
            <Save size={15} /> {saveMutation.isPending ? 'Saving…' : 'Save & Rank'}
          </button>
          <button
            onClick={() => { if (dirty) { toast.error('Save marks first.'); return } smsMutation.mutate([...selectedIds]) }}
            disabled={smsMutation.isPending || selectedIds.size === 0}
            className="btn-navy-staff flex items-center gap-2">
            <Send size={15} /> {smsMutation.isPending ? 'Sending…' : `Send SMS ${selectedIds.size > 0 ? `(${selectedIds.size})` : ''}`}
          </button>
        </div>
      </div>

      {dirty && (
        <div className="alert-warn flex gap-2">
          <AlertCircle size={15} className="flex-shrink-0 mt-0.5" />
          <span>Unsaved marks. Click <strong>Save &amp; Rank</strong> before sending SMS.</span>
        </div>
      )}

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        <table className="data-table">
          <thead>
            <tr>
              <th className="w-10">
                <button onClick={toggleAll} className="text-slate-400 hover:text-teal-500">
                  {selectedIds.size === students.length && students.length > 0
                    ? <CheckSquare size={16} className="text-teal-500" />
                    : <Square size={16} />}
                </button>
              </th>
              <th>Rank</th>
              <th>Student No.</th>
              <th>Full Name</th>
              <th className="w-36">Mark (0–100)</th>
              <th>Guardian</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((s, idx) => {
              const isSelected = selectedIds.has(s.student_id)
              const markVal    = localMarks[s.student_id] ?? ''
              const displayPos = s.position ?? (markVal !== '' ? idx + 1 : null)
              return (
                <tr key={s.student_id} className={clsx('transition-colors', isSelected && 'bg-teal-50/60')}>
                  <td>
                    <button onClick={() => toggle(s.student_id)} className="text-slate-400 hover:text-teal-500">
                      {isSelected ? <CheckSquare size={16} className="text-teal-500" /> : <Square size={16} />}
                    </button>
                  </td>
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
                    <input type="number" min={0} max={100} step={0.5}
                      value={markVal}
                      onChange={e => handleMark(s.student_id, e.target.value)}
                      placeholder="—"
                      className={clsx(
                        'w-24 border rounded px-3 py-1.5 text-sm text-center font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500/30',
                        markVal !== '' ? 'border-teal-300 bg-teal-50 text-navy' : 'border-slate-200 bg-white text-slate-400'
                      )} />
                  </td>
                  <td>
                    {s.has_guardian
                      ? <span className="flex items-center gap-1 text-xs text-emerald-600"><CheckCircle2 size={11} />{s.guardian_phone}</span>
                      : <span className="flex items-center gap-1 text-xs text-amber-500"><AlertCircle size={11} />No guardian</span>
                    }
                  </td>
                  <td>
                    <button
                      onClick={() => { if (dirty) { toast.error('Save marks first.'); return } if (!s.has_guardian) { toast.error('No guardian contact.'); return } smsMutation.mutate([s.student_id]) }}
                      disabled={smsMutation.isPending || !s.has_guardian}
                      className={clsx('btn-secondary btn-sm flex items-center gap-1', !s.has_guardian && 'opacity-40 cursor-not-allowed')}>
                      <MessageSquare size={12} /> SMS
                    </button>
                  </td>
                </tr>
              )
            })}
            {students.length === 0 && (
              <tr>
                <td colSpan={7} className="text-center py-14">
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
          <p className="page-subtitle">Subjects assigned to you for specific classes — enter marks here</p>
        </div>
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
                  <div className="mt-2 flex items-center gap-2">
                    <span className="badge badge-blue text-xs">{a.class_label}</span>
                    <span className="text-xs text-slate-400">{a.year_label}</span>
                  </div>
                </div>
                <Award size={16} className="text-slate-200 group-hover:text-teal-500 transition-colors mt-1" />
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
