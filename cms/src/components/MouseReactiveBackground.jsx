import { useEffect, useRef } from 'react'

const DARK_BLOBS = [
  { color: 'rgba(168, 85, 247, 0.55)', radius: 0.42, speed: 0.06, offset: { x: -120, y: -60 } },
  { color: 'rgba(236, 72, 153, 0.5)', radius: 0.36, speed: 0.045, offset: { x: 140, y: 40 } },
  { color: 'rgba(99, 102, 241, 0.5)', radius: 0.4, speed: 0.03, offset: { x: 0, y: 160 } },
]

const LIGHT_BLOBS = [
  { color: 'rgba(168, 85, 247, 0.25)', radius: 0.42, speed: 0.06, offset: { x: -120, y: -60 } },
  { color: 'rgba(236, 72, 153, 0.22)', radius: 0.36, speed: 0.045, offset: { x: 140, y: 40 } },
  { color: 'rgba(99, 102, 241, 0.22)', radius: 0.4, speed: 0.03, offset: { x: 0, y: 160 } },
]

export default function MouseReactiveBackground({ isDarkMode = true }) {
  const canvasRef = useRef(null)
  const isDarkRef = useRef(isDarkMode)
  isDarkRef.current = isDarkMode
  const pointer = useRef({ x: 0, y: 0 })
  const blobPos = useRef(DARK_BLOBS.map(() => ({ x: 0, y: 0 })))

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    let frameId
    let width = 0
    let height = 0

    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = width
      canvas.height = height
      pointer.current = { x: width / 2, y: height / 2 }
      blobPos.current = DARK_BLOBS.map((b) => ({ x: width / 2 + b.offset.x, y: height / 2 + b.offset.y }))
    }
    resize()
    window.addEventListener('resize', resize)

    const handlePointer = (x, y) => {
      pointer.current = { x, y }
    }
    const onMouseMove = (e) => handlePointer(e.clientX, e.clientY)
    const onTouchMove = (e) => {
      if (e.touches?.[0]) handlePointer(e.touches[0].clientX, e.touches[0].clientY)
    }
    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('touchmove', onTouchMove, { passive: true })

    const draw = () => {
      const blobs = isDarkRef.current ? DARK_BLOBS : LIGHT_BLOBS

      ctx.clearRect(0, 0, width, height)
      ctx.fillStyle = isDarkRef.current ? '#0a0a12' : '#f8f7fc'
      ctx.fillRect(0, 0, width, height)

      blobs.forEach((blob, i) => {
        const target = {
          x: pointer.current.x + blob.offset.x,
          y: pointer.current.y + blob.offset.y,
        }
        const pos = blobPos.current[i]
        pos.x += (target.x - pos.x) * blob.speed
        pos.y += (target.y - pos.y) * blob.speed

        const radius = Math.max(width, height) * blob.radius
        const gradient = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, radius)
        gradient.addColorStop(0, blob.color)
        gradient.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.fillStyle = gradient
        ctx.fillRect(0, 0, width, height)
      })

      frameId = requestAnimationFrame(draw)
    }
    draw()

    return () => {
      cancelAnimationFrame(frameId)
      window.removeEventListener('resize', resize)
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('touchmove', onTouchMove)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full pointer-events-none"
      aria-hidden="true"
    />
  )
}
