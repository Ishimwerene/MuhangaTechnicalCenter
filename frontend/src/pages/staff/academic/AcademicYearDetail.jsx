import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getYears, getClasses } from '@/api/academic'

export default function AcademicYearDetail() {
  const { id } = useParams()
  const { data: yearsData } = useQuery({ queryKey: ['years'], queryFn: getYears })
  const years = yearsData?.data?.results || yearsData?.data || []
  const year  = years.find(y => y.id === parseInt(id))

  const { data: classesData, isLoading } = useQuery({
    queryKey: ['classes', id],
    queryFn:  () => getClasses(id),
    enabled:  !!id,
  })
  const classes = classesData?.data?.results || classesData?.data || []

  if (!year) return <p className="text-gray-400">Loading…</p>

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <h1>{year.label}</h1>
        <span className={year.status === 'open' ? 'badge-open' : 'badge-closed'}>
          {year.status === 'open' ? '● Open' : '✗ Closed'}
        </span>
        {year.status === 'closed' && (
          <span className="text-xs text-gray-400 ml-2">Read-only archive</span>
        )}
      </div>

      <div className="card">
        <h2 className="mb-4">Classes ({classes.length})</h2>
        {isLoading ? <p className="text-gray-400">Loading classes…</p> : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left pb-3 font-semibold text-gray-600">Label</th>
                <th className="text-left pb-3 font-semibold text-gray-600">Programme</th>
                <th className="text-left pb-3 font-semibold text-gray-600">Level</th>
                <th className="text-left pb-3 font-semibold text-gray-600">Stream</th>
                <th className="text-left pb-3 font-semibold text-gray-600">Students</th>
              </tr>
            </thead>
            <tbody>
              {classes.map(c => (
                <tr key={c.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                  <td className="py-3 font-medium">{c.label}</td>
                  <td className="py-3">{c.programme_code}</td>
                  <td className="py-3">{c.level_code}</td>
                  <td className="py-3">{c.stream}</td>
                  <td className="py-3 text-gray-500">{c.student_count}</td>
                </tr>
              ))}
              {classes.length === 0 && (
                <tr><td colSpan={5} className="text-center py-8 text-gray-400">No classes yet.</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
