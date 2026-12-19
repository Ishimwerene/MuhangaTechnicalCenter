/**
 * MarksAndResults — unified page
 *
 * CLASS TEACHER:
 *   Tab 1 "Class Results"   — auto-calculated totals from all subjects, rank students, SMS options
 *   Tab 2 "Subject Reviews" — review/approve/reject subject marks per subject
 *
 * ADMIN / DOS:
 *   Same tabs but with SMS sending enabled
 *   Drill: Programme → Level → Class → tabs
 */
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import {
  BookOpen, ChevronRight, Users, Award, Send,
  CheckSquare, Square, MessageSquare, Medal, ArrowLeft,
  AlertCircle, CheckCircle2, BookMarked, ThumbsUp, XCircle,
  ClipboardCheck, X, ChevronDown, ChevronUp, Lock,
} from 'lucide-react'
import api from '@/api/client'
import useAuthStore from '@/store/authStore'
import clsx from 'clsx'

// ── API ────────────────────────────────────────────────────────
const getProgrammes       = ()      => api.get('/academic/class-results/programmes/')
const getClassTotals      = (cid)   => api.get('/academic/class-results/class-totals/', { params: { class_id: cid } })
const sendSMS             = (d)     => api.post('/academic/class-results/send-sms/', d)
const getPendingReviews   = ()      => api.get('/academic/class-results/pending-reviews/')
const approveSubjectMarks = (aid)   => api.post('/academic/class-results/approve-subject-marks/', { assessment_id: aid })
const getMyClasses        = ()      => api.get('/academic/teacher-classes/')
const getClassSummary     = (cid)   => api.get('/academic/subject-marks/class-summary/', { params: { class_id: cid } })
const rejectSubjectMarks  = (d)     => api.post('/academic/subject-marks/reject/', d)
const approveMarks        = (d)     => api.post('/academic/subject-marks/approve/', d)
const dosPublish    = (d) => api.post('/academic/subject-marks/dos-publish/',   d)
const dosUnpublish  = (d) => api.post('/academic/subject-marks/dos-unpublish/', d)
const classTeacherSubmit  = (d)     => api.post('/academic/subject-marks/class-teacher-submit/', d)

// ── Position badge ─────────────────────────────────────────────
function PositionBadge({ pos }) {
  if (!pos) return <span className="text-slate-300">—</span>
  const c = { 1: 'bg-yellow-400 text-yellow-900', 2: 'bg-slate-300 text-slate-700', 3: 'bg-amber-500 text-white' }
  return (
    <span className={clsx('inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold',
      c[pos] ?? 'bg-blue-100 text-blue-700')}>
      {pos <= 3 && <Medal size={10} />}
      {pos}{pos === 1 ? 'st' : pos === 2 ? 'nd' : pos === 3 ? 'rd' : 'th'}
    </span>
  )
}

// ── Subject status badge ───────────────────────────────────────
function SubjectStatus({ status }) {
  const cfg = {
    cat_draft:      { label: 'CAT Draft',       cls: 'badge-slate' },
    cat_submitted:  { label: 'CAT Submitted',   cls: 'badge-amber' },
    exam_draft:     { label: 'Exam Draft',       cls: 'badge-blue' },
    exam_submitted: { label: 'Awaiting Review',  cls: 'badge-teal' },
    approved:       { label: 'Approved',         cls: 'badge-green' },
    published:      { label: 'Published',        cls: 'badge-green' },
    rejected:       { label: 'Rejected',         cls: 'badge-red' },
  }[status] ?? { label: status, cls: 'badge-slate' }
  return <span className={`badge ${cfg.cls}`}>{cfg.label}</span>
}

// ── Per-student subject breakdown row (shown when expanded) ───
function SubjectBreakdownRow({ breakdown, colSpan }) {
  if (!breakdown?.length) return null
  return (
    <tr className="bg-slate-50">
      <td colSpan={colSpan} className="px-6 py-3">
        <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Subject Breakdown</div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="text-left pb-1.5 pr-4 text-xs font-semibold text-slate-600 w-8">#</th>
                <th className="text-left pb-1.5 pr-4 text-xs font-semibold text-slate-600">Subject</th>
                <th className="text-left pb-1.5 pr-4 text-xs font-semibold text-slate-500">Code</th>
                <th className="text-right pb-1.5 pr-4 text-xs font-semibold text-slate-500">CAT</th>
                <th className="text-right pb-1.5 pr-4 text-xs font-semibold text-slate-500">Exam</th>
                <th className="text-right pb-1.5 pr-4 text-xs font-semibold text-slate-500">Raw Total</th>
                <th className="text-right pb-1.5 text-xs font-semibold text-teal-600">Score /100</th>
              </tr>
            </thead>
            <tbody>
              {breakdown.map((b, i) => (
                <tr key={i} className={clsx(
                  'border-b border-slate-100 last:border-0 hover:bg-white/60',
                  !b.has_record && 'opacity-60 bg-red-50/30',
                )}>
                  <td className="py-1.5 pr-4 text-xs text-slate-400 font-semibold">{i + 1}</td>
                  <td className="py-1.5 pr-4 font-semibold text-navy">
                    {b.subject_name}
                    {!b.has_record && (
                      <span className="ml-2 text-xs text-red-500 font-normal italic">no marks</span>
                    )}
                  </td>
                  <td className="py-1.5 pr-4">
                    {b.subject_code
                      ? <span className="font-mono text-xs bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">{b.subject_code}</span>
                      : <span className="text-slate-300">—</span>}
                  </td>
                  <td className="py-1.5 pr-4 text-right">
                    {!b.has_record ? (
                      <span className="text-slate-400 text-xs">—</span>
                    ) : b.cat_attendance === 'absent' ? (
                      <span className="text-xs text-red-500 font-semibold">ABSENT</span>
                    ) : b.cat_mark != null ? (
                      <span className="font-semibold">{b.cat_mark}<span className="text-slate-400 font-normal text-xs">/{b.cat_max}</span></span>
                    ) : (
                      <span className="text-slate-300">—</span>
                    )}
                  </td>
                  <td className="py-1.5 pr-4 text-right">
                    {!b.has_record ? (
                      <span className="text-slate-400 text-xs">—</span>
                    ) : b.exam_attendance === 'absent' ? (
                      <span className="text-xs text-red-500 font-semibold">ABSENT</span>
                    ) : b.exam_mark != null ? (
                      <span className="font-semibold">{b.exam_mark}<span className="text-slate-400 font-normal text-xs">/{b.exam_max}</span></span>
                    ) : (
                      <span className="text-slate-300">—</span>
                    )}
                  </td>
                  <td className="py-1.5 pr-4 text-right text-slate-600 font-semibold">
                    {!b.has_record ? (
                      <span className="text-slate-400 text-xs">—</span>
                    ) : b.total_mark != null ? (
                      <span>{b.total_mark}<span className="text-slate-400 font-normal text-xs">/{b.cat_max + b.exam_max}</span></span>
                    ) : (
                      <span className="text-slate-300">—</span>
                    )}
                  </td>
                  <td className="py-1.5 text-right">
                    {b.has_record ? (
                      <span className="font-bold text-teal-700 text-base">{b.total_on_100}</span>
                    ) : (
                      <span className="font-bold text-red-400 text-base">0</span>
                    )}
                  </td>
                </tr>
              ))}
              {/* Total row */}
              <tr className="border-t-2 border-slate-200 bg-slate-50/80">
                <td colSpan={6} className="py-1.5 pr-4 text-right text-xs font-semibold text-slate-500 uppercase tracking-wide">
                  Total Points 
                </td>
                <td className="py-1.5 text-right">
                  <span className="font-bold text-navy text-base">
                    {breakdown
                      .reduce((sum, b) => sum + (b.total_on_100 || 0), 0)
                      .toFixed(2)}
                  </span>
                  <span className="text-slate-400 text-xs font-normal">
                    /{breakdown.length * 100}
                  </span>
                </td>
              </tr>
              {/* Overall grade row */}
              {(() => {
                const sum    = breakdown.reduce((s, b) => s + (b.total_on_100 || 0), 0)
                const maxPts = breakdown.length * 100
                const pct    = maxPts > 0 ? Math.round(sum / maxPts * 100 * 100) / 100 : null
                if (pct == null) return null
                return (
                  <tr className="bg-teal-50/60 border-t border-teal-100">
                    <td colSpan={6} className="py-2 pr-4 text-right text-xs font-bold text-teal-700 uppercase tracking-wide">
                      Overall Grade 
                    </td>
                    <td className="py-2 text-right">
                      <span className="font-black text-teal-700 text-lg">{pct}</span>
                      <span className="text-teal-500 text-sm font-semibold ml-0.5">/100</span>
                    </td>
                  </tr>
                )
              })()}
            </tbody>
          </table>
        </div>
      </td>
    </tr>
  )
}

// ═══════════════════════════════════════════════════════════════
// CLASS RESULTS TAB — auto-calculated totals + SMS options
// ═══════════════════════════════════════════════════════════════
function ClassResultsTab({ classId, classLabel, isAdmin }) {
  const [selectedIds, setSelectedIds] = useState(new Set())
  const [expandedIds, setExpandedIds] = useState(new Set())
  const [smsMode,     setSmsMode]     = useState('total')

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['class-totals', classId],
    queryFn:  () => getClassTotals(classId),
  })

  const { data: summaryData } = useQuery({
    queryKey: ['class-summary-check', classId],
    queryFn:  () => api.get('/academic/subject-marks/class-summary/', { params: { class_id: classId } }),
    enabled:  isAdmin,
  })
  const summarySubjects     = summaryData?.data || []
  // Only count records that have marks entered — ignore empty draft records
  const subjectsWithRecords = summarySubjects.filter(s =>
    s.records?.some(r => r.cat_mark != null || r.exam_mark != null ||
      r.cat_attendance === 'absent' || r.exam_attendance === 'absent')
  )
  const allSubjectsApproved = subjectsWithRecords.length > 0 &&
    subjectsWithRecords.every(s =>
      s.records
        .filter(r => r.cat_mark != null || r.exam_mark != null || r.cat_attendance === 'absent' || r.exam_attendance === 'absent')
        .every(r => ['approved', 'published'].includes(r.status))
    )
  const canSendSMS = isAdmin && allSubjectsApproved

  const result        = data?.data
  const students      = result?.students || []
  const totalStudents = students.length
  const complete      = students.filter(s => s.is_complete).length

  const smsMutation = useMutation({
    mutationFn: (payload) => sendSMS(payload),
    onSuccess: (res) => {
      const d = res.data
      if (d.sent > 0 && d.failed === 0) {
        toast.success(`SMS sent to ${d.sent} parent${d.sent > 1 ? 's' : ''}.`)
      } else if (d.sent > 0) {
        toast.success(`${d.sent} sent.`)
        toast.error(`${d.failed} failed — check SMS logs.`)
      } else if (d.failed > 0) {
        toast.error(`SMS failed for ${d.failed} student(s). Check SMS configuration.`)
      } else {
        toast.error(d.detail || 'All skipped — already sent. Use Force Resend.')
      }
      setSelectedIds(new Set())
    },
    onError: (err) => {
      const msg = err?.response?.data?.detail || err?.message || 'SMS request failed.'
      toast.error(msg)
    },
  })

  const doSend = (force = false) => {
    if (selectedIds.size === 0) { toast.error('Select at least one student.'); return }
    smsMutation.mutate({
      assessment_id: null, student_ids: [...selectedIds],
      force, use_totals: true, class_id: classId, sms_mode: smsMode,
    })
  }

  const toggleSelect    = (id) => setSelectedIds(p => { const s = new Set(p); s.has(id) ? s.delete(id) : s.add(id); return s })
  const toggleSelectAll = ()   => setSelectedIds(selectedIds.size === students.length ? new Set() : new Set(students.map(s => s.student_id)))
  const toggleExpand    = (id) => setExpandedIds(p => { const s = new Set(p); s.has(id) ? s.delete(id) : s.add(id); return s })

  if (isLoading) return (
    <div className="p-8 animate-pulse space-y-3">
      {[1, 2, 3, 4].map(i => <div key={i} className="h-12 bg-slate-100 rounded" />)}
    </div>
  )

  const colSpan = isAdmin ? 9 : 8

  return (
    <div className="space-y-4">

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Total Students',       value: totalStudents,             color: 'bg-navy' },
          { label: 'All Subjects Complete', value: complete,                 color: 'bg-teal-500' },
          { label: 'Incomplete',            value: totalStudents - complete, color: 'bg-amber-500' },
          { label: 'Selected',              value: selectedIds.size,         color: 'bg-indigo-500' },
        ].map(s => (
          <div key={s.label} className="card-tight flex items-center gap-3">
            <div className={`w-9 h-9 rounded-lg ${s.color} flex items-center justify-center`}>
              <Users size={15} className="text-white" />
            </div>
            <div>
              <div className="text-xl font-bold text-navy">{s.value}</div>
              <div className="text-xs text-slate-400">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Info */}
      <div className="alert-info flex gap-2">
        <AlertCircle size={15} className="text-blue-500 flex-shrink-0 mt-0.5" />
        <span className="text-sm">
          All students use the <strong>same denominator</strong>: <strong>number of subjects × 100</strong>.
          Students with no marks for a subject get <strong>0</strong> for that subject — keeping the ranking fair.
          Grade /100 = Total Points ÷ Max × 100. Click a row to see the full subject breakdown.
        </span>
      </div>

      {/* SMS controls — admin only */}
      {isAdmin && (
        <div className="card p-4 space-y-3">
          {!canSendSMS ? (
            <div className="alert-warn flex gap-2">
              <AlertCircle size={14} className="flex-shrink-0 mt-0.5" />
              <span className="text-sm">
                SMS cannot be sent yet. All entered subjects must be approved or published first.
                Go to <strong>Subject Reviews</strong> tab to check status.
              </span>
            </div>
          ) : (
            <>
              <div>
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">SMS Content</div>
                <div className="flex gap-2">
                  {[
                    { key: 'cat',   label: 'CAT Results' },
                    { key: 'exam',  label: 'Exam Results' },
                    { key: 'total', label: 'Combined Results' },
                  ].map(opt => (
                    <button key={opt.key} onClick={() => setSmsMode(opt.key)}
                      className={clsx('px-3 py-1.5 text-xs font-semibold transition-colors rounded',
                        smsMode === opt.key ? 'bg-navy text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-navy hover:text-navy')}>
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => doSend(false)} disabled={smsMutation.isPending || selectedIds.size === 0}
                  className="btn-navy-staff flex items-center gap-2">
                  <Send size={15} /> Send SMS {selectedIds.size > 0 ? `(${selectedIds.size})` : ''}
                </button>
                <button onClick={() => doSend(true)} disabled={smsMutation.isPending || selectedIds.size === 0}
                  className="btn-secondary flex items-center gap-2 text-amber-600 border-amber-300 hover:bg-amber-50">
                  <Send size={15} /> Force Resend
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* Results table */}
      <div className="card p-0 overflow-hidden">
        <table className="data-table">
          <thead>
            <tr>
              <th className="w-8">
                {isAdmin && (
                  <button onClick={toggleSelectAll} className="text-slate-400 hover:text-teal-500">
                    {selectedIds.size === students.length && students.length > 0
                      ? <CheckSquare size={16} className="text-teal-500" />
                      : <Square size={16} />}
                  </button>
                )}
              </th>
              <th className="w-8"></th>
              <th>Rank</th>
              <th>Student No.</th>
              <th>Full Name</th>
              <th>Subjects</th>
              <th>
                Total Points
                <span className="block text-xs font-normal text-slate-400">points · grade /100</span>
              </th>
              <th>Guardian</th>
              {isAdmin && <th>SMS</th>}
            </tr>
          </thead>
          <tbody>
            {students.length === 0 ? (
              <tr>
                <td colSpan={colSpan} className="text-center py-14">
                  <Users size={32} className="mx-auto text-slate-200 mb-3" />
                  <div className="font-semibold text-slate-400">No students or no approved marks yet</div>
                  <p className="text-xs text-slate-300 mt-1">Approve subject marks in the Subject Reviews tab first.</p>
                </td>
              </tr>
            ) : students.map(s => {
              const isSelected = selectedIds.has(s.student_id)
              const isExpanded = expandedIds.has(s.student_id)
              return (
                <>
                  <tr key={s.student_id}
                    className={clsx('transition-colors cursor-pointer hover:bg-slate-50/80', isSelected && 'bg-teal-50/60')}>
                    <td>
                      {isAdmin && (
                        <button onClick={e => { e.stopPropagation(); toggleSelect(s.student_id) }}
                          className="text-slate-400 hover:text-teal-500">
                          {isSelected ? <CheckSquare size={16} className="text-teal-500" /> : <Square size={16} />}
                        </button>
                      )}
                    </td>
                    {/* Expand toggle */}
                    <td>
                      <button onClick={() => toggleExpand(s.student_id)}
                        className="text-slate-400 hover:text-teal-500 transition-colors">
                        {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                      </button>
                    </td>
                    <td><PositionBadge pos={s.position} /></td>
                    <td className="font-mono text-xs text-slate-500">{s.student_number}</td>
                    <td onClick={() => toggleExpand(s.student_id)}>
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 text-xs font-bold flex-shrink-0">
                          {s.full_name?.[0]?.toUpperCase()}
                        </div>
                        <span className="font-semibold text-navy">{s.full_name}</span>
                      </div>
                    </td>
                    <td onClick={() => toggleExpand(s.student_id)}>
                      <div className="flex flex-col gap-0.5">
                        <span className={clsx('text-sm font-semibold', s.is_complete ? 'text-teal-600' : 'text-amber-500')}>
                          {s.subjects_done}/{s.total_subjects}
                        </span>
                        {s.subject_breakdown?.length > 0 && (
                          <div className="flex flex-col gap-0.5">
                            {s.subject_breakdown.map((b, i) => (
                              <span key={i} className="text-xs text-slate-500 leading-tight">
                                {b.subject_code
                                  ? <span className="font-mono text-slate-400 mr-1">{b.subject_code}</span>
                                  : null}
                                {b.subject_name}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </td>
                    <td>
                      {s.grand_total > 0 ? (
                        <div className="flex flex-col">
                          <span className="font-bold text-navy text-base">{s.grand_total}</span>
                          <span className="text-xs text-slate-400">/{s.class_max ?? s.total_subjects * 100}</span>
                          {s.percentage != null && (
                            <span className="font-bold text-teal-700 text-sm mt-0.5">
                              {s.percentage}<span className="text-xs font-normal text-teal-500">/100</span>
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                    <td>
                      {s.has_guardian
                        ? <span className="flex items-center gap-1 text-xs text-emerald-600"><CheckCircle2 size={11} />{s.guardian_phone}</span>
                        : <span className="flex items-center gap-1 text-xs text-amber-500"><AlertCircle size={11} />No guardian</span>}
                    </td>
                    {isAdmin && (
                      <td>
                        <button
                          onClick={() => {
                            if (!s.has_guardian) { toast.error('No guardian contact.'); return }
                            smsMutation.mutate({ assessment_id: null, student_ids: [s.student_id], force: false, use_totals: true, class_id: classId, sms_mode: smsMode })
                          }}
                          disabled={smsMutation.isPending || !s.has_guardian}
                          className={clsx('btn-secondary btn-sm flex items-center gap-1', !s.has_guardian && 'opacity-40 cursor-not-allowed')}>
                          <MessageSquare size={12} /> SMS
                        </button>
                      </td>
                    )}
                  </tr>
                  {isExpanded && (
                    <SubjectBreakdownRow
                      key={`breakdown-${s.student_id}`}
                      breakdown={s.subject_breakdown}
                      colSpan={colSpan}
                    />
                  )}
                </>
              )
            })}
          </tbody>
        </table>
      </div>
      <div className="flex justify-end">
        <button onClick={() => refetch()} className="btn-secondary text-xs flex items-center gap-1.5">
          Refresh Totals
        </button>
      </div>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════
// REJECT MODAL
// ═══════════════════════════════════════════════════════════════
function RejectModal({ subject, onClose }) {
  const qc = useQueryClient()
  const { register, handleSubmit } = useForm()
  const mutation = useMutation({
    mutationFn: (data) => rejectSubjectMarks({ assignment_id: subject.assignment_id, mark_type: data.mark_type, reason: data.reason }),
    onSuccess: (res) => { toast.success(res.data.detail); qc.invalidateQueries({ queryKey: ['class-summary'] }); onClose() },
    onError:   (err) => toast.error(err?.response?.data?.detail || 'Rejection failed.'),
  })
  return (
    <div className="modal-overlay">
      <div className="modal-box max-w-md">
        <div className="modal-header">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-red-50 flex items-center justify-center"><XCircle size={16} className="text-red-600" /></div>
            <div><div className="font-bold text-navy">Reject Marks</div><div className="text-xs text-slate-400">{subject.subject_name}</div></div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit(d => mutation.mutate(d))}>
          <div className="modal-body space-y-4">
            <div className="alert-warn flex gap-2"><AlertCircle size={14} className="flex-shrink-0 mt-0.5" /><span>Rejecting sends marks back to the subject teacher for correction.</span></div>
            <div>
              <label className="field-label">Which marks to reject?</label>
              <select className="input" {...register('mark_type')}>
                <option value="cat">CAT Marks</option>
                <option value="exam">Exam Marks</option>
              </select>
            </div>
            <div>
              <label className="field-label">Reason *</label>
              <textarea rows={3} className="input resize-none" placeholder="Explain what needs to be corrected…" {...register('reason', { required: true })} />
            </div>
          </div>
          <div className="modal-footer">
            <button type="submit" disabled={mutation.isPending} className="btn-danger"><XCircle size={15} />{mutation.isPending ? 'Rejecting…' : 'Reject Marks'}</button>
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════
// SUBJECT REVIEWS TAB
// ═══════════════════════════════════════════════════════════════
function SubjectReviewTab({ classId, isDOS }) {
  const qc = useQueryClient()
  const [expanded,  setExpanded]  = useState(null)

  const { data, isLoading } = useQuery({
    queryKey: ['class-summary', classId],
    queryFn:  () => getClassSummary(classId),
    enabled:  !!classId,
  })
  const subjects = data?.data || []

  const approveMutation = useMutation({
    mutationFn: (id) => approveMarks({ assignment_id: id }),
    onSuccess: (res) => { toast.success(res.data.detail); qc.invalidateQueries({ queryKey: ['class-summary', classId] }) },
    onError:   (err) => toast.error(err?.response?.data?.detail || 'Approval failed.'),
  })

  const publishMutation = useMutation({
    mutationFn: (id) => dosPublish({ assignment_id: id }),
    onSuccess: (res) => { toast.success(res.data.detail); qc.invalidateQueries({ queryKey: ['class-summary', classId] }) },
    onError:   (err) => toast.error(err?.response?.data?.detail || 'Publish failed.'),
  })

  const unpublishMutation = useMutation({
    mutationFn: (id) => dosUnpublish({ assignment_id: id }),
    onSuccess: (res) => {
      toast.success(res.data.detail)
      qc.invalidateQueries({ queryKey: ['class-summary', classId] })
      qc.invalidateQueries({ queryKey: ['class-totals', classId] })
    },
    onError: (err) => toast.error(err?.response?.data?.detail || 'Unpublish failed.'),
  })

  const submitAllMutation = useMutation({
    mutationFn: () => classTeacherSubmit({ class_id: classId }),
    onSuccess: (res) => {
      toast.success(res.data.detail)
      qc.invalidateQueries({ queryKey: ['class-summary', classId] })
      qc.invalidateQueries({ queryKey: ['class-totals', classId] })
    },
    onError: (err) => {
      const d = err?.response?.data
      if (d?.pending_subjects) {
        toast.error(`Cannot submit — pending: ${d.pending_subjects.join(', ')}`)
      } else {
        toast.error(d?.detail || 'Submission failed.')
      }
    },
  })

  // A subject is "ready" if it has any marks entered (any status)
  const subjectHasMarks = (s) => s.records?.some(r =>
    r.cat_mark != null || r.exam_mark != null ||
    r.cat_attendance === 'absent' || r.exam_attendance === 'absent'
  )
  const submittedCount = subjects.filter(subjectHasMarks).length
  const allSubmittedToClassTeacher = submittedCount === subjects.length && subjects.length > 0

  // Pending = has marks but not all approved/published
  const pending  = subjects.filter(s => subjectHasMarks(s) && !s.records.every(r => ['approved','published'].includes(r.status))).length
  const approved = subjects.filter(s => s.records?.length > 0 && s.records.every(r => ['approved','published'].includes(r.status))).length

  if (!classId) return <div className="card text-center py-10 text-slate-400">Select a class first.</div>
  if (isLoading) return <div className="animate-pulse space-y-3">{[1,2,3].map(i => <div key={i} className="h-20 bg-slate-100 rounded" />)}</div>
  if (subjects.length === 0) return (
    <div className="card text-center py-10 text-slate-400">
      <BookMarked size={28} className="mx-auto text-slate-200 mb-2" />
      <div className="font-semibold">No marks entered yet</div>
      <p className="text-xs text-slate-300 mt-1">Subject teachers must enter marks first.</p>
    </div>
  )

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Subjects Submitted', value: subjects.length,  color: 'bg-navy' },
          { label: 'Pending Review',      value: pending,          color: 'bg-amber-500' },
          { label: 'Approved',            value: approved,         color: 'bg-teal-500' },
        ].map(s => (
          <div key={s.label} className="card-tight flex items-center gap-3">
            <div className={`w-8 h-8 rounded-lg ${s.color} flex items-center justify-center`}><ClipboardCheck size={14} className="text-white" /></div>
            <div><div className="text-lg font-bold text-navy">{s.value}</div><div className="text-xs text-slate-400">{s.label}</div></div>
          </div>
        ))}
      </div>

      {/* Submit ALL to admin button — class teacher only, after all approved */}
      {!isDOS && allSubmittedToClassTeacher && (
        <div className="bg-teal-50 border border-teal-200 rounded-xl p-4 flex items-center justify-between gap-4">
          <div>
            <div className="font-semibold text-navy">All {subjects.length} subjects reviewed</div>
            <div className="text-xs text-slate-500 mt-0.5">
              Click to approve all and submit to admin for final publishing and SMS.
            </div>
          </div>
          <button onClick={() => submitAllMutation.mutate()} disabled={submitAllMutation.isPending}
            className="btn-primary flex items-center gap-2 flex-shrink-0">
            <Send size={15} />
            {submitAllMutation.isPending ? 'Submitting…' : 'Submit All to Admin'}
          </button>
        </div>
      )}

      {!isDOS && !allSubmittedToClassTeacher && subjects.length > 0 && (
        <div className="alert-info flex gap-2">
          <AlertCircle size={15} className="text-blue-500 flex-shrink-0 mt-0.5" />
          <span className="text-sm">
            <strong>{submittedCount}/{subjects.length}</strong> subjects fully submitted.
            Review and approve each subject below, then submit all to admin.
          </span>
        </div>
      )}

      {subjects.map(s => {
        const records     = s.records || []
        const hasMarks    = records.some(r => r.cat_mark != null || r.exam_mark != null || r.cat_attendance === 'absent' || r.exam_attendance === 'absent')
        // Only count records that actually have marks entered — ignore empty drafts
        const enteredRecords = records.filter(r =>
          r.cat_mark != null || r.exam_mark != null ||
          r.cat_attendance === 'absent' || r.exam_attendance === 'absent'
        )
        const allApproved  = enteredRecords.length > 0 && enteredRecords.every(r => ['approved','published'].includes(r.status))
        const allPublished = enteredRecords.length > 0 && enteredRecords.every(r => r.status === 'published')
        // Show Approve All whenever there are marks AND not everything is approved/published
        const needsApproval = hasMarks && !allApproved
        const isExp       = expanded === s.assignment_id

        return (
          <div key={s.assignment_id} className="card p-0 overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-indigo-100 flex items-center justify-center"><BookMarked size={15} className="text-indigo-600" /></div>
                <div>
                  <div className="font-bold text-navy">{s.subject_name}</div>
                  <div className="text-xs text-slate-400">
                    Teacher: {s.teacher_name}
                    {s.subject_code && <span className="font-mono ml-2">{s.subject_code}</span>}
                    · CAT &amp; Exam each /{s.cat_max} → /100
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {/* Published lock — shown to everyone */}
                {allPublished && (
                  <span className="flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-1 rounded-lg">
                    <CheckCircle2 size={12} /> Published
                  </span>
                )}
                {/* Unpublish — admin only, when published */}
                {isDOS && allPublished && (
                  <button onClick={() => unpublishMutation.mutate(s.assignment_id)} disabled={unpublishMutation.isPending}
                    className="btn-secondary btn-sm flex items-center gap-1 text-amber-600 border-amber-300 hover:bg-amber-50">
                    <Lock size={12} /> {unpublishMutation.isPending ? '…' : 'Unpublish'}
                  </button>
                )}
                {/* Publish — admin only, when approved but not yet published */}
                {isDOS && allApproved && !allPublished && (
                  <button onClick={() => publishMutation.mutate(s.assignment_id)} disabled={publishMutation.isPending}
                    className="btn-primary btn-sm flex items-center gap-1">
                    <Send size={13} /> {publishMutation.isPending ? 'Publishing…' : 'Publish'}
                  </button>
                )}
                {/* Approve All — class teacher, when not published and has unapproved marks */}
                {!isDOS && !allPublished && needsApproval && (
                  <button onClick={() => approveMutation.mutate(s.assignment_id)} disabled={approveMutation.isPending}
                    className="btn-primary btn-sm flex items-center gap-1">
                    <ThumbsUp size={13} /> {approveMutation.isPending ? 'Approving…' : 'Approve All'}
                  </button>
                )}
                {/* Re-approve — class teacher, already approved but not published */}
                {!isDOS && allApproved && !allPublished && (
                  <button onClick={() => approveMutation.mutate(s.assignment_id)} disabled={approveMutation.isPending}
                    className="btn-secondary btn-sm flex items-center gap-1 text-teal-600">
                    <CheckCircle2 size={13} /> {approveMutation.isPending ? '…' : 'Re-approve'}
                  </button>
                )}
                <button onClick={() => setExpanded(isExp ? null : s.assignment_id)} className="btn-secondary btn-sm">
                  {isExp ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </button>
              </div>
            </div>

            {isExp && (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Rank</th><th>Student No.</th><th>Full Name</th>
                    <th>CAT (/{s.cat_max})</th><th>Exam (/{s.exam_max})</th>
                    <th>Raw Total /{s.cat_max + s.exam_max}</th>
                    <th className="text-teal-700">Score /100</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {records.length === 0
                    ? <tr><td colSpan={8} className="text-center py-6 text-slate-400 text-sm">No marks entered yet.</td></tr>
                    : records.map(r => (
                      <tr key={r.record_id} className={clsx(r.status === 'rejected' && 'bg-red-50/40')}>
                        <td><PositionBadge pos={r.position} /></td>
                        <td className="font-mono text-xs text-slate-500">{r.student_number}</td>
                        <td className="font-semibold text-navy">{r.student_name}</td>
                        <td>{r.cat_mark !== null ? <span className="font-semibold">{r.cat_mark}</span> : '—'}</td>
                        <td>{r.exam_mark !== null ? <span className="font-semibold">{r.exam_mark}</span> : '—'}</td>
                        <td>{r.total_mark !== null ? <span className="font-semibold text-slate-600">{r.total_mark}</span> : '—'}</td>
                        <td>
                          {r.total_on_100 != null
                            ? <span className="font-bold text-teal-700">{r.total_on_100}</span>
                            : <span className="text-slate-300">—</span>}
                        </td>
                        <td>
                          <div>
                            <SubjectStatus status={r.status} />
                            {r.rejection_reason && (
                              <div className="text-xs text-red-500 mt-0.5 italic">"{r.rejection_reason}"</div>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  }
                </tbody>
              </table>
            )}
          </div>
        )
      })}

    </div>
  )
}

// ═══════════════════════════════════════════════════════════════
// MAIN PAGE
// ═══════════════════════════════════════════════════════════════
export default function MarksAndResults() {
  const user    = useAuthStore(s => s.user)
  const isAdmin = ['system_admin', 'school_admin', 'dos'].includes(user?.role)
  const isDOS   = ['dos', 'system_admin', 'school_admin'].includes(user?.role)

  const [selectedProg,  setSelectedProg]  = useState(null)
  const [selectedLevel, setSelectedLevel] = useState(null)
  const [selectedClass, setSelectedClass] = useState(null)
  const [activeTab,     setActiveTab]     = useState('results')

  // For class teachers: get their assigned classes
  const { data: myClassData } = useQuery({
    queryKey: ['my-teacher-classes-marks'],
    queryFn:  getMyClasses,
    enabled:  !isAdmin,
  })
  const myClasses = (myClassData?.data?.results || myClassData?.data || []).filter(a => a.is_class_teacher)

  // Pending reviews count
  const { data: pendingData } = useQuery({
    queryKey: ['pending-reviews-count'],
    queryFn:  getPendingReviews,
  })
  const pendingCount = pendingData?.data?.length || 0

  // Admin drill-down data
  const { data: progsData, isLoading: loadingProgs } = useQuery({ queryKey: ['class-results-programmes'], queryFn: getProgrammes })
  const programmes = progsData?.data || []

  const { data: classesData, isLoading: loadingClasses } = useQuery({
    queryKey: ['classes-by-prog-level', selectedProg?.id, selectedLevel?.id],
    queryFn:  () => api.get('/academic/classes/', { params: { programme_id: selectedProg?.id, level_id: selectedLevel?.id } }),
    enabled:  !!(selectedProg && selectedLevel),
  })
  const classes = classesData?.data?.results || classesData?.data || []

  // ── CLASS SELECTED: show tabs ──────────────────────────────
  if (selectedClass) {
    return (
      <div className="max-w-6xl space-y-5">
        <div className="page-header">
          <div>
            <h1 className="page-title">Marks & Results — {selectedClass.label}</h1>
            <p className="page-subtitle">Class totals auto-calculated from approved subject marks</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-200">
          {[
            { key: 'results', label: 'Class Results',   icon: Award },
            { key: 'reviews', label: `Subject Reviews${pendingCount > 0 ? ` (${pendingCount})` : ''}`, icon: ClipboardCheck },
          ].map(({ key, label, icon: Icon }) => (
            <button key={key} onClick={() => setActiveTab(key)}
              className={clsx('flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-colors',
                activeTab === key ? 'border-teal-500 text-teal-600' : 'border-transparent text-slate-500 hover:text-navy')}>
              <Icon size={15} /> {label}
              {key === 'reviews' && pendingCount > 0 && (
                <span className="bg-amber-500 text-white text-xs font-bold px-1.5 py-0.5 rounded-full">{pendingCount}</span>
              )}
            </button>
          ))}
        </div>

        {activeTab === 'results' && (
          <ClassResultsTab classId={selectedClass.id} classLabel={selectedClass.label} isAdmin={isAdmin} />
        )}
        {activeTab === 'reviews' && (
          <SubjectReviewTab classId={selectedClass.id} isDOS={isDOS} />
        )}

        <button onClick={() => setSelectedClass(null)} className="btn-secondary flex items-center gap-1.5">
          <ArrowLeft size={14} /> Back to class list
        </button>
      </div>
    )
  }

  // ── CLASS TEACHER: pick one of their classes ───────────────
  if (!isAdmin) {
    return (
      <div className="space-y-6 max-w-5xl">
        <div className="page-header">
          <div>
            <h1 className="page-title">Marks & Results</h1>
            <p className="page-subtitle">Class totals from subject marks · approve subjects · send SMS</p>
          </div>
        </div>

        {pendingCount > 0 && (
          <div className="alert-warn flex gap-2">
            <AlertCircle size={15} className="flex-shrink-0 mt-0.5" />
            <span><strong>{pendingCount} subject(s)</strong> awaiting your review.</span>
          </div>
        )}

        {myClasses.length === 0 ? (
          <div className="card text-center py-16">
            <Award size={36} className="mx-auto text-slate-200 mb-3" />
            <div className="font-semibold text-slate-400">No classes assigned to you as class teacher</div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {myClasses.map(a => (
              <button key={a.id} onClick={() => setSelectedClass({ id: a.class_def, label: a.class_label })}
                className="card hover:shadow-card-hover transition-all duration-200 text-left group">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-teal-500 flex items-center justify-center flex-shrink-0 group-hover:bg-navy transition-colors">
                    <Award size={22} className="text-white" />
                  </div>
                  <div className="flex-1">
                    <div className="font-bold text-navy text-xl">{a.class_label}</div>
                    <div className="text-xs text-teal-600 font-medium mt-0.5">★ Class Teacher</div>
                  </div>
                  <ChevronRight size={18} className="text-slate-300 group-hover:text-teal-500" />
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    )
  }

  // ── ADMIN: drill-down Programme → Level → Class ────────────
  return (
    <div className="space-y-6 max-w-5xl">
      <div className="page-header">
        <div>
          <h1 className="page-title">Marks & Results</h1>
          <p className="page-subtitle">Review class results, approve subjects, send SMS to parents</p>
        </div>
        {(selectedProg || selectedLevel) && (
          <button onClick={() => { setSelectedProg(null); setSelectedLevel(null) }} className="btn-secondary flex items-center gap-1.5">
            <ArrowLeft size={14} /> All Programmes
          </button>
        )}
      </div>

      {/* Breadcrumb */}
      {(selectedProg || selectedLevel) && (
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <button onClick={() => { setSelectedProg(null); setSelectedLevel(null) }} className="text-teal-600 hover:underline font-medium">Programmes</button>
          {selectedProg && (<><ChevronRight size={14} /><button onClick={() => setSelectedLevel(null)} className="text-teal-600 hover:underline font-medium">{selectedProg.code}</button></>)}
          {selectedLevel && (<><ChevronRight size={14} /><span className="font-semibold text-navy">{selectedLevel.code}</span></>)}
        </div>
      )}

      {/* Step 1: Programmes */}
      {!selectedProg && (
        loadingProgs ? (
          <div className="animate-pulse space-y-3">{[1,2,3].map(i => <div key={i} className="h-16 bg-slate-100 rounded-xl" />)}</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {programmes.map(prog => (
              <button key={prog.id} onClick={() => setSelectedProg(prog)}
                className="card hover:shadow-card-hover transition-all duration-200 text-left group">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-navy flex items-center justify-center flex-shrink-0 group-hover:bg-teal-500 transition-colors">
                    <BookOpen size={22} className="text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-navy text-sm">{prog.code}</div>
                    <div className="font-semibold text-slate-700">{prog.name}</div>
                    <div className="flex gap-1 mt-2 flex-wrap">
                      {prog.levels?.map(pl => (
                        <span key={pl.id} className="text-xs bg-teal-50 text-teal-700 border border-teal-200 px-2 py-0.5 rounded font-semibold">{pl.level_code}</span>
                      ))}
                    </div>
                  </div>
                  <ChevronRight size={18} className="text-slate-300 group-hover:text-teal-500 mt-1" />
                </div>
              </button>
            ))}
          </div>
        )
      )}

      {/* Step 2: Levels */}
      {selectedProg && !selectedLevel && (
        <div>
          <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4">Levels in {selectedProg.code}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {selectedProg.levels?.map(pl => (
              <button key={pl.id}
                onClick={() => setSelectedLevel({ id: pl.level, code: pl.level_code })}
                className="card hover:shadow-card-hover transition-all duration-200 text-center group">
                <div className="font-display text-4xl font-bold text-navy group-hover:text-teal-500">{pl.level_code}</div>
                {pl.is_final && <div className="text-xs text-yellow-600 font-semibold mt-1">★ Final</div>}
                <ChevronRight size={15} className="mx-auto mt-3 text-slate-300 group-hover:text-teal-500" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Step 3: Classes */}
      {selectedProg && selectedLevel && (
        <div>
          <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4">Classes — {selectedProg.code} {selectedLevel.code}</h2>
          {loadingClasses ? (
            <div className="animate-pulse space-y-3">{[1,2].map(i => <div key={i} className="h-16 bg-slate-100 rounded-xl" />)}</div>
          ) : classes.length === 0 ? (
            <div className="card text-center py-10 text-slate-400 text-sm">No classes found.</div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {classes.map(cls => (
                <button key={cls.id} onClick={() => setSelectedClass({ id: cls.id, label: cls.label })}
                  className="card hover:shadow-card-hover transition-all duration-200 text-left group">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-teal-500 flex items-center justify-center flex-shrink-0 group-hover:bg-navy transition-colors">
                      <Award size={22} className="text-white" />
                    </div>
                    <div className="flex-1">
                      <div className="font-bold text-navy text-xl">{cls.label}</div>
                      <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-1"><Users size={11} />{cls.student_count ?? 0} students</div>
                    </div>
                    <ChevronRight size={18} className="text-slate-300 group-hover:text-teal-500" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
