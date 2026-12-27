import { useEffect, useState } from 'react'
import { ArrowRight, Eye, EyeOff, Loader2, PhoneCall, ShieldCheck } from 'lucide-react'
import { Button, Modal } from './ui'
import {
  sendResetEmail,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from '../firebase/api'
import { isFirebaseConfigured } from '../firebase/config'
import { mapAuthError } from '../utils/format'

export default function AuthModal({
  open,
  onClose,
  initialPortal = 'customer', // 'customer' | 'artisan'
  initialMode = 'signup', // 'signup' | 'login' | 'reset'
  onSuccess,
}) {
  const [portal, setPortal] = useState(initialPortal)
  const [mode, setMode] = useState(initialMode)
  const [step, setStep] = useState(1) // step 2 collects artisan application details
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [phone, setPhone] = useState('')
  const [craft, setCraft] = useState('')
  const [city, setCity] = useState('')
  const [bio, setBio] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (open) {
      setPortal(initialPortal)
      setMode(initialMode)
      setStep(1)
      setError('')
      setNotice('')
    }
  }, [open, initialPortal, initialMode])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setNotice('')

    if (mode === 'reset') {
      if (!email.trim()) {
        setError('Enter your email address to receive a reset link.')
        return
      }
      setBusy(true)
      try {
        await sendResetEmail(email)
        setNotice('Password reset link sent. Please check your inbox.')
      } catch (err) {
        setError(mapAuthError(err))
      } finally {
        setBusy(false)
      }
      return
    }

    if (mode === 'signup' && portal === 'artisan' && step === 1) {
      if (!displayName.trim()) {
        setError('Please enter your studio or full name.')
        return
      }
      if (!email.trim() || password.length < 6) {
        setError('Please enter a valid email and a password of at least 6 characters.')
        return
      }
      setStep(2)
      return
    }

    if (mode === 'signup' && portal === 'artisan' && step === 2) {
      if (!phone.trim() || phone.trim().length < 7) {
        setError('Please enter a valid phone number so our admin can call to verify your studio.')
        return
      }
    }

    setBusy(true)
    try {
      if (mode === 'login') {
        await signInWithEmail({ email, password })
        onSuccess?.(
          portal,
          portal === 'artisan'
            ? 'Signed in. Checking your Artisan Studio approval status…'
            : 'Welcome back to Glassbox!',
        )
      } else {
        await signUpWithEmail({
          email,
          password,
          displayName,
          applyAsArtisan: portal === 'artisan',
          phone,
          craft,
          city,
          bio,
        })
        onSuccess?.(
          portal,
          portal === 'artisan'
            ? 'Application submitted! Our admin will call you shortly to approve Artisan Studio access.'
            : 'Welcome to Glassbox! Ready for your first commission.',
        )
      }
      onClose()
    } catch (err) {
      setError(mapAuthError(err))
    } finally {
      setBusy(false)
    }
  }

  const handleGoogle = async () => {
    setError('')
    if (portal === 'artisan' && mode === 'signup' && (!phone.trim() || phone.trim().length < 7)) {
      if (step === 1) {
        setStep(2)
        setNotice('Enter your phone & studio details first, or click Google below after filling them.')
        return
      }
      setError('Enter your phone number so our admin can call to verify your studio.')
      return
    }
    setBusy(true)
    try {
      await signInWithGoogle(
        portal === 'artisan' && mode === 'signup' ? { phone, craft, city, bio } : null,
      )
      onSuccess?.(
        portal,
        isFirebaseConfigured
          ? portal === 'artisan' && mode === 'signup'
            ? 'Signed in with Google! Your artisan application is pending admin verification.'
            : 'Signed in with Google!'
          : 'Entered local browser mode!',
      )
      onClose()
    } catch (err) {
      setError(mapAuthError(err))
    } finally {
      setBusy(false)
    }
  }

  const title =
    mode === 'reset'
      ? 'Reset your password'
      : step === 2
        ? 'Artisan verification details'
        : portal === 'artisan'
          ? mode === 'signup'
            ? 'Apply as an Artisan'
            : 'Artisan Studio Sign In'
          : mode === 'signup'
            ? 'Create Customer Account'
            : 'Customer Sign In'

  return (
    <Modal
      open={open}
      onClose={onClose}
      eyebrow={portal === 'artisan' ? 'Artisan portal · Admin verified' : 'Customer portal'}
      title={title}
    >
      {error && (
        <p
          role="alert"
          className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
        >
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="mb-4 rounded-xl border border-sage-100 bg-sage-50 px-3.5 py-2.5 text-xs font-medium text-sage-700"
        >
          {notice}
        </p>
      )}

      {mode !== 'reset' && step === 1 && (
        <fieldset className="mb-5">
          <legend className="sr-only">Choose portal</legend>
          <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-sand-300 bg-sand-100 p-1">
            {[
              ['customer', 'Customer'],
              ['artisan', 'Artisan (Verified)'],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={portal === value}
                onClick={() => {
                  setPortal(value)
                  setError('')
                  setNotice('')
                }}
                className={`rounded-lg py-2.5 text-xs font-semibold transition ${
                  portal === value
                    ? 'bg-espresso text-ivory shadow-sm'
                    : 'text-walnut hover:text-espresso'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-walnut">
            {portal === 'customer'
              ? 'Customers can commission pieces, compare quotes, chat, and review makers.'
              : 'Approved artisans can both craft commissions and commission pieces from others.'}
          </p>
        </fieldset>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {step === 1 && (
          <>
            {mode === 'signup' && (
              <div>
                <label htmlFor="auth-name" className="mb-1.5 block text-xs font-semibold text-espresso">
                  {portal === 'artisan' ? 'Studio or full name' : 'Full name'}{' '}
                  <span className="text-clay-600">*</span>
                </label>
                <input
                  id="auth-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={portal === 'artisan' ? 'e.g. Meera Woodcraft Studio' : 'e.g. Ananya Rao'}
                  className="field-input"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="mb-1.5 block text-xs font-semibold text-espresso">
                Email address <span className="text-clay-600">*</span>
              </label>
              <input
                id="auth-email"
                name="email"
                type="email"
                autoComplete="email"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck="false"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="field-input"
              />
            </div>

            {mode !== 'reset' && (
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="auth-password" className="text-xs font-semibold text-espresso">
                    Password <span className="text-clay-600">*</span>
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('reset')
                        setError('')
                        setNotice('')
                      }}
                      className="text-[11px] font-semibold text-clay-600 hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    id="auth-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    minLength={6}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'signup' ? 'At least 6 characters' : 'Enter your password'}
                    className="field-input pr-11"
                  />
                  <button
                    type="button"
                    aria-pressed={showPassword}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-taupe hover:bg-sand-200 hover:text-espresso"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {step === 2 && (
          <>
            <div className="flex items-start gap-2.5 rounded-xl border border-ochre-100 bg-ochre-50 px-3.5 py-3 text-xs text-ochre-600">
              <PhoneCall size={16} className="mt-0.5 shrink-0" />
              <p className="leading-relaxed">
                To keep Glassbox trustworthy, our admin team will <strong>call your phone</strong> to
                verify your studio before unlocking Artisan access.
              </p>
            </div>
            <div>
              <label htmlFor="artisan-phone" className="mb-1.5 block text-xs font-semibold text-espresso">
                Phone number (for admin verification call) <span className="text-clay-600">*</span>
              </label>
              <input
                id="artisan-phone"
                name="tel"
                type="tel"
                autoComplete="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. +91 98765 43210"
                className="field-input"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="artisan-craft" className="mb-1.5 block text-xs font-semibold text-espresso">
                  Craft / specialty <span className="text-clay-600">*</span>
                </label>
                <input
                  id="artisan-craft"
                  name="craft"
                  type="text"
                  required
                  value={craft}
                  onChange={(e) => setCraft(e.target.value)}
                  placeholder="e.g. Woodwork & carving"
                  className="field-input"
                />
              </div>
              <div>
                <label htmlFor="artisan-city" className="mb-1.5 block text-xs font-semibold text-espresso">
                  City / state <span className="text-clay-600">*</span>
                </label>
                <input
                  id="artisan-city"
                  name="city"
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Jaipur, RJ"
                  className="field-input"
                />
              </div>
            </div>
            <div>
              <label htmlFor="artisan-bio" className="mb-1.5 block text-xs font-semibold text-espresso">
                Workshop experience & tools
              </label>
              <textarea
                id="artisan-bio"
                name="bio"
                rows={3}
                maxLength={500}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell our admin about your craft, materials, and experience..."
                className="field-input resize-y"
              />
            </div>
          </>
        )}

        <Button type="submit" disabled={busy} className="w-full" size="lg">
          {busy ? <Loader2 size={16} className="animate-spin" /> : null}
          {mode === 'reset'
            ? 'Send reset link'
            : mode === 'signup' && portal === 'artisan' && step === 1
              ? 'Continue to verification details'
              : mode === 'signup'
                ? portal === 'artisan'
                  ? 'Submit artisan application'
                  : 'Create customer account'
                : portal === 'artisan'
                  ? 'Sign in to Artisan Studio'
                  : 'Sign in as Customer'}
          {!busy && <ArrowRight size={15} />}
        </Button>

        {step === 2 && (
          <button
            type="button"
            onClick={() => setStep(1)}
            className="w-full py-1.5 text-xs font-semibold text-walnut hover:text-espresso"
          >
            ← Back to account details
          </button>
        )}
      </form>

      {mode !== 'reset' && (step === 1 || portal === 'artisan') && (
        <>
          <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-[0.16em] text-taupe">
            <span className="h-px flex-1 bg-sand-300" />
            or
            <span className="h-px flex-1 bg-sand-300" />
          </div>
          <Button
            type="button"
            variant="secondary"
            className="w-full"
            disabled={busy}
            onClick={handleGoogle}
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            {isFirebaseConfigured ? 'Continue with Google' : 'Try instantly in local browser mode'}
          </Button>
          {!isFirebaseConfigured && (
            <p className="mt-2 flex items-center justify-center gap-1 text-[11px] text-taupe">
              <ShieldCheck size={12} className="text-sage-600" />
              Connect Firebase keys to enable Google Sign-In across devices.
            </p>
          )}
        </>
      )}

      <p className="mt-5 text-center text-xs text-walnut">
        {mode === 'login' ? (
          <>
            New here?{' '}
            <button
              type="button"
              onClick={() => {
                setMode('signup')
                setStep(1)
                setError('')
              }}
              className="font-semibold text-clay-600 hover:underline"
            >
              {portal === 'artisan' ? 'Apply as an Artisan' : 'Create Customer Account'}
            </button>
          </>
        ) : mode === 'reset' ? (
          <button
            type="button"
            onClick={() => {
              setMode('login')
              setError('')
              setNotice('')
            }}
            className="font-semibold text-clay-600 hover:underline"
          >
            Back to sign in
          </button>
        ) : (
          <>
            Already have an account?{' '}
            <button
              type="button"
              onClick={() => {
                setMode('login')
                setStep(1)
                setError('')
              }}
              className="font-semibold text-clay-600 hover:underline"
            >
              Sign in
            </button>
          </>
        )}
      </p>
    </Modal>
  )
}
