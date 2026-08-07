import {
  ArrowDown,
  ArrowUp,
  Cpu,
  HardDrive,
  Info,
  MonitorSmartphone,
  Package,
  Pause,
  Play,
  Send,
} from 'lucide-react';
import { Badge, HowItWorks, MetricCard } from '../DashboardPrimitives.jsx';
import {
  controlBtn,
  inputStyle,
  kvRow,
  labelStyle,
  layoutTransition,
  MONO,
  submitBtn,
  TYPE,
} from '../../lib/dashboardTheme.js';

export default function UdpMonitorView({
  theme,
  isDark,
  protocol = 'UDP',
  infoOpen,
  onToggleInfo,
  board,
  monitor,
  actions,
}) {
  const isTcp = protocol === 'TCP';
  const itemNamePlural = isTcp ? 'segments' : 'packets';
  const {
    packets,
    paused,
    destinationPort,
    payload,
    filter,
    packetFlashId,
    selectedPacketId,
    sessionId,
    localInfo,
    boardMac,
    sending,
  } = monitor;
  const {
    onClear,
    onTogglePause,
    onFilterChange,
    onSelectPacket,
    onDestinationPortChange,
    onPayloadChange,
    onSend,
  } = actions;

  const sentCount = packets.filter(packet => packet.dir === 'out').length;
  const receivedCount = packets.filter(packet => packet.dir === 'in').length;
  const totalBytes = packets.reduce((sum, packet) => sum + packet.size, 0);
  const averageBytes = packets.length ? Math.round(totalBytes / packets.length) : 0;
  const normalizedFilter = filter.toLowerCase();
  const filteredPackets = packets
    .filter(packet => !filter || [packet.src, packet.dst, packet.payload, packet.dir]
      .some(value => String(value ?? '').toLowerCase().includes(normalizedFilter)))
    .sort((left, right) => left.sequence - right.sequence);
  const selectedPacket = packets.find(packet => packet.id === selectedPacketId) || null;

  return (
    <div className="nd-view" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div>
        <h1 style={{ margin: 0, color: theme.text, ...TYPE.h1 }}>{protocol} monitor</h1>
        <p style={{ margin: '4px 0 0', color: theme.textSecondary, fontSize: 14 }}>See live traffic and send test data to this board</p>
      </div>

      <HowItWorks
        theme={theme}
        icon={Info}
        title={`How ${protocol} works`}
        description={isTcp
          ? 'TCP opens a reliable connection to the board before exchanging data. It delivers bytes in order and detects a closed connection, making it useful for commands and longer conversations.'
          : "UDP sends short messages to a board without checking they arrived — it's fast, but there's no guarantee of delivery. That makes it a good way to send quick test signals and see what comes back."}
        steps={isTcp ? [
          'Confirm that the board is listening on the configured TCP port.',
          'Open this tab to connect, then type a message and click "Send data."',
          'Watch sent and received stream segments appear in the table.',
        ] : [
          'Confirm the board IP address and destination port on the right.',
          'Type a short message and click "Send packet."',
          'Watch it appear in the table on the left, along with anything the board sends back.',
        ]}
        open={infoOpen}
        onToggle={onToggleInfo}
      />

      <div style={{ background: theme.panel, border: `1px solid ${theme.border}`, borderRadius: 14, boxShadow: theme.shadow, overflow: 'hidden', ...layoutTransition }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 24px', background: theme.panelHeader, borderBottom: `1px solid ${theme.border}`, ...layoutTransition }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 42, height: 42, borderRadius: 10, background: theme.blueBg, color: theme.blue, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <MonitorSmartphone size={20} />
            </div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 10 }}>
                {board.name}
                <Badge theme={theme} status={board.status} />
              </div>
              <div style={{ fontSize: 12, color: theme.textSecondary, marginTop: 2 }}>{board.desc || 'Watching this board live'}</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button onClick={onClear} style={controlBtn(theme)}>Clear</button>
            <button onClick={onTogglePause} style={{ ...controlBtn(theme), color: paused ? theme.green : theme.red, borderColor: paused ? theme.green + '40' : theme.red + '40' }}>
              {paused ? <Play size={14} /> : <Pause size={14} />} {paused ? 'Resume' : 'Pause'}
            </button>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, padding: 24 }}>
          <div style={{ background: isDark ? '#1D1D27' : '#F8FAFC', border: `1px solid ${theme.border}`, padding: 16, borderRadius: 12 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: theme.blue, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Cpu size={14} /> Board
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={kvRow(theme)}><span style={{ color: theme.textSecondary }}>IP address</span><span style={{ fontFamily: MONO, fontWeight: 600 }}>{board.ip}</span></div>
              <div style={kvRow(theme)}><span style={{ color: theme.textSecondary }}>Port</span><span style={{ fontFamily: MONO, fontWeight: 600 }}>{board.port}</span></div>
              <div style={{ ...kvRow(theme), border: 'none' }}><span style={{ color: theme.textSecondary }}>MAC address</span><span style={{ fontFamily: MONO, color: theme.textMuted }}>{boardMac}</span></div>
            </div>
          </div>
          <div style={{ background: isDark ? '#1D1D27' : '#F8FAFC', border: `1px solid ${theme.border}`, padding: 16, borderRadius: 12 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: theme.green, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
              <MonitorSmartphone size={14} /> Your computer
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={kvRow(theme)}><span style={{ color: theme.textSecondary }}>Computer name</span><span style={{ fontFamily: MONO, color: theme.textMuted }}>{localInfo.hostname}</span></div>
              <div style={kvRow(theme)}><span style={{ color: theme.textSecondary }}>Network adapter</span><span style={{ fontFamily: MONO, color: theme.textMuted }}>{localInfo.adapter}</span></div>
              <div style={kvRow(theme)}><span style={{ color: theme.textSecondary }}>IPv4 address</span><span style={{ fontFamily: MONO, color: theme.textMuted }}>{localInfo.ip}</span></div>
              <div style={kvRow(theme)}><span style={{ color: theme.textSecondary }}>MAC address</span><span style={{ fontFamily: MONO, color: theme.textMuted }}>{localInfo.mac}</span></div>
              <div style={{ ...kvRow(theme), border: 'none' }}><span style={{ color: theme.textSecondary }}>{protocol} port</span><span style={{ fontFamily: MONO, color: theme.textMuted }}>{localInfo.port}</span></div>
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
        <MetricCard theme={theme} icon={<Package size={16} />} title={`Total ${itemNamePlural}`} value={packets.length} />
        <MetricCard theme={theme} icon={<ArrowDown size={16} />} title="Received" value={receivedCount} color={theme.green} />
        <MetricCard theme={theme} icon={<ArrowUp size={16} />} title="Sent" value={sentCount} color={theme.blue} />
        <MetricCard theme={theme} icon={<HardDrive size={16} />} title="Total data" value={totalBytes} suffix=" bytes" />
        <MetricCard theme={theme} icon={<HardDrive size={16} />} title="Avg. packet size" value={averageBytes} suffix=" bytes" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.7fr 1fr', gap: 24, alignItems: 'start' }}>
        <div style={{ background: theme.panel, border: `1px solid ${theme.border}`, borderRadius: 14, padding: 20, boxShadow: theme.shadow }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <input placeholder={`Search ${itemNamePlural}...`} value={filter} onChange={event => onFilterChange(event.target.value)} style={inputStyle(theme)} />
            <span style={{ fontSize: 13, color: theme.textSecondary, whiteSpace: 'nowrap', fontWeight: 500 }}>{filteredPackets.length} {itemNamePlural}</span>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: `2px solid ${theme.border}` }}>
                  {['# ↑', 'Time', 'Direction', 'From', 'To', 'Type', 'Size'].map(heading => (
                    <th key={heading} style={{ textAlign: 'left', padding: '10px 8px', fontSize: 11, fontWeight: 600, color: theme.textMuted, textTransform: 'uppercase' }}>{heading}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredPackets.length === 0 ? (
                  <tr><td colSpan={7} style={{ textAlign: 'center', padding: '40px 0', color: theme.textMuted }}>No {itemNamePlural} yet — send data below to see it here.</td></tr>
                ) : filteredPackets.map(packet => (
                  <tr
                    key={packet.id}
                    className={`nd-table-row ${packet.id === packetFlashId ? 'nd-row-flash' : ''}`}
                    onClick={() => onSelectPacket(packet.id)}
                    onKeyDown={event => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        onSelectPacket(packet.id);
                      }
                    }}
                    tabIndex={0}
                    aria-selected={packet.id === selectedPacketId}
                    style={{ borderBottom: `1px solid ${theme.border}`, background: packet.id === selectedPacketId ? theme.blueBg : 'transparent', cursor: 'pointer' }}
                  >
                    <td style={{ padding: '12px 8px', color: theme.textMuted }}>{packet.sequence}</td>
                    <td style={{ padding: '12px 8px', fontFamily: MONO, fontSize: 12 }}>{packet.t}</td>
                    <td style={{ padding: '12px 8px' }}>
                      <span style={{ fontSize: 10, fontWeight: 700, padding: '3px 8px', borderRadius: 999, background: packet.dir === 'out' ? theme.blueBg : theme.greenBg, color: packet.dir === 'out' ? theme.blue : theme.green }}>
                        {packet.dir === 'out' ? 'Sent' : 'Received'}
                      </span>
                    </td>
                    <td style={{ padding: '12px 8px', fontFamily: MONO, fontSize: 12 }}>{packet.src}</td>
                    <td style={{ padding: '12px 8px', fontFamily: MONO, fontSize: 12 }}>{packet.dst}</td>
                    <td style={{ padding: '12px 8px' }}><span style={{ fontSize: 11, fontWeight: 600, background: theme.surfaceHover, padding: '2px 8px', borderRadius: 999 }}>{protocol}</span></td>
                    <td style={{ padding: '12px 8px', fontFamily: MONO, fontSize: 12 }}>{packet.size}B</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ marginTop: 20, paddingTop: 18, borderTop: `1px solid ${theme.border}` }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 14 }}>
              <div>
                <h3 style={{ margin: 0, color: theme.text, ...TYPE.h2 }}>{isTcp ? 'Segment data' : 'Packet payload'}</h3>
                <p style={{ margin: '3px 0 0', color: theme.textMuted, fontSize: 12 }}>Select a row to inspect its complete contents</p>
              </div>
              {selectedPacket && (
                <span style={{ color: theme.textMuted, fontFamily: MONO, fontSize: 12 }}>#{selectedPacket.sequence}</span>
              )}
            </div>

            {selectedPacket ? (
              <div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 10, marginBottom: 12 }}>
                  {[
                    ['Direction', selectedPacket.dir === 'out' ? 'Sent' : 'Received'],
                    ['Time', selectedPacket.t],
                    ['Size', `${selectedPacket.size} bytes`],
                    ['From', selectedPacket.src],
                    ['To', selectedPacket.dst],
                  ].map(([label, value]) => (
                    <div key={label} style={{ background: theme.panelHeader, border: `1px solid ${theme.border}`, borderRadius: 8, padding: '9px 10px', minWidth: 0 }}>
                      <div style={{ color: theme.textMuted, fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>{label}</div>
                      <div style={{ color: theme.textSecondary, fontFamily: MONO, fontSize: 11.5, overflowWrap: 'anywhere' }}>{value}</div>
                    </div>
                  ))}
                </div>
                <pre style={{ margin: 0, minHeight: 80, maxHeight: 240, overflow: 'auto', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', background: '#0F1117', color: '#E5E7EB', borderRadius: 9, padding: 14, fontFamily: MONO, fontSize: 12.5, lineHeight: 1.6 }}>{selectedPacket.payload || '(empty payload)'}</pre>
              </div>
            ) : (
              <div style={{ minHeight: 90, display: 'flex', alignItems: 'center', justifyContent: 'center', border: `1px dashed ${theme.border}`, borderRadius: 9, color: theme.textMuted, fontSize: 12.5 }}>
                No packet selected
              </div>
            )}
          </div>
        </div>

        <div style={{ background: theme.panel, border: `1px solid ${theme.border}`, borderRadius: 14, padding: 24, boxShadow: theme.shadow }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <Send size={16} color={theme.blue} />
            <h3 style={{ margin: 0, color: theme.text, ...TYPE.h2 }}>Send test data</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <label style={labelStyle(theme)}>Destination IP</label>
              <input
                style={{ ...inputStyle(theme), background: theme.panelHeader, color: theme.textMuted, cursor: 'not-allowed' }}
                value={board.ip}
                readOnly
                aria-readonly="true"
                title="Destination IP is fixed to the selected board"
              />
            </div>
            <div>
              <label style={labelStyle(theme)}>Destination port</label>
              <input
                style={isTcp ? { ...inputStyle(theme), background: theme.panelHeader, color: theme.textMuted, cursor: 'not-allowed' } : inputStyle(theme)}
                value={destinationPort}
                onChange={event => onDestinationPortChange(event.target.value)}
                readOnly={isTcp}
                aria-readonly={isTcp}
                title={isTcp ? 'The TCP port is fixed for the current connection' : undefined}
              />
            </div>
            <div>
              <label style={labelStyle(theme)}>Message</label>
              <textarea rows={3} style={{ ...inputStyle(theme), fontFamily: MONO }} value={payload} onChange={event => onPayloadChange(event.target.value)} />
            </div>
            <button onClick={onSend} disabled={paused || sending || !sessionId} style={submitBtn(theme)}>
              <Send size={14} /> {sending ? 'Sending...' : isTcp ? 'Send data' : 'Send packet'}
            </button>
            {paused && <p style={{ margin: 0, fontSize: 12, color: theme.textMuted, textAlign: 'center' }}>Resume monitoring to send {itemNamePlural}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
