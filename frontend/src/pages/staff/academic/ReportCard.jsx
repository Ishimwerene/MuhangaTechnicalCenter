/**
 * ReportCard — Learner's Assessment Report
 * Matches the official MTC report card format.
 * Shows Formative (CAT), Integrated (N/A), Comprehensive (Exam) per term.
 * Printable as PDF via browser print.
 */
import { useState, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import {
  Printer, Download, ArrowLeft, AlertCircle, Users, ChevronRight,
} from 'lucide-react'
import api from '@/api/client'
import clsx from 'clsx'
import logoUrl from '@/assets/mtc-shield-logo.png'

// ── API ────────────────────────────────────────────────────────
const getReport    = (sid, cid) => api.get('/academic/report-card/student/', { params: { student_id: sid, class_id: cid } })
const getClasses   = ()         => api.get('/academic/classes/')
const getEnrolments= (cid)      => api.get('/academic/enrolments/', { params: { class_id: cid, status: 'active' } })

// ── Helpers ────────────────────────────────────────────────────
function fmt(val) {
  if (val == null) return 'N/A'
  return typeof val === 'number' ? (Number.isInteger(val) ? val : val.toFixed(1)) : val
}
function fmtPct(val) {
  if (val == null) return '—'
  return `${val.toFixed(2)}%`
}
function decision(pct) {
  if (pct == null) return ''
  return pct >= 50 ? 'C' : 'NYC'
}

// ── The printable report card ──────────────────────────────────
function ReportCardPrint({ data }) {
  const { student, class: cls, terms, subjects, term_totals, annual_percentage, annual_total_points, annual_class_max } = data

  // Which terms have any marks?
  const activeTerm = terms.filter(t =>
    subjects.some(s => s.terms[t.number] != null)
  )

  return (
    <div className="report-card-wrapper bg-white text-black font-sans text-xs" style={{ width: '210mm', minHeight: '297mm', padding: '8mm', boxSizing: 'border-box' }}>

      {/* ── Header ── */}
      <div className="flex items-start justify-between mb-2 border-b-2 border-black pb-2">
        {/* Left: school address */}
        <div style={{ fontSize: '9px', lineHeight: '1.5' }}>
          <div className="font-bold">REPUBLIC OF RWANDA</div>
          <div>MINISTRY OF EDUCATION</div>
          <div>DISTRICT: MUHANGA</div>
          <div className="font-bold">MUHANGA TECHNICAL CENTER</div>
          <div>Email: muhatech28@yahoo.com</div>
          <div>Tel: 078-499-0502</div>
        </div>

        {/* Center: logo */}
        <div className="flex flex-col items-center">
          <img src={logoUrl} alt="MTC Logo" style={{ width: '70px', height: '70px', objectFit: 'contain' }} />
          <div className="font-bold text-center mt-1" style={{ fontSize: '9px' }}>
            MTC<br />MUHANGA<br />TECHNICAL<br />CENTER
          </div>
        </div>

        {/* Right: student info */}
        <div style={{ fontSize: '9px', lineHeight: '1.8' }}>
          <div><strong>ACADEMIC YEAR:</strong> {cls.year_label}</div>
          <div><strong>CLASS:</strong> {cls.level_code} {cls.programme_code}</div>
          <div><strong>LEARNER NAME:</strong> {student.full_name}</div>
          <div><strong>LEARNER CODE:</strong> {student.student_number}</div>
        </div>
      </div>

      {/* ── Title ── */}
      <div className="text-center font-bold border border-black py-1 mb-2" style={{ fontSize: '13px', letterSpacing: '1px' }}>
        LEARNER'S ASSESSMENT REPORT
      </div>

      {/* ── Sector / Trade ── */}
      <table className="w-full border-collapse mb-2" style={{ fontSize: '9px' }}>
        <tbody>
          <tr>
            <td className="border border-black px-2 py-0.5 font-bold w-20">Sector</td>
            <td className="border border-black px-2 py-0.5 w-40">ICT AND MULTIMEDIA</td>
            <td className="border border-black px-2 py-0.5 font-bold w-28">Qualification Title</td>
            <td className="border border-black px-2 py-0.5">TVET CERTIFICATE IN {cls.programme_name?.toUpperCase()}</td>
          </tr>
          <tr>
            <td className="border border-black px-2 py-0.5 font-bold">Trade</td>
            <td className="border border-black px-2 py-0.5">{cls.programme_name?.toUpperCase()}</td>
            <td className="border border-black px-2 py-0.5 font-bold">RQF Level</td>
            <td className="border border-black px-2 py-0.5">{cls.level_code}</td>
          </tr>
        </tbody>
      </table>

      {/* ── Main marks table ── */}
      <table className="w-full border-collapse" style={{ fontSize: '8px' }}>
        <thead>
          <tr>
            <th rowSpan={2} className="border border-black px-1 py-0.5 text-center w-14">Module<br />Code</th>
            <th rowSpan={2} className="border border-black px-1 py-0.5 text-center">Module title</th>
            <th rowSpan={2} className="border border-black px-1 py-0.5 text-center w-8">Max</th>
            {/* Term headers */}
            {terms.map(t => (
              <th key={t.number} colSpan={4} className="border border-black px-1 py-0.5 text-center bg-gray-100">
                {t.label.toUpperCase()}
              </th>
            ))}
            {/* Annual */}
            <th colSpan={4} className="border border-black px-1 py-0.5 text-center bg-gray-200">ANNUAL</th>
          </tr>
          <tr>
            {terms.map(t => (
              <>
                <th key={`${t.number}-f`}  className="border border-black px-0.5 py-0.5 text-center w-7" style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)', height: '50px' }}>Formative<br />Assessment</th>
                <th key={`${t.number}-i`}  className="border border-black px-0.5 py-0.5 text-center w-7" style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)', height: '50px' }}>Integrated<br />Assessment</th>
                <th key={`${t.number}-c`}  className="border border-black px-0.5 py-0.5 text-center w-7" style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)', height: '50px' }}>Comprehensive<br />Assessment</th>
                <th key={`${t.number}-av`} className="border border-black px-0.5 py-0.5 text-center w-7" style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)', height: '50px' }}>Average<br />Marks</th>
              </>
            ))}
            <th className="border border-black px-0.5 py-0.5 text-center w-7" style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)', height: '50px' }}>Annual<br />Average</th>
            <th className="border border-black px-0.5 py-0.5 text-center w-7" style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)', height: '50px' }}>Annual<br />%</th>
            <th className="border border-black px-0.5 py-0.5 text-center w-7" style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)', height: '50px' }}>Re-<br />Assess</th>
            <th className="border border-black px-0.5 py-0.5 text-center w-7" style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)', height: '50px' }}>Decision</th>
          </tr>
        </thead>
        <tbody>
          {subjects.map((s, idx) => {
            const annualPct = s.annual_avg
            return (
              <tr key={s.assignment_id} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                <td className="border border-black px-1 py-0.5 font-mono text-center">{s.subject_code || '—'}</td>
                <td className="border border-black px-1 py-0.5 font-semibold">{s.subject_name}</td>
                <td className="border border-black px-1 py-0.5 text-center">{s.subject_max}</td>
                {terms.map(t => {
                  const td = s.terms[t.number]
                  return (
                    <>
                      <td key={`${t.number}-f`}  className="border border-black px-0.5 py-0.5 text-center">{td ? fmt(td.formative)     : ''}</td>
                      <td key={`${t.number}-i`}  className="border border-black px-0.5 py-0.5 text-center text-gray-400">{td ? (td.integrated != null ? fmt(td.integrated) : 'N/A') : ''}</td>
                      <td key={`${t.number}-c`}  className="border border-black px-0.5 py-0.5 text-center">{td ? fmt(td.comprehensive) : ''}</td>
                      <td key={`${t.number}-av`} className="border border-black px-0.5 py-0.5 text-center font-semibold">{td ? fmt(td.average)        : ''}</td>
                    </>
                  )
                })}
                <td className="border border-black px-0.5 py-0.5 text-center font-semibold">{fmt(s.annual_avg)}</td>
                <td className="border border-black px-0.5 py-0.5 text-center">{s.annual_avg != null ? s.annual_avg.toFixed(0) : '—'}</td>
                <td className="border border-black px-0.5 py-0.5 text-center"></td>
                <td className={clsx('border border-black px-0.5 py-0.5 text-center font-bold',
                  decision(annualPct) === 'C' ? 'text-green-700' : decision(annualPct) === 'NYC' ? 'text-red-600' : '')}>
                  {decision(annualPct)}
                </td>
              </tr>
            )
          })}

          {/* Total weights row */}
          <tr className="bg-gray-100 font-semibold">
            <td colSpan={3} className="border border-black px-1 py-0.5 text-right text-xs">Total Weights of assessed modules:</td>
            {terms.map(t => (
              <>
                <td key={`${t.number}-tw`} colSpan={4} className="border border-black px-1 py-0.5 text-center">
                  {term_totals[t.number]?.total_points ?? '—'}
                </td>
              </>
            ))}
            <td colSpan={4} className="border border-black px-1 py-0.5 text-center">{annual_total_points}</td>
          </tr>

          {/* Percentage row */}
          <tr className="bg-gray-100 font-semibold">
            <td colSpan={3} className="border border-black px-1 py-0.5 text-right text-xs">PERCENTAGE:</td>
            {terms.map(t => (
              <td key={`${t.number}-pct`} colSpan={4} className="border border-black px-1 py-0.5 text-center">
                {term_totals[t.number]?.percentage != null ? `${term_totals[t.number].percentage.toFixed(2)}%` : '—'}
              </td>
            ))}
            <td colSpan={4} className="border border-black px-1 py-0.5 text-center font-bold">
              {annual_percentage != null ? `${annual_percentage.toFixed(2)}%` : '—'}
            </td>
          </tr>
        </tbody>
      </table>

      {/* ── Class teacher + Deliberation ── */}
      <div className="mt-3 border-t border-black pt-2" style={{ fontSize: '9px' }}>
        <div className="font-bold mb-2">
          {cls.class_teacher} (Class Trainer)'s Comments &amp; signature: ____________________
        </div>
        <div className="grid grid-cols-2 gap-4 mt-2">
          <div>
            <div className="font-semibold mb-1">Deliberation:</div>
            {['Promoted at 1st sitting', 'Promoted after re-assessment', 'Re-assessment required', 'Advised to repeat', 'Promoted elsewhere'].map(d => (
              <div key={d} className="flex items-center gap-2 mb-0.5">
                <span className="border border-black inline-block w-3 h-3 flex-shrink-0" />
                <span>{d}</span>
              </div>
            ))}
          </div>
          <div className="text-right">
            <div className="mb-4">Date: _______________</div>
            <div className="font-bold">RUKUNDO Wilson</div>
            <div>School Manager</div>
            <div className="mt-2">Signature: _______________</div>
          </div>
        </div>
      </div>

      {/* ── Footer legend ── */}
      <div className="mt-2 border-t border-black pt-1" style={{ fontSize: '8px' }}>
        <p><strong>Module Weight</strong> = Module's learning hours × Credit × 10</p>
        <p><strong>Passing Line:</strong> 50% for mathematics, sciences and complementary modules; 70% for core modules</p>
        <p><strong>Module Annual Average:</strong> (Average of Formative A + Average of Integrated A + Average of Comprehensive A) / number of assessed terms</p>
        <p><strong>N/A</strong> = Not Applicable &nbsp; <strong>C</strong> = Competent &nbsp; <strong>NYC</strong> = Not Yet Competent &nbsp; <strong>P</strong> = In progress</p>
      </div>
    </div>
  )
}

// ── Selector: pick class then student ─────────────────────────
function ReportSelector({ onSelect }) {
  const [selectedClass, setSelectedClass] = useState(null)

  const { data: classesData, isLoading: loadingClasses } = useQuery({
    queryKey: ['classes-report'],
    queryFn:  getClasses,
  })
  const classes = classesData?.data?.results || classesData?.data || []

  const { data: enrolData, isLoading: loadingStudents } = useQuery({
    queryKey: ['enrol-report', selectedClass?.id],
    queryFn:  () => getEnrolments(selectedClass.id),
    enabled:  !!selectedClass,
  })
  const enrolments = enrolData?.data?.results || enrolData?.data || []

  return (
    <div className="space-y-5 max-w-3xl">
      <div className="page-header">
        <div>
          <h1 className="page-title">Report Cards</h1>
          <p className="page-subtitle">Generate and print Learner Assessment Reports</p>
        </div>
      </div>

      <div className="alert-info flex gap-2">
        <AlertCircle size={15} className="text-blue-500 flex-shrink-0 mt-0.5" />
        <span className="text-sm">
          Select a class, then a student to view and print their assessment report.
        </span>
      </div>

      {/* Class selection */}
      {!selectedClass ? (
        loadingClasses ? (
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
                  <div>
                    <div className="font-bold text-navy text-lg">{cls.label}</div>
                    <div className="text-xs text-slate-400">{cls.year_label} · {cls.student_count ?? 0} students</div>
                  </div>
                  <ChevronRight size={16} className="text-slate-300 group-hover:text-teal-500 ml-auto" />
                </div>
              </button>
            ))}
          </div>
        )
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <button onClick={() => setSelectedClass(null)} className="btn-secondary flex items-center gap-1.5">
              <ArrowLeft size={14} /> All Classes
            </button>
            <span className="font-bold text-navy text-lg">Class {selectedClass.label}</span>
          </div>

          {loadingStudents ? (
            <div className="animate-pulse space-y-3">{[1,2,3,4].map(i => <div key={i} className="h-12 bg-slate-100 rounded" />)}</div>
          ) : (
            <div className="card p-0 overflow-hidden">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>#</th><th>Student No.</th><th>Full Name</th><th></th>
                  </tr>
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

  const handlePrint = () => {
    window.print()
  }

  if (!params) {
    return <ReportSelector onSelect={(sid, cid, name) => setParams({ studentId: sid, classId: cid, studentName: name })} />
  }

  return (
    <div className="space-y-4 max-w-5xl">
      {/* Controls — hidden when printing */}
      <div className="print:hidden page-header">
        <div className="flex items-center gap-3">
          <button onClick={() => setParams(null)} className="btn-secondary flex items-center gap-1.5">
            <ArrowLeft size={14} /> Back
          </button>
          <div>
            <h1 className="page-title">Report Card — {params.studentName}</h1>
            <p className="page-subtitle">Learner Assessment Report</p>
          </div>
        </div>
        <button onClick={handlePrint} className="btn-primary flex items-center gap-2">
          <Printer size={15} /> Print / Save PDF
        </button>
      </div>

      {isLoading ? (
        <div className="animate-pulse space-y-3 print:hidden">
          {[1,2,3,4,5].map(i => <div key={i} className="h-12 bg-slate-100 rounded" />)}
        </div>
      ) : error ? (
        <div className="alert-danger print:hidden">Failed to load report card data.</div>
      ) : reportData ? (
        <>
          {/* Print hint */}
          <div className="alert-info flex gap-2 print:hidden">
            <AlertCircle size={15} className="text-blue-500 flex-shrink-0 mt-0.5" />
            <span className="text-sm">
              Click <strong>Print / Save PDF</strong> to open the browser print dialog.
              Set paper to <strong>A4</strong>, enable <strong>Background graphics</strong>, set margins to <strong>Minimum</strong>.
            </span>
          </div>

          {/* The actual printable report */}
          <div className="border border-slate-200 rounded-xl overflow-hidden shadow-lg print:border-0 print:shadow-none print:rounded-none">
            <ReportCardPrint data={reportData} />
          </div>
        </>
      ) : null}
    </div>
  )
}
