import { useEffect, useRef, useState } from 'react'
import { Camera, Film, Trash2, Upload } from 'lucide-react'
import AppLayout from '../components/AppLayout'
import PageHero from '../components/PageHero'
import Input from '../components/Input'
import Button from '../components/Button'
import Avatar from '../components/Avatar'
import PhotoCropper from '../components/PhotoCropper'
import { PortfolioSkeleton } from '../components/Skeleton'
import MultiSelect from '../components/MultiSelect'
import FilmingGuide from '../components/FilmingGuide'
import { LANGUAGES, SKILLS } from '../data/portfolioOptions'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/Toast'
import { useConfirm } from '../components/ConfirmDialog'
import {
  getPortfolio, savePortfolio, uploadVideo, deleteVideo, uploadPhoto, deletePhoto, fileUrl,
} from '../services/api'
import './Portfolio.css'

const MAX_MB = 100 // Rafay's server limit for videos (upload.js)
const MIN_SECONDS = 30
const MAX_SECONDS = 60
const MAX_VIDEOS = 3
const TYPES = ['video/mp4', 'video/quicktime', 'video/webm']
const PHOTO_MAX_MB = 15 // the picture you choose; after cropping it is a small JPG, well under the server's 5 MB
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']

function readDuration(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file)
    const v = document.createElement('video')
    v.preload = 'metadata'
    v.onloadedmetadata = () => { URL.revokeObjectURL(url); resolve(v.duration) }
    v.onerror = () => { URL.revokeObjectURL(url); resolve(null) } // can't read it: skip the check
    v.src = url
  })
}

export default function Portfolio() {
  const fileRef = useRef(null)
  const photoRef = useRef(null)
  const { user, updateUser } = useAuth()
  const toast = useToast()
  const confirm = useConfirm()
  const [form, setForm] = useState({ bio: '', age: '', languages: [], skills: [] })
  const [videos, setVideos] = useState([])
  const [saved, setSaved] = useState(false)
  const [touched, setTouched] = useState({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [videoError, setVideoError] = useState('')
  const [photoUrl, setPhotoUrl] = useState(null)
  const [photoPreview, setPhotoPreview] = useState(null)
  const [photoBusy, setPhotoBusy] = useState(false)
  const [photoError, setPhotoError] = useState('')
  const [cropFile, setCropFile] = useState(null)

  useEffect(() => {
    getPortfolio()
      .then((p) => {
        setForm({
          bio: p.bio || '',
          age: p.age ?? '',
          languages: p.languages || [],
          skills: p.skills || [],
        })
        setVideos(p.videos || [])
        setPhotoUrl(p.photoUrl || null)
        updateUser({ photoUrl: p.photoUrl || null })
        setSaved(p.age != null && p.age !== '')
      })
      .catch((err) => setError(err.response?.data?.message || 'Could not load your portfolio.'))
      .finally(() => setLoading(false))
  }, [])

  const errors = {}
  const age = Number(form.age)
  const langs = form.languages
  if (form.age === '' || Number.isNaN(age) || age < 16 || age > 100) errors.age = 'Enter an age from 16 to 100'
  if (langs.length === 0) errors.languages = 'Add at least one language'
  else if (langs.length > 10 || langs.some((x) => x.length > 40))
    errors.languages = 'Use up to 10 languages, each under 40 characters'
  if (form.bio.length > 1000) errors.bio = 'Keep your bio under 1000 characters'
  const show = (f) => (touched[f] ? errors[f] : '')
  const blur = (f) => () => setTouched((t) => ({ ...t, [f]: true }))
  const update = (f) => (e) => setForm((p) => ({ ...p, [f]: e.target.value }))
  // Age: whole numbers only (no minus sign, decimals or letters), up to 3 digits
  const updateAge = (e) => {
    const raw = e.target.value
    if (raw.includes('-')) return
    setForm((p) => ({ ...p, age: raw.replace(/\D/g, '').slice(0, 3) }))
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setError('')
    setTouched({ age: true, languages: true, bio: true })
    if (Object.keys(errors).length) return
    setSaving(true)
    try {
      await savePortfolio({
        bio: form.bio.trim(),
        age,
        languages: form.languages,
        skills: form.skills,
      })
      setSaved(true)
      toast.success('Portfolio saved. Looking sharp!')
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save your portfolio.')
    } finally {
      setSaving(false)
    }
  }

  const handleFile = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    setVideoError('')
    if (!saved) return setVideoError('Save your profile first, then upload a video.')
    if (videos.length >= MAX_VIDEOS) return setVideoError('You can upload up to 3 videos. Delete one first.')
    if (!TYPES.includes(file.type)) return setVideoError('Please choose an MP4, MOV or WebM video.')
    if (file.size > MAX_MB * 1024 * 1024) return setVideoError(`The video must be under ${MAX_MB} MB.`)
    const seconds = await readDuration(file)
    // 1 second of leeway either side, because phones often save 29.9 or 60.2 seconds
    if (seconds && (seconds < MIN_SECONDS - 1 || seconds > MAX_SECONDS + 1))
      return setVideoError(
        `Monologues must be ${MIN_SECONDS} to ${MAX_SECONDS} seconds long. This one is ${Math.round(seconds)} seconds.`
      )

    setUploading(true)
    try {
      const p = await uploadVideo(file)
      setVideos(p.videos || [])
      toast.success('Monologue uploaded. Lights, camera, action!')
    } catch (err) {
      setVideoError(err.response?.data?.message || 'Upload failed. Please try again.')
    } finally {
      setUploading(false)
    }
  }

  // Profile photo: checked here first, then Rafay's server checks it again
  const showPhoto = (url) => {
    setPhotoUrl(url)
    updateUser({ photoUrl: url })
  }

  const handlePhoto = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    setPhotoError('')
    if (!saved) return setPhotoError('Save your profile first, then add a photo.')
    if (!PHOTO_TYPES.includes(file.type)) return setPhotoError('Please choose a JPG, PNG or WebP image.')
    if (file.size > PHOTO_MAX_MB * 1024 * 1024) return setPhotoError(`The photo must be under ${PHOTO_MAX_MB} MB.`)
    // Open "Adjust your photo" first; the upload happens when they click "Save photo"
    setCropFile(file)
  }

  const uploadCropped = async (file) => {
    setCropFile(null)
    setPhotoError('')
    // Show the cropped picture straight away while it uploads
    const preview = URL.createObjectURL(file)
    setPhotoPreview(preview)
    setPhotoBusy(true)
    try {
      const p = await uploadPhoto(file)
      showPhoto(p.photoUrl || null)
      toast.success('Headshot saved. Ready for your close-up!')
    } catch (err) {
      setPhotoError(err.response?.data?.message || 'Could not upload the photo. Please try again.')
    } finally {
      setPhotoBusy(false)
      setPhotoPreview(null)
      URL.revokeObjectURL(preview)
    }
  }

  const handleRemovePhoto = async () => {
    const ok = await confirm({
      title: 'Remove your photo?',
      message: 'Directors will see your initials instead until you add a new photo.',
      confirmLabel: 'Remove photo',
      cancelLabel: 'Keep it',
      tone: 'danger',
    })
    if (!ok) return
    setPhotoError('')
    setPhotoBusy(true)
    try {
      const p = await deletePhoto()
      showPhoto(p.photoUrl || null)
      toast.success('Photo removed.')
    } catch (err) {
      setPhotoError(err.response?.data?.message || 'Could not remove the photo.')
    } finally {
      setPhotoBusy(false)
    }
  }

  const handleDelete = async (v) => {
    const ok = await confirm({
      title: 'Delete this video?',
      message: 'This monologue will be removed from your portfolio. You cannot undo this.',
      confirmLabel: 'Delete video',
      cancelLabel: 'Keep it',
      tone: 'danger',
    })
    if (!ok) return
    try {
      const p = await deleteVideo(v._id)
      setVideos(p.videos || [])
      toast.success('Video deleted.')
    } catch (err) {
      setVideoError(err.response?.data?.message || 'Could not delete the video.')
    }
  }

  const hero = (
    <PageHero
      tag="Your spotlight"
      title="My portfolio"
      subtitle={`Directors see this when you apply. Make them laugh in ${MIN_SECONDS} to ${MAX_SECONDS} seconds.`}
    />
  )

  if (loading) {
    return (
      <AppLayout>
        {hero}
        <PortfolioSkeleton />
      </AppLayout>
    )
  }

  const checks = [
    form.age !== '',
    langs.length > 0,
    form.bio.trim() !== '',
    form.skills.length > 0,
    videos.length > 0,
    Boolean(photoUrl),
  ]
  const pct = Math.round((checks.filter(Boolean).length / checks.length) * 100)

  return (
    <AppLayout>
      {hero}

      {cropFile ? (
        <PhotoCropper file={cropFile} onCancel={() => setCropFile(null)} onConfirm={uploadCropped} />
      ) : null}

      <div className="pf-layout">
        <aside className="pf-side">
          <div className={`pf-photo ${photoBusy ? 'is-busy' : ''}`}>
            <Avatar className="pf-avatar" name={user?.fullName} src={photoPreview || photoUrl} />
            <button
              type="button"
              className="pf-photo-cam"
              onClick={() => photoRef.current.click()}
              disabled={!saved || photoBusy}
              aria-label={photoUrl ? 'Change photo' : 'Add photo'}
              title={photoUrl ? 'Change photo' : 'Add photo'}
            >
              <Camera size={18} aria-hidden="true" />
            </button>
          </div>
          <input
            ref={photoRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            onChange={handlePhoto}
          />
          <div className="pf-photo-actions">
            <Button
              variant="secondary"
              size="sm"
              icon={Camera}
              loading={photoBusy}
              disabled={!saved}
              onClick={() => photoRef.current.click()}
            >
              {photoUrl ? 'Change' : 'Add photo'}
            </Button>
            {photoUrl ? (
              <Button variant="secondary" size="sm" icon={Trash2} disabled={photoBusy} onClick={handleRemovePhoto}>
                Remove
              </Button>
            ) : null}
          </div>
          {!saved ? <p className="pf-photo-hint">Save your profile first to add a photo.</p> : null}
          {photoError ? <p className="notice notice-error pf-photo-error" role="alert">{photoError}</p> : null}
          <h2 className="pf-name">{user?.fullName}</h2>
          <p className="pf-line">{form.age ? `Age ${form.age}` : 'Add your age'}</p>
          <div className="bv-chips">
            {langs.map((l) => <span className="chip" key={l}>{l}</span>)}
            {form.skills.map((s) => <span className="chip chip-skill" key={s}>{s}</span>)}
          </div>
          <p className="pf-bio">{form.bio || 'Your bio will appear here.'}</p>
          <div className="pf-progress"><div className="pf-progress-bar" style={{ width: `${pct}%` }} /></div>
          <p className="pf-progress-label">Profile {pct}% complete</p>
          <p className="pf-count"><Film size={16} /> {videos.length} video{videos.length === 1 ? '' : 's'}</p>
        </aside>

        <div className="pf-main">
          <form className="pf-card" onSubmit={handleSave} noValidate>
            {error ? <p className="notice notice-error" role="alert">{error}</p> : null}

            <div className="field">
              <label className="field-label" htmlFor="pf-bio">Bio (optional)</label>
              <textarea
                id="pf-bio"
                className="pf-textarea"
                rows={4}
                value={form.bio}
                placeholder="Tell directors about your acting experience"
                onChange={update('bio')}
                onBlur={blur('bio')}
              />
              {show('bio') ? <p className="field-message field-error">{show('bio')}</p> : null}
            </div>

            <div className="pf-row">
              <Input
                label="Age"
                type="number"
                value={form.age}
                onChange={updateAge}
                onBlur={blur('age')}
                error={show('age')}
              />
            </div>

            <MultiSelect
              label="Languages"
              placeholder="Choose the languages you act in"
              searchPlaceholder="Search or type a language"
              options={LANGUAGES}
              values={form.languages}
              onChange={(languages) => setForm((p) => ({ ...p, languages }))}
              onBlur={blur('languages')}
              max={10}
              allowCustom
              error={show('languages')}
            />

            <MultiSelect
              label="Skills (optional)"
              placeholder="Choose your skills"
              searchPlaceholder="Search or type a skill"
              options={SKILLS}
              values={form.skills}
              onChange={(skills) => setForm((p) => ({ ...p, skills }))}
              max={15}
              allowCustom
            />

            <Button type="submit" loading={saving}>Save portfolio</Button>
          </form>

          <section className="pf-card">
            <h2 style={{ fontSize: 28 }}>Monologue videos</h2>
            <div className="pf-upload">
              <div className="pf-upload-main">
                <div className="pf-drop">
                  <Upload size={30} className="pf-drop-icon" />
                  <p style={{ margin: '0 0 12px' }}>
                    MP4, MOV or WebM, {MIN_SECONDS} to {MAX_SECONDS} seconds long and up to {MAX_MB} MB. Up to {MAX_VIDEOS} videos.
                  </p>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="video/mp4,video/quicktime,video/webm"
                    hidden
                    onChange={handleFile}
                  />
                  <Button variant="secondary" loading={uploading} onClick={() => fileRef.current.click()}>
                    Choose a video
                  </Button>
                </div>
                {videoError ? <p className="notice notice-error" role="alert">{videoError}</p> : null}

                {videos.length === 0 ? (
                  <p className="page-sub" style={{ margin: 0 }}>No videos yet. The camera is ready when you are.</p>
                ) : null}
                <div className="pf-videos">
                  {videos.map((v) => (
                    <div className="pf-video" key={v._id}>
                      <video src={fileUrl(v.url)} controls preload="metadata" />
                      <div className="pf-video-foot">
                        <span>{v.name || v.originalName || 'Monologue'}</span>
                        <Button variant="ghost" size="sm" icon={Trash2} onClick={() => handleDelete(v)}>Delete</Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <FilmingGuide minSeconds={MIN_SECONDS} maxSeconds={MAX_SECONDS} />
            </div>
          </section>
        </div>
      </div>
    </AppLayout>
  )
}