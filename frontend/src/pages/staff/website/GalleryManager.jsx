import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import {
  Image, Plus, X, Trash2, Edit2, Search,
  CheckCircle2, ExternalLink, AlertTriangle,
} from 'lucide-react'
import api from '@/api/client'
import clsx from 'clsx'

const CATEGORIES = ['Campus', 'Students', 'Workshops', 'Classrooms', 'Events', 'Sports', 'Other']

// ── Add / Edit Image Modal ──────────────────────────────────────
function ImageModal({ item, onClose }) {
  const qc = useQueryClient()
  const isEdit = !!item

  const { register, handleSubmit, watch, formState: { errors } } = useForm({
    defaultValues: item
      ? { title: item.title, url: item.url, category: item.category, caption: item.caption || '' }
      : { category: 'Campus' },
  })

  const previewUrl = watch('url', '')

  const mutation = useMutation({
    mutationFn: (data) => isEdit
      ? api.patch(`/content/gallery/${item.id}/`, data)
      : api.post('/content/gallery/', data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['gallery'] })
      toast.success(isEdit ? 'Image updated.' : 'Image added.')
      onClose()
    },
    onError: (err) => toast.error(err?.response?.data?.detail || 'Save failed.'),
  })

  return (
    <div className="modal-overlay">
      <div className="modal-box max-w-lg">
        <div className="modal-header">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-purple-50 flex items-center justify-center">
              <Image size={16} className="text-purple-600" />
            </div>
            <div>
              <div className="font-bold text-navy">{isEdit ? 'Edit Image' : 'Add Gallery Image'}</div>
              <div className="text-xs text-slate-400">Provide the image URL and details</div>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
        </div>

        <form onSubmit={handleSubmit(d => mutation.mutate(d))}>
          <div className="modal-body space-y-4">

            <div>
              <label className="field-label">Image URL *</label>
              <input className={`input ${errors.url ? 'input-error' : ''}`}
                placeholder="https://your-server.com/photos/image.jpg"
                {...register('url', { required: 'Image URL is required' })} />
              {errors.url && <p className="text-red-500 text-xs mt-1">{errors.url.message}</p>}
              <p className="text-xs text-slate-400 mt-1">
                Upload the photo to your server or cloud storage and paste the URL here.
              </p>
            </div>

            {/* Preview */}
            {previewUrl && (
              <div className="relative aspect-video bg-slate-100 overflow-hidden rounded-lg">
                <img src={previewUrl} alt="Preview"
                  className="w-full h-full object-cover"
                  onError={e => { e.target.style.display = 'none' }} />
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="field-label">Title *</label>
                <input className={`input ${errors.title ? 'input-error' : ''}`}
                  placeholder="Photo title"
                  {...register('title', { required: 'Title is required' })} />
                {errors.title && <p className="text-red-500 text-xs mt-1">{errors.title.message}</p>}
              </div>
              <div>
                <label className="field-label">Category</label>
                <select className="input" {...register('category')}>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label className="field-label">Caption</label>
              <input className="input" placeholder="Optional caption shown below the photo"
                {...register('caption')} />
            </div>
          </div>

          <div className="modal-footer">
            <button type="submit" disabled={mutation.isPending} className="btn-primary">
              {mutation.isPending ? 'Saving…' : isEdit ? 'Save Changes' : 'Add Image'}
            </button>
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Main Page ───────────────────────────────────────────────────
export default function GalleryManager() {
  const [showAdd,    setShowAdd]    = useState(false)
  const [editing,    setEditing]    = useState(null)
  const [catFilter,  setCatFilter]  = useState('')
  const [search,     setSearch]     = useState('')
  const qc = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['gallery', catFilter],
    queryFn:  () => api.get('/content/gallery/', { params: catFilter ? { category: catFilter } : {} }),
  })
  const images = data?.data?.results || data?.data || []

  const filtered = images.filter(i =>
    !search || i.title?.toLowerCase().includes(search.toLowerCase()) || i.category?.toLowerCase().includes(search.toLowerCase())
  )

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/content/gallery/${id}/`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['gallery'] }); toast.success('Image removed.') },
    onError: () => toast.error('Delete failed.'),
  })

  return (
    <div className="space-y-5 max-w-6xl">

      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Gallery Manager</h1>
          <p className="page-subtitle">Manage school photo gallery shown on the public website</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-primary">
          <Plus size={15} /> Add Image
        </button>
      </div>

      {/* Upload note */}
      <div className="alert-info flex gap-3">
        <AlertTriangle size={16} className="text-blue-500 flex-shrink-0 mt-0.5" />
        <div className="text-sm">
          <strong>How to add photos:</strong> Upload images to your server, cloud storage (Google Drive, Cloudinary, etc.)
          or the <code className="bg-blue-100 px-1 rounded">backend/media/</code> folder, then paste the URL here.
          Images must have appropriate consent from MTC management before publishing.
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="card-tight flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-purple-500 flex items-center justify-center">
            <Image size={15} className="text-white" />
          </div>
          <div>
            <div className="text-xl font-bold text-navy">{images.length}</div>
            <div className="text-xs text-slate-400">Total Images</div>
          </div>
        </div>
        {CATEGORIES.slice(0, 3).map(cat => (
          <div key={cat} className="card-tight">
            <div className="text-lg font-bold text-navy">{images.filter(i => i.category === cat).length}</div>
            <div className="text-xs text-slate-400">{cat}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="card p-0 overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-wrap items-center gap-3">
          <div className="flex gap-1.5 overflow-x-auto">
            <button onClick={() => setCatFilter('')}
              className={clsx('flex-shrink-0 px-3 py-1.5 text-xs font-semibold transition-colors',
                !catFilter ? 'bg-navy text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-navy hover:text-navy')}>
              All
            </button>
            {CATEGORIES.map(c => (
              <button key={c} onClick={() => setCatFilter(catFilter === c ? '' : c)}
                className={clsx('flex-shrink-0 px-3 py-1.5 text-xs font-semibold transition-colors',
                  catFilter === c ? 'bg-navy text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-navy hover:text-navy')}>
                {c}
              </button>
            ))}
          </div>
          <div className="relative ml-auto">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className="input pl-8 py-1.5 text-sm w-44" placeholder="Search images…"
              value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <span className="text-xs text-slate-400">{filtered.length} images</span>
        </div>

        {isLoading ? (
          <div className="p-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 animate-pulse">
              {[1,2,3,4,5,6,7,8].map(i => <div key={i} className="aspect-square bg-slate-100 rounded" />)}
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <Image size={36} className="mx-auto text-slate-200 mb-3" />
            <div className="font-semibold text-slate-400">No images found</div>
            {!search && !catFilter && (
              <button onClick={() => setShowAdd(true)} className="btn-primary mx-auto mt-4">
                <Plus size={15} /> Add First Image
              </button>
            )}
          </div>
        ) : (
          <div className="p-4 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filtered.map(img => (
              <div key={img.id} className="group relative bg-slate-100 rounded-lg overflow-hidden aspect-square">
                {img.url ? (
                  <img src={img.url} alt={img.title}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    onError={e => { e.target.style.display = 'none' }} />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Image size={28} className="text-slate-300" />
                  </div>
                )}

                {/* Overlay on hover */}
                <div className="absolute inset-0 bg-navy/60 opacity-0 group-hover:opacity-100 transition-opacity
                                flex flex-col items-center justify-center gap-2 p-3">
                  <div className="text-white text-xs font-semibold text-center line-clamp-2">{img.title}</div>
                  <span className="bg-white/20 text-white text-xs px-2 py-0.5 rounded-full">{img.category}</span>
                  <div className="flex gap-2 mt-2">
                    <button onClick={() => setEditing(img)}
                      className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/40 flex items-center justify-center transition-colors">
                      <Edit2 size={13} className="text-white" />
                    </button>
                    {img.url && (
                      <a href={img.url} target="_blank" rel="noreferrer"
                        className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/40 flex items-center justify-center transition-colors">
                        <ExternalLink size={13} className="text-white" />
                      </a>
                    )}
                    <button onClick={() => window.confirm('Remove this image?') && deleteMutation.mutate(img.id)}
                      className="w-8 h-8 rounded-full bg-red-500/70 hover:bg-red-500 flex items-center justify-center transition-colors">
                      <Trash2 size={13} className="text-white" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showAdd  && <ImageModal onClose={() => setShowAdd(false)} />}
      {editing  && <ImageModal item={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}
