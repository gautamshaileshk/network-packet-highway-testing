import { useState, useEffect, useRef, useCallback } from 'react'
import Highway3D, { PROTOCOLS } from './components/Highway3D'
import InterfaceSelector from './components/InterfaceSelector'
import StatsPanel from './components/StatsPanel'

const BACKEND = 'http://localhost:8000'

export default function App() {
  const [interfaces,  setInterfaces]  = useState([])
  const [selected,    setSelected]    = useState('')
  const [connected,   setConnected]   = useState(false)
  const [stats,       setStats]       = useState({
    total: 0, perSec: 0, activeCount: 0, byProtocol: {}, topSrc: [],
  })

  const packetQueue   = useRef([])
  const wsRef         = useRef(null)
  const countsRef     = useRef({ byProtocol: {}, bySrc: {} })
  const totalRef      = useRef(0)

  // Fetch interface list
  useEffect(() => {
    fetch(`${BACKEND}/interfaces`)
      .then(r => r.json())
      .then(d => {
        setInterfaces(d.interfaces || [])
        if (d.interfaces?.length) setSelected(d.interfaces[0].name)
      })
      .catch(() => {
        // Backend not running yet — show placeholder
        setInterfaces([{ name: 'en0', addr: '(start backend)', simulated: true }])
        setSelected('en0')
      })
  }, [])

  const handleConnect = useCallback(() => {
    if (wsRef.current) return
    const url = `ws://localhost:8000/ws?interface=${encodeURIComponent(selected)}`
    console.log('[ws] connecting to', url)
    const ws  = new WebSocket(url)

    ws.onopen = () => { console.log('[ws] open'); setConnected(true) }

    ws.onmessage = (e) => {
      const pkt = JSON.parse(e.data)
      packetQueue.current.push(pkt)
      totalRef.current++

      const c = countsRef.current
      c.byProtocol[pkt.protocol] = (c.byProtocol[pkt.protocol] || 0) + 1
      c.bySrc[pkt.src]           = (c.bySrc[pkt.src]           || 0) + 1
    }

    ws.onclose = (e) => { console.log('[ws] closed', e.code, e.reason); setConnected(false); wsRef.current = null }
    ws.onerror = (e) => { console.error('[ws] error', e); setConnected(false); wsRef.current = null }

    wsRef.current = ws
  }, [selected])

  const handleDisconnect = useCallback(() => {
    wsRef.current?.close()
    wsRef.current = null
    setConnected(false)
  }, [])

  // Stats updater from Highway3D animation loop
  const handleStats = useCallback(({ total, perSec, activeCount }) => {
    const c = countsRef.current
    const topSrc = Object.entries(c.bySrc)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)

    setStats({
      total,
      perSec,
      activeCount,
      byProtocol: { ...c.byProtocol },
      topSrc,
    })
  }, [])

  return (
    <>
      {/* ── Header ── */}
      <header className="header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span className="header-title">PACKET HIGHWAY</span>
          <span className="header-badge">LIVE</span>
        </div>

        <div className="header-counters">
          <span>TOTAL <span className="counter-value">{stats.total.toLocaleString()}</span></span>
          <span>RATE  <span className="counter-value" style={{ color: 'var(--green)' }}>{stats.perSec}/s</span></span>
          <span>ON ROAD <span className="counter-value" style={{ color: 'var(--blue)' }}>{stats.activeCount}</span></span>
        </div>
      </header>

      {/* ── Main layout ── */}
      <div className="main-layout">
        <div className="canvas-col">
          <InterfaceSelector
            interfaces={interfaces}
            selected={selected}
            onSelect={setSelected}
            connected={connected}
            onConnect={handleConnect}
            onDisconnect={handleDisconnect}
          />

          <div className="highway-wrap">
            <Highway3D packetQueue={packetQueue} onStats={handleStats} />
          </div>

          {/* Lane legend */}
          <div className="lane-legend">
            {Object.entries(PROTOCOLS).map(([name, cfg]) => (
              <div className="legend-item" key={name}>
                <div className="legend-dot" style={{ background: cfg.color, boxShadow: `0 0 6px ${cfg.color}` }} />
                <span style={{ color: cfg.color }}>{name}</span>
              </div>
            ))}
          </div>
        </div>

        <StatsPanel stats={stats} />
      </div>
    </>
  )
}
