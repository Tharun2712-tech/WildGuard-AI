/**
 * Toast — Notification system
 *
 * Provides a React context + hook for triggering in-app notifications.
 * Toasts animate in/out via motion/react AnimatePresence.
 * Supports four types: success | error | warning | info.
 * Respects prefers-reduced-motion.
 *
 * Usage
 * ─────
 * 1. Wrap your app with <ToastProvider> (already done in App.jsx).
 * 2. Call the hook anywhere inside:
 *      const toast = useToast();
 *      toast.success('Detection saved');
 *      toast.error('Upload failed — file too large');
 *      toast.warning('GPS signal weak');
 *      toast.info('Model updated');
 *      toast.notify('Custom message', { type:'success', duration:6000 });
 *      toast.dismiss(id); // from the return value of toast.notify()
 *
 * ToastProvider props
 * ───────────────────
 * position    'bottom-right' | 'bottom-left' | 'top-right' | 'top-left'
 *             (default 'bottom-right')
 * duration    default auto-dismiss ms (default 4500)
 * max         max simultaneous toasts shown (default 5)
 */

import {
  createContext, useCallback, useContext,
  useEffect, useRef, useState,
} from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

/* ── Context ──────────────────────────────────────────────────── */
const ToastContext = createContext(null);

const ICONS = {
  success: CheckCircle2,
  error:   AlertCircle,
  warning: AlertTriangle,
  info:    Info,
};

/* ── Provider ─────────────────────────────────────────────────── */
export function ToastProvider({
  children,
  position = 'bottom-right',
  duration = 4500,
  max      = 5,
}) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((message, options = {}) => {
    const id = nextId.current++;
    setToasts((prev) => {
      const updated = [
        ...prev,
        {
          id,
          message,
          type:     options.type     ?? 'info',
          duration: options.duration ?? duration,
        },
      ];
      // Trim to max — drop oldest if over limit
      return updated.length > max ? updated.slice(updated.length - max) : updated;
    });
    return id;
  }, [duration, max]);

  const ctx = {
    notify,
    dismiss,
    success: (msg, opts) => notify(msg, { ...opts, type: 'success' }),
    error:   (msg, opts) => notify(msg, { ...opts, type: 'error'   }),
    warning: (msg, opts) => notify(msg, { ...opts, type: 'warning' }),
    info:    (msg, opts) => notify(msg, { ...opts, type: 'info'    }),
  };

  return (
    <ToastContext.Provider value={ctx}>
      {children}
      <ToastRegion
        toasts={toasts}
        position={position}
        onDismiss={dismiss}
      />
    </ToastContext.Provider>
  );
}

/* ── Hook ─────────────────────────────────────────────────────── */
export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return ctx;
}

/* ── Region (portal layer) ────────────────────────────────────── */
function ToastRegion({ toasts, position, onDismiss }) {
  const reduceMotion = useReducedMotion();
  return (
    <div
      className={`wg-toast-region wg-toast-region--${position}`}
      aria-live="polite"
      aria-atomic="false"
    >
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) => (
          <ToastItem
            key={toast.id}
            toast={toast}
            reduceMotion={reduceMotion}
            onDismiss={onDismiss}
            isRight={position.includes('right')}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}

/* ── Individual Toast ─────────────────────────────────────────── */
function ToastItem({ toast, reduceMotion, onDismiss, isRight }) {
  // Auto-dismiss
  useEffect(() => {
    if (!toast.duration) return undefined;
    const timer = window.setTimeout(() => onDismiss(toast.id), toast.duration);
    return () => window.clearTimeout(timer);
  // Only re-run when the id or duration changes — not on every render
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toast.id, toast.duration]);

  const Icon      = ICONS[toast.type] ?? Info;
  const slideDir  = isRight ? 36 : -36;

  return (
    <motion.div
      layout
      role={toast.type === 'error' ? 'alert' : 'status'}
      className={`wg-toast wg-toast--${toast.type}`}
      initial={
        reduceMotion
          ? { opacity: 0 }
          : { opacity: 0, x: slideDir, scale: 0.95 }
      }
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={
        reduceMotion
          ? { opacity: 0 }
          : { opacity: 0, x: slideDir, scale: 0.95 }
      }
      transition={
        reduceMotion
          ? { duration: 0.12 }
          : { duration: 0.26, ease: [0.22, 1, 0.36, 1] }
      }
    >
      {/* Left type-colour stripe */}
      <span className="wg-toast__stripe" aria-hidden="true" />

      <Icon className="wg-toast__icon" size={17} aria-hidden="true" />
      <span className="wg-toast__message">{toast.message}</span>

      <button
        type="button"
        className="wg-toast__close"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
      >
        <X size={14} aria-hidden="true" />
      </button>
    </motion.div>
  );
}
