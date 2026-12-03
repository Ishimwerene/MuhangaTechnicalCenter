import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getAssessments, getClasses, getYears } from '@/api/academic'
import { useState } from 'react'

export default function Assessments() {
  const [classFilter, setClassFilter] = useState('')
  const { data: yearsData }  = useQuery({ queryKey: ['years'], queryFn: getYears })
  const years = (yearsData?.data?.results || yearsData?.data || [])
  const openYear = years.find(y => y.status === 'open')

  const { data: classesData } = useQuery({
    queryKey: ['classes', openYear?.id],
    queryFn:  () => getClasses(openYear?.id),
    enabled:  !!openYear,
  })
  const classes = classesData?.data?.results || classesData?.data || []

  const { data, isLoading } = useQuery({
    queryKey: ['assessments', classFilter],
    queryFn:  () => getAssessments(classFilter || undefined),
  })
  const assessments = data?.data?.results || data?.data || []

  return (
    <div>
      <h1 className="mb-6">Assessments</h1>
      <div className="card">
        <div className="mb-4">
          <select className="input max-w-xs" value={classFilter} onChange={e => setClassFilter(e.target.value)}>
            <option value="">All Classes</option>
            {classes.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </div>
        {isLoading ? <p className="text-gray-400 text-center py-8">Loading…</p> : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left pb-3 font-semibold text-gray-600">Name</th>
                <th className="text-left pb-3 font-semibold text-gray-600">Class</th>
                <th className="text-left pb-3 font-semibold text-gray-600">Subject</th>
                <th className="text-left pb-3 font-semibold text-gray-600">Date</th>
                <th className="text-left pb-3 font-semibold text-gray-600">Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {assessments.map(a => (
                <tr key={a.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                  <td className="py-3 font-medium">{a.name}</td>
                  <td className="py-3 text-gray-500">{a.class_label}</td>
                  <td className="py-3 text-gray-500">{a.subject || '—'}</td>
                  <td className="py-3 text-gray-500">{a.assessment_date || '—'}</td>
                  <td className="py-3"><span className="badge-draft capitalize">{a.status}</span></td>
                  <td className="py-3">
                    <Link to={`/staff/assessments/${a.id}/marks`} className="btn-secondary text-xs py-1 px-3">
                      Enter Marks
                    </Link>
                  </td>
                </tr>
              ))}
              {assessments.length === 0 && (
                <tr><td colSpan={6} className="text-center py-8 text-gray-400">No assessments found.</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
