import { useRef, useState } from 'react'
import { Camera, ImagePlus, X, Loader2, Lightbulb, CheckCircle2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { compressImage } from '../lib/image'

export default function PhotoAnswer({
  studentId, testId, questionId, photos, onChange, onBusy, onPicking, max = 3,
}) {
  const camRef = useRef(null)
  const galRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handle(e) {
    const files = Array.from(e.target.files ?? [])
    e.target.value = ''
    onPicking?.(false)
    if (!files.length) return
    setError('')

    const room = max - photos.length
    if (room <= 0) return setError(`You can add up to ${max} photos.`)

    setBusy(true)
    onBusy?.(true)
    const added = []
    try {
      for (const file of files.slice(0, room)) {
        const blob = await compressImage(file)
        const name = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
        const path = `${studentId}/${testId}/${questionId}-${name}.jpg`
        const { error } = await supabase.storage
          .from('answer-photos')
          .upload(path, blob, { contentType: 'image/jpeg' })
        if (error) throw new Error(error.message)
        added.push({ path, preview: URL.createObjectURL(blob) })
      }
    } catch (err) {
      setError(err.message || 'Upload failed. Check your connection and try again.')
    }
    if (added.length) onChange([...photos, ...added])
    setBusy(false)
    onBusy?.(false)
  }

  function remove(i) {
    if (photos[i].preview) URL.revokeObjectURL(photos[i].preview)
    onChange(photos.filter((_, idx) => idx !== i))
  }

  function open(ref) {
    onPicking?.(true)
    ref.current?.click()
  }

  return (
    <div className="mt-4 rounded-2xl bg-ink-raised p-4">
      <p className="flex items-start gap-2 text-xs text-mute">
        <Lightbulb size={14} className="mt-0.5 shrink-0 text-cornflower" />
        One step per line, dark ink, page flat, good light. Retake any blurry photo.
      </p>

      {photos.length > 0 && (
        <div className="mt-3 grid grid-cols-3 gap-2">
          {photos.map((p, i) => (
            <div key={p.path} className="animate-pop relative overflow-hidden rounded-xl ring-1 ring-white/10">
              {p.preview ? (
                <img src={p.preview} alt={`Answer photo ${i + 1}`} className="h-28 w-full object-cover" />
              ) : (
                <div className="flex h-28 w-full flex-col items-center justify-center gap-1 bg-ink-soft text-xs font-medium text-mute">
                  <CheckCircle2 size={22} className="text-cornflower" />
                  Photo saved
                </div>
              )}
              <button
                onClick={() => remove(i)}
                aria-label="Remove photo"
                className="absolute right-1 top-1 rounded-full bg-black/70 p-1 text-white transition active:scale-90"
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => open(camRef)}
          disabled={busy || photos.length >= max}
          className="flex flex-1 items-center justify-center gap-2 rounded-full bg-cornflower px-3 py-3 text-sm font-semibold text-ink transition active:scale-[0.98] disabled:opacity-40"
        >
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Camera size={16} />}
          {busy ? 'Uploading...' : 'Take photo'}
        </button>
        <button
          type="button"
          onClick={() => open(galRef)}
          disabled={busy || photos.length >= max}
          className="flex flex-1 items-center justify-center gap-2 rounded-full bg-ink-soft px-3 py-3 text-sm font-medium text-white ring-1 ring-white/10 transition active:scale-[0.98] disabled:opacity-40"
        >
          <ImagePlus size={16} /> From gallery
        </button>
      </div>
      <p className="mt-2 text-xs text-mute">{photos.length} of {max} photos added</p>

      <input ref={camRef} type="file" accept="image/*" capture="environment" onChange={handle} className="hidden" />
      <input ref={galRef} type="file" accept="image/*" multiple onChange={handle} className="hidden" />

      {error && <p className="mt-2 rounded-lg bg-red-500/15 p-2 text-xs text-red-300">{error}</p>}
    </div>
  )
}