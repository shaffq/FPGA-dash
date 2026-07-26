import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Circle } from 'lucide-react';
import { FONT, MONO } from '../lib/dashboardTheme.js';

function AnimatedNumber({ value, suffix = '' }) {
  const [display, setDisplay] = useState(value);
  const previousValueRef = useRef(value);

  useEffect(() => {
    const start = previousValueRef.current;
    if (start === value) return undefined;

    const startTime = performance.now();
    const duration = 450;
    let animationFrame;
    function step(now) {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(start + (value - start) * eased));
      if (progress < 1) animationFrame = requestAnimationFrame(step);
      else previousValueRef.current = value;
    }

    animationFrame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animationFrame);
  }, [value]);

  return <>{display}{suffix}</>;
}

export function HowItWorks({ theme, icon: Icon, title, description, steps, open, onToggle }) {
  return (
    <div style={{
      background: theme.blueBg,
      border: `1px solid ${theme.blue}30`,
      borderRadius: 14,
      padding: open ? '16px 20px 18px' : '14px 20px',
      transition: 'padding 0.2s ease',
    }}>
      <button onClick={onToggle} style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        width: '100%',
        background: 'none',
        border: 'none',
        cursor: 'pointer',
        padding: 0,
        fontFamily: FONT,
        textAlign: 'left',
      }}>
        <div style={{
          width: 26,
          height: 26,
          borderRadius: 7,
          background: theme.panel,
          color: theme.blue,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}>
          <Icon size={14} />
        </div>
        <span style={{ fontSize: 13.5, fontWeight: 700, color: theme.text, flex: 1 }}>{title}</span>
        {open ? <ChevronUp size={16} color={theme.textMuted} /> : <ChevronDown size={16} color={theme.textMuted} />}
      </button>
      {open && (
        <div style={{ marginTop: 14, paddingLeft: 36 }}>
          <p style={{ margin: '0 0 12px', fontSize: 13, color: theme.textSecondary, lineHeight: 1.55 }}>{description}</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {steps.map((step, index) => (
              <div key={step} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <span style={{
                  width: 19,
                  height: 19,
                  borderRadius: '50%',
                  background: theme.panel,
                  color: theme.blue,
                  fontSize: 11,
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  marginTop: 1,
                }}>{index + 1}</span>
                <span style={{ fontSize: 13, color: theme.textSecondary, lineHeight: 1.5 }}>{step}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function Badge({ theme, status }) {
  const isOnline = status === 'online';
  const background = isOnline ? theme.greenBg : theme.redBg;
  const color = isOnline ? theme.green : theme.red;
  const label = isOnline ? 'online' : 'offline';

  return (
    <span style={{
      fontSize: 11,
      fontWeight: 700,
      padding: '3px 9px',
      borderRadius: 999,
      background,
      color,
      display: 'inline-flex',
      alignItems: 'center',
      gap: 5,
      textTransform: 'uppercase',
      letterSpacing: '0.02em',
    }}>
      <Circle size={6} fill="currentColor" stroke="none" /> {label}
    </span>
  );
}

export function MetricCard({ theme, icon, title, value, suffix = '', color }) {
  return (
    <div style={{
      background: theme.panel,
      border: `1px solid ${theme.border}`,
      borderRadius: 12,
      padding: 16,
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      boxShadow: theme.shadow,
      transition: 'all 0.25s ease',
    }}>
      <div style={{
        width: 34,
        height: 34,
        borderRadius: 8,
        background: theme.surfaceHover,
        color: color || theme.textSecondary,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}>
        {icon}
      </div>
      <div>
        <div style={{
          fontSize: 11,
          color: theme.textMuted,
          fontWeight: 500,
          textTransform: 'uppercase',
          letterSpacing: '0.02em',
        }}>{title}</div>
        <div style={{ fontSize: 16, fontWeight: 700, color: theme.text, marginTop: 2, fontFamily: MONO }}>
          <AnimatedNumber value={value} suffix={suffix} />
        </div>
      </div>
    </div>
  );
}
