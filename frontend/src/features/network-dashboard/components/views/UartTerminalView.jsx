import { Info, RefreshCw } from 'lucide-react';
import { HowItWorks } from '../DashboardPrimitives.jsx';
import {
  actionBtn,
  controlBtn,
  inputStyle,
  MONO,
  selectStyle,
  TYPE,
} from '../../lib/dashboardTheme.js';
import { groupUartOutput } from '../../lib/dashboardUtils.js';

export default function UartTerminalView({
  theme,
  infoOpen,
  onToggleInfo,
  terminal,
  actions,
  endRef,
}) {
  const {
    connected,
    ports,
    port,
    baud,
    lineEnding,
    lines,
    input,
    connecting,
  } = terminal;
  const {
    onPortChange,
    onRefreshPorts,
    onBaudChange,
    onLineEndingChange,
    onToggleConnection,
    onClear,
    onInputChange,
    onSend,
  } = actions;

  return (
    <div className="nd-view" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div>
        <h1 style={{ margin: 0, color: theme.text, ...TYPE.h1 }}>UART terminal</h1>
        <p style={{ margin: '4px 0 0', color: theme.textSecondary, fontSize: 14 }}>Watch serial output from a board and send commands, like Tera Term</p>
      </div>

      <HowItWorks
        theme={theme}
        icon={Info}
        title="How UART works"
        description="UART is a direct serial connection to a board — like plugging in a cable and typing commands. It's the same idea as tools like Tera Term or PuTTY, and it's often the most reliable way to see what a board is doing internally."
        steps={[
          "Choose the port and baud rate that match your board's settings.",
          'Click "Connect."',
          'Watch messages scroll in as the board sends them, or type a command and press Enter to send one.',
          'Click "Disconnect" when you\'re done.',
        ]}
        open={infoOpen}
        onToggle={onToggleInfo}
      />

      <div style={{ background: theme.panel, border: `1px solid ${theme.border}`, borderRadius: 14, boxShadow: theme.shadow, overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 20px', background: theme.panelHeader, borderBottom: `1px solid ${theme.border}`, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className={connected ? 'nd-pulse' : ''} style={{ width: 8, height: 8, borderRadius: '50%', background: connected ? theme.green : theme.textMuted, flexShrink: 0 }} />
            <span style={{ fontSize: 13.5, fontWeight: 600 }}>{connected ? `Connected to ${port}` : 'Not connected'}</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 'auto', flexWrap: 'wrap' }}>
            <select disabled={connected} value={port} onChange={event => onPortChange(event.target.value)} style={selectStyle(theme)}>
              {ports.length === 0 ? (
                <option value="">No serial ports found</option>
              ) : ports.map(serialPort => (
                <option key={serialPort.device} value={serialPort.device}>{serialPort.device} — {serialPort.description}</option>
              ))}
            </select>
            <button onClick={() => onRefreshPorts()} disabled={connected || connecting} title="Refresh serial ports" style={controlBtn(theme)}>
              <RefreshCw size={14} />
            </button>
            <select disabled={connected} value={baud} onChange={event => onBaudChange(event.target.value)} style={selectStyle(theme)}>
              <option>9600</option>
              <option>19200</option>
              <option>38400</option>
              <option>57600</option>
              <option>115200</option>
              <option>230400</option>
              <option>460800</option>
              <option>921600</option>
            </select>
            <select value={lineEnding} onChange={event => onLineEndingChange(event.target.value)} style={selectStyle(theme)} title="Line ending added when sending">
              <option value="none">No line ending</option>
              <option value="cr">CR</option>
              <option value="lf">LF</option>
              <option value="crlf">CR+LF</option>
            </select>
            <button onClick={onToggleConnection} disabled={connecting || (!connected && !port)} style={{ ...actionBtn(theme, !connected), padding: '7px 14px' }}>
              {connecting ? 'Working...' : connected ? 'Disconnect' : 'Connect'}
            </button>
            <button onClick={onClear} style={controlBtn(theme)}>Clear</button>
          </div>
        </div>

        <div style={{ background: '#0F1117', color: '#E5E7EB', fontFamily: MONO, fontSize: 13, lineHeight: 1.7, padding: 20, height: 320, overflow: 'auto', whiteSpace: 'pre', tabSize: 8 }}>
          {groupUartOutput(lines).map(entry => (
            <span key={entry.id} style={{ display: entry.direction === 'system' || entry.direction === 'error' ? 'block' : 'inline', color: entry.direction === 'out' ? '#818CF8' : entry.direction === 'error' ? '#F87171' : entry.direction === 'system' ? '#64748B' : '#4ADE80' }}>
              {entry.direction === 'out' ? '> ' : entry.direction === 'error' ? '[error] ' : ''}{entry.data}
            </span>
          ))}
          <div ref={endRef} />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 14, borderTop: `1px solid ${theme.border}` }}>
          <span style={{ color: theme.textMuted, fontFamily: MONO, fontSize: 13.5 }}>{'>'}</span>
          <input
            value={input}
            onChange={event => onInputChange(event.target.value)}
            onKeyDown={event => {
              if (event.key === 'Enter') {
                event.preventDefault();
                onSend();
              }
            }}
            disabled={!connected}
            placeholder={connected ? 'Type a command and press Enter...' : 'Connect to a port to send commands'}
            style={{ ...inputStyle(theme), border: 'none', padding: '4px 0', fontFamily: MONO }}
          />
          <button onClick={onSend} disabled={!connected || (!input && lineEnding === 'none')} style={{ ...actionBtn(theme, true) }}>Send</button>
        </div>
      </div>
    </div>
  );
}
