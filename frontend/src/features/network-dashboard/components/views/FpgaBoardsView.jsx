import {
  ChevronDown,
  ChevronUp,
  Cpu,
  Database,
  Info,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { Badge, HowItWorks } from '../DashboardPrimitives.jsx';
import {
  actionBtn,
  FONT,
  inputStyle,
  labelStyle,
  layoutTransition,
  MONO,
  selectStyle,
  submitBtn,
  TYPE,
} from '../../lib/dashboardTheme.js';

export default function FpgaBoardsView({
  theme,
  isDark,
  infoOpen,
  onToggleInfo,
  boards,
  boardFlashId,
  boardConnectingId,
  onEdit,
  onToggleConnection,
  onMonitor,
  onDelete,
  catalog,
  registration,
}) {
  const {
    open: catalogOpen,
    vendors: catalogVendors,
    vendor: catalogVendor,
    boards: catalogBoards,
    boardFile: catalogBoardFile,
    loading: catalogLoading,
    error: catalogError,
    onToggle: onToggleCatalog,
    onSelectVendor,
    onSelectBoard,
    onUseBoard,
  } = catalog;
  const { form, onChange: onFormChange, onSubmit: onAddBoard } = registration;

  return (
    <div className="nd-view" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div>
        <h1 style={{ margin: 0, color: theme.text, ...TYPE.h1 }}>FPGA boards</h1>
        <p style={{ margin: '4px 0 0', color: theme.textSecondary, fontSize: 14 }}>Add and keep track of the boards on your network</p>
      </div>

      <HowItWorks
        theme={theme}
        icon={Info}
        title="How this page works"
        description="This is your home base for boards. Every board you add here shows up across the rest of the app — pick it when you monitor UDP or TCP traffic, ping it, or open a UART session with it."
        steps={[
          '(Optional) Click "Look up a real board" to pull in specs from an open-source board catalog.',
          "Fill in the board's name, IP address, and port, then click \"Add board.\"",
          'Click "Connect" to verify the board is reachable, or "Disconnect" when you are done.',
          'Click "Monitor" to watch its traffic, or use "Edit" and the trash icon to update or remove it.',
        ]}
        open={infoOpen}
        onToggle={onToggleInfo}
      />

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 24 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {boards.length === 0 && (
            <div style={{ background: theme.panel, border: `1px dashed ${theme.border}`, borderRadius: 14, padding: 40, textAlign: 'center', color: theme.textMuted, fontSize: 13.5 }}>
              No boards yet — add one to get started.
            </div>
          )}
          {boards.map((board, index) => {
            const isOnline = board.status === 'online';
            return (
              <div key={board.id} className={`nd-row ${board.id === boardFlashId ? 'nd-row-flash' : ''}`} style={{
                display: 'flex', alignItems: 'flex-start', gap: 16, borderRadius: 14, padding: 20,
                background: theme.panel, border: `1px solid ${isOnline ? theme.blue + '40' : theme.border}`,
                boxShadow: theme.shadow, ...layoutTransition,
              }}>
                <div style={{ width: 44, height: 44, borderRadius: 10, background: isOnline ? theme.blueBg : theme.surfaceHover, color: isOnline ? theme.blue : theme.textMuted, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Cpu size={22} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 16, fontWeight: 700 }}>{board.name}</span>
                    <Badge theme={theme} status={board.status} />
                  </div>
                  <div style={{ fontSize: 13, color: theme.textMuted, fontFamily: MONO, marginTop: 3 }}>{board.ip}:{board.port}</div>
                  <div style={{ fontSize: 12.5, color: board.desc ? theme.textSecondary : theme.textMuted, marginTop: 6, fontStyle: board.desc ? 'normal' : 'italic' }}>
                    {board.desc || 'No description'}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                  <button onClick={() => onEdit(index)} style={{ ...actionBtn(theme) }}><Pencil size={13} /> Edit</button>
                  <button onClick={() => onToggleConnection(index)} disabled={boardConnectingId !== null} style={{ ...actionBtn(theme), opacity: boardConnectingId && boardConnectingId !== board.id ? 0.55 : 1 }}>
                    {boardConnectingId === board.id ? 'Checking...' : isOnline ? 'Disconnect' : 'Connect'}
                  </button>
                  <button
                    onClick={() => onMonitor(index)}
                    disabled={!isOnline}
                    title={isOnline ? 'Open UDP monitor' : 'Connect to this board first'}
                    style={{ ...actionBtn(theme, true), opacity: isOnline ? 1 : 0.5, cursor: isOnline ? 'pointer' : 'not-allowed' }}
                  >Monitor</button>
                  <button onClick={() => onDelete(index)} aria-label={`Delete ${board.name}`} style={{ background: 'none', border: 'none', color: theme.red, cursor: 'pointer', padding: 6, borderRadius: 8, display: 'flex' }}>
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ background: theme.panel, borderRadius: 14, border: `1px solid ${theme.border}`, padding: 24, boxShadow: theme.shadow, height: 'fit-content', ...layoutTransition }}>
          <h3 style={{ margin: '0 0 6px', color: theme.text, ...TYPE.h2 }}>Add a board</h3>
          <p style={{ margin: '0 0 16px', fontSize: 13, color: theme.textSecondary }}>Register its network address, then connect when the board is ready</p>

          <button onClick={onToggleCatalog} style={{
            display: 'flex', alignItems: 'center', gap: 8, width: '100%', background: theme.blueBg,
            border: 'none', borderRadius: 8, padding: '9px 12px', cursor: 'pointer', fontFamily: FONT,
            color: theme.blue, fontSize: 12.5, fontWeight: 600, marginBottom: catalogOpen ? 12 : 20,
          }}>
            <Database size={14} />
            Look up a real board
            {catalogOpen ? <ChevronUp size={15} style={{ marginLeft: 'auto' }} /> : <ChevronDown size={15} style={{ marginLeft: 'auto' }} />}
          </button>

          {catalogOpen && (
            <div style={{ marginBottom: 20, padding: 14, background: isDark ? '#1D1D27' : '#F8FAFC', border: `1px solid ${theme.border}`, borderRadius: 10 }}>
              <p style={{ margin: '0 0 12px', fontSize: 11.5, color: theme.textMuted, lineHeight: 1.5 }}>
                Pulls specs from the community-maintained FPGA Board Repository. Fills in the name and description below — IP address and port are still yours to set.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div>
                  <label style={labelStyle(theme)}>Vendor</label>
                  <select style={{ ...selectStyle(theme), width: '100%' }} value={catalogVendor} onChange={event => onSelectVendor(event.target.value)} disabled={catalogLoading}>
                    <option value="">{catalogVendors.length ? 'Choose a vendor...' : 'Loading vendors...'}</option>
                    {catalogVendors.map(vendor => <option key={vendor} value={vendor}>{vendor}</option>)}
                  </select>
                </div>
                <div>
                  <label style={labelStyle(theme)}>Board</label>
                  <select style={{ ...selectStyle(theme), width: '100%' }} value={catalogBoardFile} onChange={event => onSelectBoard(event.target.value)} disabled={!catalogVendor || catalogLoading}>
                    <option value="">{catalogVendor ? 'Choose a board...' : 'Pick a vendor first'}</option>
                    {catalogBoards.map(boardFile => <option key={boardFile} value={boardFile}>{boardFile.replace(/\.md$/, '')}</option>)}
                  </select>
                </div>
                {catalogError && <p style={{ margin: 0, fontSize: 12, color: theme.red }}>{catalogError}</p>}
                <button onClick={onUseBoard} disabled={!catalogBoardFile || catalogLoading} style={{ ...actionBtn(theme, true), justifyContent: 'center' }}>
                  {catalogLoading ? 'Loading...' : 'Use this board'}
                </button>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={labelStyle(theme)}>Board name</label>
              <input style={inputStyle(theme)} placeholder="e.g. Board-01" value={form.name} onChange={event => onFormChange({ ...form, name: event.target.value })} />
            </div>
            <div>
              <label style={labelStyle(theme)}>IP address</label>
              <input style={inputStyle(theme)} placeholder="10.0.1.50" value={form.ip} onChange={event => onFormChange({ ...form, ip: event.target.value })} />
            </div>
            <div>
              <label style={labelStyle(theme)}>UDP/TCP port</label>
              <input style={inputStyle(theme)} value={form.port} onChange={event => onFormChange({ ...form, port: event.target.value })} />
            </div>
            <div>
              <label style={labelStyle(theme)}>Description <span style={{ fontWeight: 400, color: theme.textMuted }}>(optional)</span></label>
              <input style={inputStyle(theme)} placeholder="e.g. Sensor array board" value={form.desc} onChange={event => onFormChange({ ...form, desc: event.target.value })} />
            </div>
            <button onClick={onAddBoard} style={{ ...submitBtn(theme), marginTop: 8 }}>
              <Plus size={16} /> Add board
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
