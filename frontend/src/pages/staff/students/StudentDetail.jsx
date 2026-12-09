import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import {
  ArrowLeft, Edit2, Plus, Trash2, X, User, Phone,
  BookOpen, CheckCircle2, AlertCircle, Save, UserX,
  Hash, Calendar, GraduationCap,
} from 'lucide-react'
import {
  getStudent, updateStudent, getYears, getClasses,
  getEnrolments, enrolStudent, createGuardian,
} from '@/api/academic'
import api from '@/api/client'
import clsx from 'clsx'

const STATUS_OPTIONS = ['active', 'graduated', 'transferred', 'withdrawn']
const STATUS_BADGE   = {
  active:      'badge-green',
  graduated:   'badge-blue',
  transferred: 'badge-amber',
  withdrawn:   'badge-red',
}

// ── Edit Student Profile Modal ──────────────────────────────────
function EditProfileModal({ student, onClose }) {
  const qc = useQueryClient()
  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: {
      full_name:     student.full_name,
      gender:        student.gender || '',
      date_of_birth: student.date_of_birth || '',
      status:        student.status,
    },
  })

  const mutation = useMutation({
    mutationFn: (data) => updateStudent(student.id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['student', String(student.id)] })
      toast.success('Student profile updated.')
      onClose()
    },
    onError: (err) => toast.error(err?.response?.data?.detail || 'Update failed.'),
  })

  return (
    <div className="modal-overlay">
      <div className="modal-box max-w-md">
        <div className="modal-header">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-teal-50 flex items-center justify-center">
              <Edit2 size={16} className="text-teal-600" />
            </div>
            <div>
              <div className="font-bold text-navy">Edit Student Profile</div>
              <div className="text-xs text-slate-400">{student.student_number}</div>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit(d => mutation.mutate(d))}>
          <div className="modal-body space-y-4">
            <div>
              <label className="field-label">Full Name *</label>
              <input className={`input ${errors.full_name ? 'input-error' : ''}`}
                {...register('full_name', { required: 'Required' })} />
              {errors.full_name && <p className="text-red-500 text-xs mt-1">{errors.full_name.message}</p>}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="field-label">Gender</label>
                <select className="input" {...register('gender')}>
                  <option value="">Not specified</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
              </div>
              <div>
                <label className="field-label">Date of Birth</label>
                <input type="date" className="input" {...register('date_of_birth')} />
              </div>
            </div>
            <div>
              <label className="field-label">Status</label>
              <select className="input" {...register('status')}>
                {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
              </select>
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

// ── Add / Edit Guardian Modal ───────────────────────────────────
function GuardianModal({ student, guardian, onClose }) {
  const qc     = useQueryClient()
  const isEdit = !!guardian

  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: guardian ? {
      full_name:    guardian.full_name,
      phone:        guardian.phone,
      email:        guardian.email || '',
      relationship: guardian.relationship || 'Father',
      is_primary:   guardian.is_primary,
    } : { relationship: 'Father', is_primary: true },
  })

  const mutation = useMutation({
    mutationFn: async (data) => {
      if (isEdit) {
        // Update guardian
        await api.patch(`/academic/guardians/${guardian.guardian_id}/`, {
          full_name:    data.full_name,
          phone:        data.phone,
          email:        data.email,
          relationship: data.relationship,
        })
        // Update primary contact flag on student-guardian link
        const links = await api.get('/academic/student-guardians/', {
          params: { student: student.id, guardian: guardian.guardian_id }
        })
        const link = (links.data?.results || links.data || [])[0]
        if (link) await api.patch(`/academic/student-guardians/${link.id}/`, { is_primary_contact: data.is_primary })
      } else {
        // Create new guardian and link
        const gRes = await createGuardian({
          full_name:    data.full_name.trim(),
          phone:        data.phone.trim(),
          email:        data.email?.trim() || '',
          relationship: data.relationship,
        })
        await api.post('/academic/student-guardians/', {
          student:            student.id,
          guardian:           gRes.data.id,
          is_primary_contact: data.is_primary,
        })
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['student', String(student.id)] })
      toast.success(isEdit ? 'Guardian updated.' : 'Guardian added.')
      onClose()
    },
    onError: (err) => toast.error(err?.response?.data?.detail || 'Save failed.'),
  })

  return (
    <div className="modal-overlay">
      <div className="modal-box max-w-md">
        <div className="modal-header">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center">
              <Phone size={16} className="text-blue-600" />
            </div>
            <div>
              <div className="font-bold text-navy">{isEdit ? 'Edit Guardian' : 'Add Guardian'}</div>
              <div className="text-xs text-slate-400">{student.full_name}</div>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit(d => mutation.mutate(d))}>
          <div className="modal-body space-y-4">
            <div>
              <label className="field-label">Full Name *</label>
              <input className={`input ${errors.full_name ? 'input-error' : ''}`}
                placeholder="Guardian full name"
                {...register('full_name', { required: 'Required' })} />
              {errors.full_name && <p className="text-red-500 text-xs mt-1">{errors.full_name.message}</p>}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="field-label">Phone *</label>
                <input className={`input ${errors.phone ? 'input-error' : ''}`}
                  placeholder="+250 7XX XXX XXX"
                  {...register('phone', { required: 'Required' })} />
                {errors.phone && <p className="text-red-500 text-xs mt-1">{errors.phone.message}</p>}
              </div>
              <div>
                <label className="field-label">Relationship</label>
                <select className="input" {...register('relationship')}>
                  {['Father','Mother','Guardian','Sibling','Other'].map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="field-label">Email</label>
              <input type="email" className="input" placeholder="optional" {...register('email')} />
            </div>
            <div className="flex items-center gap-3">
              <input type="checkbox" id="is_primary" className="w-4 h-4 accent-teal-500" {...register('is_primary')} />
              <label htmlFor="is_primary" className="text-sm text-slate-700">Set as primary contact</label>
            </div>
          </div>
          <div className="modal-footer">
            <button type="submit" disabled={mutation.isPending} className="btn-primary">
              {mutation.isPending ? 'Saving…' : isEdit ? 'Save Changes' : 'Add Guardian'}
            </button>
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Enrol in Class Modal ────────────────────────────────────────
function EnrolModal({ student, onClose }) {
  const qc = useQueryClient()
  const [selectedYear, setSelectedYear] = useState('')

  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: { enrolment_date: new Date().toISOString().split('T')[0] },
  })

  const { data: yearsData } = useQuery({ queryKey: ['years'], queryFn: getYears })
  const years = (yearsData?.data?.results || yearsData?.data || []).filter(y => y.status === 'open')

  const { data: classesData } = useQuery({
    queryKey: ['classes', selectedYear || years[0]?.id],
    queryFn:  () => getClasses(selectedYear || years[0]?.id),
    enabled:  !!(selectedYear || years[0]),
  })
  const classes = classesData?.data?.results || classesData?.data || []

  const mutation = useMutation({
    mutationFn: (data) => enrolStudent({
      student:        student.id,
      class_def:      parseInt(data.class_def),
      enrolment_date: data.enrolment_date,
      enrolled_by:    undefined,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['student-enrolments', String(student.id)] })
      toast.success('Student enrolled successfully.')
      onClose()
    },
    onError: (err) => toast.error(err?.response?.data?.detail || err?.response?.data?.non_field_errors?.[0] || 'Enrolment failed.'),
  })

  return (
    <div className="modal-overlay">
      <div className="modal-box max-w-md">
        <div className="modal-header">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-teal-50 flex items-center justify-center">
              <BookOpen size={16} className="text-teal-600" />
            </div>
            <div>
              <div className="font-bold text-navy">Enrol in Class</div>
              <div className="text-xs text-slate-400">{student.full_name}</div>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit(d => mutation.mutate(d))}>
          <div className="modal-body space-y-4">
            {years.length === 0 && (
              <div className="alert-warn flex gap-2">
                <AlertCircle size={14} className="flex-shrink-0 mt-0.5" />
                <span>No open academic year. Create one first.</span>
              </div>
            )}
            <div>
              <label className="field-label">Academic Year</label>
              <select className="input" value={selectedYear} onChange={e => setSelectedYear(e.target.value)}>
                {years.map(y => <option key={y.id} value={y.id}>{y.label}</option>)}
              </select>
            </div>
            <div>
              <label className="field-label">Class *</label>
              <select className={`input ${errors.class_def ? 'input-error' : ''}`}
                {...register('class_def', { required: 'Select a class' })}>
                <option value="">— Select class —</option>
                {classes.map(c => <option key={c.id} value={c.id}>{c.label} ({c.student_count ?? 0} students)</option>)}
              </select>
              {errors.class_def && <p className="text-red-500 text-xs mt-1">{errors.class_def.message}</p>}
            </div>
            <div>
              <label className="field-label">Enrolment Date</label>
              <input type="date" className="input" {...register('enrolment_date')} />
            </div>
          </div>
          <div className="modal-footer">
            <button type="submit" disabled={mutation.isPending || years.length === 0} className="btn-primary">
              {mutation.isPending ? 'Enrolling…' : 'Enrol Student'}
            </button>
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Main page ───────────────────────────────────────────────────
export default function StudentDetail() {
  const { id } = useParams()
  const qc     = useQueryClient()

  const [editProfile,   setEditProfile]   = useState(false)
  const [editGuardian,  setEditGuardian]  = useState(null)   // guardian object or null
  const [addGuardian,   setAddGuardian]   = useState(false)
  const [enrollModal,   setEnrollModal]   = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['student', id],
    queryFn:  () => getStudent(id),
  })

  const { data: enrolData } = useQuery({
    queryKey: ['student-enrolments', id],
    queryFn:  () => api.get('/academic/enrolments/', { params: { student: id } }),
  })

  const withdrawMutation = useMutation({
    mutationFn: (enrolId) => api.patch(`/academic/enrolments/${enrolId}/`, { status: 'withdrawn' }),
    onSuccess:  () => { qc.invalidateQueries({ queryKey: ['student-enrolments', id] }); toast.success('Enrolment withdrawn.') },
    onError:    () => toast.error('Failed to withdraw enrolment.'),
  })

  const s          = data?.data
  const enrolments = enrolData?.data?.results || enrolData?.data || []

  if (isLoading) return (
    <div className="max-w-4xl animate-pulse space-y-4">
      <div className="h-8 bg-slate-100 rounded w-48" />
      <div className="h-40 bg-slate-100 rounded" />
    </div>
  )
  if (!s) return <p className="text-slate-400">Student not found.</p>

  return (
    <div className="max-w-4xl space-y-5">

      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <Link to="/staff/students" className="btn-secondary flex items-center gap-1.5">
            <ArrowLeft size={14} /> All Students
          </Link>
          <div>
            <h1 className="page-title">{s.full_name}</h1>
            <p className="text-xs text-slate-400 font-mono mt-0.5">{s.student_number}</p>
          </div>
        </div>
        <button onClick={() => setEditProfile(true)} className="btn-secondary flex items-center gap-2">
          <Edit2 size={14} /> Edit Profile
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

        {/* ── Profile card ── */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-navy flex items-center gap-2"><User size={16} className="text-teal-500" /> Profile</h2>
          </div>
          <div className="space-y-3">
            {[
              { label: 'Student Number', value: s.student_number, mono: true },
              { label: 'Full Name',      value: s.full_name },
              { label: 'Gender',         value: s.gender || '—' },
              { label: 'Date of Birth',  value: s.date_of_birth || '—' },
              { label: 'Status',         value: (
                <span className={`badge ${STATUS_BADGE[s.status] ?? 'badge-slate'} capitalize`}>{s.status}</span>
              )},
            ].map(({ label, value, mono }) => (
              <div key={label} className="flex items-start gap-3 text-sm">
                <dt className="text-slate-400 w-36 flex-shrink-0">{label}</dt>
                <dd className={clsx('font-medium text-navy', mono && 'font-mono text-xs')}>{value}</dd>
              </div>
            ))}
          </div>
        </div>

        {/* ── Guardians card ── */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-navy flex items-center gap-2"><Phone size={16} className="text-teal-500" /> Guardians</h2>
            <button onClick={() => setAddGuardian(true)} className="btn-secondary btn-sm flex items-center gap-1">
              <Plus size={12} /> Add Guardian
            </button>
          </div>

          {s.guardians?.length === 0 ? (
            <div className="text-center py-6">
              <AlertCircle size={24} className="mx-auto text-amber-300 mb-2" />
              <p className="text-sm text-slate-400">No guardian linked yet.</p>
              <button onClick={() => setAddGuardian(true)} className="btn-primary mx-auto mt-3 btn-sm">
                <Plus size={13} /> Add Guardian
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {s.guardians.map(g => (
                <div key={g.guardian_id}
                  className="flex items-start justify-between gap-3 p-3 bg-slate-50 rounded-lg">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-navy text-sm">{g.full_name}</span>
                      {g.is_primary && <span className="badge badge-teal text-xs">Primary</span>}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">{g.relationship} · {g.phone}</div>
                  </div>
                  <button onClick={() => setEditGuardian(g)}
                    className="btn-secondary btn-sm flex items-center gap-1 flex-shrink-0">
                    <Edit2 size={12} /> Edit
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Enrolments card ── */}
        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-navy flex items-center gap-2"><BookOpen size={16} className="text-teal-500" /> Class Enrolments</h2>
            <button onClick={() => setEnrollModal(true)} className="btn-primary btn-sm flex items-center gap-1">
              <Plus size={13} /> Enrol in Class
            </button>
          </div>

          {enrolments.length === 0 ? (
            <div className="text-center py-8">
              <BookOpen size={28} className="mx-auto text-slate-200 mb-2" />
              <p className="text-sm text-slate-400">Not enrolled in any class.</p>
              <button onClick={() => setEnrollModal(true)} className="btn-primary mx-auto mt-3 btn-sm">
                <Plus size={13} /> Enrol Now
              </button>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Class</th>
                  <th>Academic Year</th>
                  <th>Enrolment Date</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {enrolments.map(e => (
                  <tr key={e.id}>
                    <td className="font-bold text-navy">{e.class_label}</td>
                    <td className="text-slate-500">{e.class_label?.split(' ')?.[0] || '—'}</td>
                    <td className="text-slate-500">{e.enrolment_date}</td>
                    <td>
                      <span className={clsx('badge capitalize',
                        e.status === 'active'    ? 'badge-green' :
                        e.status === 'promoted'  ? 'badge-blue'  :
                        e.status === 'withdrawn' ? 'badge-red'   : 'badge-slate')}>
                        {e.status}
                      </span>
                    </td>
                    <td>
                      {e.status === 'active' && (
                        <button
                          onClick={() => window.confirm('Withdraw this enrolment?') && withdrawMutation.mutate(e.id)}
                          className="btn-secondary btn-sm text-red-500 hover:bg-red-50 flex items-center gap-1">
                          <UserX size={12} /> Withdraw
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Modals */}
      {editProfile  && <EditProfileModal student={s} onClose={() => setEditProfile(false)} />}
      {addGuardian  && <GuardianModal student={s} onClose={() => setAddGuardian(false)} />}
      {editGuardian && <GuardianModal student={s} guardian={editGuardian} onClose={() => setEditGuardian(null)} />}
      {enrollModal  && <EnrolModal student={s} onClose={() => setEnrollModal(false)} />}
    </div>
  )
}
