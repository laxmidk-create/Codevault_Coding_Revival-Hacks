
import { useEffect, useRef } from 'react'
import './WinterAtmosphere.css'

type Snowflake = {
  x: number
  y: number
  radius: number
  speed: number
  drift: number
  opacity: number
}

export default function WinterAtmosphere() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fogRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')

    if (!canvas || !ctx) return

    let width = window.innerWidth
    let height = window.innerHeight
    let animationId = 0

    const flakes: Snowflake[] = []

    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight

      const ratio = Math.min(window.devicePixelRatio || 1, 2)

      canvas.width = width * ratio
      canvas.height = height * ratio
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`

      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    }

    resize()

    const createFlakes = () => {
      flakes.length = 0

      const count = Math.min(160, Math.floor(width / 7))

      for (let i = 0; i < count; i++) {
        flakes.push({
          x: Math.random() * width,
          y: Math.random() * height,
          radius: Math.random() * 2 + 0.5,
          speed: Math.random() * 1.1 + 0.35,
          drift: Math.random() * 0.5 - 0.25,
          opacity: Math.random() * 0.65 + 0.25,
        })
      }
    }

    createFlakes()

    const animate = () => {
      ctx.clearRect(0, 0, width, height)

      flakes.forEach((flake) => {
        ctx.beginPath()
        ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(255,255,255,${flake.opacity})`
        ctx.fill()

        flake.y += flake.speed
        flake.x += flake.drift

        if (flake.y > height + 5) {
          flake.y = -5
          flake.x = Math.random() * width
        }

        if (flake.x > width + 5) flake.x = -5
        if (flake.x < -5) flake.x = width + 5
      })

      animationId = requestAnimationFrame(animate)
    }

    animate()

    // Cursor gently pushes nearby fog layers away
    const handleMouseMove = (event: MouseEvent) => {
      const layers = fogRef.current?.querySelectorAll<HTMLElement>(
        '.winter-fog-layer'
      )

      if (!layers) return

      const anchors = [
        { x: width * 0.20, y: height * 0.65 },
        { x: width * 0.75, y: height * 0.30 },
        { x: width * 0.50, y: height * 0.90 },
      ]

      layers.forEach((layer, index) => {
        const anchor = anchors[index]

        const dx = anchor.x - event.clientX
        const dy = anchor.y - event.clientY

        const distance = Math.sqrt(dx * dx + dy * dy)
        const influence = Math.exp(
          -(distance * distance) / (2 * 420 * 420)
        )

        const strength = 65 * influence

        const pushX = distance > 0 ? (dx / distance) * strength : 0
        const pushY = distance > 0 ? (dy / distance) * strength : 0

        layer.style.setProperty('--push-x', `${pushX}px`)
        layer.style.setProperty('--push-y', `${pushY}px`)
      })
    }

    const handleMouseLeave = () => {
      const layers = fogRef.current?.querySelectorAll<HTMLElement>(
        '.winter-fog-layer'
      )

      layers?.forEach((layer) => {
        layer.style.setProperty('--push-x', '0px')
        layer.style.setProperty('--push-y', '0px')
      })
    }

    window.addEventListener('resize', resize)
    window.addEventListener('resize', createFlakes)
    window.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseleave', handleMouseLeave)

    return () => {
      cancelAnimationFrame(animationId)
      window.removeEventListener('resize', resize)
      window.removeEventListener('resize', createFlakes)
      window.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseleave', handleMouseLeave)
    }
  }, [])

  return (
    <div className="winter-atmosphere">
      <div className="winter-fog" ref={fogRef}>
        <div className="winter-fog-layer fog-layer-one" />
        <div className="winter-fog-layer fog-layer-two" />
        <div className="winter-fog-layer fog-layer-three" />
      </div>

      <canvas ref={canvasRef} className="winter-snow" />
    </div>
  )
}
