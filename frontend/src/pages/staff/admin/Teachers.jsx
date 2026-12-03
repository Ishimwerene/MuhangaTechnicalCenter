import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import {
  UserCheck, Plus, Search, X, Edit2, UserX, UserPlus,
  Mail, Phone, Hash, Briefcase, CheckCircle2, XCircle,
} from 'lucide-react'
import api from '@/api/client'
import { getTeachers, createTeacher, updateTeacher } from '@/api/academic'

// ── Add Teacher Modal ───────────────────────────────────────────
function AddTeacherModal({ onClose }) {
  const qc = useQueryClient()
  const [step, setStep]               = useState(1)
  const [createdUserId, setCreatedUserId] = useState(null)
  const [createdUserName, setCreatedUserName] = useState('')

  // One form for both steps
  const { register, handleSubmit, formState: { errors } } = useForm()

  // Step 1 — create user account
  const userMutation = useMutation({
    mutationFn: (data) => api.post('/users/', {
      full_name: data.full_name,
      username:  data.username,
      email:     data.email,
      password:  data.password,
      role:      'teacher',
    }),
    onSuccess: (res) => {
      setCreatedUserId(res.data.id)
      setCreatedUserName(res.data.full_name)
      setStep(2)
    },
    onError: (err) => {
      const d = err?.response?.data
      toast.error(d?.username?.[0] || d?.email?.[0] || d?.password?.[0] || d?.detail || 'Failed to create account.')
    },
  })

  // Step 2 — create teacher profile
  const profileMutation = useMutation({
    mutationFn: (data) => createTeacher({
      user:            createdUserId,
      employee_number: data.employee_number || '',
      phone:           data.phone || '',
      specialisation:  data.specialisation || '',
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['teachers'] })
      toast.success('Teacher added successfully.')
      onClose()
    },
    onError: (err) => {
      const d = err?.response?.data
      const msg = d?.user?.[0] || d?.detail || d?.non_field_errors?.[0] || 'Profile creation failed.'
      toast.error(msg)
    },
  })

  const onStep1Submit = (data) => userMutation.mutate(data)
  const onStep2Submit = (data) => profileMutation.mutate(data)

  return (
    <div className="modal-overlay">
      <div className="modal-box">
        <div className="modal-header">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-teal-50 flex items-center justify-center">
              <UserPlus size={18} className="text-teal-600" />
            </div>
            <div>
              <div className="font-bold text-navy">Add New Teacher</div>
              <div className="text-xs text-slate-400">
                Step {step} of 2 — {step === 1 ? 'Account details' : 'Teacher profile'}
              </div>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Step indicators */}
        <div className="flex border-b border-slate-100">
          {['Account Details', 'Teacher Profile'].map((s, i) => (
            <div key={i} className={`flex-1 text-center py-2.5 text-xs font-medium border-b-2 transition-colors
              ${step > i + 1  ? 'border-teal-500 text-teal-600' :
                step === i + 1 ? 'border-navy text-navy font-semibold' :
                'border-transparent text-slate-400'}`}>
              {i + 1}. {s}
            </div>
          ))}
        </div>

        {/* ── Step 1 ── */}
        {step === 1 && (
          <form onSubmit={handleSubmit(onStep1Submit)}>
            <div className="modal-body space-y-4">
              <div>
                <label className="field-label">Full Name *</label>
                <input className={`input ${errors.full_name ? 'input-error' : ''}`}
                  placeholder="e.g. Uwimana Jean"
                  {...register('full_name', { required: 'Full name is required' })} />
                {errors.full_name && <p className="text-red-500 text-xs mt-1">{errors.full_name.message}</p>}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="field-label">Username *</label>
                  <input className={`input ${errors.username ? 'input-error' : ''}`}
                    placeholder="e.g. uwimana.jean"
                    {...register('username', { required: 'Username is required' })} />
                  {errors.username && <p className="text-red-500 text-xs mt-1">{errors.username.message}</p>}
                </div>
                <div>
                  <label className="field-label">Email *</label>
                  <input type="email" className={`input ${errors.email ? 'input-error' : ''}`}
                    placeholder="teacher@school.com"
                    {...register('email', { required: 'Email is required' })} />
                  {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
                </div>
              </div>
              <div>
                <label className="field-label">Password *</label>
                <input type="password" className={`input ${errors.password ? 'input-error' : ''}`}
                  placeholder="Minimum 8 characters"
                  {...register('password', {
                    required: 'Password is required',
                    minLength: { value: 8, message: 'Minimum 8 characters' },
                  })} />
                {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>}
              </div>
            </div>
            <div className="modal-footer">
              <button type="submit" disabled={userMutation.isPending} className="btn-primary">
                {userMutation.isPending ? 'Creating account…' : 'Next — Teacher Profile'}
              </button>
              <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            </div>
          </form>
        )}

        {/* ── Step 2 ── */}
        {step === 2 && (
          <form onSubmit={handleSubmit(onStep2Submit)}>
            <div className="modal-body space-y-4">
              <div className="alert-success flex gap-2">
                <CheckCircle2 size={15} className="flex-shrink-0 mt-0.5 text-emerald-600" />
                <span>
                  Account created for <strong>{createdUserName}</strong>.
                  Now add the optional teacher profile details.
                </span>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="field-label">Employee Number</label>
                  <input className="input" placeholder="e.g. EMP-001"
                    {...register('employee_number')} />
                </div>
                <div>
                  <label className="field-label">Phone Number</label>
                  <input className="input" placeholder="+250 7XX XXX XXX"
                    {...register('phone')} />
                </div>
              </div>
              <div>
                <label className="field-label">Specialisation</label>
                <input className="input" placeholder="e.g. Software Development, Mathematics"
                  {...register('specialisation')} />
              </div>
            </div>
            <div className="modal-footer">
              <button type="submit" disabled={profileMutation.isPending} className="btn-primary">
                {profileMutation.isPending ? 'Saving…' : 'Save Teacher'}
              </button>
              <button type="button" onClick={onClose} className="btn-secondary">
                Skip & Close
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}

// ── Edit Teacher Modal ──────────────────────────────────────────
function EditTeacherModal({ teacher, onClose }) {
  const qc = useQueryClient()
  const { register, handleSubmit } = useForm({
    defaultValues: {
      employee_number: teacher.employee_number,
      phone:           teacher.phone,
      specialisation:  teacher.specialisation,
      is_active:       teacher.is_active,
    },
  })

  const mutation = useMutation({
    mutationFn: (data) => updateTeacher(teacher.id, data),
    onSuccess:  () => { qc.invalidateQueries({ queryKey: ['teachers'] }); toast.success('Teacher updated.'); onClose() },
    onError:    () => toast.error('Update failed.'),
  })

  return (
    <div className="modal-overlay">
      <div className="modal-box">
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
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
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
              <div className="col-span-2">
                <label className="field-label">Specialisation</label>
                <input className="input" {...register('specialisation')} />
              </div>
              <div className="col-span-2 flex items-center gap-3">
                <input type="checkbox" id="is_active" className="w-4 h-4 accent-teal-500"
                  {...register('is_active')} />
                <label htmlFor="is_active" className="text-sm text-slate-700">Account active</label>
              </div>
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
  const [showAdd,  setShowAdd]  = useState(false)
  const [editing,  setEditing]  = useState(null)
  const [search,   setSearch]   = useState('')

  const { data, isLoading } = useQuery({ queryKey: ['teachers'], queryFn: getTeachers })
  const teachers = data?.data?.results || data?.data || []

  const filtered = teachers.filter(t =>
    !search || t.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    t.email?.toLowerCase().includes(search.toLowerCase())
  )

  const active   = teachers.filter(t => t.is_active !== false).length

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
          { label: 'Total Teachers',    value: teachers.length, color: 'bg-navy' },
          { label: 'Active',            value: active,          color: 'bg-teal-500' },
          { label: 'Inactive',          value: teachers.length - active, color: 'bg-slate-400' },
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

      {/* Search + Table */}
      <div className="card p-0 overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className="input pl-9 py-1.5 text-sm"
              placeholder="Search by name or email…"
              value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <span className="text-xs text-slate-400">{filtered.length} teachers</span>
        </div>

        {isLoading ? (
          <div className="p-8 text-center">
            <div className="animate-pulse space-y-3">
              {[1,2,3].map(i => <div key={i} className="h-10 bg-slate-100 rounded" />)}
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
              {filtered.map(t => (
                <tr key={t.id}>
                  <td>
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-teal-100 flex items-center justify-center
                                      text-teal-700 text-xs font-bold flex-shrink-0">
                        {t.full_name?.[0]?.toUpperCase()}
                      </div>
                      <span className="font-semibold text-navy">{t.full_name}</span>
                    </div>
                  </td>
                  <td className="text-slate-500 font-mono text-xs">{t.username}</td>
                  <td>
                    <div className="flex items-center gap-1.5 text-slate-500">
                      <Mail size={12} className="text-slate-300" /> {t.email}
                    </div>
                  </td>
                  <td>
                    {t.employee_number
                      ? <div className="flex items-center gap-1 text-slate-500"><Hash size={11} />{t.employee_number}</div>
                      : <span className="text-slate-300">—</span>}
                  </td>
                  <td className="text-slate-500">{t.specialisation || '—'}</td>
                  <td>
                    {t.is_active !== false
                      ? <span className="badge badge-green"><CheckCircle2 size={10} /> Active</span>
                      : <span className="badge badge-red"><XCircle size={10} /> Inactive</span>
                    }
                  </td>
                  <td>
                    <button onClick={() => setEditing(t)}
                      className="btn-secondary btn-sm flex items-center gap-1">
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
                      {search ? 'Try a different search term.' : 'Add your first teacher to get started.'}
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {showAdd  && <AddTeacherModal onClose={() => setShowAdd(false)} />}
      {editing  && <EditTeacherModal teacher={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}
