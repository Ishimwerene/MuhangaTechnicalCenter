/**
 * MarksAndResults — unified page for:
 *
 * CLASS TEACHER:
 *   Tab 1 "My Class Marks"  — enter marks for own class, Save & Rank
 *   Tab 2 "Subject Reviews" — review CAT/Exam submitted by subject teachers
 *                             → Approve or Reject with reason
 *
 * ADMIN / DOS:
 *   Tab 1 "All Classes"     — overview of every class and marks status
 *   Tab 2 "Review"          — see approved marks, Reject back to class teacher OR Publish
 *   Tab 3 "SMS"             — send SMS after publishing
 */
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import {
  BookOpen, ChevronRight, Users, Award, Save, Send,
  CheckSquare, Square, MessageSquare, Medal, ArrowLeft,
  AlertCircle, CheckCircle2, BookMarked, ThumbsUp, XCircle,
  ClipboardCheck, X, ChevronDown, ChevronUp, Eye,
} from 'lucide-react'
import api from '@/api/client'
import useAuthStore from '@/store/authStore'
import clsx from 'clsx'

// ── API ────────────────────────────────────────────────────────
const getProgrammes       = ()      => api.get('/academic/class-results/programmes/')
const getClassStudents    = (cid, aid) => api.get('/academic/class-results/class-students/', {
  params: { class_id: cid, ...(aid ? { assessment_id: aid } : {}) },
})
const saveMarks           = (d)     => api.post('/academic/class-results/save-marks/', d)
const sendSMS             = (d)     => api.post('/academic/class-results/send-sms/', d)
const getPendingReviews   = ()      => api.get('/academic/class-results/pending-reviews/')
const approveSubjectMarks = (aid)   => api.post('/academic/class-results/approve-subject-marks/', { assessment_id: aid })
const getMyClasses        = ()      => api.get('/academic/teacher-classes/')
const getClassSummary     = (cid)   => api.get('/academic/subject-marks/class-summary/', { params: { class_id: cid } })
const rejectSubjectMarks  = (d)     => api.post('/academic/subject-marks/reject/', d)
const approveMarks        = (d)     => api.post('/academic/subject-marks/approve/', d)
const dosPublish          = (d)     => api.post('/academic/subject-marks/dos-publish/', d)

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

// ── Status badge ───────────────────────────────────────────────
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

// ═══════════════════════════════════════════════════════════════
// CLASS MARKS ENTRY — now shows auto-calculated totals from subjects
// ═══════════════════════════════════════════════════════════════
function ClassMarksEntry({ classId, classLabel, onBack, isAdmin }) {
  const [selectedIds, setSelectedIds] = useState(new Set())

  const { data, isLoading, refetch } = useQuery({
    queryKey:  ['class-totals', classId],
    queryFn:   () => api.get('/academic/class-results/class-totals/', { params: { class_id: classId } }),
    refetchInterval: 30000,  // auto-refresh every 30s
  })

  const result      = data?.data
  const students    = result?.students || []
  const totalStudents = students.length
  const complete    = students.filter(s => s.is_complete).length

  const smsMutation = useMutation({
    mutationFn: ({ studentIds, force }) => api.post('/academic/class-results/send-sms/', {
      assessment_id: null,
      student_ids:   studentIds,
      force:         force || false,
      use_totals:    true,
      class_id:      classId,
    }),
    onSuccess: (res) => {
      const d = res.data
      if (d.sent > 0) toast.success(`SMS sent to ${d.sent} parent${d.sent > 1 ? 's' : ''}.`)
      else toast.error(`All skipped — already sent. Use Force Resend.`)
      setSelectedIds(new Set())
    },
    onError: (err) => toast.error(err?.response?.data?.detail || 'SMS failed.'),
  })

  const toggleSelect    = (id) => setSelectedIds(p => { const s = new Set(p); s.has(id) ? s.delete(id) : s.add(id); return s })
  const toggleSelectAll = ()   => setSelectedIds(selectedIds.size === students.length ? new Set() : new Set(students.map(s => s.student_id)))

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
            <h2 className="text-lg font-bold text-navy">{classLabel}</h2>
            <p className="text-xs text-slate-400">
              Totals calculated from all approved subject marks
            </p>
          </div>
        </div>
        {isAdmin && (
          <div className="flex items-center gap-3 flex-wrap">
            <button
              onClick={() => smsMutation.mutate({ studentIds: [...selectedIds], force: false })}
              disabled={smsMutation.isPending || selectedIds.size === 0}
              className="btn-navy-staff flex items-center gap-2">
              <Send size={15} /> Send SMS {selectedIds.size > 0 ? `(${selectedIds.size})` : ''}
            </button>
            <button
              onClick={() => smsMutation.mutate({ studentIds: [...selectedIds], force: true })}
              disabled={smsMutation.isPending || selectedIds.size === 0}
              className="btn-secondary flex items-center gap-2 text-amber-600 border-amber-300 hover:bg-amber-50">
              <Send size={15} /> Force Resend
            </button>
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Total Students',       value: totalStudents,              color: 'bg-navy' },
          { label: 'All Subjects Complete', value: complete,                  color: 'bg-teal-500' },
          { label: 'Incomplete',            value: totalStudents - complete,  color: 'bg-amber-500' },
          { label: 'Selected for SMS',      value: selectedIds.size,          color: 'bg-indigo-500' },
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
          Student totals are automatically calculated from all approved subject marks (CAT + Exam).
          Marks update when subject teachers submit and class teacher approves.
          Use the <strong>Subject Reviews</strong> tab to approve pending subject marks.
        </span>
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        <table className="data-table">
          <thead>
            <tr>
              <th className="w-10">
                {isAdmin && (
                  <button onClick={toggleSelectAll} className="text-slate-400 hover:text-teal-500">
                    {selectedIds.size === students.length && students.length > 0
                      ? <CheckSquare size={16} className="text-teal-500" />
                      : <Square size={16} />}
                  </button>
                )}
              </th>
              <th>Rank</th>
              <th>Student No.</th>
              <th>Full Name</th>
              <th>Subjects Done</th>
              <th>Total Marks</th>
              <th>Guardian</th>
              {isAdmin && <th>SMS</th>}
            </tr>
          </thead>
          <tbody>
            {students.map(s => {
              const isSelected = selectedIds.has(s.student_id)
              return (
                <tr key={s.student_id} className={clsx('transition-colors', isSelected && 'bg-teal-50/60')}>
                  <td>
                    {isAdmin && (
                      <button onClick={() => toggleSelect(s.student_id)} className="text-slate-400 hover:text-teal-500">
                        {isSelected ? <CheckSquare size={16} className="text-teal-500" /> : <Square size={16} />}
                      </button>
                    )}
                  </td>
                  <td>
                    {s.position ? (
                      <span className={clsx('inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold',
                        s.position === 1 ? 'bg-yellow-400 text-yellow-900' :
                        s.position === 2 ? 'bg-slate-300 text-slate-700' :
                        s.position === 3 ? 'bg-amber-500 text-white' : 'bg-blue-100 text-blue-700')}>
                        {s.position <= 3 && <Medal size={10} />}
                        {s.position}{s.position === 1 ? 'st' : s.position === 2 ? 'nd' : s.position === 3 ? 'rd' : 'th'}
                      </span>
                    ) : <span className="text-slate-300">—</span>}
                  </td>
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
                    <span className={clsx('text-sm font-semibold',
                      s.is_complete ? 'text-teal-600' : 'text-amber-500')}>
                      {s.subjects_done}/{s.total_subjects}
                    </span>
                    {!s.is_complete && (
                      <span className="text-xs text-amber-500 ml-1">pending</span>
                    )}
                  </td>
                  <td>
                    {s.grand_total > 0
                      ? <span className="font-bold text-navy text-base">{s.grand_total}</span>
                      : <span className="text-slate-300">—</span>
                    }
                  </td>
                  <td>
                    {s.has_guardian
                      ? <span className="flex items-center gap-1 text-xs text-emerald-600"><CheckCircle2 size={11} />{s.guardian_phone}</span>
                      : <span className="flex items-center gap-1 text-xs text-amber-500"><AlertCircle size={11} />No guardian</span>
                    }
                  </td>
                  {isAdmin && (
                    <td>
                      <button
                        onClick={() => { if (!s.has_guardian) { toast.error('No guardian contact.'); return } smsMutation.mutate({ studentIds: [s.student_id], force: false }) }}
                        disabled={smsMutation.isPending || !s.has_guardian}
                        className={clsx('btn-secondary btn-sm flex items-center gap-1', !s.has_guardian && 'opacity-40 cursor-not-allowed')}>
                        <MessageSquare size={12} /> SMS
                      </button>
                    </td>
                  )}
                </tr>
              )
            })}
            {students.length === 0 && (
              <tr>
                <td colSpan={8} className="text-center py-14">
                  <Users size={32} className="mx-auto text-slate-200 mb-3" />
                  <div className="font-semibold text-slate-400">No students enrolled in this class</div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex justify-end">
        <button onClick={() => refetch()} className="btn-secondary flex items-center gap-2 text-xs">
          Refresh Totals
        </button>
      </div>
    </div>
  )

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
// SUBJECT REVIEW (class teacher reviews submitted subject marks)
// ═══════════════════════════════════════════════════════════════
function SubjectReviewTab({ classId, isDOS }) {
  const qc = useQueryClient()
  const [rejecting,  setRejecting]  = useState(null)
  const [expanded,   setExpanded]   = useState(null)

  const { data, isLoading } = useQuery({
    queryKey: ['class-summary', classId],
    queryFn:  () => getClassSummary(classId),
    enabled:  !!classId,
  })
  const subjects = data?.data || []

  const approveMutation = useMutation({
    mutationFn: (assignmentId) => approveMarks({ assignment_id: assignmentId }),
    onSuccess: (res) => { toast.success(res.data.detail); qc.invalidateQueries({ queryKey: ['class-summary', classId] }) },
    onError:   (err) => toast.error(err?.response?.data?.detail || 'Approval failed.'),
  })

  const publishMutation = useMutation({
    mutationFn: (assignmentId) => dosPublish({ assignment_id: assignmentId }),
    onSuccess: (res) => { toast.success(res.data.detail); qc.invalidateQueries({ queryKey: ['class-summary', classId] }) },
    onError:   (err) => toast.error(err?.response?.data?.detail || 'Publish failed.'),
  })

  if (!classId) return (
    <div className="card text-center py-10 text-slate-400">
      <ClipboardCheck size={32} className="mx-auto text-slate-200 mb-3" />
      <div className="font-semibold">Select a class first</div>
    </div>
  )

  if (isLoading) return <div className="animate-pulse space-y-3">{[1,2,3].map(i => <div key={i} className="h-24 bg-slate-100 rounded" />)}</div>

  if (subjects.length === 0) return (
    <div className="card text-center py-10 text-slate-400">
      <BookMarked size={32} className="mx-auto text-slate-200 mb-3" />
      <div className="font-semibold">No subject assignments for this class</div>
    </div>
  )

  const pending  = subjects.filter(s => s.records?.some(r => r.status === 'exam_submitted')).length
  const approved = subjects.filter(s => s.records?.length > 0 && s.records.every(r => ['approved','published'].includes(r.status))).length

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Total Subjects',   value: subjects.length, color: 'bg-navy' },
          { label: 'Pending Review',   value: pending,         color: 'bg-amber-500' },
          { label: 'Approved',         value: approved,        color: 'bg-teal-500' },
        ].map(s => (
          <div key={s.label} className="card-tight flex items-center gap-3">
            <div className={`w-8 h-8 rounded-lg ${s.color} flex items-center justify-center`}><ClipboardCheck size={14} className="text-white" /></div>
            <div><div className="text-lg font-bold text-navy">{s.value}</div><div className="text-xs text-slate-400">{s.label}</div></div>
          </div>
        ))}
      </div>

      {pending > 0 && !isDOS && (
        <div className="alert-warn flex gap-2"><AlertCircle size={15} className="flex-shrink-0 mt-0.5" /><span><strong>{pending} subject(s)</strong> awaiting your approval.</span></div>
      )}

      {subjects.map(s => {
        const records     = s.records || []
        const allSubmitted = s.all_exam_submitted
        const allApproved  = records.length > 0 && records.every(r => ['approved','published'].includes(r.status))
        const isExpanded   = expanded === s.assignment_id

        return (
          <div key={s.assignment_id} className="card p-0 overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-indigo-100 flex items-center justify-center"><BookMarked size={15} className="text-indigo-600" /></div>
                <div>
                  <div className="font-bold text-navy">{s.subject_name}</div>
                  <div className="text-xs text-slate-400">Teacher: {s.teacher_name} · CAT/{s.cat_max} + Exam/{s.exam_max}</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {/* Class teacher: Approve */}
                {!isDOS && allSubmitted && !allApproved && (
                  <button onClick={() => approveMutation.mutate(s.assignment_id)} disabled={approveMutation.isPending}
                    className="btn-primary btn-sm flex items-center gap-1">
                    <ThumbsUp size={13} /> {approveMutation.isPending ? 'Approving…' : 'Approve All'}
                  </button>
                )}
                {/* Class teacher: Reject */}
                {!isDOS && records.some(r => ['cat_submitted','exam_submitted'].includes(r.status)) && (
                  <button onClick={() => setRejecting(s)} className="btn-secondary btn-sm text-red-500 hover:bg-red-50 flex items-center gap-1">
                    <XCircle size={13} /> Reject
                  </button>
                )}
                {/* DOS: Publish */}
                {isDOS && allApproved && !records.every(r => r.status === 'published') && (
                  <button onClick={() => publishMutation.mutate(s.assignment_id)} disabled={publishMutation.isPending}
                    className="btn-primary btn-sm flex items-center gap-1">
                    <Send size={13} /> {publishMutation.isPending ? 'Publishing…' : 'Publish Results'}
                  </button>
                )}
                <button onClick={() => setExpanded(isExpanded ? null : s.assignment_id)} className="btn-secondary btn-sm">
                  {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </button>
              </div>
            </div>

            {isExpanded && (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Rank</th><th>Student No.</th><th>Full Name</th>
                    <th>CAT (/{s.cat_max})</th><th>Exam (/{s.exam_max})</th>
                    <th>Total</th><th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {records.length === 0 ? (
                    <tr><td colSpan={7} className="text-center py-6 text-slate-400 text-sm">No marks entered yet.</td></tr>
                  ) : records.map(r => (
                    <tr key={r.record_id} className={clsx(r.status === 'rejected' && 'bg-red-50/40')}>
                      <td><PositionBadge pos={r.position} /></td>
                      <td className="font-mono text-xs text-slate-500">{r.student_number}</td>
                      <td className="font-semibold text-navy">{r.student_name}</td>
                      <td>{r.cat_mark !== null ? <span className="font-semibold">{r.cat_mark}</span> : '—'}</td>
                      <td>{r.exam_mark !== null ? <span className="font-semibold">{r.exam_mark}</span> : '—'}</td>
                      <td>{r.total_mark !== null ? <span className="font-bold text-navy">{r.total_mark}</span> : '—'}</td>
                      <td><div><SubjectStatus status={r.status} />{r.rejection_reason && <div className="text-xs text-red-500 mt-0.5 italic">"{r.rejection_reason}"</div>}</div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )
      })}

      {rejecting && <RejectModal subject={rejecting} onClose={() => setRejecting(null)} />}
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
  const [selectedClass, setSelectedClass] = useState(null)  // { id, label }
  const [activeTab,     setActiveTab]     = useState('marks')  // 'marks' | 'reviews'

  // For class teachers: get their assigned classes
  const { data: myClassData } = useQuery({
    queryKey: ['my-teacher-classes-marks'],
    queryFn:  getMyClasses,
    enabled:  !isAdmin,
  })
  const myClasses = (myClassData?.data?.results || myClassData?.data || []).filter(a => a.is_class_teacher)

  // Pending subject reviews count
  const { data: pendingData } = useQuery({
    queryKey: ['pending-reviews-count'],
    queryFn:  getPendingReviews,
  })
  const pendingCount = pendingData?.data?.length || 0

  // For admin drill-down
  const { data: progsData, isLoading: loadingProgs } = useQuery({ queryKey: ['class-results-programmes'], queryFn: getProgrammes })
  const programmes = progsData?.data || []
  const { data: classesData, isLoading: loadingClasses } = useQuery({
    queryKey: ['classes-by-prog-level', selectedProg?.id, selectedLevel?.id],
    queryFn:  () => api.get('/academic/classes/', { params: { programme_id: selectedProg?.id, level_id: selectedLevel?.id } }),
    enabled:  !!(selectedProg && selectedLevel),
  })
  const classes = classesData?.data?.results || classesData?.data || []

  // ── If a class is selected → show entry/review ──
  if (selectedClass) {
    return (
      <div className="max-w-6xl space-y-5">
        <div className="page-header">
          <div>
            <h1 className="page-title">Marks & Results — {selectedClass.label}</h1>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-200">
          {[
            { key: 'marks',   label: 'Class Marks Entry',    icon: Award },
            { key: 'reviews', label: `Subject Reviews${pendingCount > 0 ? ` (${pendingCount})` : ''}`, icon: ClipboardCheck },
          ].map(({ key, label, icon: Icon }) => (
            <button key={key} onClick={() => setActiveTab(key)}
              className={clsx('flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-colors',
                activeTab === key ? 'border-teal-500 text-teal-600' : 'border-transparent text-slate-500 hover:text-navy')}>
              <Icon size={15} />{label}
              {key === 'reviews' && pendingCount > 0 && (
                <span className="bg-amber-500 text-white text-xs font-bold px-1.5 py-0.5 rounded-full">{pendingCount}</span>
              )}
            </button>
          ))}
        </div>

        {activeTab === 'marks' && (
          <ClassMarksEntry
            classId={selectedClass.id}
            classLabel={selectedClass.label}
            isAdmin={isAdmin}
            onBack={() => setSelectedClass(null)}
          />
        )}
        {activeTab === 'reviews' && (
          <SubjectReviewTab classId={selectedClass.id} isDOS={isDOS} />
        )}
      </div>
    )
  }

  // ── CLASS TEACHER: pick one of their classes ──
  if (!isAdmin) {
    return (
      <div className="space-y-6 max-w-5xl">
        <div className="page-header">
          <div>
            <h1 className="page-title">Marks & Results</h1>
            <p className="page-subtitle">Enter class marks and review subject marks submitted by subject teachers</p>
          </div>
        </div>

        {pendingCount > 0 && (
          <div className="alert-warn flex gap-2">
            <AlertCircle size={15} className="flex-shrink-0 mt-0.5" />
            <span><strong>{pendingCount} subject assessment(s)</strong> awaiting your review.</span>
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

  // ── ADMIN: drill-down through programmes → levels → classes ──
  return (
    <div className="space-y-6 max-w-5xl">
      <div className="page-header">
        <div>
          <h1 className="page-title">Marks & Results</h1>
          <p className="page-subtitle">Enter marks, review subjects, approve and send SMS</p>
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