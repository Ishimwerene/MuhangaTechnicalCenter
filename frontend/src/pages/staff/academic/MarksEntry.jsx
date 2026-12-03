import { useParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import toast from 'react-hot-toast'
import { getMarks, saveMark, updateMark, recalculatePositions } from '@/api/academic'
import api from '@/api/client'

export default function MarksEntry() {
  const { id } = useParams()
  const qc = useQueryClient()
  const [localMarks, setLocalMarks] = useState({})

  const { data: marksData, isLoading } = useQuery({
    queryKey: ['marks', id],
    queryFn:  () => getMarks(id),
    onSuccess: (d) => {
      const init = {}
      ;(d?.data?.results || d?.data || []).forEach(m => { init[m.student] = m.mark_value ?? '' })
      setLocalMarks(init)
    },
  })
  const marks = marksData?.data?.results || marksData?.data || []

  const saveMutation = useMutation({
    mutationFn: async () => {
      const promises = marks.map(m => {
        const val = localMarks[m.student]
        if (m.id) {
          return updateMark(m.id, { mark_value: val === '' ? null : parseFloat(val) })
        } else {
          return saveMark({ assessment: parseInt(id), student: m.student, mark_value: val === '' ? null : parseFloat(val) })
        }
      })
      return Promise.all(promises)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['marks', id] })
      toast.success('Marks saved.')
    },
    onError: () => toast.error('Failed to save marks.'),
  })

  const recalcMutation = useMutation({
    mutationFn: () => recalculatePositions(parseInt(id)),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['marks', id] }); toast.success('Positions recalculated.') },
  })

  return (
    <div>
      <h1 className="mb-6">Marks Entry</h1>
      <div className="card">
        {isLoading ? <p className="text-gray-400 text-center py-8">Loading…</p> : (
          <>
            <table className="w-full text-sm mb-4">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left pb-3 font-semibold text-gray-600">Student No.</th>
                  <th className="text-left pb-3 font-semibold text-gray-600">Name</th>
                  <th className="text-left pb-3 font-semibold text-gray-600 w-32">Mark (0–100)</th>
                  <th className="text-left pb-3 font-semibold text-gray-600">Position</th>
                </tr>
              </thead>
              <tbody>
                {marks.map(m => (
                  <tr key={m.student} className="border-b border-gray-50">
                    <td className="py-2 text-gray-500">{m.student_no}</td>
                    <td className="py-2 font-medium">{m.student_name}</td>
                    <td className="py-2">
                      <input
                        type="number" min={0} max={100} step={0.5}
                        className="input w-24 text-center"
                        value={localMarks[m.student] ?? ''}
                        onChange={e => setLocalMarks(prev => ({ ...prev, [m.student]: e.target.value }))}
                      />
                    </td>
                    <td className="py-2 text-gray-500">{m.position ?? '—'}</td>
                  </tr>
                ))}
                {marks.length === 0 && (
                  <tr><td colSpan={4} className="text-center py-8 text-gray-400">No students in this assessment.</td></tr>
                )}
              </tbody>
            </table>

            <div className="flex gap-3">
              <button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending} className="btn-primary">
                {saveMutation.isPending ? 'Saving…' : 'Save Marks'}
              </button>
              <button onClick={() => recalcMutation.mutate()} disabled={recalcMutation.isPending} className="btn-secondary">
                Recalculate Positions
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
