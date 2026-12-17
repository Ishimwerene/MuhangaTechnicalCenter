import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import {
  BookMarked, ArrowLeft, AlertCircle, CheckCircle2,
  Medal, RefreshCw, Edit2, Check, X as XIcon,
  UserX, Search, Save, SaveAll, Lock,
} from 'lucide-react'
import api from '@/api/client'
import clsx from 'clsx'

// ── API ────────────────────────────────────────────────────────
const getMySubjects = () => api.get('/academic/class-results/my-subjects/')
const saveAndSubmit = (d) => api.post('/academic/subject-marks/save-and-submit/', d)
const saveCatBulk   = (d) => api.post('/academic/subject-marks/save-cat/',  d)
const saveExamBulk  = (d) => api.post('/academic/subject-marks/save-exam/', d)

// ── Helpers ────────────────────────────────────────────────────
function ordinal(n) {
  return n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th')
}

// ── Status badge ───────────────────────────────────────────────
function StatusBadge({ status }) {
  const map = {
    cat_draft:      { label: 'CAT Draft',      cls: 'badge-slate' },
    cat_submitted:  { label: 'CAT Saved',      cls: 'badge-amber' },
    exam_draft:     { label: 'Exam Draft',     cls: 'badge-blue'  },
    exam_submitted: { label: 'Awaiting Review',cls: 'badge-teal'  },
    approved:       { label: 'Approved',       cls: 'badge-green' },
    published:      { label: 'Published',      cls: 'badge-green' },
    rejected:       { label: 'Rejected',       cls: 'badge-red'   },
  }
  const { label, cls } = map[status] ?? { label: status, cls: 'badge-slate' }
  return <span className={`badge text-xs ${cls}`}>{label}</span>
}

// ── Inline Mark Input for a single component ───────────────────
function MarkInput({ student, record, markType, subjectMax, assignmentId, onSaved }) {
  const [editing, setEditing]  = useState(false)
  const [val,     setVal]      = useState('')
  const [absent,  setAbsent]   = useState(false)
  const [saving,  setSaving]   = useState(false)

  const markField  = markType === 'cat' ? 'cat_mark'       : 'exam_mark'
  const attField   = markType === 'cat' ? 'cat_attendance' : 'exam_attendance'
  const dbMark     = record?.[markField]
  const dbAtt      = record?.[attField]
  const isAbsentDB = dbAtt === 'absent'

  function startEdit() {
    setVal(dbMark != null ? String(dbMark) : '')
    setAbsent(isAbsentDB)
    setEditing(true)
  }

  function cancel() {
    setEditing(false); setVal(''); setAbsent(false)
  }

  async function save() {
    const markVal = absent ? null : (val === '' ? null : parseFloat(val))
    if (!absent && markVal !== null && (isNaN(markVal) || markVal < 0 || markVal > subjectMax)) {
      toast.error(`Mark must be 0–${subjectMax}`)
      return
    }
    setSaving(true)
    try {
      await saveAndSubmit({
        assignment_id: assignmentId,
        student_id:    student.student_id,
        mark_type:     markType,
        mark_value:    markVal,
        is_absent:     absent,
      })
      toast.success(`${student.full_name}: ${markType.toUpperCase()} saved`)
      setEditing(false)
      onSaved()
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Save failed.')
    } finally {
      setSaving(false)
    }
  }

  // ── Display (not editing) — show just edit icon for quick single-save ──
  if (!editing) {
    return (
      <button onClick={startEdit}
        className="p-1 rounded hover:bg-slate-100 transition-colors text-slate-300 hover:text-teal-500"
        title={`Quick-edit ${markType.toUpperCase()} mark for ${student.full_name}`}>
        <Edit2 size={12} />
      </button>
    )
  }

  // ── Edit mode ──
  return (
    <div className="flex items-center gap-1 flex-wrap">
      {!absent && (
        <input
          type="number" min={0} max={subjectMax} step={0.5}
          value={val} autoFocus
          onChange={e => setVal(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') save(); if (e.key === 'Escape') cancel() }}
          className="w-20 border border-teal-300 bg-teal-50 rounded px-2 py-1 text-sm text-center font-semibold text-navy focus:outline-none focus:ring-2 focus:ring-teal-400/40"
        />
      )}
      <button onClick={() => { setAbsent(!absent); setVal('') }}
        className={clsx('flex items-center gap-0.5 text-xs font-semibold px-1.5 py-1 rounded transition-colors',
          absent ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-500 hover:bg-red-50 hover:text-red-600')}>
        <UserX size={10} /> {absent ? 'Present' : 'Absent'}
      </button>
      <button onClick={save} disabled={saving}
        className="bg-teal-500 hover:bg-teal-600 text-white rounded px-2 py-1 text-xs font-semibold flex items-center gap-0.5 disabled:opacity-60 transition-colors">
        {saving ? '…' : <><Check size={11} /> Save</>}
      </button>
      <button onClick={cancel}
        className="bg-slate-100 hover:bg-slate-200 text-slate-500 rounded px-1.5 py-1 text-xs transition-colors">
        <XIcon size={11} />
      </button>
    </div>
  )
}

// ── Saved indicator cell ───────────────────────────────────────
function SavedCell({ record, markType, subjectMax }) {
  const markField = markType === 'cat' ? 'cat_mark'       : 'exam_mark'
  const attField  = markType === 'cat' ? 'cat_attendance' : 'exam_attendance'
  const mark = record?.[markField]
  const att  = record?.[attField]

  if (!record) return <span className="text-slate-300 text-xs">—</span>
  if (att === 'absent') return <span className="badge badge-red text-xs"><UserX size={9} className="mr-0.5" />Absent</span>
  if (mark != null) return (
    <span className="text-xs font-semibold text-teal-700">
      <CheckCircle2 size={9} className="inline mr-0.5 text-teal-500" />{mark}/{subjectMax}
    </span>
  )
  return <span className="text-slate-300 text-xs">Not saved</span>
}

// ── Main marks view ────────────────────────────────────────────
function SubjectMarksView({ assignment, onBack }) {
  const [search,    setSearch]    = useState('')
  const [viewMode,  setViewMode]  = useState('entry')  // 'entry' | 'summary'

  // ── Bulk input state — {student_id: value_string} ──
  const [bulkCat,   setBulkCat]   = useState({})   // { student_id: '85' }
  const [bulkExam,  setBulkExam]  = useState({})
  const [bulkAbsCat,  setBulkAbsCat]  = useState(new Set())
  const [bulkAbsExam, setBulkAbsExam] = useState(new Set())
  const [savingCat,   setSavingCat]   = useState(false)
  const [savingExam,  setSavingExam]  = useState(false)

  const subjectMax = assignment.cat_max || 100

  // ── Save All CAT ──────────────────────────────────────────────
  // Only saves students where teacher TYPED a new value or toggled absent.
  // Students with empty bulk input are SKIPPED — their existing marks are preserved.
  async function handleSaveAllCat(students) {
    // Only process students with a changed value
    const toSave = students.filter(s =>
      bulkAbsCat.has(s.student_id) ||
      (bulkCat[s.student_id] != null && bulkCat[s.student_id] !== '')
    )
    if (toSave.length === 0) {
      toast.error('No new CAT marks to save. Type marks in the CAT column first.')
      return
    }
    // Validate
    for (const s of toSave) {
      const v = bulkCat[s.student_id]
      if (!bulkAbsCat.has(s.student_id) && v != null && v !== '') {
        const n = parseFloat(v)
        if (isNaN(n) || n < 0 || n > subjectMax) {
          toast.error(`${s.full_name}: CAT mark ${v} out of range 0–${subjectMax}`)
          return
        }
      }
    }
    setSavingCat(true)
    try {
      const records = toSave.map(s => {
        const isAbs = bulkAbsCat.has(s.student_id)
        const v     = bulkCat[s.student_id]
        const mark  = isAbs ? null : parseFloat(v)
        return {
          student_id:     s.student_id,
          cat_mark:       mark,
          cat_max:        subjectMax,
          cat_attendance: isAbs ? 'absent' : 'present',
        }
      })
      const res = await saveCatBulk({ assignment_id: assignment.assignment_id, records })
      toast.success(`CAT: ${res.data.saved} record${res.data.saved !== 1 ? 's' : ''} saved.`)
      setBulkCat({})
      setBulkAbsCat(new Set())
      await refetch()
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Save All CAT failed.')
    } finally {
      setSavingCat(false)
    }
  }

  // ── Save All Exam ─────────────────────────────────────────────
  async function handleSaveAllExam(students) {
    const toSave = students.filter(s =>
      bulkAbsExam.has(s.student_id) ||
      (bulkExam[s.student_id] != null && bulkExam[s.student_id] !== '')
    )
    if (toSave.length === 0) {
      toast.error('No new Exam marks to save. Type marks in the Exam column first.')
      return
    }
    for (const s of toSave) {
      const v = bulkExam[s.student_id]
      if (!bulkAbsExam.has(s.student_id) && v != null && v !== '') {
        const n = parseFloat(v)
        if (isNaN(n) || n < 0 || n > subjectMax) {
          toast.error(`${s.full_name}: Exam mark ${v} out of range 0–${subjectMax}`)
          return
        }
      }
    }
    setSavingExam(true)
    try {
      const records = toSave.map(s => {
        const isAbs = bulkAbsExam.has(s.student_id)
        const v     = bulkExam[s.student_id]
        const mark  = isAbs ? null : parseFloat(v)
        return {
          student_id:      s.student_id,
          exam_mark:       mark,
          exam_max:        subjectMax,
          exam_attendance: isAbs ? 'absent' : 'present',
        }
      })
      const res = await saveExamBulk({ assignment_id: assignment.assignment_id, records })
      toast.success(`Exam: ${res.data.saved} records saved.`)
      setBulkExam({})
      setBulkAbsExam(new Set())
      await refetch()
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Save All Exam failed.')
    } finally {
      setSavingExam(false)
    }
  }

  const { data: enrolData,   isLoading: loadingEnrol }   = useQuery({
    queryKey: ['enrolments-class', assignment.class_id],
    queryFn:  () => api.get('/academic/enrolments/', { params: { class_id: assignment.class_id, status: 'active' } }),
  })
  const { data: recordsData, isLoading: loadingRecords, refetch } = useQuery({
    queryKey: ['smr', assignment.assignment_id],
    queryFn:  () => api.get('/academic/subject-marks/', { params: { assignment: assignment.assignment_id } }),
  })

  const records    = recordsData?.data?.results || recordsData?.data || []
  const enrolments = enrolData?.data?.results   || enrolData?.data   || []
  const students   = enrolments.map(e => ({
    student_id:     e.student,
    student_number: e.student_no,
    full_name:      e.student_name,
  }))
  const recordMap = Object.fromEntries(records.map(r => [r.student, r]))

  const filtered = search.trim()
    ? students.filter(s =>
        s.full_name?.toLowerCase().includes(search.toLowerCase()) ||
        s.student_number?.toLowerCase().includes(search.toLowerCase()))
    : students

  // Is this whole assignment published? (all records = published)
  const isPublished = records.length > 0 && records.every(r => r.status === 'published')

  // Progress stats
  const catDone  = records.filter(r => r.cat_attendance  === 'absent' || r.cat_mark  != null).length
  const examDone = records.filter(r => r.exam_attendance === 'absent' || r.exam_mark != null).length
  const total    = students.length

  if (loadingRecords || loadingEnrol) return (
    <div className="p-8 animate-pulse space-y-3">
      {[1,2,3,4,5].map(i => <div key={i} className="h-12 bg-slate-100 rounded" />)}
    </div>
  )

  const anyRec = records[0]

  return (
    <div className="space-y-5">

      {/* ── Header ── */}      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="btn-secondary flex items-center gap-1.5">
            <ArrowLeft size={14} /> Back
          </button>
          <div>
            <h2 className="text-lg font-bold text-navy">{assignment.subject_name}</h2>
            <div className="flex items-center gap-2 mt-0.5 flex-wrap">
              {assignment.subject_code && <span className="font-mono text-xs text-slate-500">{assignment.subject_code}</span>}
              <span className="text-xs text-slate-400">{assignment.class_label} · {assignment.year_label}</span>
              <span className="badge badge-indigo text-xs font-semibold">Max /{subjectMax}</span>
              <span className="badge badge-teal text-xs">→ /100</span>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <div className="flex border border-slate-200 rounded-lg overflow-hidden">
            <button onClick={() => setViewMode('entry')}
              className={clsx('px-3 py-1.5 text-sm font-semibold transition-colors',
                viewMode === 'entry' ? 'bg-navy text-white' : 'bg-white text-slate-500 hover:bg-slate-50')}>
              Enter Marks
            </button>
            <button onClick={() => setViewMode('summary')}
              className={clsx('px-3 py-1.5 text-sm font-semibold transition-colors',
                viewMode === 'summary' ? 'bg-navy text-white' : 'bg-white text-slate-500 hover:bg-slate-50')}>
              Summary
            </button>
          </div>
          <button onClick={() => refetch()} className="btn-secondary btn-sm flex items-center gap-1.5">
            <RefreshCw size={13} /> Refresh
          </button>
        </div>
      </div>

      {/* ── Published lock banner ── */}
      {isPublished && (
        <div className="bg-amber-50 border border-amber-300 rounded-xl p-4 flex items-center gap-3">
          <Lock size={20} className="text-amber-500 flex-shrink-0" />
          <div>
            <div className="font-bold text-amber-800">Subject marks are published — editing locked</div>
            <div className="text-sm text-amber-700 mt-0.5">
              These marks have been published by the admin. Contact the admin to unpublish if you need to make changes.
            </div>
          </div>
        </div>
      )}

      {/* ── Rejected notice ── */}
      {anyRec?.status === 'rejected' && !isPublished && (
        <div className="alert-danger flex gap-3">
          <AlertCircle size={16} className="flex-shrink-0 mt-0.5 text-red-600" />
          <div>
            <div className="font-semibold">Marks rejected by class teacher</div>
            {anyRec.rejection_reason && <div className="text-sm mt-1">Reason: <em>{anyRec.rejection_reason}</em></div>}
            <div className="text-sm mt-1 text-red-700">You can edit and re-save any mark below.</div>
          </div>
        </div>
      )}

      {/* ── Info + search + progress ── */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
        <div className="relative w-full sm:max-w-xs flex-shrink-0">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            className="input pl-9 py-1.5 text-sm w-full"
            placeholder="Search by name or number…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {search && (
            <button onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
              <XIcon size={13} />
            </button>
          )}
        </div>
        <div className="card-tight flex items-center gap-6 flex-1 flex-wrap">
          {[
            { label: 'CAT done',  value: catDone,  color: 'bg-amber-400' },
            { label: 'Exam done', value: examDone, color: 'bg-teal-500'  },
          ].map(s => (
            <div key={s.label} className="flex-1 min-w-32">
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span className="font-semibold">{s.label}</span>
                <span>{s.value}/{total}</span>
              </div>
              <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div className={`h-full ${s.color} rounded-full transition-all`}
                  style={{ width: total > 0 ? `${Math.round(s.value / total * 100)}%` : '0%' }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ══ ENTRY TABLE ══ — CAT and Exam side by side, always editable ── */}
      {viewMode === 'entry' && (
        <div className="card p-0 overflow-hidden">

          {/* ── Save All buttons ── */}
          <div className="p-3 border-b border-slate-200 bg-white flex flex-wrap items-center gap-3">
            <div className="text-xs text-slate-500 font-semibold uppercase tracking-wide mr-2">Save All:</div>

            {/* Save All CAT */}
            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={() => handleSaveAllCat(students)}
                disabled={savingCat}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold rounded-lg transition-colors disabled:opacity-50">
                <Save size={13} />
                {savingCat ? 'Saving CAT…' : 'Save All CAT'}
              </button>
              <span className="text-xs text-slate-400">
                — saves all CAT values typed in the amber column
              </span>
            </div>

            <div className="w-px h-5 bg-slate-200 mx-1 hidden sm:block" />

            {/* Save All Exam */}
            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={() => handleSaveAllExam(students)}
                disabled={savingExam}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-teal-500 hover:bg-teal-600 text-white text-xs font-semibold rounded-lg transition-colors disabled:opacity-50">
                <Save size={13} />
                {savingExam ? 'Saving Exam…' : 'Save All Exam'}
              </button>
              <span className="text-xs text-slate-400">
                — saves all Exam values typed in the teal column
              </span>
            </div>
          </div>

          <div className="p-3 border-b border-slate-100 bg-slate-50 flex items-center justify-between gap-3 flex-wrap">
            <span className="text-xs text-slate-500">
              <strong>Option A — Save All:</strong> Fill multiple marks in the input boxes below, then click Save All above.
              &nbsp;|&nbsp;
              <strong>Option B — Save One:</strong> Click the ✏️ icon on any row to save a single student instantly.
            </span>
            <div className="flex items-center gap-3 text-xs text-slate-400">
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-amber-400 inline-block"></span> CAT</span>
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-teal-500 inline-block"></span> Exam</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th className="w-10">#</th>
                  <th>Student No.</th>
                  <th>Full Name</th>
                  {/* CAT section */}
                  <th className="bg-amber-50 border-l-2 border-amber-200">
                    <span className="text-amber-700">CAT</span>
                    <span className="text-slate-400 font-normal text-xs ml-1">/{subjectMax}</span>
                  </th>
                  <th className="bg-amber-50">
                    <span className="text-amber-600 text-xs">Saved CAT</span>
                  </th>
                  {/* Exam section */}
                  <th className="bg-teal-50 border-l-2 border-teal-200">
                    <span className="text-teal-700">Exam</span>
                    <span className="text-slate-400 font-normal text-xs ml-1">/{subjectMax}</span>
                  </th>
                  <th className="bg-teal-50">
                    <span className="text-teal-600 text-xs">Saved Exam</span>
                  </th>
                  {/* Score */}
                  <th className="border-l-2 border-indigo-100">
                    <span className="text-indigo-600 text-xs">Score /100</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s, idx) => {
                  const rec = recordMap[s.student_id]
                  const score = rec?.total_on_100 != null ? parseFloat(rec.total_on_100) : null
                  const isAbsentCat  = rec?.cat_attendance  === 'absent'
                  const isAbsentExam = rec?.exam_attendance === 'absent'

                  return (
                    <tr key={s.student_id}
                      className={clsx(
                        'transition-colors',
                        (isAbsentCat || isAbsentExam) && 'bg-red-50/20',
                      )}>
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

                      {/* CAT input — dual mode: bulk typing or inline single save */}
                      <td className="bg-amber-50/40 border-l-2 border-amber-100">
                        <div className="flex items-center gap-1">
                          {/* Bulk input field (for Save All) — only shows new typed value, placeholder shows saved */}
                          <input
                            type="number" min={0} max={subjectMax} step={0.5}
                            value={bulkAbsCat.has(s.student_id) ? '' : (bulkCat[s.student_id] ?? '')}
                            placeholder={rec?.cat_attendance === 'absent' ? 'ABS' : (rec?.cat_mark != null ? String(rec.cat_mark) : '—')}
                            disabled={bulkAbsCat.has(s.student_id)}
                            onChange={e => {
                              const v = e.target.value
                              if (v !== '' && parseFloat(v) > subjectMax) {
                                toast.error(`Max is ${subjectMax}`, { id: 'max-err' })
                                return
                              }
                              setBulkCat(p => ({ ...p, [s.student_id]: v }))
                            }}
                            className={clsx(
                              'w-20 border rounded px-2 py-1 text-sm text-center font-semibold focus:outline-none focus:ring-2 focus:ring-amber-400/40 disabled:opacity-40',
                              bulkCat[s.student_id] != null && bulkCat[s.student_id] !== ''
                                ? 'border-amber-400 bg-amber-50 text-navy'
                                : 'border-slate-200 bg-white text-slate-400',
                            )}
                          />
                          {/* Absent toggle for bulk */}
                          <button
                            onClick={() => {
                              setBulkAbsCat(p => { const s2 = new Set(p); s2.has(s.student_id) ? s2.delete(s.student_id) : s2.add(s.student_id); return s2 })
                              setBulkCat(p => { const n = { ...p }; delete n[s.student_id]; return n })
                            }}
                            title="Mark absent"
                            className={clsx('p-1 rounded text-xs transition-colors',
                              bulkAbsCat.has(s.student_id) ? 'bg-red-100 text-red-600' : 'text-slate-300 hover:text-red-400 hover:bg-red-50')}>
                            <UserX size={11} />
                          </button>
                          {/* Single save (pencil) */}
                          <MarkInput
                            student={s} record={rec} markType="cat"
                            subjectMax={subjectMax} assignmentId={assignment.assignment_id}
                            onSaved={refetch}
                          />
                        </div>
                      </td>
                      {/* CAT saved */}
                      <td className="bg-amber-50/40">
                        <SavedCell record={rec} markType="cat" subjectMax={subjectMax} />
                      </td>

                      {/* Exam input — dual mode */}
                      <td className="bg-teal-50/40 border-l-2 border-teal-100">
                        <div className="flex items-center gap-1">
                          <input
                            type="number" min={0} max={subjectMax} step={0.5}
                            value={bulkAbsExam.has(s.student_id) ? '' : (bulkExam[s.student_id] ?? '')}
                            placeholder={rec?.exam_attendance === 'absent' ? 'ABS' : (rec?.exam_mark != null ? String(rec.exam_mark) : '—')}
                            disabled={bulkAbsExam.has(s.student_id)}
                            onChange={e => {
                              const v = e.target.value
                              if (v !== '' && parseFloat(v) > subjectMax) {
                                toast.error(`Max is ${subjectMax}`, { id: 'max-err' })
                                return
                              }
                              setBulkExam(p => ({ ...p, [s.student_id]: v }))
                            }}
                            className={clsx(
                              'w-20 border rounded px-2 py-1 text-sm text-center font-semibold focus:outline-none focus:ring-2 focus:ring-teal-400/40 disabled:opacity-40',
                              bulkExam[s.student_id] != null && bulkExam[s.student_id] !== ''
                                ? 'border-teal-400 bg-teal-50 text-navy'
                                : 'border-slate-200 bg-white text-slate-400',
                            )}
                          />
                          <button
                            onClick={() => {
                              setBulkAbsExam(p => { const s2 = new Set(p); s2.has(s.student_id) ? s2.delete(s.student_id) : s2.add(s.student_id); return s2 })
                              setBulkExam(p => { const n = { ...p }; delete n[s.student_id]; return n })
                            }}
                            title="Mark absent"
                            className={clsx('p-1 rounded text-xs transition-colors',
                              bulkAbsExam.has(s.student_id) ? 'bg-red-100 text-red-600' : 'text-slate-300 hover:text-red-400 hover:bg-red-50')}>
                            <UserX size={11} />
                          </button>
                          <MarkInput
                            student={s} record={rec} markType="exam"
                            subjectMax={subjectMax} assignmentId={assignment.assignment_id}
                            onSaved={refetch}
                          />
                        </div>
                      </td>
                      {/* Exam saved */}
                      <td className="bg-teal-50/40">
                        <SavedCell record={rec} markType="exam" subjectMax={subjectMax} />
                      </td>

                      {/* Score /100 */}
                      <td className="border-l-2 border-indigo-50">
                        {score != null
                          ? <span className="font-bold text-indigo-700 text-base">{score}</span>
                          : <span className="text-slate-200 text-xs">—</span>}
                      </td>
                    </tr>
                  )
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={8} className="text-center py-10 text-slate-400">
                      No students match your search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ══ SUMMARY TAB ══ */}
      {viewMode === 'summary' && (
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
              {[...filtered]
                .sort((a, b) => {
                  const ra = recordMap[a.student_id], rb = recordMap[b.student_id]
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
                            rec.position === 3 ? 'bg-amber-500 text-white'       : 'bg-blue-100 text-blue-700')}>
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

  const { data, isLoading } = useQuery({ queryKey: ['my-subjects'], queryFn: getMySubjects })
  const subjects = data?.data || []

  if (selected) {
    return (
      <div className="max-w-6xl">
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
          <p className="page-subtitle">Enter CAT and Exam marks — both columns visible at once</p>
        </div>
      </div>

      <div className="alert-info flex gap-2">
        <AlertCircle size={15} className="text-blue-500 flex-shrink-0 mt-0.5" />
        <span className="text-sm">
          Click any subject to open the marks table. CAT and Exam columns are shown <strong>side by side</strong> —
          enter either or both in any order. Each save updates that component instantly. Use
          <strong> Summary</strong> view to see scores ranked.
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
                  {a.subject_code && <div className="text-xs font-mono text-slate-400 mt-0.5">{a.subject_code}</div>}
                  <div className="mt-2 flex items-center gap-2 flex-wrap">
                    <span className="badge badge-blue text-xs">{a.class_label}</span>
                    <span className="badge badge-amber text-xs">CAT /{a.cat_max}</span>
                    <span className="badge badge-teal text-xs">Exam /{a.cat_max}</span>
                    <span className="badge badge-indigo text-xs">→ /100</span>
                  </div>
                  {a.assessment_status && a.assessment_status !== 'None' && (
                    <div className="mt-1.5"><StatusBadge status={a.assessment_status} /></div>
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
