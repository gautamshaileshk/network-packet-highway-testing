import { useRef, useEffect } from 'react'

// ── Protocol → lane / colour mapping ──────────────────────────────────────
export const PROTOCOLS = {
  HTTP:  { lane: 0, color: '#00ff88', glow: 'rgba(0,255,136,0.5)' },
  HTTPS: { lane: 1, color: '#00aaff', glow: 'rgba(0,170,255,0.5)' },
  DNS:   { lane: 2, color: '#ffd700', glow: 'rgba(255,215,0,0.5)'  },
  TCP:   { lane: 3, color: '#ff4488', glow: 'rgba(255,68,136,0.5)' },
  UDP:   { lane: 4, color: '#bb44ff', glow: 'rgba(187,68,255,0.5)' },
  Other: { lane: 5, color: '#6677aa', glow: 'rgba(102,119,170,0.5)'},
}

// ── Perspective constants (recalculated on resize) ─────────────────────────
const NUM_LANES = 6
const Z_SPEED   = 0.28   // world units / second  (vehicles travel 0→1)
const MAX_VEHCL = 120

function makeVehicle(pkt) {
  const cfg = PROTOCOLS[pkt.protocol] || PROTOCOLS.Other
  return {
    id:       pkt.id + '-' + Math.random(),
    protocol: pkt.protocol,
    color:    cfg.color,
    glow:     cfg.glow,
    lane:     cfg.lane,
    src:      pkt.src,
    dst:      pkt.dst,
    size:     pkt.size,          // bytes → visual width bonus
    z:        0.02,              // 0 = horizon, 1 = near / off-screen
    speed:    Z_SPEED * (0.9 + Math.random() * 0.2),
  }
}

// project z+lane → screen { x, y, scale }
function project(z, lane, W, H) {
  const horizonY    = H * 0.36
  const roadHalfMax = W * 0.42
  const roadHalf    = z * roadHalfMax
  const y           = horizonY + z * (H - horizonY)
  const laneFrac    = (lane + 0.5) / NUM_LANES
  const x           = W / 2 + roadHalf * (2 * laneFrac - 1)
  return { x, y, scale: z }
}

// ── Drawing helpers ────────────────────────────────────────────────────────
function drawSky(ctx, W, H, t) {
  const hy = H * 0.36
  const g  = ctx.createLinearGradient(0, 0, 0, hy + 30)
  g.addColorStop(0, '#03030e')
  g.addColorStop(1, '#0c0c26')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, hy + 30)
}

function drawStars(ctx, stars) {
  for (const s of stars) {
    s.phase += s.speed
    const a = 0.3 + 0.7 * Math.abs(Math.sin(s.phase))
    ctx.beginPath()
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
    ctx.fillStyle = `rgba(200,210,255,${a})`
    ctx.fill()
  }
}

function drawHorizonGlow(ctx, W, H) {
  const hy = H * 0.36
  const cx = W / 2
  const rg = ctx.createRadialGradient(cx, hy, 0, cx, hy, W * 0.45)
  rg.addColorStop(0, 'rgba(60,50,220,0.28)')
  rg.addColorStop(0.5,'rgba(20,10,80,0.12)')
  rg.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = rg
  ctx.fillRect(0, hy - 40, W, 80)
}

function drawRoad(ctx, W, H) {
  const hy          = H * 0.36
  const roadHalfMax = W * 0.42
  ctx.beginPath()
  ctx.moveTo(W / 2 - 2, hy)
  ctx.lineTo(W / 2 + 2, hy)
  ctx.lineTo(W / 2 + roadHalfMax, H)
  ctx.lineTo(W / 2 - roadHalfMax, H)
  ctx.closePath()
  const rg = ctx.createLinearGradient(0, hy, 0, H)
  rg.addColorStop(0,   '#09091e')
  rg.addColorStop(0.4, '#0f0f28')
  rg.addColorStop(1,   '#181832')
  ctx.fillStyle = rg
  ctx.fill()

  // centre reflective stripe
  const sg = ctx.createLinearGradient(0, hy, 0, H)
  sg.addColorStop(0, 'rgba(80,60,255,0.0)')
  sg.addColorStop(0.4,'rgba(80,60,255,0.06)')
  sg.addColorStop(1, 'rgba(80,60,255,0.01)')
  ctx.fillStyle = sg
  ctx.fill()
}

function drawLanes(ctx, W, H, t) {
  const hy          = H * 0.36
  const roadHalfMax = W * 0.42
  const cx          = W / 2
  const dashOffset  = -(t * 0.06) % 50

  for (let l = 0; l <= NUM_LANES; l++) {
    const nearX = cx - roadHalfMax + l * (roadHalfMax * 2 / NUM_LANES)
    const isEdge = l === 0 || l === NUM_LANES

    ctx.beginPath()
    ctx.moveTo(cx, hy)
    ctx.lineTo(nearX, H + 2)

    if (isEdge) {
      ctx.strokeStyle = 'rgba(120,110,255,0.7)'
      ctx.lineWidth   = 1.5
      ctx.setLineDash([])
    } else {
      ctx.strokeStyle = 'rgba(80,80,200,0.35)'
      ctx.lineWidth   = 1
      ctx.setLineDash([18, 32])
      ctx.lineDashOffset = dashOffset
    }
    ctx.stroke()
    ctx.setLineDash([])
  }
}

function drawSideTerrain(ctx, W, H) {
  const hy          = H * 0.36
  const roadHalfMax = W * 0.42

  // left side
  ctx.beginPath()
  ctx.moveTo(0, hy)
  ctx.lineTo(W / 2 - 2, hy)
  ctx.lineTo(W / 2 - roadHalfMax, H)
  ctx.lineTo(0, H)
  ctx.closePath()
  const lg = ctx.createLinearGradient(0, hy, 0, H)
  lg.addColorStop(0, '#040410')
  lg.addColorStop(1, '#080820')
  ctx.fillStyle = lg
  ctx.fill()

  // right side
  ctx.beginPath()
  ctx.moveTo(W, hy)
  ctx.lineTo(W / 2 + 2, hy)
  ctx.lineTo(W / 2 + roadHalfMax, H)
  ctx.lineTo(W, H)
  ctx.closePath()
  ctx.fillStyle = lg
  ctx.fill()
}

function roundRect(ctx, x, y, w, h, r) {
  if (ctx.roundRect) {
    ctx.roundRect(x, y, w, h, r)
  } else {
    const cr = Math.min(r, w / 2, h / 2)
    ctx.moveTo(x + cr, y)
    ctx.lineTo(x + w - cr, y)
    ctx.quadraticCurveTo(x + w, y, x + w, y + cr)
    ctx.lineTo(x + w, y + h - cr)
    ctx.quadraticCurveTo(x + w, y + h, x + w - cr, y + h)
    ctx.lineTo(x + cr, y + h)
    ctx.quadraticCurveTo(x, y + h, x, y + h - cr)
    ctx.lineTo(x, y + cr)
    ctx.quadraticCurveTo(x, y, x + cr, y)
    ctx.closePath()
  }
}

function drawVehicle(ctx, v, W, H) {
  const { x, y, scale } = project(v.z, v.lane, W, H)
  if (scale < 0.03) return

  const sizeFactor = 0.85 + Math.min(v.size, 1500) / 1500 * 0.3
  const vw = 52 * scale * sizeFactor
  const vh = 88 * scale

  ctx.save()

  // glow halo
  ctx.shadowColor = v.color
  ctx.shadowBlur  = 18 * scale

  // car body
  const bx = x - vw / 2
  const by = y - vh * 0.72
  ctx.beginPath()
  roundRect(ctx, bx, by, vw, vh, 5 * scale)
  const bg = ctx.createLinearGradient(x, by, x, by + vh)
  bg.addColorStop(0,   v.color)
  bg.addColorStop(0.55, v.color + 'cc')
  bg.addColorStop(1,   v.color + '55')
  ctx.fillStyle = bg
  ctx.fill()

  // windshield
  ctx.shadowBlur = 0
  const wx = x - vw * 0.28
  const wy = by + vh * 0.06
  ctx.beginPath()
  roundRect(ctx, wx, wy, vw * 0.56, vh * 0.28, 3 * scale)
  ctx.fillStyle = 'rgba(255,255,255,0.22)'
  ctx.fill()

  // headlights
  ctx.shadowColor = '#ffffff'
  ctx.shadowBlur  = 10 * scale
  ctx.fillStyle   = '#ffffffdd'
  ctx.beginPath()
  ctx.arc(x - vw * 0.32, by + 4 * scale, 3 * scale, 0, Math.PI * 2)
  ctx.arc(x + vw * 0.32, by + 4 * scale, 3 * scale, 0, Math.PI * 2)
  ctx.fill()

  // tail lights
  ctx.shadowColor = '#ff2200'
  ctx.shadowBlur  = 8 * scale
  ctx.fillStyle   = '#ff4422cc'
  ctx.beginPath()
  ctx.arc(x - vw * 0.34, by + vh - 4 * scale, 3.5 * scale, 0, Math.PI * 2)
  ctx.arc(x + vw * 0.34, by + vh - 4 * scale, 3.5 * scale, 0, Math.PI * 2)
  ctx.fill()

  // label (only when close enough)
  if (scale > 0.28) {
    ctx.shadowBlur = 0
    const fs = Math.max(7, Math.floor(10 * scale))
    ctx.font        = `${fs}px 'Share Tech Mono', monospace`
    ctx.fillStyle   = '#ffffffcc'
    ctx.textAlign   = 'center'
    const ly = by + vh + 5 * scale
    if (scale > 0.5) {
      ctx.fillText(v.src, x, ly)
      ctx.fillStyle = '#ffffff88'
      ctx.fillText('→ ' + v.dst, x, ly + fs + 2)
    } else {
      ctx.fillText(v.protocol, x, ly)
    }
  }

  ctx.restore()
}

// ── Component ──────────────────────────────────────────────────────────────
export default function Highway3D({ packetQueue, onStats }) {
  const canvasRef  = useRef(null)
  const stateRef   = useRef({
    vehicles: [],
    stars:    [],
    lastTime: null,
    total:    0,
    recentTs: [],   // timestamps for per-sec rate
  })

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx    = canvas.getContext('2d')
    const state  = stateRef.current
    let rafId    = null

    function resize() {
      canvas.width  = canvas.offsetWidth  || 1200
      canvas.height = canvas.offsetHeight || 600

      // Rebuild stars on resize
      const W = canvas.width, H = canvas.height
      state.stars = Array.from({ length: 220 }, () => ({
        x:     Math.random() * W,
        y:     Math.random() * (H * 0.36),
        r:     Math.random() * 1.4 + 0.2,
        phase: Math.random() * Math.PI * 2,
        speed: 0.005 + Math.random() * 0.015,
      }))
    }

    const ro = new ResizeObserver(resize)
    ro.observe(canvas.parentElement)
    resize()

    function frame(ts) {
      const W  = canvas.width
      const H  = canvas.height
      const dt = state.lastTime ? Math.min((ts - state.lastTime) / 1000, 0.05) : 0.016
      state.lastTime = ts

      // drain packet queue → new vehicles
      while (packetQueue.current.length > 0) {
        const pkt = packetQueue.current.shift()
        state.vehicles.push(makeVehicle(pkt))
        state.total++
        state.recentTs.push(ts)
      }

      // prune per-sec window
      state.recentTs = state.recentTs.filter(t => ts - t < 1000)

      // trim old vehicles
      if (state.vehicles.length > MAX_VEHCL) {
        state.vehicles.splice(0, state.vehicles.length - MAX_VEHCL)
      }

      // update positions
      state.vehicles = state.vehicles.filter(v => {
        v.z += v.speed * dt
        return v.z < 1.08
      })

      // ── render ──
      ctx.clearRect(0, 0, W, H)
      drawSky(ctx, W, H, ts)
      drawStars(ctx, state.stars)
      drawHorizonGlow(ctx, W, H)
      drawSideTerrain(ctx, W, H)
      drawRoad(ctx, W, H)
      drawLanes(ctx, W, H, ts)

      // back-to-front
      const sorted = [...state.vehicles].sort((a, b) => a.z - b.z)
      for (const v of sorted) drawVehicle(ctx, v, W, H)

      onStats?.({
        total:       state.total,
        perSec:      state.recentTs.length,
        activeCount: state.vehicles.length,
      })

      rafId = requestAnimationFrame(frame)
    }

    rafId = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(rafId)
      ro.disconnect()
    }
  }, [packetQueue, onStats])

  return <canvas ref={canvasRef} />
}
