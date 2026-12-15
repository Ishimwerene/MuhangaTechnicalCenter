import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import {
  UserCog, Plus, Search, X, Edit2, KeyRound,
  CheckCircle2, XCircle, ShieldCheck, GraduationCap,
  Users, UserCheck, Clock,
} from 'lucide-react'
import api from '@/api/client'
import clsx from 'clsx'
import Pagination, { usePagination } from '@/components/ui/Pagination'

const ROLES = [
  { value: 'system_admin', label: 'System Admin',   color: 'badge-red' },
  { value: 'school_admin', label: 'School Admin',   color: 'badge-blue' },
  { value: 'dos',          label: 'Director of Studies', color: 'badge-amber' },
  { value: 'teacher',      label: 'Teacher',        color: 'badge-teal' },
]

function roleBadge(role) {
  const r = ROLES.find(x => x.value === role)
  return <span className={`badge ${r?.color ?? 'badge-slate'}`}>{r?.label ?? role}</span>
}

// ── New Account Modal ───────────────────────────────────────────
function NewAccountModal({ onClose }) {
  const qc = useQueryClient()
  const { register, handleSubmit, formState: { errors } } = useForm({ defaultValues: { role: 'teacher' } })

  const mutation = useMutation({
    mutationFn: (data) => api.post('/users/', data),
    onSuccess:  () => { qc.invalidateQueries({ queryKey: ['users'] }); toast.success('Account created.'); onClose() },
    onError:    (err) => {
      const d = err?.response?.data
      toast.error(d?.username?.[0] || d?.email?.[0] || d?.detail || 'Failed to create account.')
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
              <div className="font-bold text-navy">New Staff Account</div>
              <div className="text-xs text-slate-400">Create a new login account</div>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit(d => mutation.mutate(d))}>
          <div className="modal-body space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="field-label">Full Name *</label>
                <input className={`input ${errors.full_name ? 'input-error' : ''}`}
                  placeholder="Full name"
                  {...register('full_name', { required: 'Required' })} />
                {errors.full_name && <p className="text-red-500 text-xs mt-1">{errors.full_name.message}</p>}
              </div>
              <div>
                <label className="field-label">Username *</label>
                <input className={`input ${errors.username ? 'input-error' : ''}`}
                  placeholder="username"
                  {...register('username', { required: 'Required' })} />
                {errors.username && <p className="text-red-500 text-xs mt-1">{errors.username.message}</p>}
              </div>
              <div>
                <label className="field-label">Email *</label>
                <input type="email" className={`input ${errors.email ? 'input-error' : ''}`}
                  placeholder="email@school.com"
                  {...register('email', { required: 'Required' })} />
                {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
              </div>
              <div>
                <label className="field-label">Password *</label>
                <input type="password" className={`input ${errors.password ? 'input-error' : ''}`}
                  placeholder="Min. 8 characters"
                  {...register('password', { required: 'Required', minLength: { value: 8, message: 'Min 8 chars' } })} />
                {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>}
              </div>
              <div>
                <label className="field-label">Role *</label>
                <select className="input" {...register('role', { required: true })}>
                  {ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                </select>
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button type="submit" disabled={mutation.isPending} className="btn-primary">
              {mutation.isPending ? 'Creating…' : 'Create Account'}
            </button>
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Edit Role Modal ─────────────────────────────────────────────
function EditRoleModal({ user, onClose }) {
  const qc = useQueryClient()
  const { register, handleSubmit } = useForm({ defaultValues: { role: user.role } })

  const mutation = useMutation({
    mutationFn: (data) => api.patch(`/users/${user.id}/`, { role: data.role }),
    onSuccess:  () => { qc.invalidateQueries({ queryKey: ['users'] }); toast.success('Role updated.'); onClose() },
    onError:    () => toast.error('Failed to update role.'),
  })

  return (
    <div className="modal-overlay">
      <div className="modal-box max-w-sm">
        <div className="modal-header">
          <div className="font-bold text-navy">Change Role</div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit(d => mutation.mutate(d))}>
          <div className="modal-body space-y-3">
            <p className="text-sm text-slate-500">
              Changing role for <strong className="text-navy">{user.full_name}</strong>
            </p>
            <div>
              <label className="field-label">New Role</label>
              <select className="input" {...register('role')}>
                {ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
            </div>
          </div>
          <div className="modal-footer">
            <button type="submit" disabled={mutation.isPending} className="btn-primary">
              {mutation.isPending ? 'Saving…' : 'Save Role'}
            </button>
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Change Password Modal ───────────────────────────────────────
function ChangePasswordModal({ user, onClose }) {
  const { register, handleSubmit, formState: { errors } } = useForm()

  const mutation = useMutation({
    mutationFn: (data) => api.post(`/users/${user.id}/change_password/`, data),
    onSuccess:  () => { toast.success('Password changed.'); onClose() },
    onError:    (err) => toast.error(err?.response?.data?.detail || 'Failed to change password.'),
  })

  return (
    <div className="modal-overlay">
      <div className="modal-box max-w-sm">
        <div className="modal-header">
          <div className="flex items-center gap-3">
            <KeyRound size={18} className="text-amber-500" />
            <div className="font-bold text-navy">Change Password</div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit(d => mutation.mutate(d))}>
          <div className="modal-body space-y-4">
            <p className="text-sm text-slate-500">
              Set a new password for <strong className="text-navy">{user.full_name}</strong>
            </p>
            <div>
              <label className="field-label">Current Password *</label>
              <input type="password" className={`input ${errors.old_password ? 'input-error' : ''}`}
                {...register('old_password', { required: 'Required' })} />
              {errors.old_password && <p className="text-red-500 text-xs mt-1">{errors.old_password.message}</p>}
            </div>
            <div>
              <label className="field-label">New Password *</label>
              <input type="password" className={`input ${errors.new_password ? 'input-error' : ''}`}
                placeholder="Min. 8 characters"
                {...register('new_password', { required: 'Required', minLength: { value: 8, message: 'Min 8 chars' } })} />
              {errors.new_password && <p className="text-red-500 text-xs mt-1">{errors.new_password.message}</p>}
            </div>
          </div>
          <div className="modal-footer">
            <button type="submit" disabled={mutation.isPending} className="btn-primary">
              {mutation.isPending ? 'Saving…' : 'Change Password'}
            </button>
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Main Page ───────────────────────────────────────────────────
export default function UserAccounts() {
  const [showNew,       setShowNew]       = useState(false)
  const [editingRole,   setEditingRole]   = useState(null)
  const [changingPass,  setChangingPass]  = useState(null)
  const [roleFilter,    setRoleFilter]    = useState('all')
  const [search,        setSearch]        = useState('')

  const qc = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['users'],
    queryFn:  () => api.get('/users/'),
  })
  const users = data?.data?.results || data?.data || []

  const toggleActive = useMutation({
    mutationFn: (u) => u.is_active
      ? api.post(`/users/${u.id}/deactivate/`)
      : api.patch(`/users/${u.id}/`, { is_active: true }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['users'] }); toast.success('Account updated.') },
    onError:   () => toast.error('Failed to update account.'),
  })

  const filtered = users.filter(u => {
    const matchRole   = roleFilter === 'all' || u.role === roleFilter
    const matchSearch = !search ||
      u.full_name?.toLowerCase().includes(search.toLowerCase()) ||
      u.username?.toLowerCase().includes(search.toLowerCase())
    return matchRole && matchSearch
  })

  const { page, setPage, pageCount, paginated } = usePagination(filtered, 25)

  const roleCounts = ROLES.reduce((acc, r) => ({
    ...acc,
    [r.value]: users.filter(u => u.role === r.value).length,
  }), {})

  return (
    <div className="space-y-5 max-w-6xl">

      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">User Accounts</h1>
          <p className="page-subtitle">Manage staff login accounts and system roles</p>
        </div>
        <button onClick={() => setShowNew(true)} className="btn-primary">
          <Plus size={15} /> New Account
        </button>
      </div>

      {/* Role filter tabs */}
      <div className="flex gap-2 overflow-x-auto">
        {[{ value: 'all', label: `All (${users.length})` },
          ...ROLES.map(r => ({ value: r.value, label: `${r.label} (${roleCounts[r.value] ?? 0})` }))
        ].map(tab => (
          <button key={tab.value} onClick={() => setRoleFilter(tab.value)}
            className={clsx(
              'flex-shrink-0 px-4 py-1.5 text-xs font-semibold transition-colors',
              roleFilter === tab.value
                ? 'bg-navy text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:border-navy hover:text-navy'
            )}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Table card */}
      <div className="card p-0 overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className="input pl-9 py-1.5 text-sm" placeholder="Search by name or username…"
              value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <span className="text-xs text-slate-400">{filtered.length} accounts</span>
        </div>

        {isLoading ? (
          <div className="p-8">
            <div className="animate-pulse space-y-3">
              {[1,2,3,4].map(i => <div key={i} className="h-10 bg-slate-100 rounded" />)}
            </div>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Username</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Last Login</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {paginated.map(u => (
                <tr key={u.id}>
                  <td>
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-navy/10 flex items-center justify-center
                                      text-navy text-xs font-bold flex-shrink-0">
                        {u.full_name?.[0]?.toUpperCase()}
                      </div>
                      <span className="font-semibold text-navy">{u.full_name}</span>
                    </div>
                  </td>
                  <td className="font-mono text-xs text-slate-500">{u.username}</td>
                  <td className="text-slate-500 text-xs">{u.email}</td>
                  <td>{roleBadge(u.role)}</td>
                  <td>
                    {u.is_active !== false
                      ? <span className="badge badge-green"><CheckCircle2 size={10} /> Active</span>
                      : <span className="badge badge-red"><XCircle size={10} /> Inactive</span>
                    }
                  </td>
                  <td className="text-slate-400 text-xs">
                    {u.last_login
                      ? new Date(u.last_login).toLocaleDateString()
                      : <span className="text-slate-300">Never</span>
                    }
                  </td>
                  <td>
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => setEditingRole(u)}
                        title="Change role"
                        className="btn-secondary btn-sm">
                        <Edit2 size={12} />
                      </button>
                      <button onClick={() => setChangingPass(u)}
                        title="Change password"
                        className="btn-secondary btn-sm">
                        <KeyRound size={12} />
                      </button>
                      <button
                        onClick={() => toggleActive.mutate(u)}
                        title={u.is_active !== false ? 'Deactivate' : 'Activate'}
                        className={clsx('btn-sm', u.is_active !== false ? 'btn-secondary text-red-500 hover:bg-red-50' : 'btn-secondary text-teal-500 hover:bg-teal-50')}>
                        {u.is_active !== false ? <XCircle size={12} /> : <CheckCircle2 size={12} />}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-16">
                    <UserCog size={36} className="mx-auto text-slate-200 mb-3" />
                    <div className="font-semibold text-slate-400">No accounts found</div>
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

      {showNew       && <NewAccountModal onClose={() => setShowNew(false)} />}
      {editingRole   && <EditRoleModal user={editingRole} onClose={() => setEditingRole(null)} />}
      {changingPass  && <ChangePasswordModal user={changingPass} onClose={() => setChangingPass(null)} />}
    </div>
  )
}
