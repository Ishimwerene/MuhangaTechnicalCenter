import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import {
  Plus, Lock, Eye, Copy, CheckCircle2, AlertTriangle,
  CalendarDays, X, ChevronRight, Info,
} from 'lucide-react'
import { getYears, createYear, closeYear, copyClasses } from '@/api/academic'
import clsx from 'clsx'
import Pagination, { usePagination } from '@/components/ui/Pagination'

// ── Create Year Modal ─────────────────────────────────────────
function CreateYearModal({ onClose }) {
  const qc = useQueryClient()
  const { data: yearsData } = useQuery({ queryKey: ['years'], queryFn: getYears })
  const years     = yearsData?.data?.results || yearsData?.data || []
  const latestOpen = years.find(y => y.status === 'open')

  const { register, handleSubmit, watch, formState: { errors } } = useForm({
    defaultValues: { copy_option: 'copy' },
  })
  const copyOption = watch('copy_option')

  const mutation = useMutation({
    mutationFn: async (data) => {
      const res = await createYear({
        label: data.label, start_date: data.start_date, end_date: data.end_date,
      })
      if (data.copy_option === 'copy' && latestOpen) {
        await copyClasses(res.data.id, { source_year_id: latestOpen.id })
      }
      return res
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['years'] }); toast.success('Academic year created.'); onClose() },
    onError:   (err) => toast.error(err?.response?.data?.label?.[0] || 'Failed to create year.'),
  })

  return (
    <div className="modal-overlay">
      <div className="modal-box">
        <div className="modal-header">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-teal-50 flex items-center justify-center">
              <CalendarDays size={18} className="text-teal-600" />
            </div>
            <div>
              <div className="font-bold text-navy-800">New Academic Year</div>
              <div className="text-xs text-slate-400">Set up a new year and copy existing classes</div>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit(d => mutation.mutate(d))}>
          <div className="modal-body space-y-4">

            <div>
              <label className="field-label">Year Label *</label>
              <input className={`input ${errors.label ? 'input-error' : ''}`}
                placeholder="e.g. 2027/2028"
                {...register('label', { required: 'Year label is required' })} />
              {errors.label && <p className="text-red-500 text-xs mt-1">{errors.label.message}</p>}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="field-label">Start Date *</label>
                <input type="date" className="input" {...register('start_date', { required: true })} />
              </div>
              <div>
                <label className="field-label">End Date *</label>
                <input type="date" className="input" {...register('end_date', { required: true })} />
              </div>
            </div>

            <div>
              <label className="field-label">Class Setup</label>
              <div className="space-y-2 mt-1">
                <label className={clsx(
                  'flex gap-3 p-4 rounded-xl border-2 cursor-pointer transition-colors',
                  copyOption === 'copy' ? 'border-teal-500 bg-teal-50/50' : 'border-slate-200 hover:border-slate-300'
                )}>
                  <input type="radio" value="copy" {...register('copy_option')} className="mt-0.5 accent-teal-500" />
                  <div>
                    <div className="flex items-center gap-2">
                      <Copy size={14} className="text-teal-600" />
                      <span className="font-semibold text-sm text-navy-800">Copy from current year</span>
                      <span className="badge badge-teal text-xs">Recommended</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {latestOpen
                        ? `All classes from "${latestOpen.label}" will be copied automatically.`
                        : 'No open year found — start from scratch instead.'}
                    </p>
                  </div>
                </label>

                <label className={clsx(
                  'flex gap-3 p-4 rounded-xl border-2 cursor-pointer transition-colors',
                  copyOption === 'scratch' ? 'border-teal-500 bg-teal-50/50' : 'border-slate-200 hover:border-slate-300'
                )}>
                  <input type="radio" value="scratch" {...register('copy_option')} className="mt-0.5 accent-teal-500" />
                  <div>
                    <div className="font-semibold text-sm text-navy-800">Start from scratch</div>
                    <p className="text-xs text-slate-500 mt-1">Create an empty year. Add classes manually.</p>
                  </div>
                </label>
              </div>
            </div>

            <div className="alert-info flex gap-2">
              <Info size={15} className="flex-shrink-0 mt-0.5" />
              <span>Teacher assignments and student enrolments are <strong>never copied</strong> — they must be assigned or promoted separately.</span>
            </div>
          </div>

          <div className="modal-footer">
            <button type="submit" disabled={mutation.isPending} className="btn-primary">
              {mutation.isPending ? 'Creating…' : 'Create Academic Year'}
            </button>
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Close Year Modal ──────────────────────────────────────────
function CloseYearModal({ year, onClose }) {
  const qc = useQueryClient()
  const { register, handleSubmit, watch, formState: { errors } } = useForm()
  const confirmLabel = watch('confirm_label', '')

  const mutation = useMutation({
    mutationFn: (data) => closeYear(year.id, data),
    onSuccess:  () => { qc.invalidateQueries({ queryKey: ['years'] }); toast.success(`"${year.label}" closed and archived.`); onClose() },
    onError:    (err) => toast.error(err?.response?.data?.detail || 'Failed to close year.'),
  })

  return (
    <div className="modal-overlay">
      <div className="modal-box">
        <div className="modal-header">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-red-50 flex items-center justify-center">
              <Lock size={18} className="text-red-600" />
            </div>
            <div>
              <div className="font-bold text-navy-800">Close Academic Year</div>
              <div className="text-xs text-red-500 font-medium">{year.label} — This cannot be undone</div>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
        </div>

        <form onSubmit={handleSubmit(d => mutation.mutate(d))}>
          <div className="modal-body space-y-4">

            <div className="alert-danger">
              <div className="font-semibold flex items-center gap-2 mb-2">
                <AlertTriangle size={15} /> Closing this year will:
              </div>
              <ul className="space-y-1 text-sm">
                <li>• Freeze all marks — no new marks can be entered</li>
                <li>• Prevent new student enrolments for this year</li>
                <li>• Archive all data in read-only mode</li>
                <li>• <strong>Cannot be re-opened</strong> after closing</li>
              </ul>
            </div>

            <div className="alert-warn flex gap-2">
              <AlertTriangle size={15} className="flex-shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold mb-1">Before closing, verify:</div>
                <div className="space-y-0.5 text-sm">
                  <div>✓ All marks have been entered and approved</div>
                  <div>✓ All parent SMS notifications have been sent</div>
                  <div>✓ Result reports have been exported or printed</div>
                </div>
              </div>
            </div>

            <div>
              <label className="field-label">Closing Remarks (optional)</label>
              <textarea rows={2} className="input resize-none"
                placeholder="e.g. All results finalised. Year ended successfully."
                {...register('closing_remarks')} />
            </div>

            <div>
              <label className="field-label">
                Type <span className="text-red-600 font-bold">{year.label}</span> to confirm
              </label>
              <input className="input" placeholder={year.label}
                {...register('confirm_label', { required: 'Confirmation required' })} />
              {errors.confirm_label && <p className="text-red-500 text-xs mt-1">{errors.confirm_label.message}</p>}
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="submit"
              disabled={mutation.isPending || confirmLabel !== year.label}
              className="btn-danger"
            >
              <Lock size={15} />
              {mutation.isPending ? 'Closing…' : 'Close Year Permanently'}
            </button>
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Main Page ─────────────────────────────────────────────────
export default function AcademicYears() {
  const [showCreate,  setShowCreate]  = useState(false)
  const [closingYear, setClosingYear] = useState(null)

  const { data, isLoading } = useQuery({ queryKey: ['years'], queryFn: getYears })
  const years = data?.data?.results || data?.data || []

  const openYear    = years.find(y => y.status === 'open')
  const closedYears = years.filter(y => y.status === 'closed')
  const { page, setPage, pageCount, paginated: pagedYears } = usePagination(closedYears, 15)

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Academic Years</h1>
          <p className="page-subtitle">Only one year may be open at a time</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="btn-primary">
          <Plus size={16} /> New Academic Year
        </button>
      </div>

      {/* Current open year */}
      {openYear && (
        <div className="bg-gradient-to-r from-teal-500 to-teal-600 rounded-2xl p-5 text-white">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
                <CalendarDays size={24} />
              </div>
              <div>
                <div className="text-teal-100 text-xs font-semibold uppercase tracking-wider">Current Academic Year</div>
                <div className="text-2xl font-bold">{openYear.label}</div>
                <div className="text-teal-100 text-sm mt-0.5">
                  {openYear.start_date} → {openYear.end_date}
                  <span className="ml-3 inline-flex items-center gap-1 bg-white/20 rounded-full px-2 py-0.5 text-xs">
                    <CheckCircle2 size={11} /> {openYear.class_count} classes
                  </span>
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <Link to={`/staff/academic-years/${openYear.id}`} className="btn-secondary text-sm">
                <Eye size={14} /> Manage Classes
              </Link>
              <button onClick={() => setClosingYear(openYear)} className="btn-danger text-sm">
                <Lock size={14} /> Close Year
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Closed years */}
      {closedYears.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">
            Archived Years ({closedYears.length})
          </h2>
          <div className="card p-0 overflow-hidden">
            {isLoading ? (
              <div className="p-8 text-center text-slate-400 text-sm">Loading…</div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Year</th>
                    <th>Period</th>
                    <th>Classes</th>
                    <th>Closed On</th>
                    <th>Closed By</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {pagedYears.map(y => (
                    <tr key={y.id}>
                      <td className="font-semibold text-navy-800">{y.label}</td>
                      <td className="text-slate-500">{y.start_date} → {y.end_date}</td>
                      <td>{y.class_count}</td>
                      <td className="text-slate-500">{y.close_date ? new Date(y.close_date).toLocaleDateString() : '—'}</td>
                      <td className="text-slate-500">{y.closed_by_name || '—'}</td>
                      <td>
                        <Link to={`/staff/academic-years/${y.id}`}
                          className="btn-secondary btn-sm flex items-center gap-1">
                          <Eye size={13} /> View Archive
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <div className="px-4">
              <Pagination page={page} pageCount={pageCount} onPage={setPage} total={closedYears.length} pageSize={15} />
            </div>
          </div>
        </div>
      )}

      {years.length === 0 && !isLoading && (
        <div className="card text-center py-16">
          <CalendarDays size={40} className="mx-auto text-slate-200 mb-4" />
          <div className="font-semibold text-navy-800 mb-1">No academic years yet</div>
          <p className="text-sm text-slate-400 mb-4">Create your first academic year to get started</p>
          <button onClick={() => setShowCreate(true)} className="btn-primary mx-auto">
            <Plus size={15} /> Create First Year
          </button>
        </div>
      )}

      {showCreate  && <CreateYearModal onClose={() => setShowCreate(false)} />}
      {closingYear && <CloseYearModal year={closingYear} onClose={() => setClosingYear(null)} />}
    </div>
  )
}
