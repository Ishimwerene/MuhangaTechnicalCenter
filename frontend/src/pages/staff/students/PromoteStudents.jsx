import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { TrendingUp, ChevronRight } from 'lucide-react'
import {
  getYears, getProgrammes, getLevels,
  getClasses, getEligibleStudents, runPromotion,
} from '@/api/academic'

// Step indicator
function Steps({ current }) {
  const steps = ['Select Source & Destination', 'Review Student List', 'Confirm & Promote']
  return (
    <div className="flex gap-0 mb-6 text-xs">
      {steps.map((s, i) => (
        <div key={i} className={`flex-1 text-center py-2 font-medium border-b-2 ${
          i < current ? 'border-teal text-teal' :
          i === current ? 'border-navy text-navy font-bold' :
          'border-gray-200 text-gray-400'
        }`}>{i + 1}. {s}</div>
      ))}
    </div>
  )
}

export default function PromoteStudents() {
  const navigate = useNavigate()

  // Step 0: selection state
  const [step,            setStep]           = useState(0)
  const [sourceYearId,    setSourceYearId]   = useState('')
  const [destYearId,      setDestYearId]     = useState('')
  const [programmeId,     setProgrammeId]    = useState('')
  const [sourceLevelId,   setSourceLevelId]  = useState('')
  const [destLevelId,     setDestLevelId]    = useState('')
  const [notes,           setNotes]          = useState('')

  // Step 1: student list with per-student selection & destination class
  const [studentRows,     setStudentRows]    = useState([])  // [{...eligible, included, destClassId}]

  // Data fetches
  const { data: yearsData }      = useQuery({ queryKey: ['years'],      queryFn: getYears })
  const { data: programmesData } = useQuery({ queryKey: ['programmes'], queryFn: getProgrammes })
  const { data: levelsData }     = useQuery({ queryKey: ['levels'],     queryFn: getLevels })

  const years      = yearsData?.data?.results      || yearsData?.data      || []
  const programmes = programmesData?.data?.results || programmesData?.data || []
  const levels     = levelsData?.data?.results     || levelsData?.data     || []

  // Destination classes (for the selected dest year + programme + dest level)
  const { data: destClassesData } = useQuery({
    queryKey:  ['classes', destYearId],
    queryFn:   () => getClasses(destYearId),
    enabled:   !!destYearId,
  })
  const destClasses = (destClassesData?.data?.results || destClassesData?.data || [])
    .filter(c => c.programme === parseInt(programmeId) && c.level === parseInt(destLevelId))

  // Eligible students fetch (step 1)
  const eligibleQuery = useQuery({
    queryKey: ['eligible', sourceYearId, programmeId, sourceLevelId],
    queryFn:  () => getEligibleStudents(sourceYearId, programmeId, sourceLevelId),
    enabled:  false,
  })

  const loadStudents = async () => {
    if (!sourceYearId || !programmeId || !sourceLevelId || !destLevelId || !destYearId) {
      toast.error('Please fill in all fields.')
      return
    }
    const { data } = await eligibleQuery.refetch()
    const rows = (data?.data || []).map(s => ({
      ...s,
      included:    true,
      destClassId: destClasses[0]?.id || '',
      exclusionReason: '',
    }))
    setStudentRows(rows)
    setStep(1)
  }

  const toggleInclude = (idx) =>
    setStudentRows(r => r.map((row, i) => i === idx ? { ...row, included: !row.included } : row))

  const setDestClass = (idx, classId) =>
    setStudentRows(r => r.map((row, i) => i === idx ? { ...row, destClassId: classId } : row))

  const toggleAll = (val) =>
    setStudentRows(r => r.map(row => ({ ...row, included: val })))

  const selectedCount = studentRows.filter(r => r.included).length

  // Promotion mutation
  const promoteMutation = useMutation({
    mutationFn: () => runPromotion({
      source_year_id:       parseInt(sourceYearId),
      destination_year_id:  parseInt(destYearId),
      source_programme_id:  parseInt(programmeId),
      source_level_id:      parseInt(sourceLevelId),
      destination_level_id: parseInt(destLevelId),
      notes,
      entries: studentRows.map(r => ({
        student_id:           r.student_id,
        source_enrolment_id:  r.enrolment_id,
        destination_class_id: parseInt(r.destClassId),
        included:             r.included,
        exclusion_reason:     r.exclusionReason,
      })),
    }),
    onSuccess: () => {
      toast.success(`${selectedCount} students promoted successfully.`)
      navigate('/staff/students')
    },
    onError: (err) => toast.error(err?.response?.data?.detail || 'Promotion failed.'),
  })

  // Source year options (open or closed)
  const sourceYears = years
  // Destination year options (only open years)
  const destYears   = years.filter(y => y.status === 'open')

  // Level options filtered to those for the selected programme
  const prog = programmes.find(p => p.id === parseInt(programmeId))
  const progLevels = prog?.levels?.map(pl => levels.find(l => l.id === pl.level)).filter(Boolean) || []

  return (
    <div>
      <div className="flex items-center gap-2 mb-6">
        <TrendingUp className="text-teal" size={22} />
        <h1>Promote Students</h1>
      </div>

      <div className="card max-w-3xl">
        <Steps current={step} />

        {/* ── Step 0: Select ── */}
        {step === 0 && (
          <div className="space-y-4">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-800">
              Promotion moves students from their current level to the next level within the same programme.
              Marks are <strong>not transferred</strong> — each year's records stay separate.
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Source Academic Year *</label>
                <select className="input" value={sourceYearId} onChange={e => setSourceYearId(e.target.value)}>
                  <option value="">-- Select --</option>
                  {sourceYears.map(y => <option key={y.id} value={y.id}>{y.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Destination Academic Year *</label>
                <select className="input" value={destYearId} onChange={e => setDestYearId(e.target.value)}>
                  <option value="">-- Select open year --</option>
                  {destYears.map(y => <option key={y.id} value={y.id}>{y.label} (Open)</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Programme *</label>
                <select className="input" value={programmeId} onChange={e => { setProgrammeId(e.target.value); setSourceLevelId(''); setDestLevelId('') }}>
                  <option value="">-- Select --</option>
                  {programmes.map(p => <option key={p.id} value={p.id}>{p.code} – {p.name}</option>)}
                </select>
              </div>
              <div className="col-span-2 grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Source Level *</label>
                  <select className="input" value={sourceLevelId} onChange={e => setSourceLevelId(e.target.value)} disabled={!programmeId}>
                    <option value="">-- Select --</option>
                    {progLevels.map(l => <option key={l.id} value={l.id}>{l.code}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Destination Level *</label>
                  <select className="input" value={destLevelId} onChange={e => setDestLevelId(e.target.value)} disabled={!sourceLevelId}>
                    <option value="">-- Select --</option>
                    {progLevels
                      .filter(l => l.sort_order > (progLevels.find(x => x.id === parseInt(sourceLevelId))?.sort_order || 0))
                      .map(l => <option key={l.id} value={l.id}>{l.code}</option>)
                    }
                  </select>
                </div>
              </div>
            </div>

            <button onClick={loadStudents} className="btn-primary flex items-center gap-2">
              Load Student List <ChevronRight size={16} />
            </button>
          </div>
        )}

        {/* ── Step 1: Review Students ── */}
        {step === 1 && (
          <div>
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-sm text-yellow-800 mb-4">
              Review each student. Unchecked students will <strong>not</strong> be enrolled in the new year.
            </div>

            <div className="flex items-center justify-between mb-3">
              <div className="text-sm">
                <span className="font-medium">{studentRows.length}</span> students found &nbsp;|&nbsp;
                <span className="text-green-700 font-medium">{selectedCount} selected</span> &nbsp;|&nbsp;
                <span className="text-red-600 font-medium">{studentRows.length - selectedCount} excluded</span>
              </div>
              <div className="flex gap-2">
                <button onClick={() => toggleAll(true)}  className="btn-secondary text-xs py-1">Select All</button>
                <button onClick={() => toggleAll(false)} className="btn-secondary text-xs py-1">Deselect All</button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="p-2 w-8"><input type="checkbox" onChange={e => toggleAll(e.target.checked)} /></th>
                    <th className="p-2 text-left font-semibold text-gray-600">Student No.</th>
                    <th className="p-2 text-left font-semibold text-gray-600">Name</th>
                    <th className="p-2 text-left font-semibold text-gray-600">Current Class</th>
                    <th className="p-2 text-left font-semibold text-gray-600">Last Mark</th>
                    <th className="p-2 text-left font-semibold text-gray-600">Destination</th>
                  </tr>
                </thead>
                <tbody>
                  {studentRows.map((row, idx) => (
                    <tr key={row.student_id}
                        className={`border-t border-gray-100 ${!row.included ? 'bg-red-50' : ''}`}>
                      <td className="p-2 text-center">
                        <input type="checkbox" checked={row.included}
                          onChange={() => toggleInclude(idx)} />
                      </td>
                      <td className="p-2 text-gray-500">{row.student_number}</td>
                      <td className="p-2 font-medium">{row.student_name}</td>
                      <td className="p-2 text-gray-500">{row.current_class}</td>
                      <td className="p-2">
                        {row.latest_mark != null
                          ? <span className="font-medium">{row.latest_mark}%</span>
                          : <span className="text-gray-400">—</span>
                        }
                        {row.position && <span className="text-gray-400 text-xs ml-1">({row.position}{row.position === 1 ? 'st' : row.position === 2 ? 'nd' : row.position === 3 ? 'rd' : 'th'})</span>}
                      </td>
                      <td className="p-2">
                        <select
                          className="input text-xs py-1"
                          value={row.destClassId}
                          onChange={e => setDestClass(idx, e.target.value)}
                          disabled={!row.included}
                        >
                          {destClasses.length === 0
                            ? <option value="">No classes in dest. year</option>
                            : destClasses.map(c => <option key={c.id} value={c.id}>{c.label}</option>)
                          }
                        </select>
                      </td>
                    </tr>
                  ))}
                  {studentRows.length === 0 && (
                    <tr><td colSpan={6} className="text-center py-8 text-gray-400">No eligible students found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Promotion Notes (optional)</label>
              <textarea rows={2} className="input" placeholder="e.g. Students below 50% excluded pending re-sit results."
                value={notes} onChange={e => setNotes(e.target.value)} />
            </div>

            <div className="flex gap-3 mt-4">
              <button
                onClick={() => promoteMutation.mutate()}
                disabled={selectedCount === 0 || promoteMutation.isPending}
                className="btn-gold-staff flex items-center gap-2"
              >
                <TrendingUp size={16} />
                {promoteMutation.isPending ? 'Promoting…' : `Confirm Promotion (${selectedCount} students)`}
              </button>
              <button onClick={() => setStep(0)} className="btn-secondary">← Back</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
