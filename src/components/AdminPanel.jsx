import { useEffect, useState } from 'react'
import { ArrowLeft, Check, Loader2, MapPin, PhoneCall, ShieldCheck, X } from 'lucide-react'
import { Avatar, Button, EmptyState, PageIntro, StatusPill } from './ui'
import { reviewArtisanApplication, subscribeArtisanApplications } from '../firebase/api'
import { formatDateTime } from '../utils/format'

export default function AdminPanel({ onBack, toast }) {
  const [filter, setFilter] = useState('pending')
  const [applications, setApplications] = useState([])
  const [notes, setNotes] = useState({})
  const [busyId, setBusyId] = useState(null)

  useEffect(() => {
    return subscribeArtisanApplications(
      filter,
      setApplications,
      (err) => toast(err?.message || 'Could not load applications.', 'error'),
    )
  }, [filter, toast])

  const handleDecision = async (applicant, decision) => {
    setBusyId(applicant.uid || applicant.id)
    try {
      await reviewArtisanApplication(
        applicant.uid || applicant.id,
        decision,
        notes[applicant.uid || applicant.id] || '',
      )
      toast(
        decision === 'approved'
          ? `${applicant.displayName} is now an approved Artisan!`
          : `Declined ${applicant.displayName}'s application.`,
      )
    } catch (err) {
      toast(err.message || 'Action failed.', 'error')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="fade-up mx-auto max-w-5xl">
      <button
        type="button"
        onClick={onBack}
        className="mb-5 inline-flex items-center gap-2 text-xs font-semibold text-walnut hover:text-espresso"
      >
        <ArrowLeft size={15} /> Back to workspace
      </button>

      <PageIntro
        eyebrow="Admin verification"
        title="Artisan applications"
        copy="Call each applicant to verify their workshop, then approve or decline their Artisan Studio access."
        action={
          <div className="flex gap-1 rounded-full border border-sand-300 bg-sand-100 p-1">
            {[
              ['pending', 'Pending'],
              ['approved', 'Approved'],
              ['rejected', 'Declined'],
            ].map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setFilter(val)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  filter === val ? 'bg-espresso text-ivory shadow-sm' : 'text-walnut'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        }
      />

      {applications.length ? (
        <div className="space-y-4">
          {applications.map((app) => {
            const id = app.uid || app.id
            const isBusy = busyId === id
            return (
              <article key={id} className="editorial-card rounded-2xl p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <Avatar name={app.displayName} src={app.avatarDataUrl} size="lg" />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-xl font-medium text-espresso">
                          {app.displayName}
                        </h2>
                        <StatusPill
                          status={
                            app.artisanStatus === 'approved'
                              ? 'accepted'
                              : app.artisanStatus === 'rejected'
                                ? 'declined'
                                : 'pending'
                          }
                        />
                      </div>
                      <p className="mt-0.5 text-xs text-walnut">
                        {app.craft || 'Craft not specified'}
                        {app.city ? (
                          <span className="ml-2 inline-flex items-center gap-1 text-taupe">
                            · <MapPin size={11} /> {app.city}
                          </span>
                        ) : null}
                      </p>
                      <p className="mt-0.5 text-[11px] text-taupe">
                        {app.email} · Applied {formatDateTime(app.artisanAppliedAt || app.updatedAt)}
                      </p>
                    </div>
                  </div>

                  {app.phone && (
                    <a
                      href={`tel:${app.phone.replace(/\s+/g, '')}`}
                      className="inline-flex items-center gap-2 rounded-xl border border-clay-100 bg-clay-50 px-4 py-2.5 text-xs font-semibold text-clay-700 transition hover:bg-clay-100"
                    >
                      <PhoneCall size={14} /> Call {app.phone}
                    </a>
                  )}
                </div>

                {app.bio && (
                  <p className="mt-4 rounded-xl bg-sand-100/70 p-3.5 text-xs leading-relaxed text-walnut">
                    {app.bio}
                  </p>
                )}

                {app.artisanStatus === 'pending' && (
                  <div className="mt-4 flex flex-col gap-3 border-t border-sand-200 pt-4 sm:flex-row sm:items-center">
                    <input
                      type="text"
                      maxLength={300}
                      value={notes[id] || ''}
                      onChange={(e) => setNotes((prev) => ({ ...prev, [id]: e.target.value }))}
                      placeholder="Optional call note or rejection reason..."
                      className="field-input py-2 text-xs"
                    />
                    <div className="flex shrink-0 gap-2">
                      <Button
                        size="sm"
                        variant="danger"
                        disabled={isBusy}
                        onClick={() => handleDecision(app, 'rejected')}
                      >
                        <X size={14} /> Decline
                      </Button>
                      <Button
                        size="sm"
                        disabled={isBusy}
                        onClick={() => handleDecision(app, 'approved')}
                      >
                        {isBusy ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                        Approve studio
                      </Button>
                    </div>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      ) : (
        <EmptyState
          icon={ShieldCheck}
          title={`No ${filter} artisan applications`}
          copy="When someone applies through the Artisan portal, their phone number and studio details appear here for your verification call."
        />
      )}
    </div>
  )
}
