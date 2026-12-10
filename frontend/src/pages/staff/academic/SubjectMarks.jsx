import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import {
  BookMarked, ArrowLeft, Save, Send, Users,
  AlertCircle, CheckCircle2, Medal, Lock,
  ClipboardCheck, XCircle, X, UserX, User,
  ChevronDown, ChevronUp,
} from 'lucide-react'
import api from '@/api/client'
import clsx from 'clsx'

// ── API ────────────────────────────────────────────────────────
const getMySubjects    = ()              => api.get('/academic/class-results/my-subjects/')
const getRecords       = (id)            => api.get('/academic/subject-marks/', { params: { assignment: id } })
const getEnrolments    = (classId)       => api.get('/academic/enrolments/', { params: { class_id: classId, status: 'active' } })
const saveCat          = (data)          => api.post('/academic/subject-marks/save-cat/', data)
const submitCat        = (data)          => api.post('/academic/subject-marks/submit-cat/', data)
const saveExam         = (data)          => api.post('/academic/subject-marks/save-exam/', data)
const submitExam       = (data)          => api.post('/academic/subject-marks/submit-exam/', data)
const checkCompletion  = (data)          => api.post('/academic/subject-marks/check-completion/', data)

// ── Status badge ───────────────────────────────────────────────
function StatusBadge({ attendance, mark }) {
  if (attendance === 'absent')      return <span className="badge badge-red flex items-center gap-1"><UserX size={10} /> Absent</span>
  if (attendance === 'not_entered') return <span className="badge badge-slate">Not Entered</span>
  if (mark !== null && mark !== undefined) return <span className="badge badge-green"><CheckCircle2 size={10} /> {mark}</span>
  return <span className="badge badge-slate">Not Entered</span>
}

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
              <div className="font-bold text-navy">{type} Marks Saved</div>
              <div className="text-xs text-slate-400">Saved successfully to database</div>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
        </div>
        <div className="modal-body space-y-3">
          <div className="bg-teal-50 border border-teal-200 rounded-xl p-4 text-center">
            <div className="text-3xl font-bold text-teal-600">{saved}</div>
            <div className="text-sm text-teal-700 font-medium">Student marks saved</div>
          </div>
          {skipped > 0 && (
            <div className="alert-warn flex gap-2">
              <AlertCircle size={14} className="flex-shrink-0 mt-0.5" />
              <span className="text-sm">{skipped} student(s) skipped — their marks are locked (already submitted).</span>
            </div>
          )}
          <div className="alert-info flex gap-2">
            <AlertCircle size={14} className="text-blue-500 flex-shrink-0 mt-0.5" />
            <span className="text-sm">
              You can continue editing and save again. When all marks are ready, click <strong>Submit {type}</strong> to lock and send to class teacher.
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

          {/* Summary */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Total Students', value: total_students, color: 'bg-navy' },
              { label: 'Marks Entered',  value: entered + absent, color: 'bg-teal-500' },
              { label: 'Not Entered',    value: not_entered,  color: not_entered > 0 ? 'bg-red-500' : 'bg-slate-300' },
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
              <span className="text-sm"><strong>{absent}</strong> student(s) marked as absent — they will be excluded from ranking.</span>
            </div>
          )}

          {not_entered > 0 ? (
            <div className="alert-danger">
              <div className="font-semibold mb-2 flex items-center gap-2"><XCircle size={15} /> Cannot submit — {not_entered} student(s) have no marks entered:</div>
              <div className="space-y-1 max-h-32 overflow-y-auto">
                {not_entered_list.map(s => (
                  <div key={s.student_id} className="flex items-center gap-2 text-sm">
                    <span className="font-mono text-xs text-red-600">{s.student_number}</span>
                    <span>{s.full_name}</span>
                  </div>
                ))}
              </div>
              <div className="text-sm mt-2">
                Please enter marks or mark these students as <strong>Absent</strong> before submitting.
              </div>
            </div>
          ) : (
            <div className="alert-success flex gap-2">
              <CheckCircle2 size={15} className="text-emerald-600 flex-shrink-0 mt-0.5" />
              <span className="text-sm font-semibold">All students accounted for. Ready to submit!</span>
            </div>
          )}

          {canSubmit && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm text-amber-800">
              <strong>Important:</strong> Once submitted, marks will be <strong>locked</strong> and cannot be edited without the class teacher rejecting them.
            </div>
          )}
        </div>
        <div className="modal-footer">
          {canSubmit && (
            <button onClick={onConfirm} disabled={submitting} className="btn-primary flex items-center gap-2">
              <Send size={15} /> {submitting ? 'Submitting…' : `Submit ${markType === 'cat' ? 'CAT' : 'Exam'} Marks`}
            </button>
          )}
          <button onClick={onClose} className="btn-secondary">
            {canSubmit ? 'Cancel' : 'Go Back & Enter Marks'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Main marks entry view ──────────────────────────────────────
function SubjectMarksView({ assignment, onBack }) {
  const qc = useQueryClient()
  const [activeTab,      setActiveTab]      = useState('cat')
  const [catMarks,       setCatMarks]       = useState({})
  const [examMarks,      setExamMarks]      = useState({})
  const [catAbsent,      setCatAbsent]      = useState(new Set())
  const [examAbsent,     setExamAbsent]     = useState(new Set())
  const [saveModal,      setSaveModal]      = useState(null)   // { saved, skipped, type }
  const [preSubmitData,  setPreSubmitData]  = useState(null)   // check result
  const [preSubmitType,  setPreSubmitType]  = useState('cat')
  const [submitting,     setSubmitting]     = useState(false)

  const catMax  = assignment.cat_max  || 100
  const examMax = assignment.exam_max || 100

  const { data: recordsData, isLoading, refetch } = useQuery({
    queryKey: ['subject-mark-records', assignment.assignment_id],
    queryFn:  () => getRecords(assignment.assignment_id),
  })

  // Restore marks from DB into state whenever records load
  useEffect(() => {
    if (!recordsData) return
    const records = recordsData?.data?.results || recordsData?.data || []
    const catInit  = {}; const examInit = {}
    const catAbs   = new Set(); const examAbs = new Set()
    records.forEach(r => {
      if (r.cat_attendance  === 'absent') catAbs.add(r.student)
      if (r.exam_attendance === 'absent') examAbs.add(r.student)
      if (r.cat_mark  !== null && r.cat_mark  !== undefined) catInit[r.student]  = String(r.cat_mark)
      if (r.exam_mark !== null && r.exam_mark !== undefined) examInit[r.student] = String(r.exam_mark)
    })
    setCatMarks(catInit); setExamMarks(examInit)
    setCatAbsent(catAbs); setExamAbsent(examAbs)
  }, [recordsData])

  const { data: enrolData, isLoading: loadingEnrol } = useQuery({
    queryKey: ['enrolments-class', assignment.class_id],
    queryFn:  () => api.get('/academic/enrolments/', { params: { class_id: assignment.class_id, status: 'active' } }),
  })

  const records    = recordsData?.data?.results || recordsData?.data || []
  const enrolments = enrolData?.data?.results   || enrolData?.data   || []
  const students   = enrolments.map(e => ({ student_id: e.student, student_number: e.student_no, full_name: e.student_name }))
  const recordMap  = Object.fromEntries(records.map(r => [r.student, r]))

  const anyRecord = records[0]
  const catLocked  = anyRecord && !['cat_draft','rejected'].includes(anyRecord.status)
  const examLocked = anyRecord && anyRecord.status === 'exam_submitted'
  const canEnterExam = anyRecord && ['cat_submitted','exam_draft'].includes(anyRecord.status)

  // ── Save CAT ──
  const handleSaveCat = async () => {
    // Validate marks before sending
    for (const s of students) {
      const val = catMarks[s.student_id]
      if (val !== undefined && val !== '' && !catAbsent.has(s.student_id)) {
        if (parseFloat(val) > catMax) {
          toast.error(`${s.full_name}: mark ${val} exceeds maximum ${catMax}`)
          return
        }
      }
    }

    try {
      const res = await saveCat({
        assignment_id: assignment.assignment_id,
        records: students.map(s => ({
          student_id:      s.student_id,
          cat_mark:        catAbsent.has(s.student_id) ? null : (catMarks[s.student_id] !== undefined && catMarks[s.student_id] !== '' ? parseFloat(catMarks[s.student_id]) : null),
          cat_max:         catMax,
          cat_attendance:  catAbsent.has(s.student_id) ? 'absent' : (catMarks[s.student_id] ? 'present' : 'not_entered'),
        })),
      })
      await refetch()
      setSaveModal({ saved: res.data.saved, skipped: res.data.skipped, type: 'CAT' })
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Save failed.')
    }
  }

  // ── Save Exam ──
  const handleSaveExam = async () => {
    for (const s of students) {
      const val = examMarks[s.student_id]
      if (val !== undefined && val !== '' && !examAbsent.has(s.student_id)) {
        if (parseFloat(val) > examMax) {
          toast.error(`${s.full_name}: mark ${val} exceeds maximum ${examMax}`)
          return
        }
      }
    }

    try {
      const res = await saveExam({
        assignment_id: assignment.assignment_id,
        records: students.map(s => ({
          student_id:       s.student_id,
          exam_mark:        examAbsent.has(s.student_id) ? null : (examMarks[s.student_id] !== undefined && examMarks[s.student_id] !== '' ? parseFloat(examMarks[s.student_id]) : null),
          exam_max:         examMax,
          exam_attendance:  examAbsent.has(s.student_id) ? 'absent' : (examMarks[s.student_id] ? 'present' : 'not_entered'),
        })),
      })
      await refetch()
      setSaveModal({ saved: res.data.saved, skipped: res.data.skipped, type: 'Exam' })
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Save failed.')
    }
  }

  // ── Check then Submit ──
  const handleCheckAndSubmit = async (type) => {
    setPreSubmitType(type)
    try {
      const res = await checkCompletion({ assignment_id: assignment.assignment_id, mark_type: type })
      setPreSubmitData(res.data)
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
      setPreSubmitData(null)
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Submission failed.')
    } finally {
      setSubmitting(false)
    }
  }

  const toggleAbsent = (studentId, type) => {
    if (type === 'cat') {
      setCatAbsent(prev => { const s = new Set(prev); s.has(studentId) ? s.delete(studentId) : s.add(studentId); return s })
      setCatMarks(prev => { const n = { ...prev }; delete n[studentId]; return n })
    } else {
      setExamAbsent(prev => { const s = new Set(prev); s.has(studentId) ? s.delete(studentId) : s.add(studentId); return s })
      setExamMarks(prev => { const n = { ...prev }; delete n[studentId]; return n })
    }
  }

  if (isLoading || loadingEnrol) return <div className="p-8 animate-pulse space-y-3">{[1,2,3,4].map(i => <div key={i} className="h-12 bg-slate-100 rounded" />)}</div>

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="btn-secondary flex items-center gap-1.5"><ArrowLeft size={14} /> Back</button>
          <div>
            <h2 className="text-lg font-bold text-navy">{assignment.subject_name}</h2>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-xs text-slate-400">{assignment.class_label} · {assignment.year_label}</span>
              <span className="badge badge-blue text-xs">CAT: /{catMax}</span>
              <span className="badge badge-blue text-xs">Exam: /{examMax}</span>
              {anyRecord && <span className={clsx('badge text-xs',
                anyRecord.status === 'cat_draft'      ? 'badge-slate' :
                anyRecord.status === 'cat_submitted'  ? 'badge-amber' :
                anyRecord.status === 'exam_draft'     ? 'badge-blue' :
                anyRecord.status === 'exam_submitted' ? 'badge-teal' : 'badge-green')}>
                {anyRecord.status?.replace('_', ' ')}
              </span>}
            </div>
          </div>
        </div>
      </div>

      {/* Rejected notice */}
      {anyRecord?.status === 'rejected' && (
        <div className="alert-danger flex gap-2">
          <XCircle size={15} className="flex-shrink-0 mt-0.5 text-red-600" />
          <div>
            <div className="font-semibold">Marks rejected by class teacher</div>
            {anyRecord.rejection_reason && <div className="text-sm mt-1">Reason: <em>{anyRecord.rejection_reason}</em></div>}
          </div>
        </div>
      )}

      {/* Info */}
      <div className="alert-info flex gap-2">
        <AlertCircle size={15} className="text-blue-500 flex-shrink-0 mt-0.5" />
        <span className="text-sm">
          <strong>Step 1:</strong> Enter CAT marks → Save → Submit CAT (locks marks). &nbsp;
          <strong>Step 2:</strong> Enter Exam marks → Save → Submit for Approval.
          Mark a student <strong>Absent</strong> if they did not attend — they will be excluded from ranking.
        </span>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200">
        {[
          { key: 'cat',     label: `CAT (/${catMax})`,        locked: catLocked && anyRecord?.status !== 'rejected' },
          { key: 'exam',    label: `Final Exam (/${examMax})`, locked: examLocked, disabled: !canEnterExam && !examLocked },
          { key: 'summary', label: 'Summary' },
        ].map(tab => (
          <button key={tab.key} onClick={() => !tab.disabled && setActiveTab(tab.key)}
            className={clsx('flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-colors',
              activeTab === tab.key ? 'border-teal-500 text-teal-600' :
              tab.disabled ? 'border-transparent text-slate-300 cursor-not-allowed' :
              'border-transparent text-slate-500 hover:text-navy')}>
            {tab.locked && <Lock size={12} className="text-amber-500" />}
            {tab.label}
          </button>
        ))}
      </div>

      {/* CAT tab */}
      {activeTab === 'cat' && (
        <div className="card p-0 overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-3 flex-wrap">
            {catLocked && anyRecord?.status !== 'rejected' ? (
              <span className="flex items-center gap-2 text-amber-600 text-sm"><Lock size={14} /> CAT submitted — locked for editing</span>
            ) : (
              <span className="text-xs text-slate-500">Enter CAT marks (0–{catMax}). Check <strong>Absent</strong> for students who did not attend.</span>
            )}
            {(!catLocked || anyRecord?.status === 'rejected') && (
              <div className="flex gap-2">
                <button onClick={handleSaveCat} className="btn-secondary flex items-center gap-1.5">
                  <Save size={14} /> Save CAT
                </button>
                <button onClick={() => handleCheckAndSubmit('cat')} className="btn-primary flex items-center gap-1.5">
                  <Send size={14} /> Submit CAT
                </button>
              </div>
            )}
          </div>

          <table className="data-table">
            <thead>
              <tr>
                <th>Student No.</th>
                <th>Full Name</th>
                <th className="w-36">CAT Mark (/{catMax})</th>
                <th>Absent</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {students.map(s => {
                const rec      = recordMap[s.student_id]
                const isLocked = rec && !['cat_draft','rejected'].includes(rec?.status)
                const isAbsent = catAbsent.has(s.student_id)
                const markVal  = catMarks[s.student_id] ?? ''

                return (
                  <tr key={s.student_id} className={clsx(isAbsent && 'bg-red-50/40')}>
                    <td className="font-mono text-xs text-slate-500">{s.student_number}</td>
                    <td className="font-semibold text-navy">{s.full_name}</td>
                    <td>
                      {isLocked ? (
                        <span className="font-bold text-amber-600 flex items-center gap-1"><Lock size={11} />{rec?.cat_mark ?? '—'}</span>
                      ) : isAbsent ? (
                        <span className="text-red-500 text-sm font-semibold italic">Absent</span>
                      ) : (
                        <input type="number" min={0} max={catMax} step={0.5}
                          value={markVal}
                          onChange={e => {
                            const v = e.target.value
                            if (v !== '' && parseFloat(v) > catMax) {
                              toast.error(`Maximum mark for this subject is ${catMax}`)
                              return
                            }
                            setCatMarks(p => ({ ...p, [s.student_id]: v }))
                          }}
                          placeholder="—"
                          className={clsx('w-24 border rounded px-3 py-1.5 text-sm text-center font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500/30',
                            markVal ? 'border-teal-300 bg-teal-50 text-navy' : 'border-slate-200 bg-white text-slate-400')} />
                      )}
                    </td>
                    <td>
                      {!isLocked && (
                        <button onClick={() => toggleAbsent(s.student_id, 'cat')}
                          className={clsx('flex items-center gap-1.5 text-xs font-semibold px-2 py-1 rounded transition-colors',
                            isAbsent ? 'bg-red-100 text-red-700 hover:bg-red-200' : 'bg-slate-100 text-slate-500 hover:bg-red-50 hover:text-red-600')}>
                          <UserX size={12} />
                          {isAbsent ? 'Mark Present' : 'Mark Absent'}
                        </button>
                      )}
                    </td>
                    <td>
                      <StatusBadge attendance={isLocked ? rec?.cat_attendance : (isAbsent ? 'absent' : (markVal ? 'present' : 'not_entered'))} mark={isLocked ? rec?.cat_mark : null} />
                    </td>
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
          <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-3 flex-wrap">
            {!canEnterExam && !examLocked ? (
              <span className="text-sm text-slate-400 flex items-center gap-2"><Lock size={14} /> Submit CAT marks first to unlock Exam entry</span>
            ) : examLocked ? (
              <span className="flex items-center gap-2 text-amber-600 text-sm"><Lock size={14} /> Exam submitted — locked</span>
            ) : (
              <>
                <span className="text-xs text-slate-500">Enter Exam marks (0–{examMax}).</span>
                <div className="flex gap-2">
                  <button onClick={handleSaveExam} className="btn-secondary flex items-center gap-1.5">
                    <Save size={14} /> Save Exam
                  </button>
                  <button onClick={() => handleCheckAndSubmit('exam')} className="btn-primary flex items-center gap-1.5">
                    <ClipboardCheck size={14} /> Submit for Approval
                  </button>
                </div>
              </>
            )}
          </div>

          <table className="data-table">
            <thead>
              <tr>
                <th>Student No.</th><th>Full Name</th>
                <th className="w-36">Exam Mark (/{examMax})</th>
                <th>Absent</th><th>CAT</th><th>Total</th>
              </tr>
            </thead>
            <tbody>
              {students.map(s => {
                const rec        = recordMap[s.student_id]
                const isLocked   = rec?.status === 'exam_submitted'
                const isAbsent   = examAbsent.has(s.student_id)
                const examMarkVal = examMarks[s.student_id] ?? ''

                return (
                  <tr key={s.student_id} className={clsx(isAbsent && 'bg-red-50/40')}>
                    <td className="font-mono text-xs text-slate-500">{s.student_number}</td>
                    <td className="font-semibold text-navy">{s.full_name}</td>
                    <td>
                      {isLocked ? (
                        <span className="font-bold text-amber-600 flex items-center gap-1"><Lock size={11} />{rec?.exam_mark ?? '—'}</span>
                      ) : isAbsent ? (
                        <span className="text-red-500 text-sm font-semibold italic">Absent</span>
                      ) : (
                        <input type="number" min={0} max={examMax} step={0.5}
                          value={examMarkVal}
                          onChange={e => {
                            const v = e.target.value
                            if (v !== '' && parseFloat(v) > examMax) {
                              toast.error(`Maximum exam mark is ${examMax}`)
                              return
                            }
                            setExamMarks(p => ({ ...p, [s.student_id]: v }))
                          }}
                          disabled={!canEnterExam}
                          placeholder="—"
                          className={clsx('w-24 border rounded px-3 py-1.5 text-sm text-center font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500/30 disabled:opacity-40',
                            examMarkVal ? 'border-teal-300 bg-teal-50 text-navy' : 'border-slate-200 bg-white text-slate-400')} />
                      )}
                    </td>
                    <td>
                      {!isLocked && canEnterExam && (
                        <button onClick={() => toggleAbsent(s.student_id, 'exam')}
                          className={clsx('flex items-center gap-1.5 text-xs font-semibold px-2 py-1 rounded transition-colors',
                            isAbsent ? 'bg-red-100 text-red-700 hover:bg-red-200' : 'bg-slate-100 text-slate-500 hover:bg-red-50 hover:text-red-600')}>
                          <UserX size={12} /> {isAbsent ? 'Present' : 'Absent'}
                        </button>
                      )}
                    </td>
                    <td className="text-slate-500">{rec?.cat_mark ?? '—'}</td>
                    <td className="font-bold text-navy">{rec?.total_mark ?? '—'}</td>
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
            Full Summary — {assignment.subject_name}
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>Rank</th><th>Student No.</th><th>Full Name</th>
                <th>CAT (/{catMax})</th><th>CAT Status</th>
                <th>Exam (/{examMax})</th><th>Exam Status</th>
                <th>Total</th>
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
                          {rec.position <= 3 && <Medal size={10} />}{rec.position}{rec.position === 1 ? 'st' : rec.position === 2 ? 'nd' : rec.position === 3 ? 'rd' : 'th'}
                        </span>
                      ) : <span className="text-slate-300">—</span>}
                    </td>
                    <td className="font-mono text-xs text-slate-500">{s.student_number}</td>
                    <td className="font-semibold text-navy">{s.full_name}</td>
                    <td>{rec?.cat_attendance === 'absent' ? <span className="badge badge-red text-xs">Absent</span> : (rec?.cat_mark ?? <span className="badge badge-slate text-xs">Not Entered</span>)}</td>
                    <td>{rec ? <span className="badge badge-slate text-xs capitalize">{rec.status?.replace('_',' ')}</span> : '—'}</td>
                    <td>{rec?.exam_attendance === 'absent' ? <span className="badge badge-red text-xs">Absent</span> : (rec?.exam_mark ?? <span className="badge badge-slate text-xs">Not Entered</span>)}</td>
                    <td>{rec?.exam_attendance === 'absent' ? '—' : (rec?.exam_mark ? '✓' : '—')}</td>
                    <td className="font-bold text-navy">{rec?.total_mark ?? '—'}</td>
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
          onClose={() => setSaveModal(null)}
          submitting={false}
          onSubmit={() => handleCheckAndSubmit(saveModal.type === 'CAT' ? 'cat' : 'exam')}
        />
      )}

      {/* Pre-Submit Check Modal */}
      {preSubmitData && (
        <PreSubmitModal
          checkData={preSubmitData}
          markType={preSubmitType}
          submitting={submitting}
          onConfirm={handleConfirmSubmit}
          onClose={() => setPreSubmitData(null)}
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
          <strong>Workflow:</strong> Enter CAT marks → Save → Submit CAT → Enter Exam marks → Save → Submit for Approval.
          Mark absent students before submitting — they appear as NOT ATTENDED in results.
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
                    <span className="badge badge-slate text-xs">CAT: /{a.cat_max}</span>
                    <span className="badge badge-slate text-xs">Exam: /{a.exam_max}</span>
                  </div>
                  {a.assessment_status && (
                    <div className="mt-1.5">
                      <span className={clsx('badge text-xs',
                        a.assessment_status === 'published'      ? 'badge-green' :
                        a.assessment_status === 'exam_submitted' ? 'badge-teal'  :
                        a.assessment_status === 'cat_submitted'  ? 'badge-amber' : 'badge-slate')}>
                        {a.assessment_status?.replace('_', ' ')}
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
