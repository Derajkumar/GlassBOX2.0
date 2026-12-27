import { useEffect, useState } from 'react'
import { ArrowRight, Clock3, Loader2, PhoneCall, ShieldAlert, ShieldCheck } from 'lucide-react'
import { Button } from './ui'
import { applyForArtisan } from '../firebase/api'
import { formatDateTime } from '../utils/format'

export default function ArtisanApplicationGate({
  user,
  profile,
  isAdmin,
  onGoCustomer,
  onOpenAdmin,
  toast,
}) {
  const status = profile?.artisanStatus || 'none'
  const [displayName, setDisplayName] = useState('')
  const [phone, setPhone] = useState('')
  const [craft, setCraft] = useState('')
  const [city, setCity] = useState('')
  const [bio, setBio] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || user?.displayName || '')
      setPhone(profile.phone || '')
      setCraft(profile.craft || '')
      setCity(profile.city || '')
      setBio(profile.bio || '')
    }
  }, [profile, user])

  const handleApply = async (e) => {
    e.preventDefault()
    if (!phone.trim() || phone.trim().length < 7) {
      toast('Please enter a valid phone number so our admin can call you.', 'error')
      return
    }
    setBusy(true)
    try {
      await applyForArtisan(user.uid, { displayName, phone, craft, city, bio })
      toast('Application submitted! Our admin will call you to verify your studio.')
    } catch (err) {
      toast(err.message || 'Could not submit application.', 'error')
    } finally {
      setBusy(false)
    }
  }

  if (status === 'pending') {
    return (
      <div className="fade-up mx-auto max-w-2xl">
        <div className="editorial-card rounded-3xl p-8 sm:p-10">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-ochre-50 text-ochre-600">
            <PhoneCall size={22} />
          </span>
          <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.2em] text-ochre-600">
            Verification call pending
          </p>
          <h1 className="font-display mt-2 text-3xl font-medium text-espresso">
            Your Artisan Studio application is under review.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-walnut">
            To prevent unverified accounts from quoting on customer requests, our admin team calls
            every applicant before activating Artisan access. Once approved, you’ll be able to use{' '}
            <strong>both</strong> the Artisan Studio and Customer workspace.
          </p>

          <dl className="mt-6 grid gap-4 rounded-2xl border border-sand-200 bg-sand-100/70 p-5 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-taupe">Verification phone</dt>
              <dd className="mt-0.5 font-semibold text-espresso">{profile?.phone || '—'}</dd>
            </div>
            <div>
              <dt className="text-taupe">Studio / craft</dt>
              <dd className="mt-0.5 font-semibold text-espresso">
                {profile?.craft || '—'} {profile?.city ? `· ${profile.city}` : ''}
              </dd>
            </div>
            <div>
              <dt className="text-taupe">Submitted</dt>
              <dd className="mt-0.5 inline-flex items-center gap-1 font-semibold text-espresso">
                <Clock3 size={12} /> {formatDateTime(profile?.artisanAppliedAt)}
              </dd>
            </div>
            <div>
              <dt className="text-taupe">Current access</dt>
              <dd className="mt-0.5 font-semibold text-espresso">Customer workspace only</dd>
            </div>
          </dl>

          <div className="mt-7 flex flex-wrap gap-3">
            <Button variant="secondary" onClick={onGoCustomer}>
              Continue as Customer <ArrowRight size={15} />
            </Button>
            {isAdmin && (
              <Button onClick={onOpenAdmin}>
                <ShieldCheck size={15} /> Open Admin Approvals
              </Button>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="fade-up mx-auto max-w-2xl">
      <div className="editorial-card rounded-3xl p-7 sm:p-10">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-clay-600">
          Verified makers only
        </p>
        <h1 className="font-display mt-2 text-3xl font-medium text-espresso">
          Apply to become a Glassbox Artisan
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-walnut">
          Customer accounts cannot bid on jobs directly. Apply below with your phone number — our
          admin team will call you to verify your workshop, and once approved you’ll unlock both
          Artisan Studio and Customer access.
        </p>

        {status === 'rejected' && (
          <div className="mt-5 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
            <ShieldAlert size={17} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold">Previous application was not approved</p>
              <p className="mt-1">
                {profile?.artisanReviewedNote ||
                  'Please review your studio details and phone number, then re-apply.'}
              </p>
            </div>
          </div>
        )}

        <form onSubmit={handleApply} className="mt-6 space-y-4">
          <div>
            <label htmlFor="apply-name" className="mb-1.5 block text-xs font-semibold text-espresso">
              Studio or maker name <span className="text-clay-600">*</span>
            </label>
            <input
              id="apply-name"
              type="text"
              required
              maxLength={80}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="field-input"
            />
          </div>

          <div>
            <label htmlFor="apply-phone" className="mb-1.5 block text-xs font-semibold text-espresso">
              Phone number (for admin verification call) <span className="text-clay-600">*</span>
            </label>
            <input
              id="apply-phone"
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. +91 98765 43210"
              className="field-input"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="apply-craft" className="mb-1.5 block text-xs font-semibold text-espresso">
                Craft / specialty <span className="text-clay-600">*</span>
              </label>
              <input
                id="apply-craft"
                type="text"
                required
                maxLength={100}
                value={craft}
                onChange={(e) => setCraft(e.target.value)}
                placeholder="e.g. Pottery & stoneware"
                className="field-input"
              />
            </div>
            <div>
              <label htmlFor="apply-city" className="mb-1.5 block text-xs font-semibold text-espresso">
                City / state <span className="text-clay-600">*</span>
              </label>
              <input
                id="apply-city"
                type="text"
                required
                maxLength={100}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Jaipur, RJ"
                className="field-input"
              />
            </div>
          </div>

          <div>
            <label htmlFor="apply-bio" className="mb-1.5 block text-xs font-semibold text-espresso">
              Workshop details & experience
            </label>
            <textarea
              id="apply-bio"
              rows={3}
              maxLength={500}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell our admin what you craft, materials you work with, and past projects..."
              className="field-input resize-y"
            />
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Button type="submit" disabled={busy}>
              {busy && <Loader2 size={15} className="animate-spin" />}
              Submit for admin call & approval <ArrowRight size={15} />
            </Button>
            <Button type="button" variant="secondary" onClick={onGoCustomer}>
              Back to Customer
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
