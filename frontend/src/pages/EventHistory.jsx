/**
 * WildGuard AI — Event History (Phase 6 redesign)
 * Route: /history (protected)
 *
 * Detection archive workspace:
 *   · species / camera / location search
 *   · HIGH / MEDIUM / LOW risk segmented filter (server param preserved)
 *   · from / to date filters (client-side on real timestamps)
 *   · animated KPI strip over the filtered set (real data only)
 *   · record rows that reflow to cards on mobile
 *   · slide-in detail drawer with species confidence bars
 *   · delete with confirmation (DELETE /api/events/{id})
 *
 * Tokens: --wg-* · Motion: Land, Count, Stagger, StaggerItem, ProgressBar
 */

import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Activity, AlertTriangle, CalendarRange, Camera, Check,
  Eye, Filter, MapPin, RefreshCw, Search, ShieldAlert, Trash2, X,
} from 'lucide-react';
import { api, resolveImageUrl } from '../services/api';
import Land from '../components/motion/Land';
import Count from '../components/motion/Count';
import Stagger, { StaggerItem } from '../components/motion/Stagger';
import ProgressBar from '../components/motion/ProgressBar';
import './Workspace.css';

/* ── helpers ─────────────────────────────────────────────────── */

const RISK_TONE = {
  HIGH:   { cls: 'wgx-badge--high',   bar: 'var(--wg-danger)', tone: 'high'   },
  MEDIUM: { cls: 'wgx-badge--medium', bar: 'var(--wg-warn)',   tone: 'medium' },
  LOW:    { cls: 'wgx-badge--low',    bar: 'var(--wg-safe)',   tone: 'low'    },
};
const meta = (level) => RISK_TONE[(level || '').toUpperCase()] ?? RISK_TONE.LOW;

const RiskBadge = ({ level }) => (
  <span className={`wgx-badge ${meta(level).cls}`}>{(level || 'LOW').toUpperCase()}</span>
);

const fmtDate = (ts) => {
  try { return new Date(ts).toLocaleString(); } catch { return '—'; }
};

const dayStart = (d) => (d ? new Date(`${d}T00:00:00`).getTime() : null);
const dayEnd   = (d) => (d ? new Date(`${d}T23:59:59.999`).getTime() : null);

const PLACEHOLDER = 'https://placehold.co/80x80/161616/22c55e?text=N%2FA';

/* ── page ────────────────────────────────────────────────────── */

export default function EventHistory() {
  const [events,     setEvents]     = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error,      setError]      = useState('');
  const [riskFilter, setRiskFilter] = useState('');          // '' | HIGH | MEDIUM | LOW
  const [search,     setSearch]     = useState('');
  const [dateFrom,   setDateFrom]   = useState('');
  const [dateTo,     setDateTo]     = useState('');
  const [selected,   setSelected]   = useState(null);

  const reduceMotion = useReducedMotion();

  const load = async ({ quiet = false } = {}) => {
    if (quiet) setRefreshing(true); else setLoading(true);
    setError('');
    try {
      const params = {};
      if (riskFilter) params.risk_level = riskFilter;          // preserved server filter
      const data = await api.getEvents(params);
      setEvents(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error('EventHistory load error:', e);
      setError('Detection history could not be loaded.');
      setEvents([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, [riskFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  const del = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm(`Delete event #${id}?`)) return;      // preserved confirmation
    try {
      await api.deleteEvent(id);
      setEvents(prev => prev.filter(x => x.id !== id));
      if (selected?.id === id) setSelected(null);
    } catch (err) {
      setError('Delete failed: ' + (err?.response?.data?.detail || err?.message || 'Unknown error'));
    }
  };

  /* Search (species / camera / location) + date-range, all client-side */
  const filtered = useMemo(() => {
    const from = dayStart(dateFrom);
    const to   = dayEnd(dateTo);
    const q    = search.trim().toLowerCase();

    return events.filter((ev) => {
      const ts = ev.timestamp ? new Date(ev.timestamp).getTime() : null;
      if (from && (!ts || ts < from)) return false;
      if (to   && (!ts || ts > to))   return false;
      if (!q) return true;
      const speciesHit = Array.isArray(ev.details)
        && ev.details.some(d => d.species_name?.toLowerCase().includes(q));
      return (
        speciesHit
        || ev.location_tag?.toLowerCase().includes(q)
        || ev.camera_id?.toLowerCase().includes(q)
      );
    });
  }, [events, search, dateFrom, dateTo]);

  const riskCounts = useMemo(() => {
    const c = { HIGH: 0, MEDIUM: 0, LOW: 0 };
    filtered.forEach(ev => { c[(ev.risk_level || 'LOW').toUpperCase()] = (c[(ev.risk_level || 'LOW').toUpperCase()] ?? 0) + 1; });
    return c;
  }, [filtered]);

  const kpis = [
    { label: 'Records Shown', detail: 'Events matching current filters', value: filtered.length,                icon: Activity,     tone: 'blue'  },
    { label: 'High Risk',     detail: 'High-severity detections', value: riskCounts.HIGH,               icon: ShieldAlert,  tone: 'red'   },
    { label: 'Medium Risk',   detail: 'Medium-severity detections', value: riskCounts.MEDIUM,             icon: AlertTriangle,tone: 'amber' },
    { label: 'Low Risk',      detail: 'Low-severity detections', value: riskCounts.LOW,                 icon: Check,        tone: 'green' },
  ];

  const clearDates = () => { setDateFrom(''); setDateTo(''); };

  return (
    <div className="wgx-page wgx-page--history">

      {/* ── Header ── */}
      <Land index={0} className="wgx-header">
        <div>
          <div className="wgx-eyebrow"><span className="wgx-pulse" />Detection Archive</div>
          <h1 className="wgx-title">Event History</h1>
          <p className="wgx-subtitle">Complete archive of intrusion events, telemetry and threat assessments</p>
        </div>
        <div className="wgx-head-right">
          <span className="wgx-chip wgx-chip--info">
            <Activity size={12} /> {filtered.length} record{filtered.length !== 1 ? 's' : ''}
          </span>
          <button type="button" className="wgx-btn" onClick={() => load({ quiet: true })} disabled={refreshing || loading}>
            <RefreshCw size={13} className={refreshing ? 'wgx-spin' : ''} /> Refresh
          </button>
        </div>
      </Land>

      {error && (
        <div className="wgx-error" role="alert">
          <AlertTriangle size={15} /> {error}
          <button type="button" onClick={() => load()}>Try Again</button>
        </div>
      )}

      {/* ── Toolbar: search + risk segmented + date range ── */}
      <Land index={1} className="wgx-toolbar">
        <div className="wgx-search">
          <Search size={15} />
          <input
            type="text"
            placeholder="Species, camera ID or location…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            aria-label="Search events"
          />
        </div>

        <div className="wgx-seg" role="group" aria-label="Risk level filter">
          {[['', 'ALL'], ['HIGH', 'HIGH'], ['MEDIUM', 'MED'], ['LOW', 'LOW']].map(([val, label]) => (
            <button
              key={val || 'all'}
              type="button"
              className={riskFilter === val ? 'is-active' : ''}
              onClick={() => setRiskFilter(val)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="wgx-field">
          <CalendarRange size={13} />
          <input className="wgx-date" type="date" value={dateFrom}
            onChange={e => setDateFrom(e.target.value)} aria-label="From date" />
          <span>→</span>
          <input className="wgx-date" type="date" value={dateTo}
            onChange={e => setDateTo(e.target.value)} aria-label="To date" />
          {(dateFrom || dateTo) && (
            <button type="button" className="wgx-btn" style={{ minHeight: 28, padding: '0 0.6rem' }} onClick={clearDates}>
              <X size={12} /> Clear
            </button>
          )}
        </div>

        <div className="wgx-result-count">
          <Filter size={11} style={{ verticalAlign: '-2px' }} /> {filtered.length} / {events.length}
        </div>
      </Land>

      {/* ── KPI strip (filtered set — real data only) ── */}
      {!loading && (
        <div className="wgx-kpis">
          {kpis.map((k, i) => {
            const Icon = k.icon;
            return (
              <Land key={k.label} index={i + 2} className={`wgx-kpi wgx-kpi--${k.tone}`}>
                <div className="wgx-kpi__head">
                  <span className="wgx-kpi__icon"><Icon size={17} /></span>
                  <span className="wgx-kpi__hint">Filtered</span>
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
      )}

      {/* ── Records ── */}
      {loading ? (
        <div className="wgx-panel"><div className="wgx-loading"><span className="wgx-spin" />Loading detection history…</div></div>
      ) : (
        <div className="wgx-panel">
          <div className="wgx-panel__header wgx-panel__header--green">
            <div className="wgx-panel__title">
              <span className="wgx-panel__icon"><Camera size={15} /></span>
              <h2>Detection Records</h2>
            </div>
            <span className="wgx-panel__hint">Select a row for full detail</span>
          </div>

          {filtered.length > 0 ? (
            <Stagger className="wgx-records">
              {filtered.map(ev => {
                const details = Array.isArray(ev.details) ? ev.details : [];
                return (
                  <StaggerItem
                    key={ev.id}
                    className="wgx-row"
                    onClick={() => setSelected(ev)}
                  >
                    <div className="wgx-row__preview">
                      <img src={resolveImageUrl(ev.annotated_image_url)} alt=""
                        loading="lazy"
                        onError={e => { e.currentTarget.src = PLACEHOLDER; }} />
                    </div>

                    <div className="wgx-row__main">
                      <strong>#{ev.id} · {fmtDate(ev.timestamp)}</strong>
                      <span>{ev.location_tag || '—'} · {ev.camera_id || '—'}</span>
                    </div>

                    <div className="wgx-row__species">
                      {details.length > 0 ? details.map((d, i) => (
                        <span className="wgx-schip" key={i}>
                          {(d.species_name || 'unknown').replace(/_/g, ' ')}
                          {d.confidence != null && <b>{Math.round(d.confidence * 100)}%</b>}
                        </span>
                      )) : <span className="wgx-schip">No species detail</span>}
                    </div>

                    <div className="wgx-row__count">{ev.total_detections ?? 0}</div>

                    <div className="wgx-row__risk"><RiskBadge level={ev.risk_level} /></div>

                    <div className="wgx-row__actions">
                      <button type="button" className="wgx-iconbtn" title="Inspect"
                        onClick={e => { e.stopPropagation(); setSelected(ev); }}>
                        <Eye size={14} />
                      </button>
                      <button type="button" className="wgx-iconbtn wgx-iconbtn--danger" title="Delete"
                        onClick={e => del(ev.id, e)}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </StaggerItem>
                );
              })}
            </Stagger>
          ) : (
            <div className="wgx-empty">
              <span className="wgx-empty__icon"><Camera size={26} /></span>
              <span className="wgx-empty__title">No Events Match</span>
              <span className="wgx-empty__sub">Adjust the search, risk level or date range filters.</span>
            </div>
          )}
        </div>
      )}

      {/* ── Detail drawer ── */}
      <AnimatePresence>
        {selected && (
          <>
            <motion.div
              className="wgx-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={reduceMotion ? { duration: 0 } : { duration: 0.18 }}
              onClick={() => setSelected(null)}
            />
            <motion.aside
              className="wgx-drawer"
              role="dialog"
              aria-label={`Event ${selected.id} detail`}
              initial={reduceMotion ? false : { x: '100%' }}
              animate={{ x: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { x: '100%' }}
              transition={reduceMotion ? { duration: 0 } : { duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className={`wgx-drawer__head wgx-drawer__head--${meta(selected.risk_level).tone === 'low' ? '' : meta(selected.risk_level).tone === 'high' ? 'red' : 'amber'}`}>
                <div>
                  <div className="wgx-drawer__title">Event #{selected.id}</div>
                  <div className="wgx-drawer__sub">{fmtDate(selected.timestamp)}</div>
                </div>
                <button type="button" className="wgx-iconbtn" onClick={() => setSelected(null)} aria-label="Close detail panel">
                  <X size={16} />
                </button>
              </div>

              <div className="wgx-drawer__body">
                <div className="wgx-drawer__img">
                  <img src={resolveImageUrl(selected.annotated_image_url)} alt="Annotated evidence"
                    onError={e => { e.currentTarget.alt = 'Image unavailable'; }} />
                </div>

                <div className={`wgx-risknote wgx-risknote--${meta(selected.risk_level).tone}`}>
                  <div className="wgx-risknote__head">
                    <AlertTriangle size={14} /> Risk Evaluation <RiskBadge level={selected.risk_level} />
                  </div>
                  <p>{selected.risk_reason || 'No rationale recorded.'}</p>
                </div>

                <div className="wgx-meta">
                  <div className="wgx-meta__cell">
                    <div className="wgx-meta__label"><MapPin size={12} /> Sector</div>
                    <div className="wgx-meta__value">{selected.location_tag || '—'}</div>
                  </div>
                  <div className="wgx-meta__cell">
                    <div className="wgx-meta__label"><Camera size={12} /> Camera</div>
                    <div className="wgx-meta__value">{selected.camera_id || '—'}</div>
                  </div>
                  <div className="wgx-meta__cell">
                    <div className="wgx-meta__label"><Activity size={12} /> Detections</div>
                    <div className="wgx-meta__value">{selected.total_detections ?? 0}</div>
                  </div>
                </div>

                <div>
                  <div className="wgx-meta__label" style={{ marginBottom: '0.5rem' }}>Species &amp; Confidence</div>
                  <div className="wgx-dets">
                    {(Array.isArray(selected.details) && selected.details.length > 0)
                      ? selected.details.map((d, i) => (
                        <div className="wgx-det" key={i}>
                          <div>
                            <div className="wgx-det__name">{(d.species_name || 'unknown').replace(/_/g, ' ')}</div>
                            <div className="wgx-det__sub">
                              <ProgressBar
                                percent={d.confidence != null ? d.confidence * 100 : 0}
                                color="var(--wg-accent)"
                                height={4}
                                delay={0.1 * i}
                              />
                            </div>
                          </div>
                          <div className="wgx-rank__count">
                            {d.confidence != null ? `${Math.round(d.confidence * 100)}%` : '—'}
                          </div>
                        </div>
                      ))
                      : <span className="wgx-schip">No species detail recorded</span>}
                  </div>
                </div>
              </div>

              <div className="wgx-drawer__foot">
                <button type="button" className="wgx-btn" onClick={() => setSelected(null)}>Close</button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
