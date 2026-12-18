/**
 * PublicReportCard — accessed by parent via SMS link
 * No login required. URL: /report/:token
 */
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Printer, AlertCircle, Download } from 'lucide-react'
import api from '@/api/client'
import logoUrl from '@/assets/mtc-shield-logo.png'

const getPublicReport = (token) =>
  api.get(`/academic/report-by-token/${token}/`)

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
  if (!n) return '-'
  const s = ['th','st','nd','rd'], v = n % 100
  return n + (s[(v-20)%10] || s[v] || s[0])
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

function TermHeaders() {
  const labels = ['Formative\nAssessment','Integrated\nAssessment','Comprehensive\nAssessment','Average\nMarks']
  return (
    <>
      {labels.map(l => (
        <th key={l} style={{ border:'1px solid black', textAlign:'center', width:'20px', padding:'2px', verticalAlign:'bottom' }}>
          <div style={{ writingMode:'vertical-rl', transform:'rotate(180deg)', height:'55px', fontSize:'7px', lineHeight:'1.2', whiteSpace:'pre-line' }}>
            {l}
          </div>
        </th>
      ))}
    </>
  )
}

function RotTh({ children }) {
  return (
    <th style={{ border:'1px solid black', textAlign:'center', width:'20px', padding:'2px', verticalAlign:'bottom' }}>
      <div style={{ writingMode:'vertical-rl', transform:'rotate(180deg)', height:'55px', fontSize:'7px', lineHeight:'1.2' }}>
        {children}
      </div>
    </th>
  )
}

function TermCells({ td }) {
  const st = { padding:'2px 1px', fontSize:'8px', border:'1px solid black', textAlign:'center' }
  if (!td) return <><td style={st}></td><td style={{...st,color:'#aaa'}}></td><td style={st}></td><td style={st}></td></>
  return (
    <>
      <td style={st}>{td.formative != null ? fmt(td.formative) : ''}</td>
      <td style={{...st,color:'#888'}}>{td.integrated != null ? fmt(td.integrated) : 'N/A'}</td>
      <td style={st}>{td.comprehensive != null ? fmt(td.comprehensive) : ''}</td>
      <td style={{...st,fontWeight:'600'}}>{rawAverage(td) != null ? fmt(rawAverage(td)) : ''}</td>
    </>
  )
}

function SummaryRow({ label, terms, getTermVal, annualVal, bold, highlight }) {
  const bg = highlight ? '#e8e8e8' : '#f0f0f0'
  return (
    <tr style={{ backgroundColor: bg, fontWeight: bold ? 'bold' : 'normal' }}>
      <td colSpan={3} style={{ border:'1px solid black', padding:'2px 6px', textAlign:'right', fontSize:'8px' }}>
        {label}
      </td>
      {terms.map(t => (
        <td key={t.number} colSpan={4} style={{ border:'1px solid black', padding:'2px 4px', textAlign:'center', fontSize:'8px' }}>
          {getTermVal(t)}
        </td>
      ))}
      <td colSpan={4} style={{ border:'1px solid black', padding:'2px 4px', textAlign:'center', fontSize: highlight ? '10px' : '8px', fontWeight:'bold' }}>
        {annualVal}
      </td>
    </tr>
  )
}

export default function PublicReportCard() {
  const { token } = useParams()

  const { data, isLoading, error } = useQuery({
    queryKey: ['public-report', token],
    queryFn:  () => getPublicReport(token),
    retry: false,
  })

  if (isLoading) return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="text-center">
        <div className="w-12 h-12 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-slate-500">Loading report card...</p>
      </div>
    </div>
  )

  if (error || !data?.data) return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="text-center max-w-sm">
        <AlertCircle size={48} className="mx-auto text-red-400 mb-4" />
        <h1 className="text-xl font-bold text-slate-700 mb-2">Report Not Found</h1>
        <p className="text-slate-500">This link may be invalid. Please contact the school.</p>
      </div>
    </div>
  )

  const d = data.data
  const { student, class: cls, terms, subjects, term_totals, annual_percentage, annual_total_points, annual_class_max, total_students } = d

  return (
    <div className="min-h-screen bg-slate-100 py-6 px-2">
      {/* Print controls — hidden on print */}
      <div className="print:hidden max-w-5xl mx-auto mb-4 flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-navy">Learner Assessment Report</h1>
          <p className="text-sm text-slate-500">{student.full_name} — {cls.label} — {cls.year_label}</p>
        </div>
        <button onClick={() => { window.scrollTo(0,0); setTimeout(() => window.print(), 100) }}
          className="flex items-center gap-2 bg-navy text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-teal-600 transition-colors">
          <Printer size={15} /> Print / Download PDF
        </button>
      </div>

      {/* The printable card */}
      <div className="bg-white shadow-lg rounded-xl overflow-auto mx-auto print:shadow-none print:rounded-none"
        style={{ maxWidth: '900px' }}>
        <div id="report-print" style={{
          width: '210mm', minHeight: '297mm', padding: '8mm',
          boxSizing: 'border-box', backgroundColor: 'white', color: 'black', fontFamily: 'Arial, sans-serif',
          margin: '0 auto',
        }}>

          {/* HEADER */}
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', borderBottom:'2px solid black', paddingBottom:'6px', marginBottom:'6px' }}>
            <div style={{ fontSize:'9px', lineHeight:'1.6' }}>
              <div style={{ fontWeight:'bold' }}>REPUBLIC OF RWANDA</div>
              <div>MINISTRY OF EDUCATION</div>
              <div>DISTRICT: MUHANGA</div>
              <div style={{ fontWeight:'bold' }}>MUHANGA TECHNICAL CENTER</div>
              <div>Email: muhatech28@yahoo.com</div>
              <div>Tel: 078-499-0502</div>
            </div>
            <div style={{ display:'flex', flexDirection:'column', alignItems:'center' }}>
              <img src={logoUrl} alt="MTC" style={{ width:'70px', height:'70px', objectFit:'contain' }} />
              <div style={{ fontWeight:'bold', textAlign:'center', fontSize:'8px', marginTop:'4px' }}>
                MTC<br />MUHANGA<br />TECHNICAL CENTER
              </div>
            </div>
            <div style={{ fontSize:'9px', lineHeight:'1.8', textAlign:'right' }}>
              <div><strong>ACADEMIC YEAR:</strong> {cls.year_label}</div>
              <div><strong>CLASS:</strong> Level {cls.level_code} {cls.programme_code}</div>
              <div><strong>LEARNER NAME:</strong> {student.full_name}</div>
              <div><strong>LEARNER CODE:</strong> {student.student_number}</div>
              {student.gender && <div><strong>GENDER:</strong> {student.gender}</div>}
            </div>
          </div>

          {/* TITLE */}
          <div style={{ textAlign:'center', fontWeight:'bold', border:'1px solid black', padding:'4px', marginBottom:'6px', fontSize:'13px', letterSpacing:'1px' }}>
            LEARNER'S ASSESSMENT REPORT
          </div>

          {/* SECTOR */}
          <table style={{ width:'100%', borderCollapse:'collapse', marginBottom:'6px', fontSize:'9px' }}>
            <tbody>
              <tr>
                <td style={{ border:'1px solid black', padding:'2px 6px', fontWeight:'bold', width:'80px' }}>Sector</td>
                <td style={{ border:'1px solid black', padding:'2px 6px' }}>{cls.programme_name?.toUpperCase()}</td>
                <td style={{ border:'1px solid black', padding:'2px 6px', fontWeight:'bold', width:'110px' }}>Qualification Title</td>
                <td style={{ border:'1px solid black', padding:'2px 6px' }}>TVET CERTIFICATE IN {cls.programme_name?.toUpperCase()}</td>
              </tr>
              <tr>
                <td style={{ border:'1px solid black', padding:'2px 6px', fontWeight:'bold' }}>Trade</td>
                <td style={{ border:'1px solid black', padding:'2px 6px' }}>{cls.programme_name?.toUpperCase()}</td>
                <td style={{ border:'1px solid black', padding:'2px 6px', fontWeight:'bold' }}>RQF Level</td>
                <td style={{ border:'1px solid black', padding:'2px 6px' }}>Level {cls.level_code}</td>
              </tr>
            </tbody>
          </table>

          {/* MARKS TABLE */}
          <table style={{ width:'100%', borderCollapse:'collapse', fontSize:'8px' }}>
            <thead>
              <tr>
                <th rowSpan={2} style={{ border:'1px solid black', padding:'2px', textAlign:'center', width:'52px', fontSize:'8px' }}>Module<br />Code</th>
                <th rowSpan={2} style={{ border:'1px solid black', padding:'2px', textAlign:'center', fontSize:'8px' }}>Module title</th>
                <th rowSpan={2} style={{ border:'1px solid black', padding:'2px', textAlign:'center', width:'28px', fontSize:'8px' }}>Max</th>
                {terms.map(t => (
                  <th key={t.number} colSpan={4} style={{ border:'1px solid black', padding:'2px', textAlign:'center', backgroundColor:'#f0f0f0', fontSize:'8px' }}>
                    {t.label.toUpperCase()}
                  </th>
                ))}
                <th colSpan={4} style={{ border:'1px solid black', padding:'2px', textAlign:'center', backgroundColor:'#d0d0d0', fontSize:'8px' }}>
                  ANNUAL
                </th>
              </tr>
              <tr>
                {terms.map(t => <TermHeaders key={t.number} />)}
                <RotTh>Annual<br />Average</RotTh>
                <RotTh>Annual<br />%</RotTh>
                <RotTh>Re-<br />Assess</RotTh>
                <RotTh>Decision</RotTh>
              </tr>
            </thead>
            <tbody>
              {subjects.map((s, idx) => {
                const pct = annualPctOf(s)
                const dec = s.decision || decision(pct)
                return (
                <tr key={s.assignment_id || idx} style={{ backgroundColor: idx % 2 === 0 ? 'white' : '#fafafa' }}>
                  <td style={{ border:'1px solid black', padding:'2px 3px', textAlign:'center', fontFamily:'monospace', fontSize:'7px' }}>
                    {s.subject_code || '-'}
                  </td>
                  <td style={{ border:'1px solid black', padding:'2px 4px', fontWeight:'600', fontSize:'8px' }}>
                    {s.subject_name}
                  </td>
                  <td style={{ border:'1px solid black', padding:'2px', textAlign:'center' }}>{s.subject_max}</td>
                  {terms.map(t => <TermCells key={t.number} td={s.terms?.[t.number]} />)}
                  <td style={{ border:'1px solid black', padding:'2px 1px', textAlign:'center', fontWeight:'600' }}>
                    {s.annual_avg != null ? fmt(s.annual_avg) : ''}
                  </td>
                  <td style={{ border:'1px solid black', padding:'2px 1px', textAlign:'center' }}>
                    {pct != null ? `${pct.toFixed(0)}%` : ''}
                  </td>
                  <td style={{ border:'1px solid black', padding:'2px 1px', textAlign:'center' }}></td>
                  <td style={{ border:'1px solid black', padding:'2px 1px', textAlign:'center', fontWeight:'bold',
                    color: dec === 'C' ? '#1a7a3c' : dec === 'NYC' ? '#c0392b' : 'black' }}>
                    {dec}
                  </td>
                </tr>
                )
              })}

              <SummaryRow label="Total Weights:" terms={terms}
                getTermVal={t => term_totals?.[t.number]?.total_points != null
                  ? `${term_totals[t.number].total_points} / ${term_totals[t.number].class_max}`
                  : '-'}
                annualVal={annual_total_points > 0 ? `${annual_total_points} / ${annual_class_max}` : '-'} bold />
              <SummaryRow label="TOTAL:" terms={terms}
                getTermVal={t => term_totals?.[t.number]?.total_points != null ? `${term_totals[t.number].total_points}/${term_totals[t.number].class_max}` : '-'}
                annualVal={annual_total_points ? `${annual_total_points}/${annual_class_max}` : '-'} bold />
              <SummaryRow label="PERCENTAGE:" terms={terms}
                getTermVal={t => term_totals?.[t.number]?.percentage != null ? `${term_totals[t.number].percentage.toFixed(2)}%` : '-'}
                annualVal={annual_percentage != null ? `${annual_percentage.toFixed(2)}%` : '-'}
                bold highlight />
              <SummaryRow label="POSITION:" terms={terms}
                getTermVal={t => term_totals?.[t.number]?.position != null ? `${ordinal(term_totals[t.number].position)}/${total_students}` : '-'}
                annualVal={d.position != null ? `${ordinal(d.position)}/${total_students}` : '-'}
                bold highlight />
            </tbody>
          </table>

          {/* FOOTER */}
          <div style={{ marginTop:'8px', borderTop:'1px solid black', paddingTop:'4px', fontSize:'9px' }}>
            <div style={{ fontWeight:'bold' }}>
              {cls.class_teacher || 'Class Trainer'}'s Comments &amp; signature:
              <span style={{ fontWeight:'normal', marginLeft:'8px' }}>_______________________________</span>
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'24px', marginTop:'8px' }}>
              <div>
                <div style={{ fontWeight:'600', marginBottom:'4px' }}>Deliberation:</div>
                {['Promoted at 1st sitting','Promoted after re-assessment','Re-assessment required','Advised to repeat','Promoted elsewhere'].map(x => (
                  <div key={x} style={{ display:'flex', alignItems:'center', gap:'8px', marginBottom:'3px' }}>
                    <span style={{ border:'1px solid black', display:'inline-block', width:'10px', height:'10px' }} />
                    <span>{x}</span>
                  </div>
                ))}
              </div>
              <div style={{ textAlign:'right' }}>
                <div style={{ marginBottom:'20px' }}>Date: _______________</div>
                <div style={{ fontWeight:'bold' }}>MUHANGA TECHNICAL CENTER</div>
                <div>School Manager</div>
                <div style={{ marginTop:'8px' }}>Signature: _______________</div>
              </div>
            </div>
          </div>

          {/* LEGEND */}
          <div style={{ marginTop:'8px', borderTop:'1px solid black', paddingTop:'4px', fontSize:'7.5px' }}>
            <p style={{ margin:'1px 0' }}><strong>Average Marks</strong> = mean of the entered assessment marks for the module (e.g. (44 + 44) / 2 = 44)</p>
            <p style={{ margin:'1px 0' }}><strong>N/A</strong> = Not Applicable &nbsp; <strong>C</strong> = Competent &nbsp; <strong>NYC</strong> = Not Yet Competent</p>
          </div>
        </div>
      </div>
    </div>
  )
}
