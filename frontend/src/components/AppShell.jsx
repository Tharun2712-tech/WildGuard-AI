/**
 * AppShell — Authenticated application layout
 *
 * Phase 2 — WildGuard App Shell
 *
 * Layout on desktop (≥ 1024px):
 *   ┌──────────────────────────────────────────────┐
 *   │  TopSegmentBar  (full width, fixed top)       │
 *   ├──────────┬───────────────────────────────────┤
 *   │ NavDock  │  <page content>                    │
 *   │ (left,   │                                    │
 *   │  fixed)  │                                    │
 *   └──────────┴───────────────────────────────────┘
 *
 * Layout on mobile (< 1024px):
 *   ┌──────────────────────────────────────────────┐
 *   │  TopSegmentBar  (compact, brand + title)      │
 *   ├──────────────────────────────────────────────┤
 *   │  <page content>                               │
 *   ├──────────────────────────────────────────────┤
 *   │  BottomNav  (fixed bottom)                    │
 *   └──────────────────────────────────────────────┘
 *
 * Public routes (login / register / intro) render without any chrome.
 */

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useLocation } from 'react-router-dom';
import { api } from '../services/api';
import NavDock      from './NavDock';
import BottomNav    from './BottomNav';
import TopSegmentBar from './TopSegmentBar';

/** Routes that render without the shell chrome */
const PUBLIC_PATHS = new Set(['/login', '/register', '/intro']);

export default function AppShell({ children }) {
  const location = useLocation();
  const showChrome = !PUBLIC_PATHS.has(location.pathname);
  const reduceMotion = useReducedMotion();

  const [healthStatus, setHealthStatus] = useState('checking');
  const [alertCount,   setAlertCount]   = useState(0);

  /* Poll backend health so TopSegmentBar and NavDock share one source */
  useEffect(() => {
    if (!showChrome) return;
    const check = async () => {
      try {
        const h = await api.getHealth();
        setHealthStatus(h.status);
      } catch {
        setHealthStatus('offline');
      }
    };
    check();
    const iv = setInterval(check, 15000);
    return () => clearInterval(iv);
  }, [showChrome]);

  /* Fetch active alert count for notification badges */
  useEffect(() => {
    if (!showChrome) return;
    const fetchAlerts = async () => {
      try {
        const token = localStorage.getItem('wg_token');
        if (!token) return;
        const res = await fetch('/api/alerts', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          const active = Array.isArray(data)
            ? data.filter(a => a.status === 'active' || a.acknowledged === false).length
            : 0;
          setAlertCount(active);
        }
      } catch {
        /* ignore — alert count is non-critical */
      }
    };
    fetchAlerts();
    const iv = setInterval(fetchAlerts, 30000);
    return () => clearInterval(iv);
  }, [showChrome, location.pathname]);

  if (!showChrome) {
    return <>{children}</>;
  }

  return (
    <div className="wg-shell">
      {/* Fixed top segment bar — full width */}
      <TopSegmentBar alertCount={alertCount} healthStatus={healthStatus} />

      {/* Body: dock + content */}
      <div className="wg-shell__body">
        {/* Left nav dock — desktop only (hidden via CSS on mobile) */}
        <NavDock alertCount={alertCount} />

        {/* Main scrollable content area */}
        <main className="wg-shell__main inner-bg" id="main-content">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={location.pathname}
              className="wg-route-transition"
              initial={reduceMotion ? false : { opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, x: -12 }}
              transition={reduceMotion
                ? { duration: 0 }
                : { duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Mobile bottom nav — hidden via CSS on desktop */}
      <BottomNav alertCount={alertCount} />
    </div>
  );
}
