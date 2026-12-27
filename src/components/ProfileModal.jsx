import { useEffect, useState } from 'react'
import { ImagePlus, Loader2, ShieldCheck, Trash2 } from 'lucide-react'
import { Avatar, Button, Modal } from './ui'
import { saveUserProfile } from '../firebase/api'
import { compressImageForFirestore } from '../utils/image'

export default function ProfileModal({
  open,
  onClose,
  user,
  profile,
  onOpenApplyArtisan,
  toast,
}) {
  const [displayName, setDisplayName] = useState('')
  const [phone, setPhone] = useState('')
  const [craft, setCraft] = useState('')
  const [city, setCity] = useState('')
  const [bio, setBio] = useState('')
  const [avatarDataUrl, setAvatarDataUrl] = useState(null)
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)

  const isApprovedArtisan = profile?.artisanStatus === 'approved'
  const isPendingArtisan = profile?.artisanStatus === 'pending'

  useEffect(() => {
    if (open && profile) {
      setDisplayName(profile.displayName || user?.displayName || '')
      setPhone(profile.phone || '')
      setCraft(profile.craft || '')
      setCity(profile.city || '')
      setBio(profile.bio || '')
      setAvatarDataUrl(profile.avatarDataUrl || null)
    }
  }, [open, profile, user])

  const handleAvatar = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploading(true)
    try {
      const compressed = await compressImageForFirestore(file, {
        maxDimension: 420,
        maxChars: 180000,
      })
      setAvatarDataUrl(compressed)
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setUploading(false)
    }
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!displayName.trim()) {
      toast('Please enter a display name.', 'error')
      return
    }
    setBusy(true)
    try {
      await saveUserProfile(user.uid, {
        displayName,
        phone,
        craft,
        city,
        bio,
        avatarDataUrl,
      })
      toast('Profile saved.')
      onClose()
    } catch (err) {
      toast(err.message || 'Could not update profile.', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} eyebrow="Account settings" title="Edit your profile">
      <form onSubmit={handleSave} className="space-y-4">
        <div className="flex items-center gap-4 rounded-2xl border border-sand-200 bg-sand-100/70 p-4">
          <Avatar name={displayName || user?.email} src={avatarDataUrl} size="xl" />
          <div className="space-y-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-sand-300 bg-ivory px-3 py-1.5 text-xs font-semibold text-espresso hover:bg-sand-100">
              {uploading ? <Loader2 size={14} className="animate-spin" /> : <ImagePlus size={14} />}
              {uploading ? 'Optimizing…' : 'Upload photo'}
              <input type="file" accept="image/*" className="sr-only" onChange={handleAvatar} />
            </label>
            {avatarDataUrl && (
              <button
                type="button"
                onClick={() => setAvatarDataUrl(null)}
                className="ml-2 inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:underline"
              >
                <Trash2 size={13} /> Remove
              </button>
            )}
            <p className="text-[11px] text-taupe">Compressed automatically for fast loading.</p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="profile-name" className="mb-1.5 block text-xs font-semibold text-espresso">
              Display name <span className="text-clay-600">*</span>
            </label>
            <input
              id="profile-name"
              type="text"
              required
              maxLength={80}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="field-input"
            />
          </div>
          <div>
            <label htmlFor="profile-phone" className="mb-1.5 block text-xs font-semibold text-espresso">
              Phone number
            </label>
            <input
              id="profile-phone"
              type="tel"
              maxLength={30}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="field-input"
            />
          </div>
        </div>

        {isApprovedArtisan ? (
          <div className="space-y-4 rounded-2xl border border-sage-100 bg-sage-50/60 p-4">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-sage-700">
              <ShieldCheck size={15} /> Verified Artisan Studio — listed on Makers gallery
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="profile-craft" className="mb-1.5 block text-xs font-semibold text-espresso">
                  Craft / specialty
                </label>
                <input
                  id="profile-craft"
                  type="text"
                  maxLength={100}
                  value={craft}
                  onChange={(e) => setCraft(e.target.value)}
                  className="field-input"
                />
              </div>
              <div>
                <label htmlFor="profile-city" className="mb-1.5 block text-xs font-semibold text-espresso">
                  City / state
                </label>
                <input
                  id="profile-city"
                  type="text"
                  maxLength={100}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="field-input"
                />
              </div>
            </div>
            <div>
              <label htmlFor="profile-bio" className="mb-1.5 block text-xs font-semibold text-espresso">
                Studio bio
              </label>
              <textarea
                id="profile-bio"
                rows={3}
                maxLength={500}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="field-input resize-y"
              />
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sand-300 bg-sand-100/60 p-4">
            <div>
              <p className="text-xs font-semibold text-espresso">
                {isPendingArtisan ? 'Artisan application pending' : 'Customer account'}
              </p>
              <p className="mt-0.5 text-[11px] text-walnut">
                {isPendingArtisan
                  ? `Our admin team will call ${profile?.phone || 'your phone'} to verify your studio.`
                  : 'Want to accept commissions? Apply for admin verification.'}
              </p>
            </div>
            {!isPendingArtisan && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  onClose()
                  onOpenApplyArtisan?.()
                }}
              >
                Apply as Artisan
              </Button>
            )}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy || uploading}>
            {busy && <Loader2 size={14} className="animate-spin" />}
            Save profile
          </Button>
        </div>
      </form>
    </Modal>
  )
}
