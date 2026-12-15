import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import {
  BookMarked, ArrowLeft, Users, AlertCircle, CheckCircle2,
  Medal, Lock, XCircle, RefreshCw, Edit2, Check, X as XIcon,
  UserX, Send, ClipboardCheck, ChevronDown, ChevronUp, Search,
} from 'lucide-react'
import api from '@/api/client'
import clsx from 'clsx'

// ── API ────────────────────────────────────────────────────────
const getMySubjects = () => api.get('/academic/class-results/my-subjects/')
const saveAndSubmit = (d) => api.post('/academic/subject-marks/save-and-submit/', d)

// ── Helpers ────────────────────────────────────────────────────
function normalize(cat, exam, max) {
  const combined = (max || 100) * 2
  return combined > 0 ? Math.round(((cat || 0) + (exam || 0)) / combined * 100 * 100) / 100 : null
}

function ordinal(n) {
  return n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th')
}

// ── Status badge ───────────────────────────────────────────────
function StatusBadge({ status }) {
  const map = {
    cat_draft:      { label: 'CAT Draft',       cls: 'badge-slate' },
    cat_submitted:  { label: 'CAT Submitted',   cls: 'badge-amber' },
    exam_draft:     { label: 'Exam Draft',       cls: 'badge-blue'  },
    exam_submitted: { label: 'Awaiting Review',  cls: 'badge-teal'  },
    approved:       { label: 'Approved',         cls: 'badge-green' },
    published:      { label: 'Published',        cls: 'badge-green' },
    rejected:       { label: 'Rejected',         cls: 'badge-red'   },
  }
  const { label, cls } = map[status] ?? { label: status, cls: 'badge-slate' }
  return <span className={`badge text-xs ${cls}`}>{label}</span>
}

// ── Inline Mark Cell ───────────────────────────────────────────
// Shows saved value or an editable input. Saves+submits on confirm.
function InlineMarkCell({ student, record, markType, subjectMax, assignmentId, onSaved, locked }) {
  const [editing,   setEditing]   = useState(false)
  const [inputVal,  setInputVal]  = useState('')
  const [isAbsent,  setIsAbsent]  = useState(false)
  const [saving,    setSaving]    = useState(false)

  const field      = markType === 'cat' ? 'cat_mark'       : 'exam_mark'
  const attendance = markType === 'cat' ? 'cat_attendance' : 'exam_attendance'
  const dbMark     = record?.[field]
  const dbAtt      = record?.[attendance]

  function startEdit() {
    if (locked) return
    setInputVal(dbMark != null ? String(dbMark) : '')
    setIsAbsent(dbAtt === 'absent')
    setEditing(true)
  }

  function cancelEdit() {
    setEditing(false)
    setInputVal('')
    setIsAbsent(false)
  }

  async function confirmSave() {
    const val = isAbsent ? null : (inputVal === '' ? null : parseFloat(inputVal))
    if (!isAbsent && val !== null) {
      if (isNaN(val) || val < 0 || val > subjectMax) {
        toast.error(`Mark must be 0–${subjectMax}`)
        return
      }
    }
    setSaving(true)
    try {
      await saveAndSubmit({
        assignment_id: assignmentId,
        student_id:    student.student_id,
        mark_type:     markType,
        mark_value:    val,
        is_absent:     isAbsent,
      })
      toast.success(`${student.full_name}: ${markType.toUpperCase()} saved & submitted`)
      setEditing(false)
      onSaved()
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Save failed.')
    } finally {
      setSaving(false)
    }
  }

  // ── Display mode ──
  if (!editing) {
    if (locked) {
      return (
        <div className="flex items-center gap-1.5">
          <Lock size={11} className="text-amber-500 flex-shrink-0" />
          {dbAtt === 'absent'
            ? <span className="text-red-500 text-xs font-semibold">ABSENT</span>
            : dbMark != null
              ? <span className="font-bold text-navy">{dbMark}<span className="text-slate-400 font-normal text-xs">/{subjectMax}</span></span>
              : <span className="text-slate-300 text-xs">—</span>}
        </div>
      )
    }

    return (
      <button
        onClick={startEdit}
        className="group flex items-center gap-1.5 hover:text-teal-600 transition-colors"
        title="Click to edit"
      >
        {dbAtt === 'absent' ? (
          <span className="text-red-500 text-xs font-semibold italic">Absent</span>
        ) : dbMark != null ? (
          <span className="font-semibold text-navy">{dbMark}<span className="text-slate-400 font-normal text-xs">/{subjectMax}</span></span>
        ) : (
          <span className="text-slate-300 text-xs">—</span>
        )}
        <Edit2 size={11} className="text-slate-300 group-hover:text-teal-500" />
      </button>
    )
  }

  // ── Edit mode ──
  return (
    <div className="flex items-center gap-1 flex-wrap">
      {!isAbsent && (
        <input
          type="number" min={0} max={subjectMax} step={0.5}
          value={inputVal}
          autoFocus
          onChange={e => setInputVal(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') confirmSave(); if (e.key === 'Escape') cancelEdit() }}
          className="w-20 border border-teal-300 bg-teal-50 rounded px-2 py-1 text-sm text-center font-semibold text-navy focus:outline-none focus:ring-2 focus:ring-teal-400/40"
        />
      )}
      <button
        onClick={() => { setIsAbsent(!isAbsent); if (!isAbsent) setInputVal('') }}
        className={clsx(
          'flex items-center gap-0.5 text-xs font-semibold px-1.5 py-1 rounded transition-colors',
          isAbsent ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-500 hover:bg-red-50 hover:text-red-600',
        )}
        title="Toggle absent"
      >
        <UserX size={10} /> {isAbsent ? 'Present' : 'Absent'}
      </button>
      <button
        onClick={confirmSave}
        disabled={saving}
        className="bg-teal-500 hover:bg-teal-600 text-white rounded px-2 py-1 text-xs font-semibold flex items-center gap-0.5 transition-colors disabled:opacity-60"
        title="Save & submit"
      >
        {saving ? '…' : <><Check size={11} /> Save</>}
      </button>
      <button
        onClick={cancelEdit}
        className="bg-slate-100 hover:bg-slate-200 text-slate-500 rounded px-1.5 py-1 text-xs transition-colors"
        title="Cancel"
      >
        <XIcon size={11} />
      </button>
    </div>
  )
}

// ── Main marks view ────────────────────────────────────────────
function SubjectMarksView({ assignment, onBack }) {
  const [activeTab, setActiveTab] = useState('cat')
  const [search,    setSearch]    = useState('')

  const subjectMax = assignment.cat_max || 100

  // Enrolled students
  const { data: enrolData, isLoading: loadingEnrol } = useQuery({
    queryKey: ['enrolments-class', assignment.class_id],
    queryFn:  () => api.get('/academic/enrolments/', {
      params: { class_id: assignment.class_id, status: 'active' },
    }),
  })

  // Saved mark records
  const { data: recordsData, isLoading: loadingRecords, refetch } = useQuery({
    queryKey: ['smr', assignment.assignment_id],
    queryFn:  () => api.get('/academic/subject-marks/', {
      params: { assignment: assignment.assignment_id },
    }),
  })

  const records    = recordsData?.data?.results || recordsData?.data || []
  const enrolments = enrolData?.data?.results   || enrolData?.data   || []
  const students   = enrolments.map(e => ({
    student_id:     e.student,
    student_number: e.student_no,
    full_name:      e.student_name,
  }))
  const recordMap = Object.fromEntries(records.map(r => [r.student, r]))

  // Filtered students by search
  const filteredStudents = search.trim()
    ? students.filter(s =>
        s.full_name?.toLowerCase().includes(search.toLowerCase()) ||
        s.student_number?.toLowerCase().includes(search.toLowerCase())
      )
    : students

  const anyRecord = records[0]

  // Per-student lock logic
  function isCatLocked(rec) {
    if (!rec) return false
    return !['cat_draft', 'rejected'].includes(rec.status)
  }
  function isExamLocked(rec) {
    if (!rec) return true  // can't enter exam before CAT submitted
    return ['exam_submitted', 'approved', 'published'].includes(rec.status)
  }
  function canEnterExam(rec) {
    if (!rec) return false
    return ['cat_submitted', 'exam_draft'].includes(rec.status)
  }

  // Summary stats
  const catDone   = records.filter(r => r.cat_attendance === 'absent' || r.cat_mark != null).length
  const examDone  = records.filter(r => r.exam_attendance === 'absent' || r.exam_mark != null).length
  const total     = students.length

  if (loadingRecords || loadingEnrol) return (
    <div className="p-8 animate-pulse space-y-3">
      {[1, 2, 3, 4, 5].map(i => <div key={i} className="h-12 bg-slate-100 rounded" />)}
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
            <div className="flex items-center gap-2 mt-0.5 flex-wrap">
              {assignment.subject_code && (
                <span className="font-mono text-xs text-slate-500">{assignment.subject_code}</span>
              )}
              <span className="text-xs text-slate-400">{assignment.class_label} · {assignment.year_label}</span>
              <span className="badge badge-indigo text-xs font-semibold">Max /{subjectMax}</span>
              <span className="badge badge-teal text-xs">→ /100</span>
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
            {anyRecord.rejection_reason && (
              <div className="text-sm mt-1">Reason: <em>{anyRecord.rejection_reason}</em></div>
            )}
          </div>
        </div>
      )}

      {/* How-to info */}
      <div className="alert-info flex gap-2">
        <AlertCircle size={15} className="text-blue-500 flex-shrink-0 mt-0.5" />
        <span className="text-sm">
          Click the <strong>edit icon</strong> next to any student to enter their mark.
          Marks are <strong>saved and submitted instantly</strong> per student — no extra steps.
          Both CAT and Exam are out of <strong>/{subjectMax}</strong> and normalised to <strong>/100</strong>.
        </span>
      </div>

      {/* Search + Progress */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
        {/* Search box */}
        <div className="relative w-full sm:max-w-xs">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            className="input pl-9 py-1.5 text-sm w-full"
            placeholder="Search by name or student number…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
              <XIcon size={13} />
            </button>
          )}
        </div>
        {/* Progress bars */}
        <div className="card-tight flex items-center gap-6 flex-1 flex-wrap">
          {[
            { label: 'CAT done',  value: catDone,  total, color: 'bg-amber-400' },
            { label: 'Exam done', value: examDone, total, color: 'bg-teal-500'  },
          ].map(s => (
            <div key={s.label} className="flex-1 min-w-36">
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span className="font-semibold">{s.label}</span>
                <span>{s.value}/{s.total}</span>
              </div>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full ${s.color} rounded-full transition-all`}
                  style={{ width: s.total > 0 ? `${Math.round(s.value / s.total * 100)}%` : '0%' }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200">
        {[
          { key: 'cat',     label: `CAT (/${subjectMax})` },
          { key: 'exam',    label: `Final Exam (/${subjectMax})` },
          { key: 'summary', label: 'Summary' },
        ].map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)}
            className={clsx(
              'flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-colors',
              activeTab === tab.key
                ? 'border-teal-500 text-teal-600'
                : 'border-transparent text-slate-500 hover:text-navy',
            )}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* ══ CAT TAB ══ */}
      {activeTab === 'cat' && (
        <div className="card p-0 overflow-hidden">
          <div className="p-3 border-b border-slate-100 bg-slate-50 text-xs text-slate-500">
            Click the edit icon on any student to enter their CAT mark (0–{subjectMax}).
            Each mark is saved and submitted immediately.
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Student No.</th>
                <th>Full Name</th>
                <th>CAT Mark (/{subjectMax})</th>
                <th>Saved</th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.map((s, idx) => {
                const rec = recordMap[s.student_id]
                return (
                  <tr key={s.student_id} className={clsx(rec?.cat_attendance === 'absent' && 'bg-red-50/40')}>
                    <td className="text-slate-400 text-xs">{idx + 1}</td>
                    <td className="font-mono text-xs text-slate-500">{s.student_number}</td>
                    <td>
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 text-xs font-bold flex-shrink-0">
                          {s.full_name?.[0]?.toUpperCase()}
                        </div>
                        <span className="font-semibold text-navy text-sm">{s.full_name}</span>
                      </div>
                    </td>
                    <td>
                      <InlineMarkCell
                        student={s}
                        record={rec}
                        markType="cat"
                        subjectMax={subjectMax}
                        assignmentId={assignment.assignment_id}
                        onSaved={refetch}
                        locked={isCatLocked(rec)}
                      />
                    </td>
                    <td>
                      {!rec ? (
                        <span className="badge badge-slate text-xs">Not saved</span>
                      ) : rec.cat_attendance === 'absent' ? (
                        <span className="badge badge-red text-xs"><UserX size={9} className="mr-0.5" />Absent</span>
                      ) : rec.cat_mark != null ? (
                        <span className="badge badge-green text-xs"><CheckCircle2 size={9} className="mr-0.5" />{rec.cat_mark}/{subjectMax}</span>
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

      {/* ══ EXAM TAB ══ */}
      {activeTab === 'exam' && (
        <div className="card p-0 overflow-hidden">
          <div className="p-3 border-b border-slate-100 bg-slate-50 text-xs text-slate-500">
            Enter Exam marks after CAT is submitted. Each mark saves and submits immediately.
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Student No.</th>
                <th>Full Name</th>
                <th>CAT /{subjectMax}</th>
                <th>Exam Mark (/{subjectMax})</th>
                <th>Raw /{subjectMax * 2}</th>
                <th className="text-teal-700">Score /100</th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.map((s, idx) => {
                const rec      = recordMap[s.student_id]
                const catDone  = rec?.cat_attendance === 'absent' || rec?.cat_mark != null
                const examLock = isExamLocked(rec)
                const examOk   = canEnterExam(rec)

                // Live /100 preview while typing
                const liveCat   = rec?.cat_mark != null ? parseFloat(rec.cat_mark) : null
                const liveExam  = rec?.exam_mark != null ? parseFloat(rec.exam_mark) : null
                const liveScore = liveCat != null && liveExam != null
                  ? normalize(liveCat, liveExam, subjectMax)
                  : rec?.total_on_100 != null ? parseFloat(rec.total_on_100) : null

                return (
                  <tr key={s.student_id} className={clsx(rec?.exam_attendance === 'absent' && 'bg-red-50/40')}>
                    <td className="text-slate-400 text-xs">{idx + 1}</td>
                    <td className="font-mono text-xs text-slate-500">{s.student_number}</td>
                    <td className="font-semibold text-navy text-sm">{s.full_name}</td>
                    {/* CAT */}
                    <td className="text-sm">
                      {rec?.cat_attendance === 'absent'
                        ? <span className="badge badge-red text-xs">Absent</span>
                        : rec?.cat_mark != null
                          ? <span className="font-semibold">{rec.cat_mark}</span>
                          : <span className="text-slate-300">—</span>}
                    </td>
                    {/* Exam cell */}
                    <td>
                      {!catDone ? (
                        <span className="text-xs text-slate-400 flex items-center gap-1">
                          <Lock size={11} /> CAT first
                        </span>
                      ) : (
                        <InlineMarkCell
                          student={s}
                          record={rec}
                          markType="exam"
                          subjectMax={subjectMax}
                          assignmentId={assignment.assignment_id}
                          onSaved={refetch}
                          locked={examLock}
                        />
                      )}
                    </td>
                    {/* Raw total */}
                    <td className="text-slate-600 font-semibold text-sm">
                      {rec?.total_mark != null ? rec.total_mark : '—'}
                    </td>
                    {/* Score /100 */}
                    <td>
                      {liveScore != null ? (
                        <span className="font-bold text-teal-700 text-base">{liveScore}</span>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* ══ SUMMARY TAB ══ */}
      {activeTab === 'summary' && (
        <div className="card p-0 overflow-hidden">
          <div className="p-4 border-b border-slate-100">
            <div className="text-sm font-semibold text-navy">{assignment.subject_name}</div>
            <div className="text-xs text-slate-400 mt-0.5">
              {assignment.subject_code && <span className="font-mono mr-2">{assignment.subject_code}</span>}
              CAT &amp; Exam each /{subjectMax} · combined score /100
            </div>
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Student No.</th>
                <th>Full Name</th>
                <th>CAT /{subjectMax}</th>
                <th>Exam /{subjectMax}</th>
                <th>Raw /{subjectMax * 2}</th>
                <th className="text-teal-700 font-bold">Score /100</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {[...filteredStudents]
                .sort((a, b) => {
                  const ra = recordMap[a.student_id]
                  const rb = recordMap[b.student_id]
                  return (parseFloat(rb?.total_on_100) || 0) - (parseFloat(ra?.total_on_100) || 0)
                })
                .map(s => {
                  const rec = recordMap[s.student_id]
                  return (
                    <tr key={s.student_id}>
                      <td>
                        {rec?.position ? (
                          <span className={clsx(
                            'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold',
                            rec.position === 1 ? 'bg-yellow-400 text-yellow-900' :
                            rec.position === 2 ? 'bg-slate-300 text-slate-700'  :
                            rec.position === 3 ? 'bg-amber-500 text-white'       : 'bg-blue-100 text-blue-700',
                          )}>
                            {rec.position <= 3 && <Medal size={10} />}
                            {ordinal(rec.position)}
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
                        {rec?.cat_attendance === 'absent'
                          ? <span className="badge badge-red text-xs">ABSENT</span>
                          : rec?.cat_mark != null
                            ? <span className="font-semibold">{rec.cat_mark}</span>
                            : <span className="text-slate-300">—</span>}
                      </td>
                      <td>
                        {rec?.exam_attendance === 'absent'
                          ? <span className="badge badge-red text-xs">ABSENT</span>
                          : rec?.exam_mark != null
                            ? <span className="font-semibold">{rec.exam_mark}</span>
                            : <span className="text-slate-300">—</span>}
                      </td>
                      <td className="text-slate-600 font-semibold">
                        {rec?.total_mark != null ? rec.total_mark : '—'}
                      </td>
                      <td>
                        {rec?.total_on_100 != null
                          ? <span className="font-bold text-teal-700 text-base">{rec.total_on_100}</span>
                          : <span className="text-slate-300">—</span>}
                      </td>
                      <td>
                        {rec ? <StatusBadge status={rec.status} /> : <span className="badge badge-slate text-xs">Not saved</span>}
                      </td>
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

// ── Subject list page ──────────────────────────────────────────
export default function SubjectMarks() {
  const [selected, setSelected] = useState(null)

  const { data, isLoading } = useQuery({
    queryKey: ['my-subjects'],
    queryFn:  getMySubjects,
  })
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
          <p className="page-subtitle">Enter marks per student — each save submits instantly</p>
        </div>
      </div>

      <div className="alert-info flex gap-2">
        <AlertCircle size={15} className="text-blue-500 flex-shrink-0 mt-0.5" />
        <span className="text-sm">
          Click any subject to open the marks table.
          Use the <Edit2 size={11} className="inline" /> icon on each student row to enter their mark.
          Marks save and submit <strong>immediately per student</strong> — no bulk submit needed.
          Both CAT and Exam use the same subject max, normalised to <strong>/100</strong>.
        </span>
      </div>

      {isLoading ? (
        <div className="animate-pulse space-y-3">
          {[1, 2, 3].map(i => <div key={i} className="h-16 bg-slate-100 rounded-xl" />)}
        </div>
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
                  {a.subject_code && (
                    <div className="text-xs font-mono text-slate-400 mt-0.5">{a.subject_code}</div>
                  )}
                  <div className="mt-2 flex items-center gap-2 flex-wrap">
                    <span className="badge badge-blue text-xs">{a.class_label}</span>
                    <span className="badge badge-indigo text-xs font-semibold">/{a.cat_max} each</span>
                    <span className="badge badge-teal text-xs">→ /100</span>
                  </div>
                  {a.assessment_status && a.assessment_status !== 'None' && (
                    <div className="mt-1.5">
                      <StatusBadge status={a.assessment_status} />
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
