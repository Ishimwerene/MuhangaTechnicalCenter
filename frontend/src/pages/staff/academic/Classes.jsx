import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { PlusCircle } from 'lucide-react'
import { getYears, getProgrammes, getLevels, getClasses, createClass } from '@/api/academic'

function CreateClassModal({ onClose }) {
  const qc = useQueryClient()
  const { data: yearsData }      = useQuery({ queryKey: ['years'],      queryFn: getYears })
  const { data: programmesData } = useQuery({ queryKey: ['programmes'], queryFn: getProgrammes })
  const { data: levelsData }     = useQuery({ queryKey: ['levels'],     queryFn: getLevels })

  const years      = (yearsData?.data?.results      || yearsData?.data      || []).filter(y => y.status === 'open')
  const programmes = programmesData?.data?.results  || programmesData?.data  || []
  const levels     = levelsData?.data?.results      || levelsData?.data      || []

  const { register, handleSubmit, formState: { errors } } = useForm()

  const mutation = useMutation({
    mutationFn: (d) => createClass(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['classes'] }); toast.success('Class created.'); onClose() },
    onError: (err) => toast.error(err?.response?.data?.non_field_errors?.[0] || 'Failed to create class.'),
  })

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
        <h2 className="mb-5">Create Class</h2>
        <form onSubmit={handleSubmit(d => mutation.mutate(d))} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Academic Year *</label>
            <select className="input" {...register('academic_year', { required: 'Required' })}>
              <option value="">-- Select open year --</option>
              {years.map(y => <option key={y.id} value={y.id}>{y.label}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Programme *</label>
            <select className="input" {...register('programme', { required: 'Required' })}>
              <option value="">-- Select --</option>
              {programmes.map(p => <option key={p.id} value={p.id}>{p.code} – {p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Level *</label>
            <select className="input" {...register('level', { required: 'Required' })}>
              <option value="">-- Select --</option>
              {levels.map(l => <option key={l.id} value={l.id}>{l.code}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Stream *</label>
            <input className="input" placeholder="A" maxLength={5} {...register('stream', { required: 'Required' })} />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="submit" disabled={mutation.isPending} className="btn-primary">
              {mutation.isPending ? 'Creating…' : 'Create Class'}
            </button>
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function Classes() {
  const [showCreate, setShowCreate] = useState(false)
  const [filterYear, setFilterYear] = useState('')

  const { data: yearsData }   = useQuery({ queryKey: ['years'],            queryFn: getYears })
  const { data: classesData, isLoading } = useQuery({
    queryKey: ['classes', filterYear],
    queryFn:  () => getClasses(filterYear || undefined),
  })

  const years   = yearsData?.data?.results   || yearsData?.data   || []
  const classes = classesData?.data?.results || classesData?.data || []

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1>Classes</h1>
        <button onClick={() => setShowCreate(true)} className="btn-primary flex items-center gap-2">
          <PlusCircle size={16} /> New Class
        </button>
      </div>

      <div className="card">
        <div className="mb-4">
          <select className="input max-w-xs" value={filterYear} onChange={e => setFilterYear(e.target.value)}>
            <option value="">All Academic Years</option>
            {years.map(y => <option key={y.id} value={y.id}>{y.label}</option>)}
          </select>
        </div>

        {isLoading ? <p className="text-gray-400 text-center py-8">Loading…</p> : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left pb-3 font-semibold text-gray-600">Class</th>
                <th className="text-left pb-3 font-semibold text-gray-600">Year</th>
                <th className="text-left pb-3 font-semibold text-gray-600">Programme</th>
                <th className="text-left pb-3 font-semibold text-gray-600">Level</th>
                <th className="text-left pb-3 font-semibold text-gray-600">Students</th>
              </tr>
            </thead>
            <tbody>
              {classes.map(c => (
                <tr key={c.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                  <td className="py-3 font-semibold text-navy">{c.label}</td>
                  <td className="py-3 text-gray-500">{c.year_label}</td>
                  <td className="py-3">{c.programme_name}</td>
                  <td className="py-3">{c.level_code}</td>
                  <td className="py-3 text-gray-500">{c.student_count}</td>
                </tr>
              ))}
              {classes.length === 0 && (
                <tr><td colSpan={5} className="text-center py-8 text-gray-400">No classes found.</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {showCreate && <CreateClassModal onClose={() => setShowCreate(false)} />}
    </div>
  )
}
