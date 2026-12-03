import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getStudent } from '@/api/academic'

export default function StudentDetail() {
  const { id } = useParams()
  const { data, isLoading } = useQuery({ queryKey: ['student', id], queryFn: () => getStudent(id) })
  const s = data?.data

  if (isLoading) return <p className="text-gray-400">Loading…</p>
  if (!s) return <p className="text-gray-400">Student not found.</p>

  return (
    <div>
      <h1 className="mb-1">{s.full_name}</h1>
      <p className="text-sm text-gray-500 mb-6">{s.student_number}</p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="card">
          <h2 className="mb-3">Profile</h2>
          <dl className="text-sm space-y-2">
            <div className="flex gap-3"><dt className="text-gray-500 w-32">Status</dt><dd className="capitalize font-medium">{s.status}</dd></div>
            <div className="flex gap-3"><dt className="text-gray-500 w-32">Gender</dt><dd>{s.gender || '—'}</dd></div>
            <div className="flex gap-3"><dt className="text-gray-500 w-32">Date of Birth</dt><dd>{s.date_of_birth || '—'}</dd></div>
          </dl>
        </div>
        <div className="card">
          <h2 className="mb-3">Guardians</h2>
          {s.guardians?.length === 0
            ? <p className="text-gray-400 text-sm">No guardian linked.</p>
            : s.guardians?.map(g => (
              <div key={g.guardian_id} className="text-sm mb-2 p-3 bg-gray-50 rounded-lg">
                <div className="font-medium">{g.full_name}</div>
                <div className="text-gray-500">{g.phone} · {g.relationship}</div>
                {g.is_primary && <span className="badge-open text-xs mt-1">Primary</span>}
              </div>
            ))
          }
        </div>
      </div>
    </div>
  )
}
