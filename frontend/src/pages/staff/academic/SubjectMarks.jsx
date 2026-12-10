import { useState, useEffect, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import {
  BookMarked, ArrowLeft, Save, Send, Users,
  AlertCircle, CheckCircle2, Medal, Lock,
  ClipboardCheck, XCircle, X, UserX, RefreshCw,
} from 'lucide-react'
import api from '@/api/client'
import clsx from 'clsx'

// ── API ────────────────────────────────────────────────────────
const getMySubjects   = ()   => api.get('/academic/class-results/my-subjects/')
const checkCompletion = (d)  => api.post('/academic/subject-marks/check-completion/', d)
const saveCat         = (d)  => api.post('/academic/subject-marks/save-cat/', d)
const submitCat       = (d)  => api.post('/academic/subject-marks/submit-cat/', d)
const saveExam        = (d)  => api.post('/academic/subject-marks/save-exam/', d)
const submitExam      = (d)  => api.post('/academic/subject-marks/submit-exam/', d)

// ── Save Success Modal ─────────────────────────────────────────
function SaveSuccessModal({ saved, skipped, type, onClose, onSubmit, submitting }) {
  return (
    <div className="modal-overlay">
      <div className="modal-box max-w-sm">
        <div className="modal-header">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-teal-500 flex items-center justify-center">
              <CheckCircle2 size={18} className="text-white" />
            </div>
            <div>
              <div className="font-bold text-navy">{type} Marks Saved Successfully</div>
              <div className="text-xs text-slate-400">{saved} student records saved to database</div>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
        </div>
        <div className="modal-body space-y-3">
          <div className="bg-teal-50 border border-teal-200 rounded-xl p-4 text-center">
            <div className="text-4xl font-bold text-teal-600 mb-1">{saved}</div>
            <div className="text-sm text-teal-700 font-medium">Student marks saved</div>
          </div>
          {skipped > 0 && (
            <div className="alert-warn flex gap-2">
              <AlertCircle size={14} className="flex-shrink-0 mt-0.5" />
              <span className="text-sm">{skipped} skipped — already submitted (locked).</span>
            </div>
          )}
          <div className="alert-info flex gap-2">
            <AlertCircle size={14} className="text-blue-500 flex-shrink-0 mt-0.5" />
            <span className="text-sm">
              You can keep editing and save again. When all marks are ready,
              click <strong>Submit {type}</strong> to send to class teacher.
            </span>
          </div>
        </div>
        <div className="modal-footer">
          <button onClick={onSubmit} disabled={submitting} className="btn-primary flex items-center gap-2">
            <Send size={15} /> {submitting ? 'Checking…' : `Submit ${type} to Class Teacher`}
          </button>
          <button onClick={onClose} className="btn-secondary">Continue Editing</button>
        </div>
      </div>
    </div>
  )
}

// ── Pre-Submit Check Modal ─────────────────────────────────────
function PreSubmitModal({ checkData, markType, onConfirm, onClose, submitting }) {
  const { total_students, entered, absent, not_entered, not_entered_list } = checkData
  const canSubmit = not_entered === 0
  return (
    <div className="modal-overlay">
      <div className="modal-box max-w-md">
        <div className="modal-header">
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${canSubmit ? 'bg-teal-50' : 'bg-amber-50'}`}>
              <ClipboardCheck size={18} className={canSubmit ? 'text-teal-600' : 'text-amber-600'} />
            </div>
            <div>
              <div className="font-bold text-navy">Submit {markType === 'cat' ? 'CAT' : 'Exam'} Marks</div>
              <div className="text-xs text-slate-400">Pre-submission check</div>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
        </div>
        <div className="modal-body space-y-4">
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Total', value: total_students, color: 'bg-navy' },
              { label: 'Entered + Absent', value: entered + absent, color: 'bg-teal-500' },
              { label: 'Not Entered', value: not_entered, color: not_entered > 0 ? 'bg-red-500' : 'bg-slate-300' },
            ].map(s => (
              <div key={s.label} className="text-center p-3 rounded-xl bg-slate-50">
                <div className={`text-2xl font-bold ${not_entered > 0 && s.label === 'Not Entered' ? 'text-red-600' : 'text-navy'}`}>{s.value}</div>
                <div className="text-xs text-slate-400 mt-0.5">{s.label}</div>
              </div>
            ))}
          </div>
          {absent > 0 && (
            <div className="alert-info flex gap-2">
              <UserX size={14} className="flex-shrink-0 mt-0.5 text-blue-500" />
              <span className="text-sm"><strong>{absent}</strong> marked absent — excluded from ranking.</span>
            </div>
          )}
          {not_entered > 0 ? (
            <div className="alert-danger">
              <div className="font-semibold mb-2 flex items-center gap-2">
                <XCircle size={14} /> {not_entered} student(s) have no marks:
              </div>
              <div className="space-y-1 max-h-40 overflow-y-auto">
                {not_entered_list.map(s => (
                  <div key={s.student_id} className="flex items-center gap-2 text-sm">
                    <span className="font-mono text-xs text-red-600 w-24 flex-shrink-0">{s.student_number}</span>
                    <span>{s.full_name}</span>
                  </div>
                ))}
              </div>
              <p className="text-sm mt-2">Enter marks or mark as <strong>Absent</strong> before submitting.</p>
            </div>
          ) : (
            <div className="alert-success flex gap-2">
              <CheckCircle2 size={15} className="text-emerald-600 flex-shrink-0 mt-0.5" />
              <span className="text-sm font-semibold">All students accounted for — ready to submit!</span>
            </div>
          )}
          {canSubmit && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm text-amber-800">
              <strong>Important:</strong> Once submitted, marks will be <strong>locked</strong>. Only the class teacher can unlock them by rejecting.
            </div>
          )}
        </div>
        <div className="modal-footer">
          {canSubmit && (
            <button onClick={onConfirm} disabled={submitting} className="btn-primary flex items-center gap-2">
              <Send size={15} /> {submitting ? 'Submitting…' : `Submit ${markType === 'cat' ? 'CAT' : 'Exam'}`}
            </button>
          )}
          <button onClick={onClose} className="btn-secondary">
            {canSubmit ? 'Cancel' : 'Go Back'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Main marks entry view ──────────────────────────────────────
function SubjectMarksView({ assignment, onBack }) {
  const [activeTab,     setActiveTab]     = useState('cat')
  const [catMarks,      setCatMarks]      = useState({})   // { student_id: string }
  const [examMarks,     setExamMarks]     = useState({})
  const [catAbsent,     setCatAbsent]     = useState(new Set())
  const [examAbsent,    setExamAbsent]    = useState(new Set())
  const [saveModal,     setSaveModal]     = useState(null)
  const [preSubmit,     setPreSubmit]     = useState(null)
  const [preSubmitType, setPreSubmitType] = useState('cat')
  const [submitting,    setSubmitting]    = useState(false)
  const initDone = useRef(false)

  const catMax  = assignment.cat_max  || 100
  const examMax = assignment.exam_max || 100

  // ── Fetch enrolled students ──
  const { data: enrolData, isLoading: loadingEnrol } = useQuery({
    queryKey: ['enrolments-class', assignment.class_id],
    queryFn:  () => api.get('/academic/enrolments/', {
      params: { class_id: assignment.class_id, status: 'active' }
    }),
  })

  // ── Fetch existing saved marks directly by assignment_id ──
  const { data: recordsData, isLoading: loadingRecords, refetch } = useQuery({
    queryKey: ['smr', assignment.assignment_id],
    queryFn:  async () => {
      // Try direct assignment filter
      const res = await api.get('/academic/subject-marks/', {
        params: { assignment: assignment.assignment_id }
      })
      return res
    },
  })

  // ── Load saved marks into state when data arrives ──
  useEffect(() => {
    const records = recordsData?.data?.results || recordsData?.data || []
    if (!records.length) return

    const catInit = {}; const examInit = {}
    const catAbs  = new Set(); const examAbs = new Set()

    records.forEach(r => {
      const sid = r.student   // integer
      if (r.cat_attendance  === 'absent') catAbs.add(sid)
      if (r.exam_attendance === 'absent') examAbs.add(sid)
      if (r.cat_mark  !== null && r.cat_mark  !== undefined) catInit[sid]  = String(r.cat_mark)
      if (r.exam_mark !== null && r.exam_mark !== undefined) examInit[sid] = String(r.exam_mark)
    })

    setCatMarks(catInit)
    setExamMarks(examInit)
    setCatAbsent(catAbs)
    setExamAbsent(examAbs)
  }, [recordsData])

  const records    = recordsData?.data?.results || recordsData?.data || []
  const enrolments = enrolData?.data?.results   || enrolData?.data   || []
  const students   = enrolments.map(e => ({
    student_id:     e.student,
    student_number: e.student_no,
    full_name:      e.student_name,
  }))
  const recordMap = Object.fromEntries(records.map(r => [r.student, r]))

  const anyRecord  = records[0]
  const catLocked  = anyRecord && !['cat_draft','rejected'].includes(anyRecord.status)
  const examLocked = ['exam_submitted','approved','published'].includes(anyRecord?.status)
  const canEnterExam = ['cat_submitted','exam_draft'].includes(anyRecord?.status)

  // ── Save CAT ──
  const handleSaveCat = async () => {
    for (const s of students) {
      const v = catMarks[s.student_id]
      if (v && !catAbsent.has(s.student_id) && parseFloat(v) > catMax) {
        toast.error(`${s.full_name}: mark ${v} exceeds max ${catMax}`)
        return
      }
    }
    try {
      const res = await saveCat({
        assignment_id: assignment.assignment_id,
        records: students.map(s => ({
          student_id:     s.student_id,
          cat_mark:       catAbsent.has(s.student_id) ? null :
                          (catMarks[s.student_id] ? parseFloat(catMarks[s.student_id]) : null),
          cat_max:        catMax,
          cat_attendance: catAbsent.has(s.student_id) ? 'absent' :
                          (catMarks[s.student_id] ? 'present' : 'not_entered'),
        })),
      })
      await refetch()
      setSaveModal({ saved: res.data.saved, skipped: res.data.skipped, type: 'CAT' })
    } catch (err) {
      const d = err?.response?.data
      const msg = d?.detail || (typeof d === 'object' ? JSON.stringify(d) : 'Save failed.')
      toast.error(msg)
    }
  }

  // ── Save Exam ──
  const handleSaveExam = async () => {
    for (const s of students) {
      const v = examMarks[s.student_id]
      if (v && !examAbsent.has(s.student_id) && parseFloat(v) > examMax) {
        toast.error(`${s.full_name}: mark ${v} exceeds max ${examMax}`)
        return
      }
    }
    try {
      const res = await saveExam({
        assignment_id: assignment.assignment_id,
        records: students.map(s => ({
          student_id:      s.student_id,
          exam_mark:       examAbsent.has(s.student_id) ? null :
                           (examMarks[s.student_id] ? parseFloat(examMarks[s.student_id]) : null),
          exam_max:        examMax,
          exam_attendance: examAbsent.has(s.student_id) ? 'absent' :
                           (examMarks[s.student_id] ? 'present' : 'not_entered'),
        })),
      })
      await refetch()
      setSaveModal({ saved: res.data.saved, skipped: res.data.skipped, type: 'Exam' })
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Save failed.')
    }
  }

  // ── Check completion then show modal ──
  const handleCheckSubmit = async (type) => {
    setPreSubmitType(type)
    try {
      const res = await checkCompletion({ assignment_id: assignment.assignment_id, mark_type: type })
      setPreSubmit(res.data)
      setSaveModal(null)
    } catch (err) {
      toast.error('Could not check completion.')
    }
  }

  const handleConfirmSubmit = async () => {
    setSubmitting(true)
    try {
      if (preSubmitType === 'cat') {
        const res = await submitCat({ assignment_id: assignment.assignment_id })
        toast.success(res.data.detail)
        setActiveTab('exam')
      } else {
        const res = await submitExam({ assignment_id: assignment.assignment_id })
        toast.success(res.data.detail)
      }
      await refetch()
      setPreSubmit(null)
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Submission failed.')
    } finally {
      setSubmitting(false)
    }
  }

  const toggleAbsent = (sid, type) => {
    if (type === 'cat') {
      setCatAbsent(p => { const s = new Set(p); s.has(sid) ? s.delete(sid) : s.add(sid); return s })
      setCatMarks(p => { const n = { ...p }; delete n[sid]; return n })
    } else {
      setExamAbsent(p => { const s = new Set(p); s.has(sid) ? s.delete(sid) : s.add(sid); return s })
      setExamMarks(p => { const n = { ...p }; delete n[sid]; return n })
    }
  }

  if (loadingRecords || loadingEnrol) return (
    <div className="p-8 animate-pulse space-y-3">{[1,2,3,4,5].map(i => <div key={i} className="h-12 bg-slate-100 rounded" />)}</div>
  )

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="btn-secondary flex items-center gap-1.5"><ArrowLeft size={14} /> Back</button>
          <div>
            <h2 className="text-lg font-bold text-navy">{assignment.subject_name}</h2>
            <div className="flex items-center gap-2 mt-0.5 flex-wrap">
              <span className="text-xs text-slate-400">{assignment.class_label} · {assignment.year_label}</span>
              <span className="badge badge-blue text-xs">CAT /{catMax}</span>
              <span className="badge badge-blue text-xs">Exam /{examMax}</span>
              <span className={clsx('badge text-xs capitalize',
                !anyRecord ? 'badge-slate' :
                anyRecord.status === 'cat_draft'      ? 'badge-slate' :
                anyRecord.status === 'cat_submitted'  ? 'badge-amber' :
                anyRecord.status === 'exam_draft'     ? 'badge-blue' :
                anyRecord.status === 'exam_submitted' ? 'badge-teal' : 'badge-green')}>
                {anyRecord ? anyRecord.status.replace(/_/g, ' ') : 'not started'}
              </span>
            </div>
          </div>
        </div>
        <button onClick={() => refetch()} className="btn-secondary btn-sm flex items-center gap-1.5">
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      {/* Rejected notice */}
      {anyRecord?.status === 'rejected' && (
        <div className="alert-danger flex gap-3">
          <XCircle size={16} className="flex-shrink-0 mt-0.5 text-red-600" />
          <div>
            <div className="font-semibold">Marks rejected by class teacher</div>
            {anyRecord.rejection_reason && <div className="text-sm mt-1">Reason: <em>{anyRecord.rejection_reason}</em></div>}
            <div className="text-sm mt-1 text-red-700">Please correct and resubmit.</div>
          </div>
        </div>
      )}

      {/* Summary info */}
      <div className="alert-info flex gap-2">
        <AlertCircle size={15} className="text-blue-500 flex-shrink-0 mt-0.5" />
        <span className="text-sm">
          <strong>Step 1:</strong> Enter CAT marks → Save → Submit CAT to class teacher (locks).
          <strong className="ml-2">Step 2:</strong> Enter Exam marks → Save → Submit for Approval.
          Mark absent students — they appear as ABSENT, not as zero.
        </span>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200">
        {[
          { key: 'cat',     label: `CAT (/${catMax})`,         locked: catLocked && anyRecord?.status !== 'rejected' },
          { key: 'exam',    label: `Final Exam (/${examMax})`, locked: examLocked, disabled: !canEnterExam && !examLocked && anyRecord?.status !== 'rejected' },
          { key: 'summary', label: 'Summary' },
        ].map(tab => (
          <button key={tab.key} onClick={() => !tab.disabled && setActiveTab(tab.key)}
            className={clsx('flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-colors',
              activeTab === tab.key   ? 'border-teal-500 text-teal-600' :
              tab.disabled            ? 'border-transparent text-slate-300 cursor-not-allowed' :
              'border-transparent text-slate-500 hover:text-navy')}>
            {tab.locked && <Lock size={12} className="text-amber-500" />}
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── CAT TAB ── */}
      {activeTab === 'cat' && (
        <div className="card p-0 overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between flex-wrap gap-3">
            {catLocked && anyRecord?.status !== 'rejected' ? (
              <span className="flex items-center gap-2 text-amber-600 text-sm font-medium">
                <Lock size={14} /> CAT submitted — locked. Class teacher must reject to unlock.
              </span>
            ) : (
              <span className="text-xs text-slate-500">
                Enter CAT marks (0–{catMax}). Check <strong>Absent</strong> for students who did not attend.
              </span>
            )}
            {(!catLocked || anyRecord?.status === 'rejected') && (
              <div className="flex gap-2">
                <button onClick={handleSaveCat} className="btn-secondary flex items-center gap-1.5">
                  <Save size={14} /> Save CAT
                </button>
                <button onClick={() => handleCheckSubmit('cat')} className="btn-primary flex items-center gap-1.5">
                  <Send size={14} /> Submit CAT
                </button>
              </div>
            )}
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Student No.</th>
                <th>Full Name</th>
                <th className="w-36">CAT Mark (/{catMax})</th>
                <th>Absent</th>
                <th>Saved Status</th>
              </tr>
            </thead>
            <tbody>
              {students.map((s, idx) => {
                const rec      = recordMap[s.student_id]
                const isLocked = rec && !['cat_draft','rejected'].includes(rec?.status)
                const isAbsent = catAbsent.has(s.student_id)
                const markVal  = catMarks[s.student_id] ?? ''
                const dbMark   = rec?.cat_mark

                return (
                  <tr key={s.student_id} className={clsx(isAbsent && 'bg-red-50/40')}>
                    <td className="text-slate-400 text-xs">{idx + 1}</td>
                    <td className="font-mono text-xs text-slate-500">{s.student_number}</td>
                    <td>
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 text-xs font-bold flex-shrink-0">
                          {s.full_name?.[0]?.toUpperCase()}
                        </div>
                        <span className="font-semibold text-navy">{s.full_name}</span>
                      </div>
                    </td>
                    <td>
                      {isLocked ? (
                        <span className="font-bold text-amber-600 flex items-center gap-1">
                          <Lock size={11} /> {rec?.cat_attendance === 'absent' ? 'ABSENT' : (dbMark ?? '—')}
                        </span>
                      ) : isAbsent ? (
                        <span className="text-red-500 italic text-sm font-semibold">Absent</span>
                      ) : (
                        <input type="number" min={0} max={catMax} step={0.5}
                          value={markVal}
                          onChange={e => {
                            const v = e.target.value
                            if (v !== '' && parseFloat(v) > catMax) {
                              toast.error(`Max is ${catMax}`, { id: 'max-err' })
                              return
                            }
                            setCatMarks(p => ({ ...p, [s.student_id]: v }))
                          }}
                          placeholder="—"
                          className={clsx(
                            'w-24 border rounded px-3 py-1.5 text-sm text-center font-semibold',
                            'focus:outline-none focus:ring-2 focus:ring-teal-500/30',
                            markVal ? 'border-teal-300 bg-teal-50 text-navy' : 'border-slate-200 bg-white text-slate-400'
                          )} />
                      )}
                    </td>
                    <td>
                      {!isLocked && (
                        <button onClick={() => toggleAbsent(s.student_id, 'cat')}
                          className={clsx('flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded transition-colors',
                            isAbsent ? 'bg-red-100 text-red-700 hover:bg-red-200' : 'bg-slate-100 text-slate-500 hover:bg-red-50 hover:text-red-600')}>
                          <UserX size={11} /> {isAbsent ? 'Present' : 'Absent'}
                        </button>
                      )}
                    </td>
                    <td>
                      {!rec ? (
                        <span className="badge badge-slate text-xs">Not saved</span>
                      ) : rec.cat_attendance === 'absent' ? (
                        <span className="badge badge-red text-xs"><UserX size={9} /> Absent</span>
                      ) : rec.cat_mark !== null ? (
                        <span className="badge badge-green text-xs"><CheckCircle2 size={9} /> {rec.cat_mark}</span>
                      ) : (
                        <span className="badge badge-slate text-xs">Not entered</span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* ── EXAM TAB ── */}
      {activeTab === 'exam' && (
        <div className="card p-0 overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between flex-wrap gap-3">
            {!canEnterExam && !examLocked ? (
              <span className="text-sm text-slate-400 flex items-center gap-2">
                <Lock size={14} /> Submit CAT marks first to unlock Exam entry.
              </span>
            ) : examLocked ? (
              <span className="flex items-center gap-2 text-amber-600 text-sm font-medium">
                <Lock size={14} /> Exam submitted — locked.
              </span>
            ) : (
              <>
                <span className="text-xs text-slate-500">Enter Exam marks (0–{examMax}).</span>
                <div className="flex gap-2">
                  <button onClick={handleSaveExam} className="btn-secondary flex items-center gap-1.5">
                    <Save size={14} /> Save Exam
                  </button>
                  <button onClick={() => handleCheckSubmit('exam')} className="btn-primary flex items-center gap-1.5">
                    <ClipboardCheck size={14} /> Submit for Approval
                  </button>
                </div>
              </>
            )}
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th><th>Student No.</th><th>Full Name</th>
                <th className="w-36">Exam Mark (/{examMax})</th>
                <th>Absent</th><th>CAT</th><th>Total</th>
              </tr>
            </thead>
            <tbody>
              {students.map((s, idx) => {
                const rec        = recordMap[s.student_id]
                const isLocked   = examLocked
                const isAbsent   = examAbsent.has(s.student_id)
                const examMarkVal = examMarks[s.student_id] ?? ''

                return (
                  <tr key={s.student_id} className={clsx(isAbsent && 'bg-red-50/40')}>
                    <td className="text-slate-400 text-xs">{idx + 1}</td>
                    <td className="font-mono text-xs text-slate-500">{s.student_number}</td>
                    <td className="font-semibold text-navy">{s.full_name}</td>
                    <td>
                      {isLocked ? (
                        <span className="font-bold text-amber-600 flex items-center gap-1">
                          <Lock size={11} /> {rec?.exam_attendance === 'absent' ? 'ABSENT' : (rec?.exam_mark ?? '—')}
                        </span>
                      ) : isAbsent ? (
                        <span className="text-red-500 italic text-sm font-semibold">Absent</span>
                      ) : (
                        <input type="number" min={0} max={examMax} step={0.5}
                          value={examMarkVal}
                          onChange={e => {
                            const v = e.target.value
                            if (v !== '' && parseFloat(v) > examMax) {
                              toast.error(`Max is ${examMax}`, { id: 'max-err' })
                              return
                            }
                            setExamMarks(p => ({ ...p, [s.student_id]: v }))
                          }}
                          disabled={!canEnterExam}
                          placeholder="—"
                          className={clsx(
                            'w-24 border rounded px-3 py-1.5 text-sm text-center font-semibold',
                            'focus:outline-none focus:ring-2 focus:ring-teal-500/30 disabled:opacity-40',
                            examMarkVal ? 'border-teal-300 bg-teal-50 text-navy' : 'border-slate-200 bg-white text-slate-400'
                          )} />
                      )}
                    </td>
                    <td>
                      {!isLocked && canEnterExam && (
                        <button onClick={() => toggleAbsent(s.student_id, 'exam')}
                          className={clsx('flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded transition-colors',
                            isAbsent ? 'bg-red-100 text-red-700 hover:bg-red-200' : 'bg-slate-100 text-slate-500 hover:bg-red-50 hover:text-red-600')}>
                          <UserX size={11} /> {isAbsent ? 'Present' : 'Absent'}
                        </button>
                      )}
                    </td>
                    <td className="text-slate-500 text-sm">
                      {rec?.cat_attendance === 'absent' ? <span className="badge badge-red text-xs">Absent</span> : (rec?.cat_mark ?? '—')}
                    </td>
                    <td className="font-bold text-navy">{rec?.total_mark ?? '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* ── SUMMARY TAB ── */}
      {activeTab === 'summary' && (
        <div className="card p-0 overflow-hidden">
          <div className="p-4 border-b border-slate-100 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Full Summary — {assignment.subject_name}
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>Rank</th><th>Student No.</th><th>Full Name</th>
                <th>CAT (/{catMax})</th><th>Exam (/{examMax})</th>
                <th>Total</th><th>Status</th>
              </tr>
            </thead>
            <tbody>
              {[...students].sort((a, b) => {
                const ra = recordMap[a.student_id]; const rb = recordMap[b.student_id]
                return (parseFloat(rb?.total_mark) || 0) - (parseFloat(ra?.total_mark) || 0)
              }).map((s, idx) => {
                const rec = recordMap[s.student_id]
                return (
                  <tr key={s.student_id}>
                    <td>
                      {rec?.position ? (
                        <span className={clsx('inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold',
                          rec.position === 1 ? 'bg-yellow-400 text-yellow-900' :
                          rec.position === 2 ? 'bg-slate-300 text-slate-700' :
                          rec.position === 3 ? 'bg-amber-500 text-white' : 'bg-blue-100 text-blue-700')}>
                          {rec.position <= 3 && <Medal size={10} />}
                          {rec.position}{rec.position === 1 ? 'st' : rec.position === 2 ? 'nd' : rec.position === 3 ? 'rd' : 'th'}
                        </span>
                      ) : <span className="text-slate-300">—</span>}
                    </td>
                    <td className="font-mono text-xs text-slate-500">{s.student_number}</td>
                    <td className="font-semibold text-navy">{s.full_name}</td>
                    <td>
                      {rec?.cat_attendance === 'absent'
                        ? <span className="badge badge-red text-xs">ABSENT</span>
                        : rec?.cat_mark !== null && rec?.cat_mark !== undefined
                          ? <span className="font-semibold">{rec.cat_mark}</span>
                          : <span className="badge badge-slate text-xs">Not Entered</span>}
                    </td>
                    <td>
                      {rec?.exam_attendance === 'absent'
                        ? <span className="badge badge-red text-xs">ABSENT</span>
                        : rec?.exam_mark !== null && rec?.exam_mark !== undefined
                          ? <span className="font-semibold">{rec.exam_mark}</span>
                          : <span className="badge badge-slate text-xs">Not Entered</span>}
                    </td>
                    <td className="font-bold text-navy">{rec?.total_mark ?? '—'}</td>
                    <td>
                      {rec ? (
                        <span className={clsx('badge text-xs capitalize',
                          rec.status === 'cat_draft'      ? 'badge-slate' :
                          rec.status === 'cat_submitted'  ? 'badge-amber' :
                          rec.status === 'exam_draft'     ? 'badge-blue' :
                          rec.status === 'exam_submitted' ? 'badge-teal' :
                          rec.status === 'approved'       ? 'badge-green' : 'badge-green')}>
                          {rec.status.replace(/_/g, ' ')}
                        </span>
                      ) : <span className="badge badge-slate text-xs">Not saved</span>}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Save Success Modal */}
      {saveModal && (
        <SaveSuccessModal
          saved={saveModal.saved}
          skipped={saveModal.skipped}
          type={saveModal.type}
          submitting={false}
          onClose={() => setSaveModal(null)}
          onSubmit={() => handleCheckSubmit(saveModal.type === 'CAT' ? 'cat' : 'exam')}
        />
      )}

      {/* Pre-Submit Check Modal */}
      {preSubmit && (
        <PreSubmitModal
          checkData={preSubmit}
          markType={preSubmitType}
          submitting={submitting}
          onConfirm={handleConfirmSubmit}
          onClose={() => setPreSubmit(null)}
        />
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
            <h1 className="page-title">Subject Marks — {selected.subject_name}</h1>
            <p className="page-subtitle">{selected.class_label} · {selected.year_label}</p>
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
          <strong>Workflow:</strong> Enter CAT → Save → Submit CAT → Enter Exam → Save → Submit for Approval.
          Absent students are shown as ABSENT in results, not as zero.
        </span>
      </div>

      {isLoading ? (
        <div className="animate-pulse space-y-3">{[1,2,3].map(i => <div key={i} className="h-16 bg-slate-100 rounded-xl" />)}</div>
      ) : subjects.length === 0 ? (
        <div className="card text-center py-16">
          <BookMarked size={36} className="mx-auto text-slate-200 mb-3" />
          <div className="font-semibold text-slate-400">No subject assignments yet</div>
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
                    <span className="badge badge-slate text-xs">CAT /{a.cat_max}</span>
                    <span className="badge badge-slate text-xs">Exam /{a.exam_max}</span>
                  </div>
                  {a.assessment_status && a.assessment_status !== 'None' && (
                    <div className="mt-1.5">
                      <span className={clsx('badge text-xs capitalize',
                        a.assessment_status === 'approved'       ? 'badge-green' :
                        a.assessment_status === 'exam_submitted' ? 'badge-teal'  :
                        a.assessment_status === 'cat_submitted'  ? 'badge-amber' :
                        a.assessment_status === 'exam_draft'     ? 'badge-blue'  : 'badge-slate')}>
                        {a.assessment_status.replace(/_/g, ' ')}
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
