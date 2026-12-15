import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import {
  UserCheck, Plus, Search, X, Edit2,
  Mail, Phone, Hash, CheckCircle2, XCircle, Eye, EyeOff, Sparkles,
} from 'lucide-react'
import api from '@/api/client'
import { getTeachers, updateTeacher, getNextEmployeeNumber } from '@/api/academic'
import Pagination, { usePagination } from '@/components/ui/Pagination'

// ── Add Teacher Modal — single form, one atomic API call ────────
function AddTeacherModal({ onClose }) {
  const qc = useQueryClient()
  const [showPass, setShowPass] = useState(false)

  const { register, handleSubmit, formState: { errors } } = useForm()

  // Fetch next auto-generated employee number for preview
  const { data: nextEmpData } = useQuery({
    queryKey: ['next-employee-number'],
    queryFn:  getNextEmployeeNumber,
    staleTime: 0,
  })
  const previewEmpNumber = nextEmpData?.data?.employee_number ?? '…'

  const mutation = useMutation({
    mutationFn: (data) =>
      api.post('/academic/teachers/create-with-account/', {
        full_name:       data.full_name.trim(),
        username:        data.username.trim(),
        email:           data.email.trim(),
        password:        data.password,
        employee_number: data.employee_number?.trim() || '',
        phone:           data.phone?.trim()           || '',
        specialisation:  data.specialisation?.trim()  || '',
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['teachers'] })
      toast.success('Teacher account created successfully.')
      onClose()
    },
    onError: (err) => {
      const d = err?.response?.data
      if (d?.username)        toast.error(`Username: ${d.username[0]}`)
      else if (d?.email)      toast.error(`Email: ${d.email[0]}`)
      else if (d?.password)   toast.error(`Password: ${d.password[0]}`)
      else if (d?.full_name)  toast.error(`Name: ${d.full_name[0]}`)
      else                    toast.error(d?.detail || 'Failed to create teacher. Please try again.')
    },
  })

  return (
    <div className="modal-overlay">
      <div className="modal-box">
        <div className="modal-header">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-teal-50 flex items-center justify-center">
              <Plus size={18} className="text-teal-600" />
            </div>
            <div>
              <div className="font-bold text-navy">Add New Teacher</div>
              <div className="text-xs text-slate-400">
                Creates a login account and teacher profile in one step
              </div>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit(d => mutation.mutate(d))}>
          <div className="modal-body space-y-4">

            {/* Account section */}
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider pb-1 border-b border-slate-100">
              Login Account
            </div>

            <div>
              <label className="field-label">Full Name *</label>
              <input
                className={`input ${errors.full_name ? 'input-error' : ''}`}
                placeholder="e.g. Uwimana Jean"
                {...register('full_name', { required: 'Full name is required' })}
              />
              {errors.full_name && (
                <p className="text-red-500 text-xs mt-1">{errors.full_name.message}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="field-label">Username *</label>
                <input
                  className={`input ${errors.username ? 'input-error' : ''}`}
                  placeholder="e.g. uwimana.jean"
                  autoComplete="off"
                  {...register('username', {
                    required: 'Username is required',
                    pattern: {
                      value: /^[a-zA-Z0-9._@+-]+$/,
                      message: 'Letters, numbers, . _ @ + - only',
                    },
                  })}
                />
                {errors.username && (
                  <p className="text-red-500 text-xs mt-1">{errors.username.message}</p>
                )}
              </div>
              <div>
                <label className="field-label">Email *</label>
                <input
                  type="email"
                  className={`input ${errors.email ? 'input-error' : ''}`}
                  placeholder="teacher@school.com"
                  autoComplete="off"
                  {...register('email', { required: 'Email is required' })}
                />
                {errors.email && (
                  <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>
                )}
              </div>
            </div>

            <div>
              <label className="field-label">Password *</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  className={`input pr-10 ${errors.password ? 'input-error' : ''}`}
                  placeholder="Minimum 8 characters"
                  autoComplete="new-password"
                  {...register('password', {
                    required: 'Password is required',
                    minLength: { value: 8, message: 'Minimum 8 characters' },
                  })}
                />
                <button type="button"
                  onClick={() => setShowPass(s => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {errors.password && (
                <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>
              )}
            </div>

            {/* Profile section */}
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider pb-1 border-b border-slate-100 mt-2">
              Teacher Profile <span className="font-normal normal-case">(optional)</span>
            </div>

            {/* Auto-generated employee number */}
            <div>
              <label className="field-label">Employee Number</label>
              <div className="flex items-center gap-3 bg-teal-50 border border-teal-200 px-4 py-2.5 rounded-lg">
                <Sparkles size={15} className="text-teal-500 flex-shrink-0" />
                <div>
                  <span className="font-bold text-navy font-mono tracking-wider">
                    {previewEmpNumber}
                  </span>
                  <span className="text-teal-600 text-xs ml-3 font-medium">
                    Auto-generated · assigned on save
                  </span>
                </div>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Format: <code className="bg-slate-100 px-1 rounded">MTC-EMP001</code> — sequential, unique
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="field-label">Phone Number</label>
                <input
                  className="input"
                  placeholder="+250 7XX XXX XXX"
                  {...register('phone')}
                />
              </div>
              <div>
                <label className="field-label">Specialisation</label>
                <input
                  className="input"
                  placeholder="e.g. Software Development"
                  {...register('specialisation')}
                />
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="submit"
              disabled={mutation.isPending}
              className="btn-primary"
            >
              {mutation.isPending
                ? 'Creating teacher…'
                : 'Create Teacher'}
            </button>
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Edit Teacher Modal ──────────────────────────────────────────
function EditTeacherModal({ teacher, onClose }) {
  const qc = useQueryClient()
  const { register, handleSubmit } = useForm({
    defaultValues: {
      employee_number: teacher.employee_number || '',
      phone:           teacher.phone           || '',
      specialisation:  teacher.specialisation  || '',
      is_active:       teacher.is_active !== false,
    },
  })

  const mutation = useMutation({
    mutationFn: (data) => updateTeacher(teacher.id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['teachers'] })
      toast.success('Teacher updated.')
      onClose()
    },
    onError: () => toast.error('Update failed.'),
  })

  return (
    <div className="modal-overlay">
      <div className="modal-box max-w-md">
        <div className="modal-header">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center">
              <Edit2 size={16} className="text-blue-600" />
            </div>
            <div>
              <div className="font-bold text-navy">Edit Teacher</div>
              <div className="text-xs text-slate-400">{teacher.full_name}</div>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit(d => mutation.mutate(d))}>
          <div className="modal-body space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="field-label">Employee Number</label>
                <input className="input" {...register('employee_number')} />
              </div>
              <div>
                <label className="field-label">Phone</label>
                <input className="input" {...register('phone')} />
              </div>
            </div>
            <div>
              <label className="field-label">Specialisation</label>
              <input className="input" {...register('specialisation')} />
            </div>
            <div className="flex items-center gap-3 pt-1">
              <input
                type="checkbox"
                id="is_active_edit"
                className="w-4 h-4 accent-teal-500"
                {...register('is_active')}
              />
              <label htmlFor="is_active_edit" className="text-sm text-slate-700">
                Account active
              </label>
            </div>
          </div>
          <div className="modal-footer">
            <button type="submit" disabled={mutation.isPending} className="btn-primary">
              {mutation.isPending ? 'Saving…' : 'Save Changes'}
            </button>
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Main Page ───────────────────────────────────────────────────
export default function Teachers() {
  const [showAdd, setShowAdd] = useState(false)
  const [editing, setEditing] = useState(null)
  const [search,  setSearch]  = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['teachers'],
    queryFn:  getTeachers,
  })
  const teachers = data?.data?.results || data?.data || []

  const filtered = teachers.filter(t =>
    !search ||
    t.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    t.email?.toLowerCase().includes(search.toLowerCase()) ||
    t.specialisation?.toLowerCase().includes(search.toLowerCase())
  )

  const { page, setPage, pageCount, paginated } = usePagination(filtered, 25)
  const active = teachers.filter(t => t.is_active !== false).length

  return (
    <div className="space-y-5 max-w-6xl">

      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Teachers</h1>
          <p className="page-subtitle">Manage teaching staff and class assignments</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-primary">
          <Plus size={15} /> Add Teacher
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Total Teachers', value: teachers.length, color: 'bg-navy' },
          { label: 'Active',         value: active,          color: 'bg-teal-500' },
          { label: 'Inactive',       value: teachers.length - active, color: 'bg-slate-400' },
        ].map(s => (
          <div key={s.label} className="card-tight flex items-center gap-3">
            <div className={`w-9 h-9 rounded-lg ${s.color} flex items-center justify-center`}>
              <UserCheck size={16} className="text-white" />
            </div>
            <div>
              <div className="text-xl font-bold text-navy">{s.value}</div>
              <div className="text-xs text-slate-400">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              className="input pl-9 py-1.5 text-sm"
              placeholder="Search by name, email or specialisation…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <span className="text-xs text-slate-400 ml-auto">{filtered.length} teachers</span>
        </div>

        {isLoading ? (
          <div className="p-8">
            <div className="animate-pulse space-y-3">
              {[1,2,3].map(i => <div key={i} className="h-12 bg-slate-100 rounded" />)}
            </div>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Username</th>
                <th>Email</th>
                <th>Employee No.</th>
                <th>Specialisation</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {paginated.map(t => (
                <tr key={t.id}>
                  <td>
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-teal-100 flex items-center
                                      justify-center text-teal-700 text-xs font-bold flex-shrink-0">
                        {t.full_name?.[0]?.toUpperCase() ?? '?'}
                      </div>
                      <span className="font-semibold text-navy">{t.full_name}</span>
                    </div>
                  </td>
                  <td className="text-slate-500 font-mono text-xs">{t.username}</td>
                  <td>
                    <div className="flex items-center gap-1.5 text-slate-500 text-sm">
                      <Mail size={12} className="text-slate-300 flex-shrink-0" />
                      {t.email}
                    </div>
                  </td>
                  <td>
                    {t.employee_number
                      ? (
                        <div className="flex items-center gap-1 text-slate-500">
                          <Hash size={11} className="text-slate-300" />{t.employee_number}
                        </div>
                      )
                      : <span className="text-slate-300">—</span>
                    }
                  </td>
                  <td className="text-slate-500">{t.specialisation || '—'}</td>
                  <td>
                    {t.is_active !== false
                      ? <span className="badge badge-green"><CheckCircle2 size={10} /> Active</span>
                      : <span className="badge badge-red"><XCircle size={10} /> Inactive</span>
                    }
                  </td>
                  <td>
                    <button
                      onClick={() => setEditing(t)}
                      className="btn-secondary btn-sm flex items-center gap-1"
                    >
                      <Edit2 size={12} /> Edit
                    </button>
                  </td>
                </tr>
              ))}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-16">
                    <UserCheck size={36} className="mx-auto text-slate-200 mb-3" />
                    <div className="font-semibold text-slate-400">No teachers found</div>
                    <p className="text-xs text-slate-300 mt-1">
                      {search
                        ? 'Try a different search term.'
                        : 'Add your first teacher to get started.'}
                    </p>
                    {!search && (
                      <button onClick={() => setShowAdd(true)} className="btn-primary mx-auto mt-4">
                        <Plus size={15} /> Add Teacher
                      </button>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
        <div className="px-4">
          <Pagination page={page} pageCount={pageCount} onPage={setPage} total={filtered.length} pageSize={25} />
        </div>
      </div>

      {showAdd && <AddTeacherModal onClose={() => setShowAdd(false)} />}
      {editing  && <EditTeacherModal teacher={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}