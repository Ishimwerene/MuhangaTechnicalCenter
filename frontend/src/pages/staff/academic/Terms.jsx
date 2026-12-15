/**
 * Terms — manage 1st/2nd/3rd terms per academic year.
 * Admin opens/closes terms. Only one term is open at a time.
 */
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import {
  Calendar, CheckCircle2, Lock, Unlock, AlertCircle, Plus, ChevronDown,
} from 'lucide-react'
import api from '@/api/client'
import clsx from 'clsx'

const getYears = () => api.get('/academic/years/')
const getTerms = (yearId) => api.get('/academic/terms/', { params: { year_id: yearId } })
const openTerm = (id) => api.post(`/academic/terms/${id}/open/`)
const closeTerm = (id) => api.post(`/academic/terms/${id}/close/`)
const createTerm = (data) => api.post('/academic/terms/', data)

const TERM_COLORS = {
  1: 'bg-teal-500',
  2: 'bg-blue-500',
  3: 'bg-indigo-500',
}

export default function Terms() {
  const qc = useQueryClient()
  const [selectedYear, setSelectedYear] = useState(null)

  const { data: yearsData } = useQuery({ queryKey: ['years-terms'], queryFn: getYears })
  const years = yearsData?.data?.results || yearsData?.data || []
  const openYear = years.find(y => y.status === 'open') || years[0]
  const activeYear = selectedYear || openYear

  const { data: termsData, isLoading } = useQuery({
    queryKey: ['terms', activeYear?.id],
    queryFn:  () => getTerms(activeYear.id),
    enabled:  !!activeYear,
  })
  const terms = termsData?.data?.results || termsData?.data || []

  const openMutation = useMutation({
    mutationFn: (id) => openTerm(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['terms'] }); toast.success('Term opened — marks can now be entered.') },
    onError:   (err) => toast.error(err?.response?.data?.detail || 'Failed to open term.'),
  })

  const closeMutation = useMutation({
    mutationFn: (id) => closeTerm(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['terms'] }); toast.success('Term closed.') },
    onError:   (err) => toast.error(err?.response?.data?.detail || 'Failed to close term.'),
  })

  const createMutation = useMutation({
    mutationFn: (data) => createTerm(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['terms'] }); toast.success('Term created.') },
    onError:   (err) => toast.error(err?.response?.data?.detail || 'Failed to create term.'),
  })

  // Create missing terms for the active year
  const handleCreateMissing = () => {
    const existing = terms.map(t => t.number)
    const missing  = [1, 2, 3].filter(n => !existing.includes(n))
    if (missing.length === 0) { toast('All 3 terms already exist.'); return }
    missing.forEach(n => createMutation.mutate({ academic_year: activeYear.id, number: n, status: 'closed' }))
  }

  const openTermCount = terms.filter(t => t.status === 'open').length

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="page-header">
        <div>
          <h1 className="page-title">Terms</h1>
          <p className="page-subtitle">Manage 1st, 2nd and 3rd terms — open a term to allow mark entry</p>
        </div>
        {terms.length < 3 && (
          <button onClick={handleCreateMissing} className="btn-primary flex items-center gap-2">
            <Plus size={15} /> Create Missing Terms
          </button>
        )}
      </div>

      {/* Year picker */}
      {years.length > 1 && (
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-slate-500">Academic Year:</span>
          <div className="flex gap-2">
            {years.map(y => (
              <button key={y.id} onClick={() => setSelectedYear(y)}
                className={clsx('px-3 py-1.5 rounded text-sm font-semibold transition-colors',
                  (activeYear?.id === y.id) ? 'bg-navy text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-navy')}>
                {y.label} {y.status === 'open' && <span className="text-teal-400 ml-1">●</span>}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Info */}
      <div className="alert-info flex gap-2">
        <AlertCircle size={15} className="text-blue-500 flex-shrink-0 mt-0.5" />
        <span className="text-sm">
          Only <strong>one term</strong> should be open at a time.
          Opening a new term automatically closes the current one.
          Teachers can only enter marks for the <strong>currently open term</strong>.
        </span>
      </div>

      {/* Term cards */}
      {isLoading ? (
        <div className="animate-pulse space-y-3">{[1,2,3].map(i => <div key={i} className="h-24 bg-slate-100 rounded" />)}</div>
      ) : terms.length === 0 ? (
        <div className="card text-center py-10">
          <Calendar size={32} className="mx-auto text-slate-200 mb-3" />
          <div className="font-semibold text-slate-400">No terms yet</div>
          <button onClick={handleCreateMissing} className="btn-primary mx-auto mt-4">
            <Plus size={15} /> Create All 3 Terms
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {[1, 2, 3].map(num => {
            const term = terms.find(t => t.number === num)
            const isOpen = term?.status === 'open'
            const label  = num === 1 ? '1st Term' : num === 2 ? '2nd Term' : '3rd Term'
            const color  = TERM_COLORS[num]

            if (!term) {
              return (
                <div key={num} className="card-tight flex items-center gap-4 opacity-50">
                  <div className={`w-12 h-12 rounded-xl ${color} flex items-center justify-center flex-shrink-0`}>
                    <Calendar size={22} className="text-white opacity-50" />
                  </div>
                  <div className="flex-1">
                    <div className="font-bold text-slate-400">{label}</div>
                    <div className="text-xs text-slate-300">Not created yet</div>
                  </div>
                  <button onClick={() => createMutation.mutate({ academic_year: activeYear.id, number: num, status: 'closed' })}
                    className="btn-secondary btn-sm">Create</button>
                </div>
              )
            }

            return (
              <div key={term.id} className={clsx(
                'card-tight flex items-center gap-4 transition-all',
                isOpen && 'ring-2 ring-teal-500 shadow-md'
              )}>
                <div className={`w-12 h-12 rounded-xl ${color} flex items-center justify-center flex-shrink-0`}>
                  <Calendar size={22} className="text-white" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-navy text-base">{label}</span>
                    {isOpen ? (
                      <span className="badge badge-green text-xs flex items-center gap-1">
                        <CheckCircle2 size={10} /> Open — Active
                      </span>
                    ) : (
                      <span className="badge badge-slate text-xs flex items-center gap-1">
                        <Lock size={10} /> Closed
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    {term.start_date && term.end_date
                      ? `${term.start_date} → ${term.end_date}`
                      : 'Dates not set'}
                    {term.opened_by_name && <span className="ml-3">Opened by: {term.opened_by_name}</span>}
                    {term.closed_by_name && <span className="ml-3">Closed by: {term.closed_by_name}</span>}
                  </div>
                </div>
                <div className="flex gap-2">
                  {isOpen ? (
                    <button
                      onClick={() => closeMutation.mutate(term.id)}
                      disabled={closeMutation.isPending}
                      className="btn-secondary flex items-center gap-1.5 text-amber-600 border-amber-300 hover:bg-amber-50">
                      <Lock size={13} /> Close Term
                    </button>
                  ) : (
                    <button
                      onClick={() => openMutation.mutate(term.id)}
                      disabled={openMutation.isPending}
                      className="btn-primary flex items-center gap-1.5">
                      <Unlock size={13} /> Open Term
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Warning if more than one open */}
      {openTermCount > 1 && (
        <div className="alert-danger flex gap-2">
          <AlertCircle size={15} className="text-red-500 flex-shrink-0 mt-0.5" />
          <span className="text-sm font-semibold">
            Warning: {openTermCount} terms are open at the same time. Close all but one.
          </span>
        </div>
      )}
    </div>
  )
}
