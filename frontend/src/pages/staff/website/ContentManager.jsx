import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import {
  FileText, Plus, Search, Edit2, Trash2, X,
  CheckCircle2, Eye, EyeOff, Archive, AlertTriangle,
  Globe, Bell, Calendar, Newspaper,
} from 'lucide-react'
import api from '@/api/client'
import clsx from 'clsx'

const TYPES = [
  { value: 'news',         label: 'News',         icon: Newspaper,  color: 'bg-blue-500' },
  { value: 'announcement', label: 'Announcement', icon: Bell,       color: 'bg-amber-500' },
  { value: 'event',        label: 'Event',        icon: Calendar,   color: 'bg-purple-500' },
  { value: 'notice',       label: 'Notice',       icon: AlertTriangle, color: 'bg-red-500' },
]

const STATUS_BADGE = {
  draft:       'badge-slate',
  published:   'badge-green',
  unpublished: 'badge-amber',
  archived:    'badge-red',
}

// ── Create / Edit Modal ─────────────────────────────────────────
function ContentModal({ item, onClose }) {
  const qc = useQueryClient()
  const isEdit = !!item

  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: item ? {
      type:            item.type,
      title:           item.title,
      body:            item.body,
      category:        item.category || '',
      cover_image_url: item.cover_image_url || '',
      is_urgent:       item.is_urgent,
      status:          item.status,
      publish_date:    item.publish_date ? item.publish_date.slice(0, 16) : '',
    } : {
      type: 'news', status: 'draft', is_urgent: false,
    },
  })

  const mutation = useMutation({
    mutationFn: (data) => isEdit
      ? api.patch(`/content/manage/${item.id}/`, data)
      : api.post('/content/manage/', data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['content'] })
      toast.success(isEdit ? 'Content updated.' : 'Content created.')
      onClose()
    },
    onError: (err) => toast.error(err?.response?.data?.detail || 'Save failed.'),
  })

  return (
    <div className="modal-overlay">
      <div className="modal-box max-w-2xl">
        <div className="modal-header">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center">
              <FileText size={16} className="text-blue-600" />
            </div>
            <div>
              <div className="font-bold text-navy">{isEdit ? 'Edit Content' : 'New Content'}</div>
              <div className="text-xs text-slate-400">
                {isEdit ? `Editing: ${item.title}` : 'Create a new article, announcement or event'}
              </div>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
        </div>

        <form onSubmit={handleSubmit(d => mutation.mutate(d))}>
          <div className="modal-body space-y-4 max-h-[65vh] overflow-y-auto">

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="field-label">Type *</label>
                <select className="input" {...register('type', { required: true })}>
                  {TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>
              <div>
                <label className="field-label">Status</label>
                <select className="input" {...register('status')}>
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="unpublished">Unpublished</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            </div>

            <div>
              <label className="field-label">Title *</label>
              <input className={`input ${errors.title ? 'input-error' : ''}`}
                placeholder="Article or announcement title"
                {...register('title', { required: 'Title is required' })} />
              {errors.title && <p className="text-red-500 text-xs mt-1">{errors.title.message}</p>}
            </div>

            <div>
              <label className="field-label">Body *</label>
              <textarea rows={6} className={`input resize-none ${errors.body ? 'input-error' : ''}`}
                placeholder="Write the full content here…"
                {...register('body', { required: 'Body is required' })} />
              {errors.body && <p className="text-red-500 text-xs mt-1">{errors.body.message}</p>}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="field-label">Category</label>
                <input className="input" placeholder="e.g. Achievement, Campus, Sports"
                  {...register('category')} />
              </div>
              <div>
                <label className="field-label">Cover Image URL</label>
                <input className="input" placeholder="https://…"
                  {...register('cover_image_url')} />
              </div>
              <div>
                <label className="field-label">Publish Date</label>
                <input type="datetime-local" className="input"
                  {...register('publish_date')} />
              </div>
              <div className="flex items-center gap-3 mt-6">
                <input type="checkbox" id="is_urgent" className="w-4 h-4 accent-red-500"
                  {...register('is_urgent')} />
                <label htmlFor="is_urgent" className="text-sm text-slate-700 font-medium">
                  Mark as Urgent
                </label>
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="submit" disabled={mutation.isPending} className="btn-primary">
              {mutation.isPending ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Content'}
            </button>
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Main page ───────────────────────────────────────────────────
export default function ContentManager() {
  const [showNew,   setShowNew]   = useState(false)
  const [editing,   setEditing]   = useState(null)
  const [typeFilter,setTypeFilter]= useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [search,    setSearch]    = useState('')

  const qc = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['content', typeFilter, statusFilter],
    queryFn:  () => api.get('/content/manage/', {
      params: {
        ...(typeFilter   ? { type:   typeFilter }   : {}),
        ...(statusFilter ? { status: statusFilter } : {}),
      },
    }),
  })
  const items = data?.data?.results || data?.data || []

  const filtered = items.filter(i =>
    !search || i.title.toLowerCase().includes(search.toLowerCase())
  )

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/content/manage/${id}/`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['content'] }); toast.success('Deleted.') },
    onError: () => toast.error('Delete failed.'),
  })

  const quickStatus = useMutation({
    mutationFn: ({ id, status }) => api.patch(`/content/manage/${id}/`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['content'] }),
    onError: () => toast.error('Status update failed.'),
  })

  const counts = {
    total:       items.length,
    published:   items.filter(i => i.status === 'published').length,
    draft:       items.filter(i => i.status === 'draft').length,
    unpublished: items.filter(i => i.status === 'unpublished').length,
  }

  return (
    <div className="space-y-5 max-w-6xl">

      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Content Manager</h1>
          <p className="page-subtitle">Manage news, announcements, events and notices for the public website</p>
        </div>
        <button onClick={() => setShowNew(true)} className="btn-primary">
          <Plus size={15} /> New Content
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total',       value: counts.total,       color: 'bg-navy' },
          { label: 'Published',   value: counts.published,   color: 'bg-teal-500' },
          { label: 'Draft',       value: counts.draft,       color: 'bg-slate-400' },
          { label: 'Unpublished', value: counts.unpublished, color: 'bg-amber-500' },
        ].map(s => (
          <div key={s.label} className="card-tight flex items-center gap-3">
            <div className={`w-9 h-9 rounded-lg ${s.color} flex items-center justify-center`}>
              <FileText size={15} className="text-white" />
            </div>
            <div>
              <div className="text-xl font-bold text-navy">{s.value}</div>
              <div className="text-xs text-slate-400">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="card p-0 overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-wrap items-center gap-3">
          {/* Type filter */}
          <div className="flex gap-1.5">
            <button onClick={() => setTypeFilter('')}
              className={clsx('px-3 py-1.5 text-xs font-semibold transition-colors',
                !typeFilter ? 'bg-navy text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-navy hover:text-navy')}>
              All
            </button>
            {TYPES.map(t => (
              <button key={t.value} onClick={() => setTypeFilter(typeFilter === t.value ? '' : t.value)}
                className={clsx('flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold transition-colors',
                  typeFilter === t.value ? 'bg-navy text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-navy hover:text-navy')}>
                <t.icon size={11} /> {t.label}
              </button>
            ))}
          </div>

          {/* Status filter */}
          <select className="input max-w-[160px] py-1.5 text-sm"
            value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="unpublished">Unpublished</option>
            <option value="archived">Archived</option>
          </select>

          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className="input pl-8 py-1.5 text-sm w-48" placeholder="Search titles…"
              value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <span className="text-xs text-slate-400 ml-auto">{filtered.length} items</span>
        </div>

        {isLoading ? (
          <div className="p-8 animate-pulse space-y-3">{[1,2,3,4].map(i => <div key={i} className="h-12 bg-slate-100 rounded" />)}</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Type</th>
                <th>Category</th>
                <th>Urgent</th>
                <th>Status</th>
                <th>Published</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(item => {
                const typeCfg = TYPES.find(t => t.value === item.type)
                return (
                  <tr key={item.id}>
                    <td>
                      <div className="font-semibold text-navy max-w-xs truncate">{item.title}</div>
                      <div className="text-xs text-slate-400 mt-0.5 line-clamp-1">{item.body?.slice(0, 60)}…</div>
                    </td>
                    <td>
                      {typeCfg && (
                        <span className={`inline-flex items-center gap-1.5 text-xs font-semibold
                                         ${typeCfg.color} text-white px-2.5 py-1 rounded-full`}>
                          <typeCfg.icon size={10} /> {typeCfg.label}
                        </span>
                      )}
                    </td>
                    <td className="text-slate-500 text-sm">{item.category || '—'}</td>
                    <td>
                      {item.is_urgent
                        ? <span className="badge badge-red"><AlertTriangle size={10} /> Urgent</span>
                        : <span className="text-slate-300 text-xs">—</span>
                      }
                    </td>
                    <td>
                      <span className={`badge ${STATUS_BADGE[item.status] ?? 'badge-slate'} capitalize`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="text-slate-400 text-xs">
                      {item.publish_date ? new Date(item.publish_date).toLocaleDateString() : '—'}
                    </td>
                    <td>
                      <div className="flex items-center gap-1.5">
                        {/* Quick publish/unpublish */}
                        {item.status === 'draft' || item.status === 'unpublished' ? (
                          <button
                            onClick={() => quickStatus.mutate({ id: item.id, status: 'published' })}
                            className="btn-secondary btn-sm text-teal-600 hover:bg-teal-50 flex items-center gap-1"
                            title="Publish">
                            <Globe size={12} /> Publish
                          </button>
                        ) : item.status === 'published' ? (
                          <button
                            onClick={() => quickStatus.mutate({ id: item.id, status: 'unpublished' })}
                            className="btn-secondary btn-sm text-amber-600 hover:bg-amber-50 flex items-center gap-1"
                            title="Unpublish">
                            <EyeOff size={12} /> Unpublish
                          </button>
                        ) : null}
                        <button onClick={() => setEditing(item)}
                          className="btn-secondary btn-sm flex items-center gap-1">
                          <Edit2 size={12} /> Edit
                        </button>
                        <button
                          onClick={() => window.confirm(`Delete "${item.title}"?`) && deleteMutation.mutate(item.id)}
                          className="btn-secondary btn-sm text-red-500 hover:bg-red-50">
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-16">
                    <FileText size={36} className="mx-auto text-slate-200 mb-3" />
                    <div className="font-semibold text-slate-400">No content found</div>
                    {!search && !typeFilter && !statusFilter && (
                      <button onClick={() => setShowNew(true)} className="btn-primary mx-auto mt-4">
                        <Plus size={15} /> Create First Article
                      </button>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {showNew && <ContentModal onClose={() => setShowNew(false)} />}
      {editing  && <ContentModal item={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}
