import { AlertTriangle, CheckCircle, Trash2, X } from 'lucide-react';
import {
  actionBtn,
  FONT,
  inputStyle,
  labelStyle,
  submitBtn,
  TYPE,
} from '../lib/dashboardTheme.js';

export function EditBoardDialog({ theme, form, onChange, onCancel, onSave }) {
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(10,10,15,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }} onClick={onCancel}>
      <div style={{ background: theme.panel, borderRadius: 16, padding: 24, width: 380, boxShadow: '0 24px 60px rgba(0,0,0,0.3)' }} onClick={event => event.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
          <h3 style={{ margin: 0, color: theme.text, ...TYPE.h2 }}>Edit board</h3>
          <button onClick={onCancel} aria-label="Close" style={{ background: 'none', border: 'none', color: theme.textMuted, cursor: 'pointer', padding: 4 }}><X size={18} /></button>
        </div>
        <p style={{ margin: '0 0 18px', fontSize: 13, color: theme.textSecondary }}>Update this board's details</p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label style={labelStyle(theme)}>Board name</label>
            <input style={inputStyle(theme)} value={form.name} onChange={event => onChange({ ...form, name: event.target.value })} />
          </div>
          <div>
            <label style={labelStyle(theme)}>IP address</label>
            <input style={inputStyle(theme)} value={form.ip} onChange={event => onChange({ ...form, ip: event.target.value })} />
          </div>
          <div>
            <label style={labelStyle(theme)}>UDP/TCP port</label>
            <input style={inputStyle(theme)} value={form.port} onChange={event => onChange({ ...form, port: event.target.value })} />
          </div>
          <div>
            <label style={labelStyle(theme)}>Description <span style={{ fontWeight: 400, color: theme.textMuted }}>(optional)</span></label>
            <input style={inputStyle(theme)} placeholder="e.g. Sensor array board" value={form.desc} onChange={event => onChange({ ...form, desc: event.target.value })} />
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
          <button onClick={onCancel} style={{ ...actionBtn(theme), flex: 1, justifyContent: 'center', display: 'flex' }}>Cancel</button>
          <button onClick={onSave} style={{ ...submitBtn(theme), flex: 1 }}>Save changes</button>
        </div>
      </div>
    </div>
  );
}

export function AddDiscoveredBoardDialog({ theme, form, onChange, onCancel, onAdd }) {
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(10,10,15,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }} onClick={onCancel}>
      <div role="dialog" aria-modal="true" aria-labelledby="add-discovered-board-title" style={{ background: theme.panel, borderRadius: 16, padding: 24, width: 380, boxShadow: '0 24px 60px rgba(0,0,0,0.3)' }} onClick={event => event.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
          <h3 id="add-discovered-board-title" style={{ margin: 0, color: theme.text, ...TYPE.h2 }}>Add discovered board</h3>
          <button onClick={onCancel} aria-label="Close" style={{ background: 'none', border: 'none', color: theme.textMuted, cursor: 'pointer', padding: 4 }}><X size={18} /></button>
        </div>
        <p style={{ margin: '0 0 18px', fontSize: 13, color: theme.textSecondary }}>Confirm the board name and UDP/TCP port before adding it.</p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label style={labelStyle(theme)}>Board name</label>
            <input autoFocus style={inputStyle(theme)} value={form.name} onChange={event => onChange({ ...form, name: event.target.value })} />
          </div>
          <div>
            <label style={labelStyle(theme)}>IP address</label>
            <input readOnly aria-readonly="true" style={{ ...inputStyle(theme), background: theme.panelHeader, color: theme.textSecondary }} value={form.ip} />
          </div>
          <div>
            <label style={labelStyle(theme)}>UDP/TCP port</label>
            <input inputMode="numeric" style={inputStyle(theme)} value={form.port} onChange={event => onChange({ ...form, port: event.target.value })} />
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
          <button onClick={onCancel} style={{ ...actionBtn(theme), flex: 1, justifyContent: 'center', display: 'flex' }}>Cancel</button>
          <button onClick={onAdd} style={{ ...submitBtn(theme), flex: 1 }}>Add board</button>
        </div>
      </div>
    </div>
  );
}

export function DeleteBoardDialog({ theme, boardName, onCancel, onConfirm }) {
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(10,10,15,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }} onClick={onCancel}>
      <div style={{ background: theme.panel, borderRadius: 16, padding: 24, width: 360, boxShadow: '0 24px 60px rgba(0,0,0,0.3)', textAlign: 'center' }} onClick={event => event.stopPropagation()}>
        <div style={{ width: 46, height: 46, borderRadius: '50%', background: theme.redBg, color: theme.red, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
          <AlertTriangle size={22} />
        </div>
        <h3 style={{ margin: '0 0 6px', color: theme.text, ...TYPE.h2 }}>Delete "{boardName}"?</h3>
        <p style={{ margin: '0 0 20px', fontSize: 13, color: theme.textSecondary }}>This can't be undone. The board will be removed from your list and stop being monitored.</p>
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={onCancel} style={{ ...actionBtn(theme), flex: 1, justifyContent: 'center', display: 'flex' }}>Cancel</button>
          <button onClick={onConfirm} style={{ ...submitBtn(theme), flex: 1, background: theme.red }}>
            <Trash2 size={14} /> Delete board
          </button>
        </div>
      </div>
    </div>
  );
}

export function ToastStack({ toasts }) {
  return (
    <div style={{ position: 'fixed', bottom: 20, right: 20, display: 'flex', flexDirection: 'column', gap: 8, zIndex: 200 }}>
      {toasts.map(toast => (
        <div key={toast.id} className="nd-toast" style={{
          display: 'flex', alignItems: 'center', gap: 8, background: '#18181B', color: '#F4F4F6',
          padding: '10px 16px', borderRadius: 10, fontSize: 13, fontWeight: 500, fontFamily: FONT,
          boxShadow: '0 10px 30px rgba(0,0,0,0.3)', maxWidth: 320,
        }}>
          {toast.type === 'error' ? <AlertTriangle size={15} color="#F87171" /> : <CheckCircle size={15} color="#4ADE80" />}
          {toast.message}
        </div>
      ))}
    </div>
  );
}
