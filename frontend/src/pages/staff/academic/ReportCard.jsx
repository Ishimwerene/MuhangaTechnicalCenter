/**
 * ReportCard — Learner's Assessment Report
 * Official MTC format: Module code/title, 3 terms × (Formative, Integrated, Comprehensive, Avg)
 * + Annual average, Annual %, Re-assess, Decision
 * + POSITION row showing e.g. 13th/19
 */
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Printer, ArrowLeft, AlertCircle, Users, ChevronRight } from 'lucide-react'
import api from '@/api/client'
import clsx from 'clsx'
import logoUrl from '@/assets/mtc-shield-logo.png'

// ── API ────────────────────────────────────────────────────────
const getReport    = (sid, cid, termNum) => api.get('/academic/report-card/student/', {
  params: { student_id: sid, class_id: cid, term_number: termNum }
})
const getClasses   = ()         => api.get('/academic/classes/')
const getEnrolments= (cid)      => api.get('/academic/enrolments/', { params: { class_id: cid, status: 'active' } })
const getTerms     = (yearId)   => api.get('/academic/terms/', { params: { year_id: yearId } })

// ── Helpers ────────────────────────────────────────────────────
function fmt(val) {
  if (val == null) return 'N/A'
  const n = typeof val === 'string' ? parseFloat(val) : val
  return Number.isInteger(n) ? n : n.toFixed(1)
}
function decision(pct) {
  if (pct == null) return ''
  return pct >= 50 ? 'C' : 'NYC'
}
function ordinal(n) {
  if (!n) return '—'
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return n + (s[(v - 20) % 10] || s[v] || s[0])
}
// Raw average of the entered component marks — NOT the normalised /100 score
function rawAverage(td) {
  if (!td) return null
  if (td.average != null) return td.average
  const vals = [td.formative, td.integrated, td.comprehensive].filter(v => v != null)
  if (!vals.length) return null
  return vals.reduce((s, v) => s + v, 0) / vals.length
}
// Annual % = annual raw average against the subject's average max
function annualPctOf(s) {
  if (s.annual_pct != null) return s.annual_pct
  if (s.annual_avg != null && s.subject_max) return (s.annual_avg / s.subject_max) * 100
  return null
}

// ── Rotated column header ──────────────────────────────────────
function RotTh({ children }) {
  return (
    <th className="border border-black text-center align-bottom"
      style={{ width: '20px', padding: '2px' }}>
      <div style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)', height: '55px', fontSize: '7px', lineHeight: '1.2' }}>
        {children}
      </div>
    </th>
  )
}

// ── 4 term cells (Form, Integ, Comp, Avg) ─────────────────────
function TermCells({ td }) {
  const cls = 'border border-black text-center'
  const st  = { padding: '2px 1px', fontSize: '8px' }
  if (!td) return (
    <>
      <td className={cls} style={st}></td>
      <td className={cls} style={{ ...st, color: '#aaa' }}></td>
      <td className={cls} style={st}></td>
      <td className={cls} style={st}></td>
    </>
  )
  return (
    <>
      <td className={cls} style={st}>{td.formative != null ? fmt(td.formative) : ''}</td>
      <td className={cls} style={{ ...st, color: '#888' }}>{td.integrated != null ? fmt(td.integrated) : 'N/A'}</td>
      <td className={cls} style={st}>{td.comprehensive != null ? fmt(td.comprehensive) : ''}</td>
      <td className={clsx(cls, 'font-semibold')} style={st}>{rawAverage(td) != null ? fmt(rawAverage(td)) : ''}</td>
    </>
  )
}

// ── Printable report card ──────────────────────────────────────
function ReportCardPrint({ data }) {
  const {
    student, class: cls, terms, subjects,
    term_totals, annual_percentage, annual_total_points, annual_class_max,
    position, total_students, report_term, show_annual,
  } = data

  const tdStyle = { padding: '2px 4px', fontSize: '8px' }

  return (
    <div id="report-print" style={{
      width: '210mm', minHeight: '297mm', padding: '8mm',
      boxSizing: 'border-box', backgroundColor: 'white', color: 'black', fontFamily: 'Arial, sans-serif',
    }}>

      {/* ── HEADER ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid black', paddingBottom: '6px', marginBottom: '6px' }}>
        {/* Left */}
        <div style={{ fontSize: '9px', lineHeight: '1.6' }}>
          <div style={{ fontWeight: 'bold' }}>REPUBLIC OF RWANDA</div>
          <div>MINISTRY OF EDUCATION</div>
          <div>DISTRICT: MUHANGA</div>
          <div style={{ fontWeight: 'bold' }}>MUHANGA TECHNICAL CENTER</div>
          <div>Email: muhatech28@yahoo.com</div>
          <div>Tel: 078-499-0502</div>
        </div>
        {/* Center logo */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <img src={logoUrl} alt="MTC" style={{ width: '70px', height: '70px', objectFit: 'contain' }} />
          <div style={{ fontWeight: 'bold', textAlign: 'center', fontSize: '8px', marginTop: '4px' }}>
            MTC<br />MUHANGA<br />TECHNICAL CENTER
          </div>
        </div>
        {/* Right: student info */}
        <div style={{ fontSize: '9px', lineHeight: '1.8', textAlign: 'right' }}>
          <div><strong>ACADEMIC YEAR:</strong> {cls.year_label}</div>
          <div><strong>CLASS:</strong> Level {cls.level_code} {cls.programme_code}</div>
          <div><strong>LEARNER NAME:</strong> {student.full_name}</div>
          <div><strong>LEARNER CODE:</strong> {student.student_number}</div>
          {student.gender && <div><strong>GENDER:</strong> {student.gender}</div>}
          {/* Position summary in header */}
          {position != null && (
            <div style={{ marginTop: '4px', fontWeight: 'bold', color: '#1a5276' }}>
              CLASS POSITION: {ordinal(position)} / {total_students}
            </div>
          )}
        </div>
      </div>

      {/* ── TITLE ── */}
      <div style={{ textAlign: 'center', fontWeight: 'bold', border: '1px solid black', padding: '4px', marginBottom: '6px', fontSize: '13px', letterSpacing: '1px' }}>
        LEARNER'S ASSESSMENT REPORT
      </div>

      {/* ── SECTOR / TRADE ── */}
      <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '6px', fontSize: '9px' }}>
        <tbody>
          <tr>
            <td style={{ border: '1px solid black', padding: '2px 6px', fontWeight: 'bold', width: '80px' }}>Sector</td>
            {/*<td style={{ border: '1px solid black', padding: '2px 6px', width: '160px' }}>ICT AND MULTIMEDIA</td>*/}
            <td style={{ border: '1px solid black', padding: '2px 6px' }}>{cls.programme_name?.toUpperCase()}</td>
            <td style={{ border: '1px solid black', padding: '2px 6px', fontWeight: 'bold', width: '110px' }}>Qualification Title</td>
            <td style={{ border: '1px solid black', padding: '2px 6px' }}>TVET CERTIFICATE IN {cls.programme_name?.toUpperCase()}</td>
          </tr>
          <tr>
            <td style={{ border: '1px solid black', padding: '2px 6px', fontWeight: 'bold' }}>Trade</td>
            <td style={{ border: '1px solid black', padding: '2px 6px' }}>{cls.programme_name?.toUpperCase()}</td>
            <td style={{ border: '1px solid black', padding: '2px 6px', fontWeight: 'bold' }}>RQF Level</td>
            <td style={{ border: '1px solid black', padding: '2px 6px' }}>Level {cls.level_code}</td>
          </tr>
        </tbody>
      </table>

      {/* ── MARKS TABLE ── */}
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '8px' }}>
        <thead>
          <tr>
            <th rowSpan={2} style={{ border: '1px solid black', padding: '2px', textAlign: 'center', width: '52px', fontSize: '8px' }}>Module<br />Code</th>
            <th rowSpan={2} style={{ border: '1px solid black', padding: '2px', textAlign: 'center', fontSize: '8px' }}>Module title</th>
            <th rowSpan={2} style={{ border: '1px solid black', padding: '2px', textAlign: 'center', width: '28px', fontSize: '8px' }}>Max</th>
            {terms.map(t => (
              <th key={t.number} colSpan={4}
                style={{ border: '1px solid black', padding: '2px', textAlign: 'center', backgroundColor: '#f0f0f0', fontSize: '8px' }}>
                {t.label.toUpperCase()}
              </th>
            ))}
            {show_annual && (
              <th colSpan={4}
                style={{ border: '1px solid black', padding: '2px', textAlign: 'center', backgroundColor: '#d0d0d0', fontSize: '8px' }}>
                ANNUAL
              </th>
            )}
          </tr>
          <tr>
            {terms.map(t => (
              <TermHeaders key={t.number} />
            ))}
            {show_annual && (
              <>
                <RotTh>Annual<br />Average</RotTh>
                <RotTh>Annual<br />%</RotTh>
                <RotTh>Re-<br />Assess</RotTh>
                <RotTh>Decision</RotTh>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {subjects.map((s, idx) => {
            const pct = annualPctOf(s)
            const dec = s.decision || decision(pct)
            return (
            <tr key={s.assignment_id} style={{ backgroundColor: idx % 2 === 0 ? 'white' : '#fafafa' }}>
              <td style={{ border: '1px solid black', padding: '2px 3px', textAlign: 'center', fontFamily: 'monospace', fontSize: '7px' }}>
                {s.subject_code || '—'}
              </td>
              <td style={{ border: '1px solid black', padding: '2px 4px', fontWeight: '600', fontSize: '8px' }}>
                {s.subject_name}
              </td>
              <td style={{ border: '1px solid black', padding: '2px', textAlign: 'center' }}>
                {s.subject_max}
              </td>
              {terms.map(t => (
                <TermCells key={t.number} td={s.terms[t.number]} />
              ))}
              {/* Annual — only show when all 3 terms done */}
              {show_annual && (
                <>
                  <td style={{ border: '1px solid black', padding: '2px 1px', textAlign: 'center', fontWeight: '600' }}>
                    {s.annual_avg != null ? fmt(s.annual_avg) : ''}
                  </td>
                  <td style={{ border: '1px solid black', padding: '2px 1px', textAlign: 'center' }}>
                    {pct != null ? `${pct.toFixed(0)}%` : ''}
                  </td>
                  <td style={{ border: '1px solid black', padding: '2px 1px', textAlign: 'center' }}></td>
                  <td style={{
                    border: '1px solid black', padding: '2px 1px', textAlign: 'center', fontWeight: 'bold',
                    color: dec === 'C' ? '#1a7a3c' : dec === 'NYC' ? '#c0392b' : 'black',
                  }}>
                    {dec}
                  </td>
                </>
              )}
            </tr>
            )
          })}

          {/* TOTAL WEIGHTS — sum of per-subject /100 scores + class max */}
          <SummaryRow label="Total Weights of assessed modules:" terms={terms} showAnnual={show_annual}
            getTermVal={t => term_totals[t.number]?.total_points != null
              ? `${term_totals[t.number].total_points} / ${term_totals[t.number].class_max}`
              : '—'}
            annualVal={annual_total_points > 0
              ? `${annual_total_points} / ${annual_class_max}`
              : '—'} bold />

          {/* TOTAL */}
          <SummaryRow label="TOTAL:" terms={terms} showAnnual={show_annual}
            getTermVal={t => term_totals[t.number]?.total_points != null
              ? `${term_totals[t.number].total_points}/${term_totals[t.number].class_max}` : '—'}
            annualVal={`${annual_total_points}/${annual_class_max}`} bold />

          {/* PERCENTAGE */}
          <SummaryRow label="PERCENTAGE:" terms={terms} showAnnual={show_annual}
            getTermVal={t => term_totals[t.number]?.percentage != null
              ? `${term_totals[t.number].percentage.toFixed(2)}%` : '—'}
            annualVal={annual_percentage != null ? `${annual_percentage.toFixed(2)}%` : '—'}
            bold highlight />

          {/* POSITION */}
          <SummaryRow label="POSITION:" terms={terms} showAnnual={show_annual}
            getTermVal={t => term_totals[t.number]?.position != null
              ? `${ordinal(term_totals[t.number].position)}/${total_students}` : '—'}
            annualVal={position != null ? `${ordinal(position)}/${total_students}` : '—'}
            bold highlight />
        </tbody>
      </table>

      {/* ── CLASS TEACHER + DELIBERATION ── */}
      <div style={{ marginTop: '8px', borderTop: '1px solid black', paddingTop: '4px', fontSize: '9px' }}>
        <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>
          {cls.class_teacher || 'Class Trainer'}'s Comments &amp; signature:
          <span style={{ fontWeight: 'normal', marginLeft: '8px' }}>_______________________________________</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginTop: '8px' }}>
          <div>
            <div style={{ fontWeight: '600', marginBottom: '4px' }}>Deliberation:</div>
            {['Promoted at 1st sitting', 'Promoted after re-assessment', 'Re-assessment required', 'Advised to repeat', 'Promoted elsewhere'].map(d => (
              <div key={d} style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '3px' }}>
                <span style={{ border: '1px solid black', display: 'inline-block', width: '10px', height: '10px', flexShrink: 0 }} />
                <span>{d}</span>
              </div>
            ))}
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ marginBottom: '20px' }}>Date: _______________</div>
            <div style={{ fontWeight: 'bold' }}>MUHANGA TECHNICAL CENTER</div>
            <div>School Manager</div>
            <div style={{ marginTop: '8px' }}>Signature: _______________</div>
          </div>
        </div>
      </div>

      {/* ── LEGEND ── */}
      <div style={{ marginTop: '8px', borderTop: '1px solid black', paddingTop: '4px', fontSize: '7.5px' }}>
        <p style={{ margin: '1px 0' }}><strong>Module Weight</strong> = Module's learning hours × Credit × 10</p>
        <p style={{ margin: '1px 0' }}><strong>Average Marks</strong> = mean of the entered assessment marks for the module (e.g. (44 + 44) / 2 = 44)</p>
        <p style={{ margin: '1px 0' }}><strong>Passing Line:</strong> 50% for mathematics, sciences and complementary modules; 70% for core modules (specific and general modules)</p>
        <p style={{ margin: '1px 0' }}><strong>Module Annual Average:</strong> (Average of Formative A + Average of Integrated A + Average of Comprehensive A) / number of assessed terms</p>
        <p style={{ margin: '2px 0' }}>
          <strong>N/A</strong> = Not Applicable &nbsp;&nbsp;
          <strong>C</strong> = Competent &nbsp;&nbsp;
          <strong>NYC</strong> = Not Yet Competent &nbsp;&nbsp;
          <strong>P</strong> = In progress
        </p>
      </div>
    </div>
  )
}

// ── Rotated term column headers ────────────────────────────────
function TermHeaders() {
  const labels = ['Formative\nAssessment', 'Integrated\nAssessment', 'Comprehensive\nAssessment', 'Average\nMarks']
  return (
    <>
      {labels.map(l => (
        <th key={l} style={{
          border: '1px solid black', textAlign: 'center', width: '20px', padding: '2px', verticalAlign: 'bottom',
        }}>
          <div style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)', height: '55px', fontSize: '7px', lineHeight: '1.2', whiteSpace: 'pre-line' }}>
            {l}
          </div>
        </th>
      ))}
    </>
  )
}

// ── Summary row (Totals, %, Position) — hides Annual when show_annual=false ──
function SummaryRow({ label, terms, getTermVal, annualVal, bold, highlight, showAnnual }) {
  const bg = highlight ? '#e8e8e8' : '#f0f0f0'
  const fw = bold ? 'bold' : 'normal'
  return (
    <tr style={{ backgroundColor: bg, fontWeight: fw }}>
      <td colSpan={3} style={{ border: '1px solid black', padding: '2px 6px', textAlign: 'right', fontSize: '8px' }}>
        {label}
      </td>
      {terms.map(t => (
        <td key={t.number} colSpan={4} style={{ border: '1px solid black', padding: '2px 4px', textAlign: 'center', fontSize: '8px' }}>
          {getTermVal(t)}
        </td>
      ))}
      {showAnnual && (
        <td colSpan={4} style={{ border: '1px solid black', padding: '2px 4px', textAlign: 'center', fontSize: highlight ? '10px' : '8px', fontWeight: 'bold' }}>
          {annualVal}
        </td>
      )}
    </tr>
  )
}

// ── Class selector → student selector ─────────────────────────
function ReportSelector({ onSelect }) {
  const [selectedClass, setSelectedClass] = useState(null)
  const [selectedTerm,  setSelectedTerm]  = useState(1)

  const { data: classesData, isLoading: loadingClasses } = useQuery({
    queryKey: ['classes-report'], queryFn: getClasses,
  })
  const classes = classesData?.data?.results || classesData?.data || []

  // Fetch terms to know which ones are open/closed
  const { data: termsData } = useQuery({
    queryKey: ['terms-selector'],
    queryFn:  () => api.get('/academic/terms/'),
  })
  const allTerms = termsData?.data?.results || termsData?.data || []
  // Find the highest term number that is open or has been open (closed = done)
  const getTermStatus = (num) => {
    const t = allTerms.find(x => x.number === num)
    if (!t) return 'locked'      // term doesn't exist yet
    if (t.status === 'open')  return 'open'
    if (t.status === 'closed') return 'closed'   // done — can view
    return 'locked'
  }

  const { data: enrolData, isLoading: loadingStudents } = useQuery({
    queryKey: ['enrol-report', selectedClass?.id],
    queryFn:  () => getEnrolments(selectedClass.id),
    enabled:  !!selectedClass,
  })
  const enrolments = enrolData?.data?.results || enrolData?.data || []

  const termLabels = { 1: '1st Term', 2: '2nd Term', 3: '3rd Term' }
  const termDesc   = {
    1: 'Shows 1st Term marks. 2nd & 3rd Term columns blank.',
    2: 'Shows 1st & 2nd Term marks. Annual still blank.',
    3: 'Shows all 3 terms + Annual average, % and position.',
  }

  if (!selectedClass) {
    return (
      <div className="space-y-5 max-w-4xl">
        <div className="page-header">
          <div>
            <h1 className="page-title">Report Cards</h1>
            <p className="page-subtitle">Generate and print official Learner Assessment Reports</p>
          </div>
        </div>

        {/* Term selector */}
        <div className="card p-4">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Select Term to Print</div>
          <div className="flex gap-3 flex-wrap">
            {[1, 2, 3].map(n => {
              const st = getTermStatus(n)
              const locked = st === 'locked'
              return (
                <button key={n} onClick={() => !locked && setSelectedTerm(n)}
                  disabled={locked}
                  className={clsx(
                    'flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border-2 transition-all',
                    locked
                      ? 'opacity-40 cursor-not-allowed bg-slate-50 border-slate-200 text-slate-400'
                      : selectedTerm === n
                        ? 'bg-navy text-white border-navy shadow'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-navy hover:text-navy',
                  )}>
                  {locked && <span className="text-xs">🔒</span>}
                  {!locked && st === 'closed' && <span className="text-xs text-teal-500">✓</span>}
                  {!locked && st === 'open'   && <span className="w-2 h-2 rounded-full bg-green-400 inline-block"></span>}
                  {termLabels[n]}
                </button>
              )
            })}
          </div>
          <p className="text-xs text-slate-400 mt-2 italic">{termDesc[selectedTerm]}</p>
          <p className="text-xs text-slate-300 mt-1">
            🔒 = term not yet started &nbsp; ● = currently open &nbsp; ✓ = completed
          </p>
        </div>

        <div className="alert-info flex gap-2">
          <AlertCircle size={15} className="text-blue-500 flex-shrink-0 mt-0.5" />
          <span className="text-sm">
            Select a class and student to view their report card.
            The report shows all 3 terms — filled for terms with marks, blank for future terms.
          </span>
        </div>
        {loadingClasses ? (
          <div className="animate-pulse space-y-3">{[1,2,3].map(i => <div key={i} className="h-16 bg-slate-100 rounded" />)}</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {classes.map(cls => (
              <button key={cls.id} onClick={() => setSelectedClass(cls)}
                className="card hover:shadow-card-hover transition-all text-left group">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-navy flex items-center justify-center group-hover:bg-teal-500 transition-colors">
                    <Users size={18} className="text-white" />
                  </div>
                  <div className="flex-1">
                    <div className="font-bold text-navy text-lg">{cls.label}</div>
                    <div className="text-xs text-slate-400">{cls.year_label} · {cls.student_count ?? 0} students</div>
                  </div>
                  <ChevronRight size={16} className="text-slate-300 group-hover:text-teal-500" />
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="page-header">
        <div className="flex items-center gap-3">
          <button onClick={() => setSelectedClass(null)} className="btn-secondary flex items-center gap-1.5">
            <ArrowLeft size={14} /> All Classes
          </button>
          <div>
            <h1 className="page-title">Report Cards — {selectedClass.label}</h1>
            <p className="page-subtitle">{termLabels[selectedTerm]} · {enrolments.length} students</p>
          </div>
        </div>
        {/* Term toggle */}
        <div className="flex border border-slate-200 rounded-lg overflow-hidden text-sm font-semibold">
          {[1,2,3].map(n => {
            const st = getTermStatus(n)
            const locked = st === 'locked'
            return (
              <button key={n} onClick={() => !locked && setSelectedTerm(n)} disabled={locked}
                className={clsx('px-3 py-1.5 transition-colors',
                  locked ? 'opacity-40 cursor-not-allowed bg-slate-50 text-slate-400' :
                  selectedTerm === n ? 'bg-navy text-white' : 'bg-white text-slate-500 hover:bg-slate-50')}>
                {locked ? '🔒' : ''}{n === 1 ? '1st' : n === 2 ? '2nd' : '3rd'}
              </button>
            )
          })}
        </div>
      </div>

      {loadingStudents ? (
        <div className="animate-pulse space-y-3">{[1,2,3,4].map(i => <div key={i} className="h-12 bg-slate-100 rounded" />)}</div>
      ) : (
        <div className="card p-0 overflow-hidden">
          <table className="data-table">
            <thead>
              <tr><th>#</th><th>Student No.</th><th>Full Name</th><th></th></tr>
            </thead>
            <tbody>
              {enrolments.map((e, idx) => (
                <tr key={e.id}>
                  <td className="text-slate-400 text-xs">{idx + 1}</td>
                  <td className="font-mono text-xs text-slate-500">{e.student_no}</td>
                  <td>
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 text-xs font-bold">
                        {e.student_name?.[0]?.toUpperCase()}
                      </div>
                      <span className="font-semibold text-navy">{e.student_name}</span>
                    </div>
                  </td>
                  <td>
                    <button
                      onClick={() => onSelect(e.student, selectedClass.id, e.student_name)}
                      className="btn-primary btn-sm flex items-center gap-1.5">
                      <Printer size={12} /> View Report
                    </button>
                  </td>
                </tr>
              ))}
              {enrolments.length === 0 && (
                <tr><td colSpan={4} className="text-center py-10 text-slate-400">No students in this class.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// ── Main page ──────────────────────────────────────────────────
export default function ReportCard() {
  const [params, setParams] = useState(null)   // { studentId, classId, studentName }

  const { data, isLoading, error } = useQuery({
    queryKey: ['report-card', params?.studentId, params?.classId],
    queryFn:  () => getReport(params.studentId, params.classId),
    enabled:  !!params,
  })
  const reportData = data?.data

  if (!params) {
    return <ReportSelector onSelect={(sid, cid, name) => setParams({ studentId: sid, classId: cid, studentName: name })} />
  }

  return (
    <div className="space-y-4 max-w-5xl">
      {/* Controls — hidden on print */}
      <div className="print:hidden page-header">
        <div className="flex items-center gap-3">
          <button onClick={() => setParams(null)} className="btn-secondary flex items-center gap-1.5">
            <ArrowLeft size={14} /> Back
          </button>
          <div>
            <h1 className="page-title">Report Card — {params.studentName}</h1>
            <p className="page-subtitle">Learner Assessment Report — All Terms</p>
          </div>
        </div>
        <button onClick={() => { window.scrollTo(0,0); setTimeout(() => window.print(), 100) }} className="btn-primary flex items-center gap-2">
          <Printer size={15} /> Print / Save PDF
        </button>
      </div>

      {isLoading ? (
        <div className="animate-pulse space-y-3 print:hidden">
          {[1,2,3,4,5].map(i => <div key={i} className="h-12 bg-slate-100 rounded" />)}
        </div>
      ) : error ? (
        <div className="alert-danger print:hidden">Failed to load report card.</div>
      ) : reportData ? (
        <>
          <div className="alert-info flex gap-2 print:hidden">
            <AlertCircle size={15} className="text-blue-500 flex-shrink-0 mt-0.5" />
            <span className="text-sm">
              Click <strong>Print / Save PDF</strong>. Set paper to <strong>A4 portrait</strong>,
              margins to <strong>None</strong>, enable <strong>Background graphics</strong>.
            </span>
          </div>
          <div className="border border-slate-200 rounded-xl overflow-auto print:border-0 print:rounded-none print:overflow-visible">
            <ReportCardPrint data={reportData} />
          </div>
        </>
      ) : null}
    </div>
  )
}
