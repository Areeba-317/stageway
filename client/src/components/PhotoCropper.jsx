import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { Check, Move, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react'
import Button from './Button'
import './PhotoCropper.css'

/*
  "Adjust your photo" popup, shown after the actor picks a picture.
  Drag (mouse or finger) to move the photo, zoom with the slider, the buttons or the mouse wheel.
  Keyboard: arrow keys move, + and - zoom.
  The circle shows exactly what directors will see. On "Save photo" the square around the
  circle is cut out with a canvas and handed back as a JPG file, ready to upload.
  No extra packages: plain browser canvas.
*/
const MAX_ZOOM = 3
const MAX_OUT = 640 // the saved photo is at most 640 x 640 pixels

export default function PhotoCropper({ file, onCancel, onConfirm }) {
  const uid = useId()
  const dialogRef = useRef(null)
  const stageRef = useRef(null)
  const imgRef = useRef(null)
  const drag = useRef(null)
  const [src, setSrc] = useState(null)
  const [nat, setNat] = useState(null) // the photo's real width and height
  const [size, setSize] = useState(280) // width of the square on screen
  const [zoom, setZoom] = useState(1)
  const [pos, setPos] = useState({ x: 0, y: 0 }) // how far the photo is moved from the centre
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // Load the chosen file
  useEffect(() => {
    const url = URL.createObjectURL(file)
    setSrc(url)
    setNat(null)
    setError('')
    return () => URL.revokeObjectURL(url)
  }, [file])

  // Open as a modal, stop the page scrolling behind it, give focus back when it closes
  useEffect(() => {
    const dialog = dialogRef.current
    const previous = document.activeElement
    const overflow = document.body.style.overflow
    if (dialog && !dialog.open) dialog.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      if (dialog?.open) dialog.close()
      document.body.style.overflow = overflow
      previous?.focus?.()
    }
  }, [])

  // Keep track of how big the square is on this screen
  useLayoutEffect(() => {
    const el = stageRef.current
    if (!el) return
    const measure = () => setSize(el.clientWidth || 280)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // The photo always covers the whole square: at zoom 1 its short side fits exactly
  const scaleFor = (z) => (nat ? (size / Math.min(nat.w, nat.h)) * z : 1)
  const scale = scaleFor(zoom)
  const shownW = nat ? nat.w * scale : size
  const shownH = nat ? nat.h * scale : size

  // Never let the photo be dragged so far that an empty edge shows
  const clamp = (p, z = zoom) => {
    if (!nat) return p
    const s = scaleFor(z)
    const maxX = Math.max(0, (nat.w * s - size) / 2)
    const maxY = Math.max(0, (nat.h * s - size) / 2)
    return {
      x: Math.min(maxX, Math.max(-maxX, p.x)),
      y: Math.min(maxY, Math.max(-maxY, p.y)),
    }
  }

  // Re-check the position if the screen size changes
  useEffect(() => {
    setPos((p) => clamp(p))
  }, [size, nat])

  const changeZoom = (value) => {
    const next = Math.min(MAX_ZOOM, Math.max(1, Number(value.toFixed(2))))
    // zoom around the centre of the circle
    setPos((p) => clamp({ x: (p.x * next) / zoom, y: (p.y * next) / zoom }, next))
    setZoom(next)
  }

  // Mouse wheel zoom (needs a non-passive listener so the page does not scroll)
  const zoomRef = useRef(changeZoom)
  zoomRef.current = changeZoom
  const zoomValue = useRef(zoom)
  zoomValue.current = zoom
  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    const onWheel = (e) => {
      e.preventDefault()
      zoomRef.current(zoomValue.current - e.deltaY * 0.0015)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  const reset = () => {
    setZoom(1)
    setPos({ x: 0, y: 0 })
  }

  // Dragging with a mouse or a finger
  const onPointerDown = (e) => {
    if (!nat) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX, y: e.clientY }
  }
  const onPointerMove = (e) => {
    if (!drag.current) return
    const dx = e.clientX - drag.current.x
    const dy = e.clientY - drag.current.y
    drag.current = { x: e.clientX, y: e.clientY }
    setPos((p) => clamp({ x: p.x + dx, y: p.y + dy }))
  }
  const endDrag = () => {
    drag.current = null
  }

  const onKeyDown = (e) => {
    const step = e.shiftKey ? 24 : 8
    const moves = { ArrowUp: [0, -step], ArrowDown: [0, step], ArrowLeft: [-step, 0], ArrowRight: [step, 0] }
    if (moves[e.key]) {
      e.preventDefault()
      const [dx, dy] = moves[e.key]
      setPos((p) => clamp({ x: p.x + dx, y: p.y + dy }))
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault()
      changeZoom(zoom + 0.1)
    } else if (e.key === '-' || e.key === '_') {
      e.preventDefault()
      changeZoom(zoom - 0.1)
    }
  }

  // Cut out the square around the circle and give it back as a JPG file
  const applyCrop = () => {
    const img = imgRef.current
    if (!img || !nat) return
    setBusy(true)
    setError('')
    const side = size / scale // the square's size in the photo's own pixels
    const sx = (shownW / 2 - pos.x - size / 2) / scale
    const sy = (shownH / 2 - pos.y - size / 2) / scale
    const out = Math.round(Math.max(200, Math.min(MAX_OUT, side)))

    const canvas = document.createElement('canvas')
    canvas.width = out
    canvas.height = out
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#ffffff' // transparent PNGs get a white background instead of black
    ctx.fillRect(0, 0, out, out)
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, sx, sy, side, side, 0, 0, out, out)
    canvas.toBlob(
      (blob) => {
        setBusy(false)
        if (!blob) {
          setError('Could not prepare this photo. Please try another one.')
          return
        }
        onConfirm(new File([blob], 'profile-photo.jpg', { type: 'image/jpeg' }))
      },
      'image/jpeg',
      0.9,
    )
  }

  return (
    <dialog
      ref={dialogRef}
      className="pc"
      aria-labelledby={`${uid}-title`}
      onCancel={(e) => {
        // Esc key
        e.preventDefault()
        onCancel()
      }}
    >
      <div className="pc-card">
        <h2 id={`${uid}-title`} className="pc-title">Adjust your photo</h2>
        <p className="pc-hint">
          <Move size={16} aria-hidden="true" /> Drag to move it. Zoom in to crop.
        </p>

        <div
          ref={stageRef}
          className={`pc-stage ${nat ? '' : 'is-loading'}`}
          tabIndex={0}
          aria-label="Photo position. Drag it, or use the arrow keys to move and plus or minus to zoom."
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onKeyDown={onKeyDown}
        >
          {src ? (
            <img
              ref={imgRef}
              className="pc-img"
              src={src}
              alt=""
              draggable={false}
              onLoad={(e) => {
                setNat({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })
                reset()
              }}
              onError={() => setError('This image could not be opened. Please choose another one.')}
              style={{
                width: shownW,
                height: shownH,
                transform: `translate(-50%, -50%) translate(${pos.x}px, ${pos.y}px)`,
              }}
            />
          ) : null}
          <span className="pc-mask" aria-hidden="true" />
        </div>

        <div className="pc-zoom">
          <button
            type="button"
            className="pc-zoom-btn"
            onClick={() => changeZoom(zoom - 0.2)}
            disabled={!nat || zoom <= 1}
            aria-label="Zoom out"
          >
            <ZoomOut size={20} aria-hidden="true" />
          </button>
          <input
            type="range"
            className="pc-range"
            min="1"
            max={MAX_ZOOM}
            step="0.01"
            value={zoom}
            onChange={(e) => changeZoom(Number(e.target.value))}
            disabled={!nat}
            aria-label="Zoom"
          />
          <button
            type="button"
            className="pc-zoom-btn"
            onClick={() => changeZoom(zoom + 0.2)}
            disabled={!nat || zoom >= MAX_ZOOM}
            aria-label="Zoom in"
          >
            <ZoomIn size={20} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="pc-zoom-btn pc-reset"
            onClick={reset}
            disabled={!nat || (zoom === 1 && pos.x === 0 && pos.y === 0)}
            aria-label="Reset"
            title="Reset"
          >
            <RotateCcw size={18} aria-hidden="true" />
          </button>
        </div>

        {error ? <p className="notice notice-error pc-error" role="alert">{error}</p> : null}

        <div className="pc-actions">
          <Button variant="secondary" onClick={onCancel}>Cancel</Button>
          <Button icon={Check} onClick={applyCrop} loading={busy} disabled={!nat}>Save photo</Button>
        </div>
      </div>
    </dialog>
  )
}