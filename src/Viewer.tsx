import { useEffect, useRef, useState, type ReactNode } from 'react'
import { finishes } from './catalog'
import { createModel } from './wave-model.js'

export default function Viewer({ finish, fallback }: { finish: number; fallback: ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [failed, setFailed] = useState(false)
  const [angle, setAngle] = useState(0.58)
  const model = useRef<ReturnType<typeof createModel> | null>(null)
  const last = useRef<number | null>(null)
  useEffect(() => {
    if (failed) return
    try {
      const view = createModel(canvas.current!)
      model.current = view
      return () => {
        view.dispose()
        model.current = null
      }
    } catch {
      setFailed(true)
    }
  }, [failed])
  useEffect(() => {
    model.current?.draw(angle, finishes[finish].color)
  }, [angle, finish])
  return (
    <>
      <div className="stage">
        {failed ? (
          fallback
        ) : (
          <canvas
            ref={canvas}
            tabIndex={0}
            aria-label="Rotate Wave headphones using left or right arrows"
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                e.preventDefault()
                setAngle((a) => a + (e.key === 'ArrowLeft' ? -0.18 : 0.18))
              }
            }}
            onPointerDown={(e) => {
              last.current = e.clientX
              e.currentTarget.setPointerCapture(e.pointerId)
            }}
            onPointerMove={(e) => {
              if (last.current !== null) {
                const d = e.clientX - last.current
                last.current = e.clientX
                setAngle((a) => a + d * 0.015)
              }
            }}
            onLostPointerCapture={() => {
              last.current = null
            }}
          />
        )}
      </div>
      <p className="note">
        {failed
          ? '3D is unavailable here. Showing the studio render.'
          : 'Drag or use the arrow keys to rotate the concept model.'}
      </p>
    </>
  )
}
