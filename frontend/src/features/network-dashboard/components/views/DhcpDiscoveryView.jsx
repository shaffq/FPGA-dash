import { CheckCircle, Info, Pause, Play, RefreshCw, Square } from 'lucide-react';
import { HowItWorks } from '../DashboardPrimitives.jsx';
import {
  actionBtn,
  MONO,
  submitBtn,
  TYPE,
} from '../../lib/dashboardTheme.js';
import { isValidIpv4 } from '../../lib/dashboardUtils.js';

export default function DhcpDiscoveryView({
  theme,
  infoOpen,
  onToggleInfo,
  discovery,
  onStart,
  onPause,
  onResume,
  onStop,
  onApproveLease,
}) {
  const {
    discovering,
    listenerState,
    leases,
    error,
    subnet,
    interfaceName,
  } = discovery;
  const listening = listenerState === 'active';
  const paused = listenerState === 'paused';
  const statusColor = listening ? theme.green : paused ? theme.amber : theme.textMuted;
  const statusBackground = listening ? theme.greenBg : paused ? theme.amberBg : theme.panelHeader;
  const statusLabel = listenerState.charAt(0).toUpperCase() + listenerState.slice(1);

  return (
    <div className="nd-view" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, color: theme.text, ...TYPE.h1 }}>Find devices</h1>
          <p style={{ margin: '4px 0 0', color: theme.textSecondary, fontSize: 14 }}>See new devices that join your network</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          {listenerState === 'stopped' && (
            <button onClick={() => onStart(false)} disabled={discovering} style={{ ...submitBtn(theme), width: 'auto', padding: '10px 16px' }}>
              {discovering ? <RefreshCw size={14} style={{ animation: 'spin 1s linear infinite' }} /> : <Play size={14} />}
              {discovering ? 'Starting...' : 'Start'}
            </button>
          )}
          {listening && (
            <>
              <button onClick={onPause} disabled={discovering} style={{ ...actionBtn(theme), padding: '9px 14px' }}><Pause size={14} /> Pause</button>
              <button onClick={() => onStart(true)} disabled={discovering} style={{ ...actionBtn(theme), padding: '9px 14px' }}>
                <RefreshCw size={14} style={{ animation: discovering ? 'spin 1s linear infinite' : 'none' }} /> Restart
              </button>
              <button onClick={onStop} disabled={discovering} style={{ ...actionBtn(theme), padding: '9px 14px', color: theme.red }}><Square size={13} /> Stop</button>
            </>
          )}
          {paused && (
            <>
              <button onClick={onResume} disabled={discovering} style={{ ...submitBtn(theme), width: 'auto', padding: '10px 16px' }}><Play size={14} /> Resume</button>
              <button onClick={onStop} disabled={discovering} style={{ ...actionBtn(theme), padding: '9px 14px', color: theme.red }}><Square size={13} /> Stop</button>
            </>
          )}
        </div>
      </div>

      <HowItWorks
        theme={theme}
        icon={Info}
        title="How this works"
        description="DHCP is how devices automatically get an address when they join a network. This page listens for those requests, so it's an easy way to spot a new board before you know its IP address."
        steps={[
          'Start the DHCP listener and confirm its status is active.',
          'Restart the board so it broadcasts a DHCP discover or request.',
          'Review any devices listed as "pending" — these are new but not yet set up for monitoring.',
          'Click "Add board", confirm its name and UDP/TCP port, then add it.',
        ]}
        open={infoOpen}
        onToggle={onToggleInfo}
      />

      {error && <div style={{ background: theme.redBg, color: theme.red, padding: '10px 12px', borderRadius: 10, fontSize: 13 }}>{error}</div>}

      <div style={{ background: statusBackground, color: statusColor, padding: '12px 14px', borderRadius: 10, fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <span className={listening ? 'nd-pulse' : ''} style={{ width: 8, height: 8, borderRadius: '50%', background: statusColor }} />
          <strong>Listening status: {statusLabel}</strong>
          <span style={{ color: theme.textSecondary }}>({subnet || 'Detecting local subnet...'})</span>
        </span>
        {interfaceName && <span><strong>Adapter:</strong> {interfaceName}</span>}
      </div>

      <div style={{ background: theme.panel, border: `1px solid ${theme.border}`, borderRadius: 14, boxShadow: theme.shadow, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead style={{ background: theme.panelHeader }}>
            <tr>
              {['Device name', 'IP address', 'MAC address', 'Type', 'Manufacturer', ''].map(heading => (
                <th key={heading} style={{ textAlign: 'left', padding: '12px 16px', fontSize: 11, fontWeight: 600, color: theme.textMuted, textTransform: 'uppercase' }}>{heading}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {leases.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '40px 0', color: theme.textMuted }}>
                  {listening ? 'Listening for DHCP traffic — restart the board now.' : paused ? 'Discovery is paused. Resume listening when ready.' : 'Start the DHCP listener, then restart the board.'}
                </td>
              </tr>
            ) : leases.map((lease, index) => {
              const hasUsableIp = isValidIpv4(lease.ip);
              return (
                <tr key={lease.id} className="nd-table-row" style={{ borderBottom: `1px solid ${theme.border}`, background: lease.status === 'pending' ? theme.amberBg : 'none' }}>
                  <td style={{ padding: '14px 16px', fontWeight: 700 }}>{lease.hostname}</td>
                  <td style={{ padding: '14px 16px', fontFamily: MONO }}>{lease.ip}</td>
                  <td style={{ padding: '14px 16px', fontFamily: MONO, color: theme.textSecondary }}>{lease.mac}</td>
                  <td style={{ padding: '14px 16px', color: theme.textSecondary }}>{lease.type}</td>
                  <td style={{ padding: '14px 16px', color: theme.textSecondary }}>{lease.vendor}</td>
                  <td style={{ padding: '14px 16px' }}>
                    {lease.status === 'pending' ? (
                      <button disabled={!hasUsableIp} onClick={() => onApproveLease(lease, index)} style={{ ...actionBtn(theme, true), padding: '4px 10px', fontSize: 11.5, opacity: hasUsableIp ? 1 : 0.5 }}>
                        {hasUsableIp ? 'Add board' : 'Waiting for IP'}
                      </button>
                    ) : (
                      <span style={{ color: theme.green, fontWeight: 600, fontSize: 12, display: 'flex', alignItems: 'center', gap: 4 }}>
                        <CheckCircle size={13} /> Added
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
