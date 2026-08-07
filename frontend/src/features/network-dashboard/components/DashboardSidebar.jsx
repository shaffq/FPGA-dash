import {
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Radio,
  Server,
  Terminal,
} from 'lucide-react';
import {
  badgeCount,
  layoutTransition,
  sidebarBtn,
  TYPE,
} from '../lib/dashboardTheme.js';
import logikHausLogo from '../../../../logikhaus-logo.png';

const NETWORK_TOOLS = [
  { id: 'icmp', label: 'Ping', icon: Radio },
  { id: 'uart', label: 'UART', icon: Terminal },
];

export default function DashboardSidebar({
  theme,
  isCollapsed,
  view,
  boards,
  monitoredIndex,
  onlineCount,
  pendingDhcpCount,
  onToggleCollapsed,
  onSelectView,
  onMonitorBoard,
  onMonitorTcpBoard,
}) {
  return (
    <div style={{
      width: isCollapsed ? 76 : 240,
      background: theme.sidebarBg,
      color: '#FFFFFF',
      display: 'flex',
      flexDirection: 'column',
      padding: '24px 14px',
      flexShrink: 0,
      position: 'relative',
      boxShadow: '4px 0 24px rgba(0,0,0,0.15)',
      zIndex: 50,
      ...layoutTransition,
    }}>
      <button
        onClick={onToggleCollapsed}
        aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        style={{
          position: 'absolute', right: -12, top: 28, width: 24, height: 24, borderRadius: '50%',
          background: theme.panel, border: `1px solid ${theme.border}`, color: theme.text,
          display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
          boxShadow: theme.shadow, zIndex: 60,
        }}
      >
        {isCollapsed ? <ChevronRight size={13} /> : <ChevronLeft size={13} />}
      </button>

      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '0 8px 28px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        <div style={{ width: 30, height: 30, background: '#FFFFFF', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <img src={logikHausLogo} alt="Logik Haus" style={{ width: 18, height: 18, objectFit: 'contain' }} />
        </div>
        {!isCollapsed && <span style={{ fontWeight: 800, fontSize: 16, letterSpacing: '-0.02em', color: '#FFFFFF' }}>Dashboard</span>}
      </div>

      <div style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 4 }}>
        {!isCollapsed && <div style={{ ...TYPE.eyebrow, color: 'rgba(255,255,255,0.4)', padding: '6px 10px' }}>Devices</div>}

        <button onClick={() => onSelectView('fpga')} className={`nd-nav-btn ${view === 'fpga' ? 'active' : ''}`} style={{ ...sidebarBtn(view === 'fpga', isCollapsed) }}>
          <Cpu size={18} style={{ flexShrink: 0 }} />
          {!isCollapsed && <span>FPGA boards</span>}
        </button>

        <button onClick={() => onSelectView('dhcp')} className={`nd-nav-btn ${view === 'dhcp' ? 'active' : ''}`} style={{ ...sidebarBtn(view === 'dhcp', isCollapsed) }}>
          <Server size={18} style={{ flexShrink: 0 }} />
          {!isCollapsed && <span>Find devices</span>}
          {!isCollapsed && pendingDhcpCount > 0 && <span style={{ ...badgeCount, background: theme.amber, color: '#000' }}>{pendingDhcpCount}</span>}
        </button>

        {!isCollapsed && <div style={{ ...TYPE.eyebrow, color: 'rgba(255,255,255,0.4)', padding: '14px 10px 6px' }}>Network tools</div>}

        <button onClick={() => onSelectView('udp')} className={`nd-nav-btn ${view === 'udp' ? 'active' : ''}`} style={{ ...sidebarBtn(view === 'udp', isCollapsed) }}>
          <ArrowLeftRight size={18} style={{ flexShrink: 0 }} />
          {!isCollapsed && <span>UDP</span>}
          {!isCollapsed && <span style={badgeCount}>{onlineCount}</span>}
        </button>

        {!isCollapsed && view === 'udp' && boards.length > 0 && (
          <div style={{ marginLeft: 16, paddingLeft: 12, borderLeft: '1px solid rgba(255,255,255,0.1)', display: 'flex', flexDirection: 'column', gap: 2 }}>
            {boards.map((board, index) => board.status === 'online' && (
              <button key={board.id} onClick={() => onMonitorBoard(index)} style={{
                background: 'none', border: 'none', textAlign: 'left', padding: '6px 8px', borderRadius: 6,
                color: monitoredIndex === index ? '#FFFFFF' : 'rgba(255,255,255,0.5)', fontSize: 12.5, fontWeight: monitoredIndex === index ? 600 : 400,
                cursor: 'pointer', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              }}>{board.name}</button>
            ))}
          </div>
        )}

        <button onClick={() => onSelectView('tcp')} className={`nd-nav-btn ${view === 'tcp' ? 'active' : ''}`} style={{ ...sidebarBtn(view === 'tcp', isCollapsed) }}>
          <ArrowLeftRight size={18} style={{ flexShrink: 0 }} />
          {!isCollapsed && <span>TCP</span>}
          {!isCollapsed && <span style={badgeCount}>{onlineCount}</span>}
        </button>

        {!isCollapsed && view === 'tcp' && boards.length > 0 && (
          <div style={{ marginLeft: 16, paddingLeft: 12, borderLeft: '1px solid rgba(255,255,255,0.1)', display: 'flex', flexDirection: 'column', gap: 2 }}>
            {boards.map((board, index) => board.status === 'online' && (
              <button key={board.id} onClick={() => onMonitorTcpBoard(index)} style={{
                background: 'none', border: 'none', textAlign: 'left', padding: '6px 8px', borderRadius: 6,
                color: monitoredIndex === index ? '#FFFFFF' : 'rgba(255,255,255,0.5)', fontSize: 12.5, fontWeight: monitoredIndex === index ? 600 : 400,
                cursor: 'pointer', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              }}>{board.name}</button>
            ))}
          </div>
        )}

        {NETWORK_TOOLS.map(item => {
          return (
            <button key={item.id} onClick={() => onSelectView(item.id)} className={`nd-nav-btn ${view === item.id ? 'active' : ''}`} style={{ ...sidebarBtn(view === item.id, isCollapsed) }}>
              <item.icon size={18} style={{ flexShrink: 0 }} />
              {!isCollapsed && <span>{item.label}</span>}
            </button>
          );
        })}
      </div>

      {!isCollapsed && (
        <div style={{ marginTop: 'auto', background: 'rgba(0,0,0,0.18)', padding: 12, borderRadius: 10, display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className={onlineCount > 0 ? 'nd-pulse' : ''} style={{ width: 8, height: 8, borderRadius: '50%', background: onlineCount > 0 ? theme.green : theme.textMuted, flexShrink: 0 }} />
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)' }}>
            <div style={{ fontWeight: 600 }}>{onlineCount} of {boards.length} boards online</div>
          </div>
        </div>
      )}
    </div>
  );
}
