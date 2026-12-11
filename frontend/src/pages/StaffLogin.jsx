import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { LogIn, Eye, EyeOff, Lock, User, ShieldCheck, GraduationCap, Users, ArrowLeft, AlertCircle } from 'lucide-react'
import useAuthStore from '@/store/authStore'
import logo from '@/assets/mtc-logo.png'

export default function StaffLogin() {
  const { login }    = useAuthStore()
  const navigate     = useNavigate()
  const [loading,    setLoading]    = useState(false)
  const [showPass,   setShowPass]   = useState(false)
  const [errorMsg,   setErrorMsg]   = useState('')
  const { register, handleSubmit, formState: { errors } } = useForm()

  const onSubmit = async ({ username, password }) => {
    setLoading(true)
    setErrorMsg('')
    try {
      await login(username, password)
      navigate('/staff')
    } catch (err) {
      const status = err?.response?.status
      if (status === 401) {
        setErrorMsg('Incorrect username or password. Please try again.')
      } else if (status === 400) {
        setErrorMsg('Please enter both username and password.')
      } else if (!err?.response) {
        setErrorMsg('Cannot connect to server. Please check your internet connection.')
      } else {
        setErrorMsg('Login failed. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">

      {/* ── LEFT — Brand panel ─────────────────────────────── */}
      <div className="relative lg:w-[45%] bg-navy flex flex-col items-center justify-center
                      px-8 py-12 lg:py-0 overflow-hidden">

        {/* Dot pattern */}
        <div className="absolute inset-0 opacity-[0.04]"
          style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '28px 28px' }} />

        {/* Gold top line */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gold" />

        <div className="relative z-10 w-full max-w-sm text-center">

          {/* Logo */}
          <div className="inline-flex items-center justify-center w-24 h-24 bg-white rounded-full
                          shadow-2xl mb-6 ring-4 ring-gold/30">
            <img src={logo} alt="MTC Logo" className="w-18 h-18 object-contain p-1" style={{ width: '72px', height: '72px' }} />
          </div>

          <h1 className="font-display text-3xl font-bold text-white leading-tight mb-2">
            Muhanga Technical Center
          </h1>
          <p className="text-gold font-semibold text-sm uppercase tracking-widest mb-10">
            Academic Management Portal
          </p>

          {/* Feature bullets */}
          <div className="space-y-4 text-left mb-10">
            {[
              { icon: ShieldCheck,    label: 'Secure staff access', desc: 'JWT-protected with role-based permissions' },
              { icon: GraduationCap,  label: 'Academic management', desc: 'Years, classes, marks and results' },
              { icon: Users,          label: 'Student & parent records', desc: 'Enrolments, promotions and SMS' },
            ].map(({ icon: Icon, label, desc }) => (
              <div key={label} className="flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Icon size={15} className="text-gold" />
                </div>
                <div>
                  <div className="text-white text-sm font-semibold">{label}</div>
                  <div className="text-white/50 text-xs mt-0.5">{desc}</div>
                </div>
              </div>
            ))}
          </div>

          <Link to="/"
            className="inline-flex items-center gap-2 text-white/50 hover:text-white text-xs transition-colors">
            <ArrowLeft size={13} /> Back to school website
          </Link>
        </div>
      </div>

      {/* ── RIGHT — Login form ──────────────────────────────── */}
      <div className="flex-1 bg-white flex flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">

          {/* Mobile logo — only on small screens */}
          <div className="flex items-center gap-3 mb-8 lg:hidden">
            <img src={logo} alt="MTC Logo" className="w-10 h-10 object-contain" />
            <div>
              <div className="font-display font-bold text-navy text-base leading-tight">Muhanga Technical Center</div>
              <div className="text-gold text-xs font-semibold tracking-wide">Staff Portal</div>
            </div>
          </div>

          {/* Heading */}
          <div className="mb-8">
            <div className="w-12 h-0.5 bg-gold mb-5" />
            <h2 className="font-display text-3xl font-bold text-navy leading-tight mb-2">
              Welcome back
            </h2>
            <p className="text-charcoal-muted text-sm">
              Sign in to your MTC staff account to continue.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">

            {/* Error message */}
            {errorMsg && (
              <div className="flex items-start gap-3 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
                <AlertCircle size={16} className="text-red-500 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-red-700 font-medium">{errorMsg}</p>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-charcoal-muted uppercase tracking-wide mb-1.5">
                Username
              </label>
              <div className="relative">
                <User size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  autoComplete="username"
                  className={`w-full border pl-10 pr-4 py-3 text-sm text-charcoal
                              placeholder-gray-400 bg-white focus:outline-none
                              transition-colors
                              ${errors.username
                                ? 'border-red-400 focus:border-red-400 focus:ring-2 focus:ring-red-400/10'
                                : 'border-gray-200 focus:border-navy focus:ring-2 focus:ring-navy/10'}`}
                  placeholder="Enter your username"
                  {...register('username', { required: 'Username is required' })}
                />
              </div>
              {errors.username && (
                <p className="text-red-500 text-xs mt-1.5">{errors.username.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal-muted uppercase tracking-wide mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type={showPass ? 'text' : 'password'}
                  autoComplete="current-password"
                  className={`w-full border pl-10 pr-11 py-3 text-sm text-charcoal
                              placeholder-gray-400 bg-white focus:outline-none
                              transition-colors
                              ${errors.password
                                ? 'border-red-400 focus:border-red-400 focus:ring-2 focus:ring-red-400/10'
                                : 'border-gray-200 focus:border-navy focus:ring-2 focus:ring-navy/10'}`}
                  placeholder="Enter your password"
                  {...register('password', { required: 'Password is required' })}
                />
                <button type="button" onClick={() => setShowPass(!showPass)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors">
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {errors.password && (
                <p className="text-red-500 text-xs mt-1.5">{errors.password.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-navy text-white
                         py-3 text-sm font-semibold tracking-wide transition-all duration-200
                         hover:bg-navy-dark disabled:opacity-60 disabled:cursor-not-allowed mt-2">
              {loading ? (
                <>
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                  </svg>
                  Signing in…
                </>
              ) : (
                <>
                  <LogIn size={16} /> Sign In
                </>
              )}
            </button>
          </form>

          <p className="text-center text-xs text-gray-400 mt-8 pt-6 border-t border-gray-100">
            <ShieldCheck size={12} className="inline mr-1 text-gray-300" />
            Protected area. Authorised MTC staff only.
          </p>
        </div>
      </div>
    </div>
  )
}
