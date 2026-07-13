export default function InterfaceSelector({ interfaces, selected, onSelect, connected, onConnect, onDisconnect }) {
  return (
    <div className="interface-bar">
      <span className="iface-label">INTERFACE</span>

      <select
        className="iface-select"
        value={selected}
        onChange={e => onSelect(e.target.value)}
        disabled={connected}
      >
        <option value="">-- select interface --</option>
        {interfaces.map(i => (
          <option key={i.name} value={i.name}>
            {i.name}{i.addr ? `  (${i.addr})` : ''}{i.simulated ? '  [sim]' : ''}
          </option>
        ))}
      </select>

      <div className={`status-dot ${connected ? 'on' : 'off'}`} />

      {connected ? (
        <button className="btn btn-disconnect" onClick={onDisconnect}>STOP</button>
      ) : (
        <button
          className="btn btn-connect"
          onClick={onConnect}
          disabled={!selected}
        >
          CAPTURE
        </button>
      )}
    </div>
  )
}
