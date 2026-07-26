export const FONT = "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";
export const MONO = 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';

export const TYPE = {
  h1: { fontSize: 26, fontWeight: 800, letterSpacing: '-0.03em' },
  h2: { fontSize: 16, fontWeight: 700, letterSpacing: '-0.01em' },
  label: { fontSize: 12, fontWeight: 600, letterSpacing: '0.01em' },
  eyebrow: { fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' },
};

export const layoutTransition = {
  transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
};

export const badgeCount = {
  marginLeft: 'auto',
  fontSize: 10.5,
  fontWeight: 700,
  background: 'rgba(255,255,255,0.14)',
  padding: '2px 7px',
  borderRadius: 999,
  color: '#FFFFFF',
};

export function createTheme(isDark) {
  return {
    bg: isDark ? '#0A0A0F' : '#F7F8FB',
    panel: isDark ? '#17171F' : '#FFFFFF',
    panelHeader: isDark ? '#1D1D27' : '#F8FAFC',
    border: isDark ? '#28282F' : '#E5E7F0',
    text: isDark ? '#F4F4F6' : '#12131A',
    textSecondary: isDark ? '#A3A3AE' : '#4B4D5C',
    textMuted: isDark ? '#75757F' : '#9395A3',
    surfaceHover: isDark ? '#28282F' : '#F1F2F8',
    sidebarBg: isDark ? '#0D0D14' : '#141A34',
    sidebarActive: isDark ? '#818CF8' : '#6366F1',
    blue: isDark ? '#818CF8' : '#4F46E5',
    blueBg: isDark ? 'rgba(129,140,248,0.14)' : '#EEEDFC',
    green: isDark ? '#4ADE80' : '#16A34A',
    greenBg: isDark ? 'rgba(74,222,128,0.12)' : '#EAF7EE',
    red: isDark ? '#F87171' : '#DC2626',
    redBg: isDark ? 'rgba(248,113,113,0.12)' : '#FBEAEA',
    amber: isDark ? '#FBBF24' : '#D97706',
    amberBg: isDark ? 'rgba(251,191,36,0.12)' : '#FEF3C7',
    shadow: isDark
      ? '0 4px 20px rgba(0,0,0,0.4)'
      : '0 1px 3px rgba(15,23,42,0.03), 0 4px 14px rgba(15,23,42,0.05)',
  };
}

export const sidebarBtn = (active, collapsed) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: collapsed ? 'center' : 'flex-start',
  gap: 12,
  width: '100%',
  border: 'none',
  background: active ? 'rgba(255,255,255,0.08)' : 'transparent',
  padding: '10px 12px',
  borderRadius: 8,
  color: active ? '#FFFFFF' : 'rgba(255,255,255,0.65)',
  fontFamily: FONT,
  fontSize: 13.5,
  fontWeight: active ? 600 : 400,
  cursor: 'pointer',
  textAlign: 'left',
  transition: 'all 0.15s ease',
});

export const labelStyle = (theme) => ({
  display: 'block',
  color: theme.textSecondary,
  marginBottom: 6,
  ...TYPE.label,
});

export const inputStyle = (theme) => ({
  width: '100%',
  boxSizing: 'border-box',
  background: theme.panel,
  border: `1px solid ${theme.border}`,
  borderRadius: 8,
  padding: '9px 12px',
  fontSize: 13.5,
  color: theme.text,
  outline: 'none',
  fontFamily: FONT,
  transition: 'border-color 0.15s ease',
});

export const selectStyle = (theme) => ({
  background: theme.panel,
  border: `1px solid ${theme.border}`,
  borderRadius: 8,
  padding: '7px 10px',
  fontSize: 12.5,
  color: theme.text,
  outline: 'none',
  fontFamily: FONT,
  cursor: 'pointer',
});

export const submitBtn = (theme) => ({
  width: '100%',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
  background: theme.blue,
  border: 'none',
  color: '#FFFFFF',
  padding: '10px 14px',
  borderRadius: 8,
  fontSize: 13.5,
  fontWeight: 600,
  cursor: 'pointer',
  fontFamily: FONT,
  transition: 'opacity 0.15s ease',
});

export const actionBtn = (theme, primary = false) => ({
  background: primary ? theme.blue : 'transparent',
  color: primary ? '#FFFFFF' : theme.textSecondary,
  border: primary ? 'none' : `1px solid ${theme.border}`,
  padding: '6px 12px',
  borderRadius: 8,
  fontSize: 12.5,
  fontWeight: 600,
  cursor: 'pointer',
  fontFamily: FONT,
  transition: 'all 0.15s ease',
  display: 'inline-flex',
  alignItems: 'center',
  gap: 5,
});

export const controlBtn = (theme) => ({
  background: theme.panel,
  border: `1px solid ${theme.border}`,
  color: theme.textSecondary,
  padding: '6px 12px',
  borderRadius: 8,
  fontSize: 12.5,
  fontWeight: 600,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  fontFamily: FONT,
});

export const kvRow = (theme) => ({
  display: 'flex',
  justifyContent: 'space-between',
  fontSize: 13,
  borderBottom: `1px solid ${theme.border}`,
  paddingBottom: 8,
  paddingTop: 2,
});
