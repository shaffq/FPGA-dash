import { Info, RefreshCw } from 'lucide-react';
import { HowItWorks } from '../DashboardPrimitives.jsx';
import {
  inputStyle,
  labelStyle,
  MONO,
  selectStyle,
  submitBtn,
  TYPE,
} from '../../lib/dashboardTheme.js';

export default function PingDiagnosticsView({
  theme,
  infoOpen,
  onToggleInfo,
  boards,
  diagnostic,
  actions,
}) {
  const { boardChoice, target, results, running } = diagnostic;
  const { onSelectBoard, onTargetChange, onRun } = actions;

  return (
    <div className="nd-view" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div>
        <h1 style={{ margin: 0, color: theme.text, ...TYPE.h1 }}>Ping &amp; network checks</h1>
        <p style={{ margin: '4px 0 0', color: theme.textSecondary, fontSize: 14 }}>Check if a board is online and see any connection issues</p>
      </div>

      <HowItWorks
        theme={theme}
        icon={Info}
        title="How these checks work"
        description="Ping sends a small signal to a board and times how long the reply takes — a simple way to tell if it's online."
        steps={[
          'Pick one of your added boards, or choose "Custom IP address" to type one in.',
          'Click "Run test" and watch the results appear on the right.',
        ]}
        open={infoOpen}
        onToggle={onToggleInfo}
      />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 24 }}>
        <div style={{ background: theme.panel, border: `1px solid ${theme.border}`, padding: 24, borderRadius: 14, boxShadow: theme.shadow, height: 'fit-content' }}>
          <h3 style={{ margin: '0 0 16px', color: theme.text, ...TYPE.h2, fontSize: 15 }}>Settings</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={labelStyle(theme)}>Ping from a board</label>
              <select
                style={{ ...selectStyle(theme), width: '100%' }}
                value={boardChoice}
                onChange={event => onSelectBoard(event.target.value)}
                disabled={running}
              >
                <option value="custom">Custom IP address</option>
                {boards.map(board => (
                  <option key={board.id} value={board.id}>{board.name} ({board.ip})</option>
                ))}
              </select>
            </div>
            <div>
              <label style={labelStyle(theme)}>Board IP address</label>
              <input
                style={inputStyle(theme)}
                value={target}
                onChange={event => onTargetChange(event.target.value)}
                disabled={running}
              />
            </div>
            <button onClick={onRun} disabled={running} style={submitBtn(theme)}>
              <RefreshCw size={14} style={{ animation: running ? 'spin 1s linear infinite' : 'none' }} />
              {running ? 'Running...' : 'Run test'}
            </button>
          </div>
        </div>

        <div style={{ background: theme.panel, border: `1px solid ${theme.border}`, padding: 20, borderRadius: 14, boxShadow: theme.shadow }}>
          <h3 style={{ margin: '0 0 12px', color: theme.text, ...TYPE.h2, fontSize: 15 }}>Results</h3>
          <div style={{ background: '#0F1117', color: '#4ADE80', fontFamily: MONO, padding: 20, borderRadius: 10, minHeight: 180, fontSize: 13, lineHeight: 1.6 }}>
            {results.length === 0 ? (
              <span style={{ color: '#64748B' }}>Run a test to see results here.</span>
            ) : results.map((result, index) => <div key={index}>{result}</div>)}
          </div>
        </div>
      </div>
    </div>
  );
}
