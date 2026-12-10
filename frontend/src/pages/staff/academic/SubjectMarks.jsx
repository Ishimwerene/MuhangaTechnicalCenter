import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import {
  BookMarked, ArrowLeft, Save, Send, Users,
  AlertCircle, CheckCircle2, Medal, Lock, Unlock,
  ClipboardCheck, XCircle,
} from 'lucide-react'
import api from '@/api/client'
import clsx from 'clsx'

// ── API ────────────────────────────────────────────────────────
const getMySubjects  = ()   => api.get('/academic/class-results/my-subjects/')
const getRecords     = (id) => api.get('/academic/subject-marks/', { params: { assignment: id } })
const getEnrolments  = (classId) => api.get('/academic/enrolments/', { params: { class_id: classId, status: 'active' } })
const saveCat        = (data) => api.post('/academic/subject-marks/save-cat/', data)
const submitCat      = (data) => api.post('/academic/subject-marks/submit-cat/', data)
const saveExam       = (data) => api.post('/academic/subject-marks/save-exam/', data)
const submitExam     = (data) => api.post('/academic/subject-marks/submit-exam/', data)

// ── Status badge ───────────────────────────────────────────────
function StatusBadge({ status }) {
  const cfg = {
    cat_draft:      { label: 'CAT Draft',      cls: 'badge-slate' },
    cat_submitted:  { label: 'CAT Submitted',  cls: 'badge-amber' },
    exam_draft:     { label: 'Exam Draft',      cls: 'badge-blue' },
    exam_submitted: { label: 'Exam Submitted',  cls: 'badge-teal' },
    approved:       { label: 'Approved',        cls: 'badge-green' },
    published:      { label: 'Published',       cls: 'badge-green' },
    rejected:       { label: 'Rejected',        cls: 'badge-red' },
  }[status] ?? { label: status, cls: 'badge-slate' }
  return <span className={`badge ${cfg.cls}`}>{cfg.label}</span>
}

// ── Position badge ─────────────────────────────────────────────
function PositionBadge({ pos }) {
  if (!pos) return <span className="text-slate-300">—</span>
  const colors = { 1: 'bg-yellow-400 text-yellow-900', 2: 'bg-slate-300 text-slate-700', 3: 'bg-amber-500 text-white' }
  return (
    <span className={clsx('inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold',
      colors[pos] ?? 'bg-blue-100 text-blue-700')}>
      {pos <= 3 && <Medal size={10} />}
      {pos}{pos === 1 ? 'st' : pos === 2 ? 'nd' : pos === 3 ? 'rd' : 'th'}
    </span>
  )
}

// ── Main marks entry view ──────────────────────────────────────
function SubjectMarksView({ assignment, onBack }) {
  const qc = useQueryClient()
  const [activeTab, setActiveTab] = useState('cat')
  const [catMarks,  setCatMarks]  = useState({})  // { student_id: value }
  const [examMarks, setExamMarks] = useState({})

  // Fetch existing records
  const { data: recordsData, isLoading } = useQuery({
    queryKey: ['subject-mark-records', assignment.assignment_id],
    queryFn:  () => getRecords(assignment.assignment_id),
    onSuccess: (res) => {
      const catInit  = {}
      const examInit = {}
      ;(res.data?.results || res.data || []).forEach(r => {
        if (r.cat_mark  !== null && r.cat_mark  !== undefined) catInit[r.student]  = String(r.cat_mark)
        if (r.exam_mark !== null && r.exam_mark !== undefined) examInit[r.student] = String(r.exam_mark)
      })
      setCatMarks(catInit)
      setExamMarks(examInit)
    },
  })

  // Fetch students enrolled in this class
  const { data: enrolData, isLoading: loadingEnrol } = useQuery({
    queryKey: ['enrolments-class', assignment.class_id],
    queryFn:  () => api.get('/academic/enrolments/', {
      params: { class_id: assignment.class_id, status: 'active' }
    }),
  })

  const records    = recordsData?.data?.results || recordsData?.data || []
  const enrolments = enrolData?.data?.results   || enrolData?.data   || []

  // Build student list from enrolments — use correct serializer field names
  const students = enrolments.map(e => ({
    student_id:     e.student,        // integer FK
    student_number: e.student_no,     // from EnrolmentSerializer
    full_name:      e.student_name,   // from EnrolmentSerializer
  }))

  // Get record status per student
  const recordMap = Object.fromEntries(records.map(r => [r.student, r]))

  // Use cat_max and exam_max from assignment (set by admin, default 100 each)
  const catMax  = assignment.cat_max  || assignment.max_marks || 100
  const examMax = assignment.exam_max || assignment.max_marks || 100

  // Determine lock status
  const anyRecord = records[0]
  const catLocked  = anyRecord && !['cat_draft', 'rejected'].includes(anyRecord.status)
  const examLocked = anyRecord && anyRecord.status === 'exam_submitted'
  const canEnterExam = anyRecord && ['cat_submitted', 'exam_draft'].includes(anyRecord.status)

  const saveCatMutation = useMutation({
    mutationFn: () => saveCat({
      assignment_id: assignment.assignment_id,
      records: students.map(s => ({
        student_id: s.student_id,
        cat_mark:   catMarks[s.student_id] !== undefined && catMarks[s.student_id] !== ''
          ? parseFloat(catMarks[s.student_id]) : null,
        cat_max: catMax,
      })),
    }),
    onSuccess: () => { toast.success('CAT marks saved.'); qc.invalidateQueries({ queryKey: ['subject-mark-records', assignment.assignment_id] }) },
    onError:   (err) => toast.error(err?.response?.data?.detail || 'Save failed.'),
  })

  const submitCatMutation = useMutation({
    mutationFn: () => submitCat({ assignment_id: assignment.assignment_id }),
    onSuccess: (res) => {
      toast.success(res.data.detail)
      qc.invalidateQueries({ queryKey: ['subject-mark-records', assignment.assignment_id] })
      setActiveTab('exam')
    },
    onError: (err) => toast.error(err?.response?.data?.detail || 'Submission failed.'),
  })

  const saveExamMutation = useMutation({
    mutationFn: () => saveExam({
      assignment_id: assignment.assignment_id,
      records: students.map(s => ({
        student_id: s.student_id,
        exam_mark:  examMarks[s.student_id] !== undefined && examMarks[s.student_id] !== ''
          ? parseFloat(examMarks[s.student_id]) : null,
        exam_max: examMax,
      })),
    }),
    onSuccess: () => { toast.success('Exam marks saved.'); qc.invalidateQueries({ queryKey: ['subject-mark-records', assignment.assignment_id] }) },
    onError:   (err) => toast.error(err?.response?.data?.detail || 'Save failed.'),
  })

  const submitExamMutation = useMutation({
    mutationFn: () => submitExam({ assignment_id: assignment.assignment_id }),
    onSuccess: (res) => {
      toast.success(res.data.detail)
      qc.invalidateQueries({ queryKey: ['subject-mark-records', assignment.assignment_id] })
    },
    onError: (err) => toast.error(err?.response?.data?.detail || 'Submission failed.'),
  })

  if (isLoading || loadingEnrol) return <div className="p-8 animate-pulse space-y-3">{[1,2,3].map(i => <div key={i} className="h-12 bg-slate-100 rounded" />)}</div>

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
        <div className="flex items-center gap-2 flex-wrap">
          <span className="badge badge-slate text-xs">Total: {assignment.max_marks} marks</span>
          <span className="badge badge-blue text-xs">CAT: {catMax}</span>
          <span className="badge badge-blue text-xs">Exam: {examMax}</span>
          {anyRecord && <StatusBadge status={anyRecord.status} />}
        </div>
      </div>

      {/* Rejected notice */}
      {anyRecord?.status === 'rejected' && (
        <div className="alert-danger flex gap-3">
          <XCircle size={16} className="flex-shrink-0 mt-0.5 text-red-600" />
          <div>
            <div className="font-semibold">CAT marks rejected by class teacher</div>
            {anyRecord.rejection_reason && (
              <div className="text-sm mt-1">Reason: <em>{anyRecord.rejection_reason}</em></div>
            )}
            <div className="text-sm mt-1">Please correct the marks and resubmit.</div>
          </div>
        </div>
      )}

      {/* Info banner */}
      <div className="alert-info flex gap-2">
        <AlertCircle size={15} className="text-blue-500 flex-shrink-0 mt-0.5" />
        <span className="text-sm">
          <strong>Step 1:</strong> Enter CAT marks → Save → Submit CAT (locks for editing).
          <strong className="ml-2">Step 2:</strong> Enter Exam marks → Save → Submit Exam (goes to class teacher for approval).
          The class teacher can reject CAT marks if corrections are needed.
        </span>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200">
        {[
          { key: 'cat',  label: `CAT (/${catMax})`,   locked: catLocked && anyRecord?.status !== 'rejected' },
          { key: 'exam', label: `Final Exam (/${examMax})`, locked: examLocked, disabled: !canEnterExam && !examLocked },
          { key: 'summary', label: 'Summary', disabled: false },
        ].map(tab => (
          <button key={tab.key} onClick={() => !tab.disabled && setActiveTab(tab.key)}
            className={clsx(
              'flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-colors',
              activeTab === tab.key ? 'border-teal-500 text-teal-600' :
              tab.disabled ? 'border-transparent text-slate-300 cursor-not-allowed' :
              'border-transparent text-slate-500 hover:text-navy'
            )}>
            {tab.locked ? <Lock size={13} className="text-amber-500" /> : null}
            {tab.label}
          </button>
        ))}
      </div>

      {/* CAT tab */}
      {activeTab === 'cat' && (
        <div className="card p-0 overflow-hidden">
          {catLocked && anyRecord?.status !== 'rejected' ? (
            <div className="p-4 bg-amber-50 border-b border-amber-200 flex items-center gap-2 text-sm text-amber-700">
              <Lock size={15} /> CAT marks submitted and locked. Waiting for class teacher review.
            </div>
          ) : (
            <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-3">
              <span className="text-xs text-slate-500">Enter CAT marks out of {catMax} for each student</span>
              <div className="flex gap-2">
                <button onClick={() => saveCatMutation.mutate()} disabled={saveCatMutation.isPending}
                  className="btn-secondary flex items-center gap-1.5">
                  <Save size={14} /> {saveCatMutation.isPending ? 'Saving…' : 'Save CAT'}
                </button>
                <button
                  onClick={() => {
                    if (!window.confirm('Submit CAT marks? You will NOT be able to edit them without class teacher rejection.')) return
                    submitCatMutation.mutate()
                  }}
                  disabled={submitCatMutation.isPending}
                  className="btn-primary flex items-center gap-1.5">
                  <Send size={14} /> {submitCatMutation.isPending ? 'Submitting…' : 'Submit CAT'}
                </button>
              </div>
            </div>
          )}
          <table className="data-table">
            <thead>
              <tr>
                <th>Student No.</th>
                <th>Full Name</th>
                <th className="w-32">CAT Mark (/{catMax})</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {students.map(s => {
                const rec = recordMap[s.student_id]
                const isLocked = rec && !['cat_draft', 'rejected'].includes(rec?.status)
                return (
                  <tr key={s.student_id}>
                    <td className="font-mono text-xs text-slate-500">{s.student_number}</td>
                    <td className="font-semibold text-navy">{s.full_name}</td>
                    <td>
                      {isLocked ? (
                        <span className="font-bold text-amber-600 flex items-center gap-1.5">
                          <Lock size={12} />
                          {rec?.cat_mark ?? '—'}
                        </span>
                      ) : (
                        <input type="number" min={0} max={catMax} step={0.5}
                          value={catMarks[s.student_id] ?? ''}
                          onChange={e => setCatMarks(p => ({ ...p, [s.student_id]: e.target.value }))}
                          placeholder="—"
                          className={clsx(
                            'w-24 border rounded px-3 py-1.5 text-sm text-center font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500/30',
                            catMarks[s.student_id] ? 'border-teal-300 bg-teal-50 text-navy' : 'border-slate-200 bg-white text-slate-400'
                          )} />
                      )}
                    </td>
                    <td>{rec ? <StatusBadge status={rec.status} /> : <span className="badge badge-slate">Not entered</span>}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Exam tab */}
      {activeTab === 'exam' && (
        <div className="card p-0 overflow-hidden">
          {!canEnterExam && !examLocked ? (
            <div className="p-6 text-center text-slate-400">
              <Lock size={28} className="mx-auto mb-2 text-slate-200" />
              <div className="font-semibold">Submit CAT marks first to unlock Exam entry</div>
            </div>
          ) : examLocked ? (
            <div className="p-4 bg-amber-50 border-b border-amber-200 flex items-center gap-2 text-sm text-amber-700">
              <Lock size={15} /> Exam marks submitted and locked. Waiting for class teacher approval.
            </div>
          ) : (
            <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-3">
              <span className="text-xs text-slate-500">Enter Final Exam marks out of {examMax}</span>
              <div className="flex gap-2">
                <button onClick={() => saveExamMutation.mutate()} disabled={saveExamMutation.isPending}
                  className="btn-secondary flex items-center gap-1.5">
                  <Save size={14} /> {saveExamMutation.isPending ? 'Saving…' : 'Save Exam'}
                </button>
                <button
                  onClick={() => {
                    if (!window.confirm('Submit Exam marks? This will go to the class teacher for approval.')) return
                    submitExamMutation.mutate()
                  }}
                  disabled={submitExamMutation.isPending}
                  className="btn-primary flex items-center gap-1.5">
                  <ClipboardCheck size={14} /> {submitExamMutation.isPending ? 'Submitting…' : 'Submit for Approval'}
                </button>
              </div>
            </div>
          )}
          <table className="data-table">
            <thead>
              <tr>
                <th>Student No.</th>
                <th>Full Name</th>
                <th className="w-32">Exam Mark (/{examMax})</th>
                <th>CAT</th>
                <th>Total</th>
                <th>Rank</th>
              </tr>
            </thead>
            <tbody>
              {students.map(s => {
                const rec = recordMap[s.student_id]
                const isLocked = rec?.status === 'exam_submitted'
                return (
                  <tr key={s.student_id}>
                    <td className="font-mono text-xs text-slate-500">{s.student_number}</td>
                    <td className="font-semibold text-navy">{s.full_name}</td>
                    <td>
                      {isLocked ? (
                        <span className="font-bold text-amber-600 flex items-center gap-1.5">
                          <Lock size={12} /> {rec?.exam_mark ?? '—'}
                        </span>
                      ) : (
                        <input type="number" min={0} max={examMax} step={0.5}
                          value={examMarks[s.student_id] ?? ''}
                          onChange={e => setExamMarks(p => ({ ...p, [s.student_id]: e.target.value }))}
                          placeholder="—"
                          disabled={!canEnterExam}
                          className={clsx(
                            'w-24 border rounded px-3 py-1.5 text-sm text-center font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500/30 disabled:opacity-40',
                            examMarks[s.student_id] ? 'border-teal-300 bg-teal-50 text-navy' : 'border-slate-200 bg-white text-slate-400'
                          )} />
                      )}
                    </td>
                    <td className="text-slate-500">{rec?.cat_mark ?? '—'}</td>
                    <td className="font-bold text-navy">{rec?.total_mark ?? '—'}</td>
                    <td><PositionBadge pos={rec?.position} /></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Summary tab */}
      {activeTab === 'summary' && (
        <div className="card p-0 overflow-hidden">
          <div className="p-4 border-b border-slate-100 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Full Results Summary — {assignment.subject_name}
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Student No.</th>
                <th>Full Name</th>
                <th>CAT (/{catMax})</th>
                <th>Exam (/{examMax})</th>
                <th>Total (/{assignment.max_marks})</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {[...students].sort((a, b) => {
                const ra = recordMap[a.student_id]
                const rb = recordMap[b.student_id]
                return (parseFloat(rb?.total_mark) || 0) - (parseFloat(ra?.total_mark) || 0)
              }).map(s => {
                const rec = recordMap[s.student_id]
                return (
                  <tr key={s.student_id}>
                    <td><PositionBadge pos={rec?.position} /></td>
                    <td className="font-mono text-xs text-slate-500">{s.student_number}</td>
                    <td className="font-semibold text-navy">{s.full_name}</td>
                    <td>{rec?.cat_mark ?? '—'}</td>
                    <td>{rec?.exam_mark ?? '—'}</td>
                    <td className="font-bold text-navy">{rec?.total_mark ?? '—'}</td>
                    <td>{rec ? <StatusBadge status={rec.status} /> : <span className="badge badge-slate">—</span>}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// ── Main page ──────────────────────────────────────────────────
export default function SubjectMarks() {
  const [selected, setSelected] = useState(null)

  const { data, isLoading } = useQuery({ queryKey: ['my-subjects'], queryFn: getMySubjects })
  const subjects = data?.data || []

  if (selected) {
    return (
      <div className="max-w-5xl">
        <div className="page-header mb-5">
          <div>
            <h1 className="page-title">Subject Marks</h1>
            <p className="page-subtitle">{selected.subject_name} · {selected.class_label}</p>
          </div>
        </div>
        <SubjectMarksView assignment={selected} onBack={() => setSelected(null)} />
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Subject Assignments</h1>
          <p className="page-subtitle">Enter CAT and Exam marks, submit to class teacher for approval</p>
        </div>
      </div>

      <div className="alert-info flex gap-2">
        <AlertCircle size={15} className="text-blue-500 flex-shrink-0 mt-0.5" />
        <span className="text-sm">
          <strong>Workflow:</strong> Enter CAT → Submit CAT → Enter Exam → Submit for Approval.
          Class teacher approves before DOS publishes results.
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
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
