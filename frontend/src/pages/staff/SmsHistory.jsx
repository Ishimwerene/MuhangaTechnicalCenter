import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  MessageSquare, Search, RefreshCw, CheckCircle2,
  XCircle, Clock, Send, AlertCircle, Eye, X,
} from 'lucide-react'
import api from '@/api/client'
import clsx from 'clsx'
import Pagination, { usePagination } from '@/components/ui/Pagination'

const STATUS_CONFIG = {
  sent:      { label: 'Sent',      badge: 'badge-blue',  icon: Send },
  delivered: { label: 'Delivered', badge: 'badge-green', icon: CheckCircle2 },
  failed:    { label: 'Failed',    badge: 'badge-red',   icon: XCircle },
  pending:   { label: 'Pending',   badge: 'badge-amber', icon: Clock },
  retried:   { label: 'Retried',   badge: 'badge-slate', icon: RefreshCw },
}

function MessageModal({ log, onClose }) {
  return (
    <div className="modal-overlay">
      <div className="modal-box max-w-md">
        <div className="modal-header">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center">
              <MessageSquare size={16} className="text-blue-600" />
            </div>
            <div>
              <div className="font-bold text-navy">SMS Details</div>
              <div className="text-xs text-slate-400">{log.phone_number}</div>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
        </div>
        <div className="modal-body space-y-4">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <div className="text-xs text-slate-400 uppercase tracking-wide mb-1">Student</div>
              <div className="font-semibold text-navy">{log.student_name}</div>
            </div>
            <div>
              <div className="text-xs text-slate-400 uppercase tracking-wide mb-1">Guardian</div>
              <div className="font-semibold text-navy">{log.guardian_name}</div>
            </div>
            <div>
              <div className="text-xs text-slate-400 uppercase tracking-wide mb-1">Phone</div>
              <div className="font-mono text-navy">{log.phone_number}</div>
            </div>
            <div>
              <div className="text-xs text-slate-400 uppercase tracking-wide mb-1">Status</div>
              <div>{(() => { const cfg = STATUS_CONFIG[log.status]; return cfg ? <span className={`badge ${cfg.badge}`}>{cfg.label}</span> : log.status })()}</div>
            </div>
            <div>
              <div className="text-xs text-slate-400 uppercase tracking-wide mb-1">Sent At</div>
              <div className="text-slate-600">{log.sent_at ? new Date(log.sent_at).toLocaleString() : '—'}</div>
            </div>
            <div>
              <div className="text-xs text-slate-400 uppercase tracking-wide mb-1">Batch Ref</div>
              <div className="font-mono text-xs text-slate-500 truncate">{log.send_batch_ref?.slice(0, 16)}…</div>
            </div>
          </div>
          {log.message_text && (
            <div>
              <div className="text-xs text-slate-400 uppercase tracking-wide mb-2">Message Text</div>
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                {log.message_text}
              </div>
            </div>
          )}
        </div>
        <div className="modal-footer pt-0">
          <button onClick={onClose} className="btn-secondary">Close</button>
        </div>
      </div>
    </div>
  )
}

export default function SmsHistory() {
  const [search,     setSearch]     = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [viewing,    setViewing]    = useState(null)

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['sms-logs', statusFilter],
    queryFn:  () => api.get('/sms/logs/', { params: statusFilter ? { status: statusFilter } : {} }),
  })
  const logs = data?.data?.results || data?.data || []

  const filtered = logs.filter(l =>
    !search ||
    l.student_name?.toLowerCase().includes(search.toLowerCase()) ||
    l.guardian_name?.toLowerCase().includes(search.toLowerCase()) ||
    l.phone_number?.includes(search)
  )

  const { page, setPage, pageCount, paginated } = usePagination(filtered, 30)

  // Summary counts
  const counts = Object.keys(STATUS_CONFIG).reduce((acc, s) => ({
    ...acc, [s]: logs.filter(l => l.status === s).length,
  }), {})

  return (
    <div className="space-y-5 max-w-6xl">

      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">SMS History</h1>
          <p className="page-subtitle">Parent notification log — all sent, delivered and failed messages</p>
        </div>
        <button onClick={() => refetch()} className="btn-secondary flex items-center gap-2">
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
          <button key={key}
            onClick={() => setStatusFilter(statusFilter === key ? '' : key)}
            className={clsx(
              'card-tight flex items-center gap-3 text-left transition-all',
              statusFilter === key && 'ring-2 ring-teal-500'
            )}>
            <div className={clsx(
              'w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0',
              key === 'sent'      ? 'bg-blue-500'   :
              key === 'delivered' ? 'bg-emerald-500' :
              key === 'failed'    ? 'bg-red-500'     :
              key === 'pending'   ? 'bg-amber-500'   : 'bg-slate-400'
            )}>
              <cfg.icon size={15} className="text-white" />
            </div>
            <div>
              <div className="text-lg font-bold text-navy">{counts[key] ?? 0}</div>
              <div className="text-xs text-slate-400">{cfg.label}</div>
            </div>
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className="input pl-9 py-1.5 text-sm"
              placeholder="Search by student, guardian or phone…"
              value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          {statusFilter && (
            <button onClick={() => setStatusFilter('')}
              className="flex items-center gap-1.5 text-xs text-teal-600 font-semibold
                         bg-teal-50 border border-teal-200 px-3 py-1.5 hover:bg-teal-100 transition-colors">
              <X size={12} /> Clear filter: {statusFilter}
            </button>
          )}
          <span className="text-xs text-slate-400 ml-auto">{filtered.length} messages</span>
        </div>

        {isLoading ? (
          <div className="p-8 animate-pulse space-y-3">
            {[1,2,3,4,5].map(i => <div key={i} className="h-12 bg-slate-100 rounded" />)}
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Guardian</th>
                <th>Phone</th>
                <th>Status</th>
                <th>Sent At</th>
                <th>Batch</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {paginated.map(log => {
                const cfg = STATUS_CONFIG[log.status] ?? { label: log.status, badge: 'badge-slate', icon: AlertCircle }
                return (
                  <tr key={log.id}>
                    <td className="font-semibold text-navy">{log.student_name}</td>
                    <td className="text-slate-500">{log.guardian_name}</td>
                    <td className="font-mono text-xs text-slate-500">{log.phone_number}</td>
                    <td>
                      <span className={`badge ${cfg.badge} flex items-center gap-1 w-fit`}>
                        <cfg.icon size={10} /> {cfg.label}
                      </span>
                    </td>
                    <td className="text-slate-500 text-xs">
                      {log.sent_at ? new Date(log.sent_at).toLocaleString() : '—'}
                    </td>
                    <td className="font-mono text-xs text-slate-400">
                      {log.send_batch_ref?.slice(0, 8)}…
                    </td>
                    <td>
                      <button onClick={() => setViewing(log)}
                        className="btn-secondary btn-sm flex items-center gap-1">
                        <Eye size={12} /> View
                      </button>
                    </td>
                  </tr>
                )
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-16">
                    <MessageSquare size={36} className="mx-auto text-slate-200 mb-3" />
                    <div className="font-semibold text-slate-400">No SMS records found</div>
                    <p className="text-xs text-slate-300 mt-1">
                      {search || statusFilter
                        ? 'Try adjusting your search or filter.'
                        : 'SMS notifications will appear here after they are sent.'}
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
        <div className="px-4">
          <Pagination page={page} pageCount={pageCount} onPage={setPage} total={filtered.length} pageSize={30} />
        </div>
      </div>

      {viewing && <MessageModal log={viewing} onClose={() => setViewing(null)} />}
    </div>
  )
}
