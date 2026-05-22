import { useEffect } from 'react';
import { useWorkflowStore } from '../store/workflowStore';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface Toast {
  id: string;
  type: ToastType;
  message: string;
  duration?: number;
}

const icons: Record<ToastType, string> = {
  success: '✓',
  error:   '✕',
  info:    'ℹ',
  warning: '⚠',
};

const colors: Record<ToastType, { bg: string; border: string; icon: string; bar: string }> = {
  success: { bg: 'rgba(16, 36, 28, 0.92)', border: 'rgba(52, 211, 153, 0.3)', icon: '#34d399', bar: '#34d399' },
  error:   { bg: 'rgba(36, 16, 16, 0.92)', border: 'rgba(248, 113, 113, 0.3)', icon: '#f87171', bar: '#f87171' },
  info:    { bg: 'rgba(15, 20, 50, 0.92)', border: 'rgba(99, 102, 241, 0.35)', icon: '#818cf8', bar: '#818cf8' },
  warning: { bg: 'rgba(36, 30, 10, 0.92)', border: 'rgba(251, 191, 36, 0.3)', icon: '#fbbf24', bar: '#fbbf24' },
};

function ToastItem({ toast }: { toast: Toast }) {
  const removeToast = useWorkflowStore((s) => s.removeToast);
  const duration = toast.duration ?? 4000;
  const c = colors[toast.type];

  useEffect(() => {
    const t = setTimeout(() => removeToast(toast.id), duration);
    return () => clearTimeout(t);
  }, [toast.id, duration, removeToast]);

  return (
    <div
      style={{
        background: c.bg,
        border: `1px solid ${c.border}`,
        backdropFilter: 'blur(18px)',
        WebkitBackdropFilter: 'blur(18px)',
        borderRadius: '12px',
        minWidth: '300px',
        maxWidth: '400px',
        overflow: 'hidden',
        boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
        animation: 'toastIn 0.35s cubic-bezier(0.34,1.56,0.64,1) both',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '14px 16px' }}>
        {/* Icon */}
        <div style={{
          width: 30, height: 30,
          borderRadius: '50%',
          background: `${c.icon}22`,
          border: `1px solid ${c.icon}44`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: c.icon, fontWeight: 700, fontSize: '0.85rem', flexShrink: 0,
        }}>
          {icons[toast.type]}
        </div>
        {/* Message */}
        <p style={{ flex: 1, fontSize: '0.875rem', color: '#e8eaf6', lineHeight: 1.4 }}>
          {toast.message}
        </p>
        {/* Close */}
        <button
          onClick={() => removeToast(toast.id)}
          style={{
            background: 'none', border: 'none', color: '#5c5f8a',
            cursor: 'pointer', fontSize: '1rem', lineHeight: 1, padding: '2px',
            transition: 'color 0.15s',
          }}
          onMouseEnter={e => (e.currentTarget.style.color = '#e8eaf6')}
          onMouseLeave={e => (e.currentTarget.style.color = '#5c5f8a')}
          aria-label="Dismiss notification"
        >
          ×
        </button>
      </div>
      {/* Progress bar */}
      <div
        style={{
          height: '3px',
          background: c.bar,
          transformOrigin: 'left',
          animation: `progressBar ${duration}ms linear forwards`,
        }}
      />
    </div>
  );
}

export default function ToastContainer() {
  const toasts = useWorkflowStore((s) => s.toasts);

  return (
    <div
      id="toast-container"
      aria-live="polite"
      aria-label="Notifications"
      style={{
        position: 'fixed',
        bottom: '24px',
        right: '24px',
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        pointerEvents: 'none',
      }}
    >
      {toasts.map((t) => (
        <div key={t.id} style={{ pointerEvents: 'all' }}>
          <ToastItem toast={t} />
        </div>
      ))}
    </div>
  );
}
