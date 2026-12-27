/**
 * WildGuard AI — Alerts (Phase 6 redesign)
 * Route: /alerts (protected)
 *
 * Threat monitoring queue:
 *   · All / Unacknowledged / Acknowledged segmented filter
 *   · severity badges, species, parsed alert message (preserved parser),
 *     confidence, timestamps, escalation badges
 *   · slide-in detail drawer with Acknowledge action
 *   · acknowledge flow preserved (POST /api/alerts/{id}/ack,
 *     state updated with the returned record)
 *
 * Tokens: --wg-* · Motion: Land, Count, Stagger, StaggerItem
 */

import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Bell, Camera, Check, CheckCircle2, ChevronRight, Clock,
  Filter, MapPin, RefreshCw, ShieldAlert, Target, TrendingUp, X, Zap,
} from 'lucide-react';
import { api, resolveImageUrl } from '../services/api';
import Land from '../components/motion/Land';
import Count from '../components/motion/Count';
import Stagger, { StaggerItem } from '../components/motion/Stagger';
import './Workspace.css';

/* ── severity metadata (preserved semantics) ─────────────────── */

const SEV = {
  HIGH:   { badge: 'wgx-badge--high',   label: 'CRITICAL', tone: 'high'   },
  MEDIUM: { badge: 'wgx-badge--medium', label: 'WARNING',   tone: 'medium' },
  LOW:    { badge: 'wgx-badge--low',    label: 'ADVISORY',  tone: 'low'    },
};
const sev = (s) => SEV[(s || '').toUpperCase()] ?? SEV.LOW;

const fmtDate = (ts) => { try { return new Date(ts).toLocaleString(); } catch { return '—'; } };
const fmtTime = (ts) => { try { return new Date(ts).toLocaleTimeString(); } catch { return '—'; } };

/* ── preserved pipe-separated message parser ─────────────────── */

function parseMessage(msg) {
  if (!msg) return null;
  const parts = msg.split(' | ').map(s => s.trim());
  if (parts.length < 4) return null;

  const extract = (prefix) => {
    const p = parts.find(s => s.startsWith(prefix));
    return p ? p.replace(prefix, '').trim() : null;
  };

  return {
    headline:   parts[0] || null,
    detection:  parts[1] || null,
    location:   extract('📍'),
    camera:     extract('📷'),
    confidence: extract('🎯 Confidence:'),
    time:       extract('🕐'),
    action:     extract('⚡'),
  };
}

/* ── alert body content (parsed message → structured pills) ──── */

function AlertBody({ alert }) {
  const parsed = parseMessage(alert.message);
  const accent = sev(alert.severity).tone === 'high'
    ? 'var(--wg-danger)'
    : sev(alert.severity).tone === 'medium' ? 'var(--wg-warn)' : 'var(--wg-safe)';

  if (!parsed) {
    return <p className="wgx-alert__detection">{alert.message}</p>;
  }

  return (
    <>
      {parsed.detection && (
        <div className="wgx-alert__detection">{parsed.detection}</div>
      )}
      <div className="wgx-pills">
        {parsed.location && (
          <span className="wgx-pill"><MapPin size={11} style={{ color: 'var(--wg-safe)' }} />{parsed.location}</span>
        )}
        {parsed.camera && (
          <span className="wgx-pill"><Camera size={11} style={{ color: 'var(--wg-safe)' }} />{parsed.camera}</span>
        )}
        {parsed.confidence && (
          <span className="wgx-pill"><Target size={11} style={{ color: accent }} />{parsed.confidence}</span>
        )}
        {parsed.time && (
          <span className="wgx-pill"><Clock size={11} />{parsed.time}</span>
        )}
      </div>
      {parsed.action && (
        <div className="wgx-alert__action" style={{ color: accent }}>
          <Zap size={12} /> {parsed.action}
        </div>
      )}
    </>
  );
}

/* ── page ────────────────────────────────────────────────────── */

const TABS = [
  { id: 'all',   label: 'ALL'   },
  { id: 'open',  label: 'OPEN'  },
  { id: 'acked', label: 'CLEARED' },
];

export default function Alerts() {
  const [alerts,     setAlerts]     = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error,      setError]      = useState('');
  const [tab,        setTab]        = useState('all');
  const [selected,   setSelected]   = useState(null);

  const reduceMotion = useReducedMotion();

  /* Fetch the full queue once; tabs filter client-side so the
     acknowledged tab is also representable. Same endpoint as before. */
  const loadAlerts = async ({ quiet = false } = {}) => {
    if (quiet) setRefreshing(true); else setLoading(true);
    setError('');
    try {
      const data = await api.getAlerts({});
      setAlerts(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error('Alerts load error:', e);
      setError('Alert queue could not be loaded.');
      setAlerts([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { loadAlerts(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /* Preserved acknowledge flow — endpoint, payload and state update intact */
  const ack = async (id) => {
    try {
      const updated = await api.acknowledgeAlert(id, 'Control Room Officer');
      setAlerts(prev => prev.map(x => x.id === id ? updated : x));
      setSelected(prev => (prev && prev.id === id ? updated : prev));
    } catch (e) {
      setError('Acknowledge failed: ' + (e?.response?.data?.detail || e?.message || 'Unknown error'));
    }
  };

  const unacknowledged = useMemo(() => alerts.filter(a => !a.is_acknowledged), [alerts]);

  const visible = useMemo(() => {
    if (tab === 'open')  return unacknowledged;
    if (tab === 'acked') return alerts.filter(a => a.is_acknowledged);
    return alerts;
  }, [alerts, unacknowledged, tab]);

  const kpis = [
    { label: 'Queue Total',     detail: 'Alerts currently in the queue', value: alerts.length,        icon: Bell,         tone: 'blue'  },
    { label: 'Unacknowledged',  detail: 'Awaiting acknowledgement', value: unacknowledged.length, icon: ShieldAlert, tone: 'red'   },
    { label: 'Critical (HIGH)', detail: 'High-severity alerts to prioritize', value: alerts.filter(a => (a.severity || '').toUpperCase() === 'HIGH').length, icon: TrendingUp, tone: 'amber' },
    { label: 'Cleared',         detail: 'Alerts already acknowledged', value: alerts.length - unacknowledged.length, icon: CheckCircle2, tone: 'green' },
  ];

  return (
    <div className="wgx-page wgx-page--alerts">

      {/* ── Header ── */}
      <Land index={0} className="wgx-header">
        <div>
          <div className="wgx-eyebrow"><span className="wgx-pulse" />Threat Monitoring</div>
          <h1 className="wgx-title">Intrusion Alerts</h1>
          <p className="wgx-subtitle">Per-animal, per-camera intrusion warnings with response instructions</p>
        </div>
        <div className="wgx-head-right">
          {unacknowledged.length > 0 && (
            <span className="wgx-chip wgx-chip--danger">
              <ShieldAlert size={12} /> {unacknowledged.length} UNACKNOWLEDGED
            </span>
          )}
          <button type="button" className="wgx-btn" onClick={() => loadAlerts({ quiet: true })} disabled={refreshing || loading}>
            <RefreshCw size={13} className={refreshing ? 'wgx-spin' : ''} /> Refresh
          </button>
        </div>
      </Land>

      {error && (
        <div className="wgx-error" role="alert">
          <ShieldAlert size={15} /> {error}
          <button type="button" onClick={() => loadAlerts()}>Try Again</button>
        </div>
      )}

      {/* ── Filter toolbar ── */}
      <Land index={1} className="wgx-toolbar">
        <div className="wgx-seg" role="group" aria-label="Acknowledgement filter">
          {TABS.map(t => (
            <button key={t.id} type="button"
              className={tab === t.id ? 'is-active' : ''}
              onClick={() => setTab(t.id)}>
              {t.label}
            </button>
          ))}
        </div>
        <div className="wgx-result-count">
          <Filter size={11} style={{ verticalAlign: '-2px' }} /> {visible.length} / {alerts.length} shown
        </div>
      </Land>

      {loading ? (
        <div className="wgx-panel"><div className="wgx-loading"><span className="wgx-spin" />Loading alert queue…</div></div>
      ) : (
        <>
          {/* ── KPI strip ── */}
          <div className="wgx-kpis">
            {kpis.map((k, i) => {
              const Icon = k.icon;
              return (
                <Land key={k.label} index={i + 2} className={`wgx-kpi wgx-kpi--${k.tone}`}>
                  <div className="wgx-kpi__head">
                    <span className="wgx-kpi__icon"><Icon size={17} /></span>
                    <span className="wgx-kpi__hint">Live queue</span>
                  </div>
                  <div className="wgx-kpi__value">
                    <Count value={k.value} format={n => Math.round(n).toLocaleString('en-US')} duration={0.9} delay={0.06 * i} />
                  </div>
                  <span className="wgx-kpi__label">{k.label}</span>
                  <span className="wgx-kpi__detail">{k.detail}</span>
                </Land>
              );
            })}
          </div>

          {/* ── Alert queue ── */}
          <div className="wgx-panel">
            <div className="wgx-panel__header wgx-panel__header--red">
              <div className="wgx-panel__title">
                <span className="wgx-panel__icon"><Bell size={15} /></span>
                <h2>Active Alert Queue</h2>
              </div>
              <span className="wgx-panel__hint">Select an alert for full detail</span>
            </div>

            {visible.length > 0 ? (
              <div className="wgx-panel__body">
                <Stagger className="wgx-alerts">
                  {visible.map(al => {
                    const m = sev(al.severity);
                    return (
                      <StaggerItem
                        key={al.id}
                        className={`wgx-alert wgx-alert--${m.tone}`}
                        onClick={() => setSelected(al)}
                      >
                        {al.annotated_image_url ? (
                          <img className="wgx-alert__thumb"
                            src={resolveImageUrl(al.annotated_image_url)}
                            alt="evidence" loading="lazy"
                            onError={e => { e.currentTarget.style.display = 'none'; }} />
                        ) : (
                          <div className="wgx-alert__thumb" style={{ display: 'grid', placeItems: 'center', color: 'var(--wg-faint)' }}>
                            <Bell size={24} />
                          </div>
                        )}

                        <div className="wgx-alert__body">
                          <div className="wgx-alert__titlebar">
                            <span className={`wgx-badge ${m.badge}`}>{m.label}</span>
                            <span className="wgx-alert__species">
                              {(al.species_name || 'unknown').replace(/_/g, ' ')}
                            </span>
                            <span className="wgx-alert__id">#{al.id} · event {al.event_id}</span>
                            {(al.escalation_count || 0) > 0 && !al.is_acknowledged && (
                              <span className="wgx-esc"><TrendingUp size={10} /> ESCALATED ×{al.escalation_count}</span>
                            )}
                          </div>

                          <AlertBody alert={al} />

                          <div className="wgx-alert__foot">
                            <span><Clock size={11} /> Raised {fmtDate(al.created_at)}</span>
                            {al.is_acknowledged && (
                              <span className="wgx-ok">
                                <CheckCircle2 size={12} /> Acknowledged by {al.acknowledged_by || 'Operator'}
                                {al.acknowledged_at ? ` · ${fmtTime(al.acknowledged_at)}` : ''}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="wgx-alert__side">
                          {al.is_acknowledged ? (
                            <span className="wgx-clear"><CheckCircle2 size={13} /> Cleared</span>
                          ) : (
                            <button type="button" className="wgx-btn wgx-btn--safe"
                              onClick={e => { e.stopPropagation(); ack(al.id); }}>
                              <Check size={13} /> Acknowledge
                            </button>
                          )}
                          <button type="button" className="wgx-iconbtn" title="Open detail"
                            onClick={e => { e.stopPropagation(); setSelected(al); }}>
                            <ChevronRight size={15} />
                          </button>
                        </div>
                      </StaggerItem>
                    );
                  })}
                </Stagger>
              </div>
            ) : (
              <div className="wgx-empty">
                <span className="wgx-empty__icon"><CheckCircle2 size={26} /></span>
                <span className="wgx-empty__title">All Perimeter Alerts Clear</span>
                <span className="wgx-empty__sub">
                  {tab === 'open'
                    ? 'No unacknowledged intrusion triggers at this time.'
                    : tab === 'acked'
                      ? 'No acknowledged alerts in the current queue.'
                      : 'No pending intrusion triggers at this time.'}
                </span>
              </div>
            )}
          </div>
        </>
      )}

      {/* ── Detail drawer ── */}
      <AnimatePresence>
        {selected && (() => {
          const m = sev(selected.severity);
          const parsed = parseMessage(selected.message);
          const drawerAccent = m.tone === 'high' ? 'red' : m.tone === 'medium' ? 'amber' : '';
          return (
            <>
              <motion.div
                className="wgx-overlay"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                transition={reduceMotion ? { duration: 0 } : { duration: 0.18 }}
                onClick={() => setSelected(null)}
              />
              <motion.aside
                className="wgx-drawer"
                role="dialog"
                aria-label={`Alert ${selected.id} detail`}
                initial={reduceMotion ? false : { x: '100%' }}
                animate={{ x: 0 }}
                exit={reduceMotion ? { opacity: 0 } : { x: '100%' }}
                transition={reduceMotion ? { duration: 0 } : { duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              >
                <div className={`wgx-drawer__head ${drawerAccent ? `wgx-drawer__head--${drawerAccent}` : ''}`}>
                  <div>
                    <div className="wgx-drawer__title">Alert #{selected.id}</div>
                    <div className="wgx-drawer__sub">{fmtDate(selected.created_at)}</div>
                  </div>
                  <button type="button" className="wgx-iconbtn" onClick={() => setSelected(null)} aria-label="Close detail panel">
                    <X size={16} />
                  </button>
                </div>

                <div className="wgx-drawer__body">
                  {selected.annotated_image_url && (
                    <div className="wgx-drawer__img">
                      <img src={resolveImageUrl(selected.annotated_image_url)} alt="Annotated evidence"
                        onError={e => { e.currentTarget.alt = 'Image unavailable'; }} />
                    </div>
                  )}

                  <div className={`wgx-risknote wgx-risknote--${m.tone}`}>
                    <div className="wgx-risknote__head">
                      <ShieldAlert size={14} /> Severity
                      <span className={`wgx-badge ${m.badge}`}>{m.label}</span>
                      <span className={`wgx-badge ${selected.is_acknowledged ? 'wgx-badge--ack' : 'wgx-badge--open'}`}>
                        {selected.is_acknowledged ? 'ACKNOWLEDGED' : 'PENDING'}
                      </span>
                    </div>
                    <p>{selected.species_name
                      ? `Species: ${selected.species_name.replace(/_/g, ' ')} · Event #${selected.event_id}`
                      : `Event #${selected.event_id}`}</p>
                  </div>

                  <div>
                    <div className="wgx-meta__label" style={{ marginBottom: '0.5rem' }}>Alert Message</div>
                    <div className="wgx-alert__body">
                      <AlertBody alert={selected} />
                      {!parseMessage(selected.message) && (
                        <p style={{ fontSize: '0.8rem', color: 'var(--wg-muted)', lineHeight: 1.5, margin: 0 }}>
                          {selected.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="wgx-meta">
                    <div className="wgx-meta__cell">
                      <div className="wgx-meta__label"><MapPin size={12} /> Location</div>
                      <div className="wgx-meta__value">{parsed?.location || '—'}</div>
                    </div>
                    <div className="wgx-meta__cell">
                      <div className="wgx-meta__label"><Camera size={12} /> Camera</div>
                      <div className="wgx-meta__value">{parsed?.camera || '—'}</div>
                    </div>
                    <div className="wgx-meta__cell">
                      <div className="wgx-meta__label"><Target size={12} /> Confidence</div>
                      <div className="wgx-meta__value">{parsed?.confidence || '—'}</div>
                    </div>
                    <div className="wgx-meta__cell">
                      <div className="wgx-meta__label"><TrendingUp size={12} /> Escalations</div>
                      <div className="wgx-meta__value">{selected.escalation_count ?? 0}</div>
                    </div>
                    <div className="wgx-meta__cell">
                      <div className="wgx-meta__label"><CheckCircle2 size={12} /> Status</div>
                      <div className="wgx-meta__value">
                        {selected.is_acknowledged
                          ? `Cleared by ${selected.acknowledged_by || 'Operator'}${selected.acknowledged_at ? ` · ${fmtTime(selected.acknowledged_at)}` : ''}`
                          : 'Pending acknowledgement'}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="wgx-drawer__foot">
                  {selected.is_acknowledged ? (
                    <span className="wgx-clear"><CheckCircle2 size={13} /> Cleared</span>
                  ) : (
                    <button type="button" className="wgx-btn wgx-btn--safe" onClick={() => ack(selected.id)}>
                      <Check size={13} /> Acknowledge Alert
                    </button>
                  )}
                  <button type="button" className="wgx-btn" onClick={() => setSelected(null)}>Close</button>
                </div>
              </motion.aside>
            </>
          );
        })()}
      </AnimatePresence>
    </div>
  );
}
