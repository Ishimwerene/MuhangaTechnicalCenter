import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { getStudents } from '@/api/academic'
import { TrendingUp } from 'lucide-react'

export default function Students() {
  const { data, isLoading } = useQuery({ queryKey: ['students'], queryFn: () => getStudents({}) })
  const students = data?.data?.results || data?.data || []

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1>Students</h1>
        <Link to="/staff/students/promote" className="btn-gold flex items-center gap-2">
          <TrendingUp size={16} /> Promote Students
        </Link>
      </div>
      <div className="card">
        {isLoading ? <p className="text-gray-400 text-center py-8">Loading…</p> : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left pb-3 font-semibold text-gray-600">Student No.</th>
                <th className="text-left pb-3 font-semibold text-gray-600">Name</th>
                <th className="text-left pb-3 font-semibold text-gray-600">Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {students.map(s => (
                <tr key={s.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                  <td className="py-3 text-gray-500">{s.student_number}</td>
                  <td className="py-3 font-medium">{s.full_name}</td>
                  <td className="py-3 capitalize text-gray-500">{s.status}</td>
                  <td className="py-3">
                    <Link to={`/staff/students/${s.id}`} className="btn-secondary text-xs py-1 px-3">View</Link>
                  </td>
                </tr>
              ))}
              {students.length === 0 && (
                <tr><td colSpan={4} className="text-center py-8 text-gray-400">No students found.</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
