/**
 * ClassMarksReview — for Class Teachers and DOS
 *
 * Class Teacher sees:
 *  - All subjects taught in their class
 *  - All students with CAT + Exam + Total per subject
 *  - Reject CAT (sends back to subject teacher)
 *  - Approve Exam marks (sends to DOS)
 *
 * DOS sees:
 *  - All approved marks ready for publishing
 *  - Publish button (admin can then send SMS)
 */
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import {
  ClipboardCheck, ThumbsUp, XCircle, ChevronDown,
  ChevronUp, AlertCircle, CheckCircle2, Lock, Medal,
  Users, BookMarked, ArrowLeft, Send, X,
} from 'lucide-react'
import api from '@/api/client'
import useAuthStore from '@/store/authStore'
import clsx from 'clsx'

// ── API ────────────────────────────────────────────────────────
const getMyClasses    = ()       => api.get('/academic/teacher-classes/')
const getClassSummary = (classId)=> api.get('/academic/subject-marks/class-summary/', { params: { class_id: classId } })
const rejectMarks     = (data)   => api.post('/academic/subject-marks/reject/', data)
const approveMarks    = (data)   => api.post('/academic/subject-marks/approve/', data)
const dosPublish      = (data)   => api.post('/academic/subject-marks/dos-publish/', data)

// ── Status badge ───────────────────────────────────────────────
function StatusBadge({ status }) {
  const cfg = {
    cat_draft:      { label: 'CAT Draft',       cls: 'badge-slate',  icon: null },
    cat_submitted:  { label: 'CAT Submitted',   cls: 'badge-amber',  icon: null },
    exam_draft:     { label: 'Exam Draft',       cls: 'badge-blue',   icon: null },
    exam_submitted: { label: 'Awaiting Approval',cls: 'badge-teal',  icon: ClipboardCheck },
    approved:       { label: 'Approved',         cls: 'badge-green',  icon: CheckCircle2 },
    published:      { label: 'Published',        cls: 'badge-green',  icon: CheckCircle2 },
    rejected:       { label: 'Rejected',         cls: 'badge-red',    icon: XCircle },
  }[status] ?? { label: status, cls: 'badge-slate', icon: null }

  return (
    <span className={`badge ${cfg.cls} flex items-center gap-1`}>
      {cfg.icon && <cfg.icon size={10} />}
      {cfg.label}
    </span>
  )
}

// ── Reject Modal ───────────────────────────────────────────────
function RejectModal({ assignment, onClose }) {
  const qc = useQueryClient()
  const { register, handleSubmit } = useForm()

  const mutation = useMutation({
    mutationFn: (data) => rejectMarks({
      assignment_id: assignment.assignment_id,
      mark_type:     data.mark_type,
      reason:        data.reason,
    }),
    onSuccess: (res) => {
      toast.success(res.data.detail)
      qc.invalidateQueries({ queryKey: ['class-summary'] })
      onClose()
    },
    onError: (err) => toast.error(err?.response?.data?.detail || 'Rejection failed.'),
  })

  return (
    <div className="modal-overlay">
      <div className="modal-box max-w-md">
        <div className="modal-header">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-red-50 flex items-center justify-center">
              <XCircle size={16} className="text-red-600" />
            </div>
            <div>
              <div className="font-bold text-navy">Reject Marks</div>
              <div className="text-xs text-slate-400">{assignment.subject_name}</div>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit(d => mutation.mutate(d))}>
          <div className="modal-body space-y-4">
            <div className="alert-warn flex gap-2">
              <AlertCircle size={14} className="flex-shrink-0 mt-0.5" />
              <span>Rejecting will send the marks back to the subject teacher for correction.</span>
            </div>
            <div>
              <label className="field-label">Which marks to reject?</label>
              <select className="input" {...register('mark_type')}>
                <option value="cat">CAT Marks</option>
                <option value="exam">Exam Marks</option>
              </select>
            </div>
            <div>
              <label className="field-label">Reason for rejection *</label>
              <textarea rows={3} className="input resize-none"
                placeholder="Explain what needs to be corrected…"
                {...register('reason', { required: true })} />
            </div>
          </div>
          <div className="modal-footer">
            <button type="submit" disabled={mutation.isPending} className="btn-danger">
              <XCircle size={15} /> {mutation.isPending ? 'Rejecting…' : 'Reject Marks'}
            </button>
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Subject block ──────────────────────────────────────────────
function SubjectBlock({ subject, classId, isDOS }) {
  const qc        = useQueryClient()
  const [expanded, setExpanded] = useState(true)
  const [rejecting, setRejecting] = useState(false)

  const records = subject.records || []
  const allSubmitted = subject.all_exam_submitted
  const hasApproved  = records.some(r => r.status === 'approved')
  const allApproved  = records.length > 0 && records.every(r =>
    ['approved', 'published'].includes(r.status)
  )

  const approveMutation = useMutation({
    mutationFn: () => approveMarks({ assignment_id: subject.assignment_id }),
    onSuccess: (res) => {
      toast.success(res.data.detail)
      qc.invalidateQueries({ queryKey: ['class-summary', classId] })
    },
    onError: (err) => toast.error(err?.response?.data?.detail || 'Approval failed.'),
  })

  const publishMutation = useMutation({
    mutationFn: () => dosPublish({ assignment_id: subject.assignment_id }),
    onSuccess: (res) => {
      toast.success(res.data.detail)
      qc.invalidateQueries({ queryKey: ['class-summary', classId] })
    },
    onError: (err) => toast.error(err?.response?.data?.detail || 'Publish failed.'),
  })

  return (
    <div className="card p-0 overflow-hidden">
      {/* Subject header */}
      <div className="flex items-center justify-between p-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-indigo-100 flex items-center justify-center">
            <BookMarked size={16} className="text-indigo-600" />
          </div>
          <div>
            <div className="font-bold text-navy">{subject.subject_name}</div>
            <div className="text-xs text-slate-400 mt-0.5">
              Teacher: {subject.teacher_name} ·
              CAT: {subject.cat_max} · Exam: {subject.exam_max}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Class teacher actions */}
          {!isDOS && (
            <>
              {allSubmitted && !allApproved && (
                <button onClick={() => approveMutation.mutate()}
                  disabled={approveMutation.isPending}
                  className="btn-primary btn-sm flex items-center gap-1">
                  <ThumbsUp size={13} />
                  {approveMutation.isPending ? 'Approving…' : 'Approve All'}
                </button>
              )}
              {records.some(r => ['cat_submitted', 'exam_submitted'].includes(r.status)) && (
                <button onClick={() => setRejecting(true)}
                  className="btn-secondary btn-sm text-red-500 hover:bg-red-50 flex items-center gap-1">
                  <XCircle size={13} /> Reject
                </button>
              )}
            </>
          )}

          {/* DOS publish */}
          {isDOS && allApproved && !records.every(r => r.status === 'published') && (
            <button onClick={() => publishMutation.mutate()}
              disabled={publishMutation.isPending}
              className="btn-primary btn-sm flex items-center gap-1">
              <Send size={13} />
              {publishMutation.isPending ? 'Publishing…' : 'Publish Results'}
            </button>
          )}

          <button onClick={() => setExpanded(!expanded)}
            className="btn-secondary btn-sm">
            {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>
      </div>

      {/* Student marks table */}
      {expanded && (
        <table className="data-table">
          <thead>
            <tr>
              <th>Rank</th>
              <th>Student No.</th>
              <th>Full Name</th>
              <th>CAT (/{subject.cat_max})</th>
              <th>Exam (/{subject.exam_max})</th>
              <th>Total</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {records.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-6 text-slate-400 text-sm">
                  No marks entered yet for this subject.
                </td>
              </tr>
            ) : records.map(r => (
              <tr key={r.record_id}
                className={clsx(r.status === 'rejected' && 'bg-red-50/40')}>
                <td>
                  {r.position ? (
                    <span className={clsx(
                      'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold',
                      r.position === 1 ? 'bg-yellow-400 text-yellow-900' :
                      r.position === 2 ? 'bg-slate-300 text-slate-700' :
                      r.position === 3 ? 'bg-amber-500 text-white' : 'bg-blue-100 text-blue-700'
                    )}>
                      {r.position <= 3 && <Medal size={10} />}
                      {r.position}{r.position === 1 ? 'st' : r.position === 2 ? 'nd' : r.position === 3 ? 'rd' : 'th'}
                    </span>
                  ) : '—'}
                </td>
                <td className="font-mono text-xs text-slate-500">{r.student_number}</td>
                <td className="font-semibold text-navy">{r.student_name}</td>
                <td>
                  {r.cat_mark !== null
                    ? <span className="font-semibold">{r.cat_mark}</span>
                    : <span className="text-slate-300">—</span>}
                </td>
                <td>
                  {r.exam_mark !== null
                    ? <span className="font-semibold">{r.exam_mark}</span>
                    : <span className="text-slate-300">—</span>}
                </td>
                <td>
                  {r.total_mark !== null
                    ? <span className="font-bold text-navy">{r.total_mark}</span>
                    : <span className="text-slate-300">—</span>}
                </td>
                <td>
                  <div>
                    <StatusBadge status={r.status} />
                    {r.rejection_reason && (
                      <div className="text-xs text-red-500 mt-0.5 italic">"{r.rejection_reason}"</div>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {rejecting && <RejectModal assignment={subject} onClose={() => setRejecting(false)} />}
    </div>
  )
}

// ── Main Page ──────────────────────────────────────────────────
export default function ClassMarksReview() {
  const user    = useAuthStore(s => s.user)
  const isDOS   = ['dos', 'system_admin', 'school_admin'].includes(user?.role)
  const isTeacher = user?.role === 'teacher'

  const [selectedClass, setSelectedClass] = useState(null)

  // Get classes this user is class teacher of
  const { data: assignData, isLoading: loadingClasses } = useQuery({
    queryKey: ['teacher-classes-review'],
    queryFn:  getMyClasses,
  })
  const assignments = assignData?.data?.results || assignData?.data || []
  // For class teachers: only show classes where they are THE class teacher
  const myClasses = isTeacher
    ? assignments.filter(a => a.is_class_teacher)
    : assignments  // DOS/admin see all

  // Load class summary
  const { data: summaryData, isLoading: loadingSummary } = useQuery({
    queryKey: ['class-summary', selectedClass?.class_def],
    queryFn:  () => getClassSummary(selectedClass.class_def),
    enabled:  !!selectedClass,
  })
  const subjects = summaryData?.data || []

  const totalSubjects  = subjects.length
  const pendingApproval = subjects.filter(s =>
    s.records?.some(r => r.status === 'exam_submitted')
  ).length
  const approved = subjects.filter(s =>
    s.records?.length > 0 && s.records.every(r =>
      ['approved', 'published'].includes(r.status)
    )
  ).length

  if (!selectedClass) {
    return (
      <div className="space-y-6 max-w-4xl">
        <div className="page-header">
          <div>
            <h1 className="page-title">
              {isDOS ? 'Class Results — DOS Review' : 'My Class — Marks Review'}
            </h1>
            <p className="page-subtitle">
              {isDOS
                ? 'Review approved marks and publish final results'
                : 'Review subject marks, approve or reject, then send to DOS'}
            </p>
          </div>
        </div>

        {loadingClasses ? (
          <div className="animate-pulse space-y-3">{[1,2].map(i => <div key={i} className="h-16 bg-slate-100 rounded-xl" />)}</div>
        ) : myClasses.length === 0 ? (
          <div className="card text-center py-16">
            <Users size={36} className="mx-auto text-slate-200 mb-3" />
            <div className="font-semibold text-slate-400">
              {isTeacher ? 'No classes where you are the class teacher' : 'No class assignments found'}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {myClasses.map(a => (
              <button key={a.id} onClick={() => setSelectedClass(a)}
                className="card hover:shadow-card-hover transition-all duration-200 text-left group">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-teal-500 flex items-center justify-center flex-shrink-0 group-hover:bg-navy transition-colors">
                    <ClipboardCheck size={22} className="text-white" />
                  </div>
                  <div>
                    <div className="font-bold text-navy text-xl">{a.class_label}</div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {a.is_class_teacher ? '★ Class Teacher' : 'Teacher'}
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

  return (
    <div className="space-y-5 max-w-5xl">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <button onClick={() => setSelectedClass(null)} className="btn-secondary flex items-center gap-1.5">
            <ArrowLeft size={14} /> All Classes
          </button>
          <div>
            <h1 className="page-title">{selectedClass.class_label}</h1>
            <p className="page-subtitle">
              {isDOS ? 'DOS review — approve and publish final results' : 'Class teacher review — approve or reject subject marks'}
            </p>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Total Subjects',    value: totalSubjects,  color: 'bg-navy' },
          { label: 'Pending Approval',  value: pendingApproval,color: 'bg-amber-500' },
          { label: 'Approved',          value: approved,       color: 'bg-teal-500' },
        ].map(s => (
          <div key={s.label} className="card-tight flex items-center gap-3">
            <div className={`w-9 h-9 rounded-lg ${s.color} flex items-center justify-center`}>
              <ClipboardCheck size={15} className="text-white" />
            </div>
            <div>
              <div className="text-xl font-bold text-navy">{s.value}</div>
              <div className="text-xs text-slate-400">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {pendingApproval > 0 && !isDOS && (
        <div className="alert-warn flex gap-2">
          <AlertCircle size={15} className="flex-shrink-0 mt-0.5" />
          <span><strong>{pendingApproval} subject(s)</strong> have exam marks waiting for your approval.</span>
        </div>
      )}

      {/* Subject blocks */}
      {loadingSummary ? (
        <div className="animate-pulse space-y-3">{[1,2,3].map(i => <div key={i} className="h-24 bg-slate-100 rounded-xl" />)}</div>
      ) : subjects.length === 0 ? (
        <div className="card text-center py-10 text-slate-400">
          No subjects assigned to this class yet.
        </div>
      ) : (
        <div className="space-y-4">
          {subjects.map(s => (
            <SubjectBlock
              key={s.assignment_id}
              subject={s}
              classId={selectedClass.class_def}
              isDOS={isDOS}
            />
          ))}
        </div>
      )}
    </div>
  )
}
