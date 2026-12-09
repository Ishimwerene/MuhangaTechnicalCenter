import { useState, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import {
  BookOpen, ChevronRight, Users, Award,
  Save, Send, CheckSquare, Square, MessageSquare,
  Medal, ArrowLeft, AlertCircle, CheckCircle2, BookMarked, ThumbsUp,
} from 'lucide-react'
import api from '@/api/client'
import useAuthStore from '@/store/authStore'
import clsx from 'clsx'

// ── API helpers ────────────────────────────────────────────────
const getProgrammes        = ()                      => api.get('/academic/class-results/programmes/')
const getClasses           = (programmeId, levelId)  => api.get('/academic/classes/', { params: { programme_id: programmeId, level_id: levelId } })
const getClassStudents     = (classId, assessmentId) => api.get('/academic/class-results/class-students/', { params: { class_id: classId, ...(assessmentId ? { assessment_id: assessmentId } : {}) } })
const saveMarks            = (data) => api.post('/academic/class-results/save-marks/', data)
const sendSMS              = (data) => api.post('/academic/class-results/send-sms/', data)
const getPendingReviews    = ()     => api.get('/academic/class-results/pending-reviews/')
const approveSubjectMarks  = (aid)  => api.post('/academic/class-results/approve-subject-marks/', { assessment_id: aid })

// ── Position badge ─────────────────────────────────────────────
function PositionBadge({ pos }) {
  if (!pos) return <span className="text-slate-300 text-sm">—</span>
  const colors = {
    1: 'bg-yellow-400 text-yellow-900',
    2: 'bg-slate-300 text-slate-700',
    3: 'bg-amber-500 text-white',
  }
  return (
    <span className={clsx(
      'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold',
      colors[pos] ?? 'bg-blue-100 text-blue-700'
    )}>
      {pos === 1 && <Medal size={11} />}
      {pos === 2 && <Medal size={11} />}
      {pos === 3 && <Medal size={11} />}
      {pos}
      {pos === 1 ? 'st' : pos === 2 ? 'nd' : pos === 3 ? 'rd' : 'th'}
    </span>
  )
}

// ── CLASS RESULTS VIEW ─────────────────────────────────────────
function ClassResultsView({ classId, classLabel, onBack, isAdmin }) {
  const qc = useQueryClient()
  const [localMarks,    setLocalMarks]    = useState({})   // {student_id: value}
  const [selectedIds,   setSelectedIds]   = useState(new Set())
  const [assessmentId,  setAssessmentId]  = useState(null)
  const [dirty,         setDirty]         = useState(false)

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['class-students', classId, assessmentId],
    queryFn:  () => getClassStudents(classId, assessmentId),
    onSuccess: (res) => {
      const d = res.data
      if (d.assessment_id && !assessmentId) setAssessmentId(d.assessment_id)
      // Init local marks from server
      const init = {}
      d.students.forEach(s => {
        init[s.student_id] = s.mark_value !== null && s.mark_value !== undefined ? String(s.mark_value) : ''
      })
      setLocalMarks(init)
      setDirty(false)
    },
  })

  const result      = data?.data
  const students    = result?.students || []
  const totalStudents = students.length
  const marked      = students.filter(s => localMarks[s.student_id] !== '' && localMarks[s.student_id] !== undefined).length

  // Sort by mark descending for display (after saving)
  const sorted = [...students].sort((a, b) => {
    const ma = parseFloat(localMarks[a.student_id] ?? a.mark_value ?? -1)
    const mb = parseFloat(localMarks[b.student_id] ?? b.mark_value ?? -1)
    return mb - ma
  })

  const saveMutation = useMutation({
    mutationFn: () => saveMarks({
      assessment_id: assessmentId || result?.assessment_id,
      marks: students.map(s => ({
        student_id: s.student_id,
        mark_value: localMarks[s.student_id] !== '' && localMarks[s.student_id] !== undefined
          ? parseFloat(localMarks[s.student_id])
          : null,
      })),
    }),
    onSuccess: () => {
      toast.success('Marks saved and positions calculated.')
      setDirty(false)
      refetch()
    },
    onError: (err) => toast.error(err?.response?.data?.detail || 'Save failed.'),
  })

  const smsMutation = useMutation({
    mutationFn: ({ studentIds, force }) => sendSMS({
      assessment_id: assessmentId || result?.assessment_id,
      student_ids:   studentIds,
      force:         force || false,
    }),
    onSuccess: (res) => {
      const d = res.data
      if (d.sent > 0) {
        toast.success(`SMS sent to ${d.sent} parent${d.sent > 1 ? 's' : ''} successfully.`)
      } else if (d.skipped > 0 && d.sent === 0) {
        toast.error(`Skipped — already sent before. Use Force Resend to send again.`)
      } else {
        toast.success(d.detail)
      }
      setSelectedIds(new Set())
    },
    onError: (err) => toast.error(err?.response?.data?.detail || 'SMS send failed.'),
  })

  const handleMarkChange = (studentId, value) => {
    if (value !== '' && (isNaN(parseFloat(value)) || parseFloat(value) < 0 || parseFloat(value) > 100)) return
    setLocalMarks(prev => ({ ...prev, [studentId]: value }))
    setDirty(true)
  }

  const toggleSelect   = (id)  => setSelectedIds(prev => { const s = new Set(prev); s.has(id) ? s.delete(id) : s.add(id); return s })
  const toggleSelectAll = ()   => {
    if (selectedIds.size === students.length) setSelectedIds(new Set())
    else setSelectedIds(new Set(students.map(s => s.student_id)))
  }

  const sendToSelected = (force = false) => {
    if (selectedIds.size === 0) { toast.error('Select at least one student.'); return }
    if (dirty) { toast.error('Save marks first before sending SMS.'); return }
    smsMutation.mutate({ studentIds: [...selectedIds], force })
  }

  if (isLoading) return (
    <div className="p-8 animate-pulse space-y-3">
      {[1,2,3,4,5].map(i => <div key={i} className="h-12 bg-slate-100 rounded" />)}
    </div>
  )

  return (
    <div className="space-y-5">

      {/* Back + header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="btn-secondary flex items-center gap-1.5">
            <ArrowLeft size={14} /> Back
          </button>
          <div>
            <h2 className="text-lg font-bold text-navy">{classLabel}</h2>
            <p className="text-xs text-slate-400">{result?.assessment_name}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-xs text-slate-400">
            {marked}/{totalStudents} marks entered
          </span>
          <button
            onClick={() => saveMutation.mutate()}
            disabled={saveMutation.isPending || !dirty}
            className="btn-primary flex items-center gap-2">
            <Save size={15} />
            {saveMutation.isPending ? 'Saving…' : 'Save & Rank'}
          </button>
          {/* SMS — admin only */}
          {isAdmin && (
            <>
              <button
                onClick={() => sendToSelected(false)}
                disabled={smsMutation.isPending || selectedIds.size === 0}
                className="btn-navy-staff flex items-center gap-2">
                <Send size={15} />
                {smsMutation.isPending
                  ? 'Sending…'
                  : `Send SMS ${selectedIds.size > 0 ? `(${selectedIds.size})` : ''}`}
              </button>
              <button
                onClick={() => sendToSelected(true)}
                disabled={smsMutation.isPending || selectedIds.size === 0}
                title="Force resend even if already sent before"
                className="btn-secondary flex items-center gap-2 text-amber-600 border-amber-300 hover:bg-amber-50">
                <Send size={15} />
                Force Resend
              </button>
            </>
          )}
        </div>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Total Students', value: totalStudents,  color: 'bg-navy' },
          { label: 'Marks Entered',  value: marked,          color: 'bg-teal-500' },
          { label: 'Remaining',      value: totalStudents - marked, color: 'bg-amber-500' },
          { label: 'Selected',       value: selectedIds.size, color: 'bg-indigo-500' },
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

      {dirty && (
        <div className="alert-warn flex gap-2">
          <AlertCircle size={15} className="flex-shrink-0 mt-0.5" />
          <span>You have unsaved marks. Click <strong>Save &amp; Rank</strong> to calculate positions before sending SMS.</span>
        </div>
      )}

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        <table className="data-table">
          <thead>
            <tr>
              <th className="w-10">
                {isAdmin && (
                  <button onClick={toggleSelectAll}
                    className="text-slate-400 hover:text-teal-500 transition-colors">
                    {selectedIds.size === students.length && students.length > 0
                      ? <CheckSquare size={16} className="text-teal-500" />
                      : <Square size={16} />
                    }
                  </button>
                )}
              </th>
              <th>Rank</th>
              <th>Student No.</th>
              <th>Full Name</th>
              <th>Gender</th>
              <th className="w-36">Mark (0–100)</th>
              <th>Guardian</th>
              {isAdmin && <th>SMS</th>}
            </tr>
          </thead>
          <tbody>
            {sorted.map((s, idx) => {
              const isSelected = selectedIds.has(s.student_id)
              const markVal    = localMarks[s.student_id] ?? ''
              const hasGuardian = s.has_guardian
              // Compute live rank from sorted order (by entered local mark)
              const liveRank = markVal !== '' ? idx + 1 : null
              const displayPos = s.position ?? liveRank

              return (
                <tr key={s.student_id}
                  className={clsx(
                    'transition-colors',
                    isSelected && 'bg-teal-50/60'
                  )}>
                  <td>
                    {isAdmin && (
                      <button onClick={() => toggleSelect(s.student_id)}
                        className="text-slate-400 hover:text-teal-500 transition-colors">
                        {isSelected
                          ? <CheckSquare size={16} className="text-teal-500" />
                          : <Square size={16} />
                        }
                      </button>
                    )}
                  </td>
                  <td><PositionBadge pos={displayPos} /></td>
                  <td className="font-mono text-xs text-slate-500">{s.student_number}</td>
                  <td>
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center
                                      text-indigo-700 text-xs font-bold flex-shrink-0">
                        {s.full_name?.[0]?.toUpperCase()}
                      </div>
                      <span className="font-semibold text-navy">{s.full_name}</span>
                    </div>
                  </td>
                  <td className="text-slate-500 text-sm">{s.gender || '—'}</td>
                  <td>
                    <input
                      type="number"
                      min={0} max={100} step={0.5}
                      value={markVal}
                      onChange={e => handleMarkChange(s.student_id, e.target.value)}
                      placeholder="—"
                      className={clsx(
                        'w-24 border rounded px-3 py-1.5 text-sm text-center font-semibold transition-colors',
                        'focus:outline-none focus:ring-2 focus:ring-teal-500/30',
                        markVal !== ''
                          ? 'border-teal-300 bg-teal-50 text-navy'
                          : 'border-slate-200 bg-white text-slate-400'
                      )}
                    />
                  </td>
                  <td>
                    {hasGuardian ? (
                      <span className="flex items-center gap-1 text-xs text-emerald-600">
                        <CheckCircle2 size={11} /> {s.guardian_phone}
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-xs text-amber-500">
                        <AlertCircle size={11} /> No guardian
                      </span>
                    )}
                  </td>
                  <td>
                    {isAdmin ? (
                      <button
                        onClick={() => {
                          if (dirty) { toast.error('Save marks first.'); return }
                          if (!hasGuardian) { toast.error('No guardian contact for this student.'); return }
                          smsMutation.mutate({ studentIds: [s.student_id], force: false })
                        }}
                        disabled={smsMutation.isPending || !hasGuardian}
                        title={hasGuardian ? 'Send SMS to guardian' : 'No guardian contact'}
                        className={clsx(
                          'btn-secondary btn-sm flex items-center gap-1',
                          !hasGuardian && 'opacity-40 cursor-not-allowed'
                        )}>
                        <MessageSquare size={12} /> SMS
                      </button>
                    ) : null}
                  </td>
                </tr>
              )
            })}

            {students.length === 0 && (
              <tr>
                <td colSpan={8} className="text-center py-16">
                  <Users size={36} className="mx-auto text-slate-200 mb-3" />
                  <div className="font-semibold text-slate-400">No students enrolled in this class</div>
                  <p className="text-xs text-slate-300 mt-1">
                    Enrol students from the Students page first.
                  </p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ── MAIN PAGE — Programme → Level → Class drill-down ──────────
export default function MarksAndResults() {
  const user    = useAuthStore(s => s.user)
  const isAdmin = ['system_admin', 'school_admin', 'dos'].includes(user?.role)
  const [selectedProg,  setSelectedProg]  = useState(null)
  const [selectedLevel, setSelectedLevel] = useState(null)
  const [selectedClass, setSelectedClass] = useState(null)
  const [activeTab,     setActiveTab]     = useState('class')   // 'class' | 'reviews'

  // Pending subject mark reviews (submitted by subject teachers)
  const { data: reviewsData, isLoading: loadingReviews } = useQuery({
    queryKey: ['pending-reviews'],
    queryFn:  getPendingReviews,
  })
  const pendingReviews = reviewsData?.data || []

  const approveMutation = useMutation({
    mutationFn: (assessmentId) => approveSubjectMarks(assessmentId),
    onSuccess: (res, assessmentId) => {
      toast.success(res.data.detail)
      // After approve, we can send SMS from here
    },
    onError: (err) => toast.error(err?.response?.data?.detail || 'Approval failed.'),
  })

  const sendSMSMutation = useMutation({
    mutationFn: ({ assessment_id, student_ids }) => sendSMS({ assessment_id, student_ids }),
    onSuccess: (res) => {
      const d = res.data
      toast.success(`SMS: ${d.sent} sent, ${d.failed} failed, ${d.skipped} skipped.`)
    },
    onError: (err) => toast.error(err?.response?.data?.detail || 'SMS failed.'),
  })

  // Programmes accessible to this user
  const { data: progsData, isLoading: loadingProgs } = useQuery({
    queryKey: ['class-results-programmes'],
    queryFn:  getProgrammes,
  })
  const programmes = progsData?.data || []

  // Classes for selected programme + level — backend now filters correctly
  const { data: classesData, isLoading: loadingClasses } = useQuery({
    queryKey: ['classes-by-prog-level', selectedProg?.id, selectedLevel?.id],
    queryFn:  () => api.get('/academic/classes/', {
      params: {
        programme_id: selectedProg?.id,
        level_id:     selectedLevel?.id,
      },
    }),
    enabled: !!(selectedProg && selectedLevel),
  })
  const classes = classesData?.data?.results || classesData?.data || []

  // ── If a class is selected, show results view ──
  if (selectedClass) {
    return (
      <div className="max-w-6xl">
        <div className="page-header mb-5">
          <div>
            <h1 className="page-title">Marks & Results</h1>
            <p className="page-subtitle">
              {selectedProg?.code} · {selectedLevel?.code} · {selectedClass.label}
            </p>
          </div>
        </div>
        <ClassResultsView
          classId={selectedClass.id}
          classLabel={selectedClass.label}
          isAdmin={isAdmin}
          onBack={() => setSelectedClass(null)}
        />
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-5xl">

      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Marks & Results</h1>
          <p className="page-subtitle">Enter class marks · review submitted subject marks{isAdmin ? ' · send SMS to parents' : ''}</p>
        </div>
        {(selectedProg || selectedLevel) && (
          <button
            onClick={() => { setSelectedProg(null); setSelectedLevel(null) }}
            className="btn-secondary flex items-center gap-1.5">
            <ArrowLeft size={14} /> All Programmes
          </button>
        )}
      </div>

      {/* Tabs — only show when not in drill-down */}
      {!selectedProg && !selectedLevel && (
        <div className="flex border-b border-slate-200">
          {[
            { key: 'class',   label: 'My Class Marks',       icon: Award },
            { key: 'reviews', label: `Subject Reviews ${pendingReviews.length > 0 ? `(${pendingReviews.length})` : ''}`, icon: BookMarked },
          ].map(({ key, label, icon: Icon }) => (
            <button key={key} onClick={() => setActiveTab(key)}
              className={clsx(
                'flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-colors',
                activeTab === key ? 'border-teal-500 text-teal-600' : 'border-transparent text-slate-500 hover:text-navy'
              )}>
              <Icon size={15} />
              {label}
              {key === 'reviews' && pendingReviews.length > 0 && (
                <span className="bg-amber-500 text-white text-xs font-bold px-1.5 py-0.5 rounded-full">
                  {pendingReviews.length}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* ── Subject Reviews Tab ── */}
      {activeTab === 'reviews' && !selectedProg && !selectedLevel && (
        <div className="space-y-4">
          {loadingReviews ? (
            <div className="animate-pulse space-y-3">{[1,2,3].map(i => <div key={i} className="h-16 bg-slate-100 rounded" />)}</div>
          ) : pendingReviews.length === 0 ? (
            <div className="card text-center py-14">
              <BookMarked size={32} className="mx-auto text-slate-200 mb-3" />
              <div className="font-semibold text-slate-400">No subject marks awaiting review</div>
              <p className="text-xs text-slate-300 mt-1">Subject teachers will submit marks here for your approval.</p>
            </div>
          ) : (
            pendingReviews.map(r => (
              <div key={r.assessment_id} className="card">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div className="flex items-start gap-4">
                    <div className="w-11 h-11 rounded-xl bg-indigo-500 flex items-center justify-center flex-shrink-0">
                      <BookMarked size={20} className="text-white" />
                    </div>
                    <div>
                      <div className="font-bold text-navy text-base">{r.subject_name}</div>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <span className="badge badge-blue">{r.class_label}</span>
                        <span className="badge badge-slate text-xs">{r.max_marks} marks</span>
                        <span className={clsx('badge text-xs', r.mark_mode === 'components' ? 'badge-blue' : 'badge-slate')}>
                          {r.mark_mode === 'components' ? 'Components' : 'Direct'}
                        </span>
                      </div>
                      <div className="text-xs text-slate-400 mt-1">
                        Submitted by <strong>{r.submitted_by}</strong>
                        {r.submitted_at && ` · ${new Date(r.submitted_at).toLocaleString()}`}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {r.marks_entered} of {r.student_count} marks entered
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 items-end">
                    <button
                      onClick={() => approveMutation.mutate(r.assessment_id)}
                      disabled={approveMutation.isPending}
                      className="btn-primary flex items-center gap-2">
                      <ThumbsUp size={15} />
                      {approveMutation.isPending ? 'Approving…' : 'Approve & Publish'}
                    </button>
                    {isAdmin ? (
                      <button
                        onClick={() => sendSMSMutation.mutate({
                          assessment_id: r.assessment_id,
                          student_ids:   [],
                        })}
                        disabled={sendSMSMutation.isPending}
                        className="btn-secondary flex items-center gap-2">
                        <Send size={15} /> Send SMS to All Parents
                      </button>
                    ) : (
                      <span className="text-xs text-slate-400 italic">
                        SMS sent by administrator
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ── Class Marks Tab ── */}
      {(activeTab === 'class' || selectedProg || selectedLevel) && (
        <div className="space-y-6">

          {/* Breadcrumb */}
          {(selectedProg || selectedLevel) && (
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <button onClick={() => { setSelectedProg(null); setSelectedLevel(null) }}
                className="text-teal-600 hover:underline font-medium">Programmes</button>
              {selectedProg && (
                <>
                  <ChevronRight size={14} />
                  <button onClick={() => setSelectedLevel(null)}
                    className="text-teal-600 hover:underline font-medium">{selectedProg.code} — {selectedProg.name}</button>
                </>
              )}
              {selectedLevel && (
                <>
                  <ChevronRight size={14} />
                  <span className="font-semibold text-navy">{selectedLevel.code}</span>
                </>
              )}
            </div>
          )}

          {/* ── Step 1: Programmes ── */}
          {!selectedProg && (
            <div>
              {loadingProgs ? (
                <div className="animate-pulse space-y-3">{[1,2,3].map(i => <div key={i} className="h-16 bg-slate-100 rounded-xl" />)}</div>
              ) : programmes.length === 0 ? (
                <div className="card text-center py-16">
                  <BookOpen size={36} className="mx-auto text-slate-200 mb-3" />
                  <div className="font-semibold text-slate-400">No programmes assigned to you</div>
                  <p className="text-xs text-slate-300 mt-1">Ask an administrator to assign you to a class.</p>
                </div>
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
                          <div className="font-semibold text-slate-700 text-base leading-tight">{prog.name}</div>
                          <div className="flex gap-1 mt-2 flex-wrap">
                            {prog.levels?.map(pl => (
                              <span key={pl.id} className="text-xs bg-teal-50 text-teal-700 border border-teal-200 px-2 py-0.5 rounded font-semibold">
                                {pl.level_code}
                              </span>
                            ))}
                          </div>
                        </div>
                        <ChevronRight size={18} className="text-slate-300 group-hover:text-teal-500 transition-colors mt-1" />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── Step 2: Levels ── */}
          {selectedProg && !selectedLevel && (
            <div>
              <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4">
                Levels in {selectedProg.code} — {selectedProg.name}
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
                {selectedProg.levels?.map(pl => (
                  <button key={pl.id}
                    onClick={() => setSelectedLevel({ id: pl.level, code: pl.level_code, is_final: pl.is_final })}
                    className="card hover:shadow-card-hover transition-all duration-200 text-center group">
                    <div className="font-display text-4xl font-bold text-navy group-hover:text-teal-500 transition-colors">
                      {pl.level_code}
                    </div>
                    {pl.is_final && <div className="text-xs text-yellow-600 font-semibold mt-1">★ Final Level</div>}
                    <ChevronRight size={15} className="mx-auto mt-3 text-slate-300 group-hover:text-teal-500" />
                  </button>
                ))}
                {(!selectedProg.levels || selectedProg.levels.length === 0) && (
                  <div className="col-span-5 text-center py-10 text-slate-400 text-sm">
                    No levels assigned. Go to Classes → Programmes → Edit to add levels.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── Step 3: Classes ── */}
          {selectedProg && selectedLevel && (
            <div>
              <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4">
                Classes — {selectedProg.code} {selectedLevel.code}
              </h2>
              {loadingClasses ? (
                <div className="animate-pulse space-y-3">{[1,2].map(i => <div key={i} className="h-16 bg-slate-100 rounded-xl" />)}</div>
              ) : classes.length === 0 ? (
                <div className="card text-center py-10 text-slate-400 text-sm">
                  No classes found for {selectedProg.code} {selectedLevel.code}.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {classes.map(cls => (
                    <button key={cls.id}
                      onClick={() => setSelectedClass({ id: cls.id, label: cls.label })}
                      className="card hover:shadow-card-hover transition-all duration-200 text-left group">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-teal-500 flex items-center justify-center flex-shrink-0 group-hover:bg-navy transition-colors">
                          <Award size={22} className="text-white" />
                        </div>
                        <div className="flex-1">
                          <div className="font-bold text-navy text-xl">{cls.label}</div>
                          <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-1">
                            <Users size={11} /> {cls.student_count ?? 0} students
                          </div>
                        </div>
                        <ChevronRight size={18} className="text-slate-300 group-hover:text-teal-500 transition-colors" />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

        </div>
      )}
    </div>
  )
}
