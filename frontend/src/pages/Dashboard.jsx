/**
 * WildGuard AI — Dashboard (Corbel-layout redesign)
 * =================================================
 * Visual structure matches the Corbel Supply Co. dashboard reference:
 *
 *  ┌─────────────────────────────────────────────────────────┐
 *  │  Title  •  live dot               [status bar]  Refresh │
 *  ├─────────┬────────┬────────┬────────────────────────────┤
 *  │ KPI #1  │ KPI #2 │ KPI #3 │       KPI #4               │
 *  │ FILLED  │ paper  │ paper  │       paper                 │
 *  │ big num │  num   │  num   │       num                   │
 *  │ sparkln │ ring   │ bars   │       mini-chart            │
 *  └─────────┴────────┴────────┴────────────────────────────┘
 *  ...sections below (timeline, species, risk, heatmap, events)
 *
 * All data: real WildGuard backend.
 * Motion: Land, Count, Stagger, StaggerItem, Reveal, ProgressBar.
 * Tokens: --wg-* (Corbel monochrome).
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity, AlertTriangle, ArrowRight, Bell,
  Camera, Clock, Eye, Info, MapPin,
  RefreshCw, Shield, ShieldAlert, TrendingUp, Zap,
} from 'lucide-react';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell,
  Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { api, resolveImageUrl } from '../services/api';
import Land   from '../components/motion/Land';
import Count  from '../components/motion/Count';
import Stagger, { StaggerItem } from '../components/motion/Stagger';
import Reveal  from '../components/motion/Reveal';
import ProgressBar from '../components/motion/ProgressBar';
import './Dashboard.css';

/* ── constants ─────────────────────────────────────────────── */

const RISK_COLORS = {
  HIGH:   'var(--wg-danger)',
  MEDIUM: 'var(--wg-warn)',
  LOW:    'var(--wg-safe)',
};

const SPECIES_PAL = [
  'var(--wg-c1)', 'var(--wg-c2)', 'var(--wg-c3)',
  'var(--wg-c4)', 'var(--wg-c5)', 'var(--wg-info)',
];

/* ── helpers ───────────────────────────────────────────────── */

const fmtDate = (ts) => { try { return new Date(ts).toLocaleString(); } catch { return '—'; } };
const fmtNum  = (v)  => Math.round(v).toLocaleString('en-US');

/* Shared chart tooltip */
function DashTip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="wg-tooltip">
      {label && <strong>{label}</strong>}
      {payload.map((p) => (
        <div key={p.dataKey ?? p.name}>
          <span style={{ color: p.color || p.fill || p.stroke }}>{p.name}</span>
          <b>{fmtNum(p.value)}</b>
        </div>
      ))}
    </div>
  );
}

/* ── KPI inline mini-charts ────────────────────────────────── */

/** Tiny spark-bar chart used inside KPI card #1 (filled/ink) */
function SparkBars({ data, color = 'var(--wg-on-pill)' }) {
  if (!data?.length) return null;
  return (
    <div className="wg-kpi__spark">
      {data.map((v, i) => {
        const max = Math.max(...data, 1);
        return (
          <span
            key={i}
            style={{
              height: `${Math.round(8 + (v / max) * 24)}px`,
              background: color,
              opacity: 0.5 + (v / max) * 0.5,
            }}
          />
        );
      })}
    </div>
  );
}

/** Tiny arc (conic-gradient) ring used in KPI card #2 */
function MiniRing({ pct, color }) {
  const p = Math.max(0, Math.min(100, pct));
  return (
    <div
      className="wg-kpi__ring"
      style={{
        background: `conic-gradient(${color} 0 ${p}%, var(--wg-line) ${p}% 100%)`,
      }}
      aria-hidden="true"
    >
      <span style={{ fontSize: '0.62rem', fontWeight: 700, color }}>{p}%</span>
    </div>
  );
}

/** Micro area sparkline used in KPI card #3 */
function SparkLine({ data, color = 'var(--wg-accent)' }) {
  if (!data?.length) return <div className="wg-kpi__sparkline" />;
  return (
    <div className="wg-kpi__sparkline">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 2, right: 2, left: 2, bottom: 2 }}>
          <defs>
            <linearGradient id="slFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%"   stopColor={color} stopOpacity={0.3} />
              <stop offset="100%" stopColor={color} stopOpacity={0}   />
            </linearGradient>
          </defs>
          <Area type="monotone" dataKey="v" stroke={color} strokeWidth={1.5}
            fill="url(#slFill)" dot={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ── page ──────────────────────────────────────────────────── */

export default function Dashboard() {
  const [summary,         setSummary]         = useState(null);
  const [species,         setSpecies]         = useState([]);
  const [timeline,        setTimeline]        = useState([]);
  const [recentEvents,    setRecentEvents]    = useState([]);
  const [timelineDays,    setTimelineDays]    = useState(7);
  const [loading,         setLoading]         = useState(true);
  const [timelineLoading, setTimelineLoading] = useState(false);
  const [error,           setError]           = useState('');
  const [refreshing,      setRefreshing]      = useState(false);
  const [now,             setNow]             = useState(() => new Date());
  const [lastRefreshed,   setLastRefreshed]   = useState(null);
  const [backendOk,       setBackendOk]       = useState(true);

  /* live clock */
  useEffect(() => {
    const iv = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(iv);
  }, []);

  const loadDashboard = async ({ quiet = false } = {}) => {
    if (quiet) setRefreshing(true); else setLoading(true);
    setError('');
    try {
      const [s, sp, t, ev] = await Promise.all([
        api.getAnalyticsSummary(),
        api.getSpeciesAnalytics(),
        api.getTimelineAnalytics(timelineDays),
        api.getEvents({ limit: 100 }),
      ]);
      setSummary(s || null);
      setSpecies(Array.isArray(sp) ? sp : []);
      setTimeline(Array.isArray(t) ? t  : []);
      setRecentEvents(Array.isArray(ev) ? ev.slice(0, 6) : []);
      setLastRefreshed(new Date());
      setBackendOk(true);
    } catch {
      setError('Dashboard data could not be loaded.');
      setBackendOk(false);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { loadDashboard(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /* timeline-only reload on range change */
  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) { mounted.current = true; return; }
    let cancelled = false;
    setTimelineLoading(true);
    api.getTimelineAnalytics(timelineDays)
      .then(d => { if (!cancelled) setTimeline(Array.isArray(d) ? d : []); })
      .catch(() => { if (!cancelled) setError('Timeline could not be refreshed.'); })
      .finally(() => { if (!cancelled) setTimelineLoading(false); });
    return () => { cancelled = true; };
  }, [timelineDays]);

  /* spark-bars from last 7 timeline points */
  const sparkData = useMemo(
    () => timeline.slice(-7).map(t => t.total_count ?? 0),
    [timeline]
  );

  /* species-normalised for donut */
  const speciesData = useMemo(
    () => species
      .filter(s => Number(s.count) > 0)
      .map(s => ({
        ...s,
        name:  (s.species_name || 'unknown').replace(/_/g, ' '),
        value: Number(s.count),
      })),
    [species]
  );

  /* risk percentages */
  const high   = Number(summary?.high_risk_events   ?? 0);
  const medium = Number(summary?.medium_risk_events ?? 0);
  const low    = Number(summary?.low_risk_events    ?? 0);
  const total  = high + medium + low || 1;
  const highPct = Math.round((high / total) * 100);

  /* heatmap */
  const heatmap = useMemo(() => buildHeatmap(recentEvents), [recentEvents]);

  /* sparkline series for KPI card #3 (high-risk over timeline) */
  const riskSparkData = useMemo(
    () => timeline.slice(-7).map(t => ({ v: t.high_risk_count ?? 0 })),
    [timeline]
  );

  /* ── KPI definitions ───────────────────────────────────────── */
  const kpis = [
    {
      id:        'detections',
      label:     'Total Detections',
      sub:       'All detection events',
      value:     summary?.total_events ?? 0,
      icon:      Camera,
      variant:   'filled',   /* dark card */
      mini:      <SparkBars data={sparkData} />,
    },
    {
      id:        'animals',
      label:     'Animals Detected',
      sub:       'Individual observations',
      value:     summary?.total_animals_detected ?? 0,
      icon:      TrendingUp,
      variant:   'paper',
      mini:      <MiniRing pct={highPct} color="var(--wg-danger)" />,
    },
    {
      id:        'threats',
      label:     'High-Risk Threats',
      sub:       'Requires immediate review',
      value:     summary?.high_risk_events ?? 0,
      icon:      ShieldAlert,
      variant:   'paper',
      mini:      <SparkLine data={riskSparkData} color="var(--wg-danger)" />,
    },
    {
      id:        'alerts',
      label:     'Active Alerts',
      sub:       'Unacknowledged',
      value:     summary?.active_alerts_count ?? 0,
      icon:      Bell,
      variant:   'paper',
      mini:      null,
    },
  ];

  return (
    <div className="wg-dashboard">

      {/* ── Page header (Corbel-style: big title left, controls right) ── */}
      <Land index={0} className="wg-dash__topbar">
        <div className="wg-dash__topbar-left">
          <div className="wg-dash__eyebrow">
            <span className={`wg-dash__status-dot ${backendOk ? 'is-ok' : 'is-err'}`} />
            {backendOk ? 'Live monitoring' : 'Backend offline'}
          </div>
          <h1 className="wg-dash__title">Monitoring Overview</h1>
          <p className="wg-dash__sub">Wildlife detections and perimeter activity</p>
        </div>

        <div className="wg-dash__topbar-right">
          <div className="wg-dash__clock">
            <Clock size={12} aria-hidden="true" />
            {now.toLocaleDateString('en-US', { weekday:'short', month:'short', day:'numeric' })}
            {' · '}
            {now.toLocaleTimeString('en-US', { hour:'2-digit', minute:'2-digit', second:'2-digit' })}
          </div>
          {lastRefreshed && (
            <span className="wg-dash__refreshed">
              Refreshed {lastRefreshed.toLocaleTimeString('en-US', { hour:'2-digit', minute:'2-digit' })}
            </span>
          )}
          <button
            type="button"
            className="wg-dash__btn-refresh"
            onClick={() => loadDashboard({ quiet: true })}
            disabled={refreshing || loading}
          >
            <RefreshCw size={14} className={refreshing ? 'is-spinning' : ''} />
            Refresh
          </button>
        </div>
      </Land>

      {error && (
        <div className="wg-dash__error" role="alert">
          <AlertTriangle size={15} /> {error}
        </div>
      )}

      {loading ? <DashboardLoading /> : (
        <>
          {/* ════════════════════════════════════════════
              KPI STRIP — 4 cards, alternating weight
              (matches Corbel "Active sales / Revenue /
               Units sold / Conversion rate" layout)
              ════════════════════════════════════════════ */}
          <div className="wg-kpi-strip">
            {kpis.map((k, i) => {
              const Icon = k.icon;
              return (
                <Land key={k.id} index={i + 1} className={`wg-kpi-card wg-kpi-card--${k.variant}`}>
                  <div className="wg-kpi-card__head">
                    <span className="wg-kpi-card__label">
                      {k.label}
                      <Info size={11} className="wg-kpi-card__info" aria-hidden="true" />
                    </span>
                  </div>

                  <div className="wg-kpi-card__body">
                    <div className="wg-kpi-card__number">
                      <Count
                        value={k.value}
                        format={fmtNum}
                        duration={1}
                        delay={0.07 * i}
                      />
                    </div>
                    {k.mini && (
                      <div className="wg-kpi-card__mini" aria-hidden="true">
                        {k.mini}
                      </div>
                    )}
                  </div>

                  <div className="wg-kpi-card__foot">
                    <span className="wg-kpi-card__sub">{k.sub}</span>
                    {k.variant === 'filled' && (
                      <Link to="/history" className="wg-kpi-card__action">
                        See history
                      </Link>
                    )}
                  </div>
                </Land>
              );
            })}
          </div>

          {/* ════════════════════════════════════════════
              PERFORMANCE section (timeline + species)
              ════════════════════════════════════════════ */}
          <div className="wg-dash__section-head">
            <span className="wg-dash__section-title">
              Detection performance
              <Info size={13} className="wg-kpi-card__info" />
            </span>
            <div className="wg-range-tabs" role="group" aria-label="Timeline range">
              {[7, 14, 30].map(d => (
                <button
                  key={d}
                  type="button"
                  className={timelineDays === d ? 'is-active' : ''}
                  onClick={() => setTimelineDays(d)}
                  aria-pressed={timelineDays === d}
                >
                  {d}D
                </button>
              ))}
            </div>
          </div>

          <div className="wg-dash__grid wg-dash__grid--perf">
            <Land index={5} className="wg-panel wg-panel--timeline">
              <PanelHead icon={Activity} title="Detection Timeline"
                hint={`Last ${timelineDays} days`} />
              <div className={`wg-chart ${timelineLoading ? 'is-loading' : ''}`}>
                {timeline.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={timeline} margin={{ top:10, right:8, left:-22, bottom:0 }}>
                      <defs>
                        <linearGradient id="gTotal" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="var(--wg-c1)" stopOpacity={0.35} />
                          <stop offset="100%" stopColor="var(--wg-c1)" stopOpacity={0.02} />
                        </linearGradient>
                        <linearGradient id="gRisk" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="var(--wg-danger)" stopOpacity={0.2} />
                          <stop offset="100%" stopColor="var(--wg-danger)" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="var(--wg-line)" strokeDasharray="3 5" vertical={false} />
                      <XAxis dataKey="timestamp_label" stroke="var(--wg-faint)"
                        tick={{ fontSize:11, fill:'var(--wg-faint)' }}
                        tickLine={false} axisLine={false} />
                      <YAxis stroke="var(--wg-faint)"
                        tick={{ fontSize:11, fill:'var(--wg-faint)' }}
                        tickLine={false} axisLine={false} allowDecimals={false} />
                      <Tooltip content={<DashTip />} />
                      <Area type="monotone" dataKey="total_count" name="Detections"
                        stroke="var(--wg-c1)" strokeWidth={2.5}
                        fill="url(#gTotal)" activeDot={{ r:5 }} />
                      <Area type="monotone" dataKey="high_risk_count" name="High risk"
                        stroke="var(--wg-danger)" strokeWidth={2}
                        fill="url(#gRisk)" activeDot={{ r:4 }} />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyState icon={Activity} text="No timeline data available" />
                )}
              </div>
            </Land>

            <Land index={6} className="wg-panel wg-panel--species">
              <PanelHead icon={Eye} title="Species Distribution" />
              {speciesData.length > 0 ? (
                <div className="wg-species__body">
                  <div className="wg-donut">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={speciesData} dataKey="value" nameKey="name"
                          cx="50%" cy="50%" innerRadius="60%" outerRadius="88%"
                          paddingAngle={3} isAnimationActive animationDuration={900}>
                          {speciesData.map((s, idx) => (
                            <Cell key={s.name} fill={SPECIES_PAL[idx % SPECIES_PAL.length]} />
                          ))}
                        </Pie>
                        <Tooltip content={<DashTip />} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="wg-donut__center">
                      <strong>{fmtNum(summary?.total_animals_detected ?? 0)}</strong>
                      <span>observed</span>
                    </div>
                  </div>
                  <div className="wg-species__legend">
                    {speciesData.slice(0, 6).map((s, idx) => (
                      <div className="wg-species__row" key={s.name}>
                        <span className="wg-species__dot"
                          style={{ background: SPECIES_PAL[idx % SPECIES_PAL.length] }} />
                        <span className="wg-species__name">{s.name}</span>
                        <strong>
                          {s.percentage != null ? `${s.percentage}%` : fmtNum(s.value)}
                        </strong>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <EmptyState icon={Eye} text="No species detections yet" />
              )}
            </Land>
          </div>

          {/* ════════════════════════════════════════════
              OPERATIONS section (risk + location)
              ════════════════════════════════════════════ */}
          <div className="wg-dash__section-head">
            <span className="wg-dash__section-title">
              Operations &amp; field data
              <Info size={13} className="wg-kpi-card__info" />
            </span>
          </div>

          <div className="wg-dash__grid wg-dash__grid--ops">
            <Land index={7} className="wg-panel wg-panel--risk">
              <PanelHead icon={Shield} title="Risk Distribution" accent="danger" />
              <RiskGauge summary={summary} />
            </Land>
            <Land index={8} className="wg-panel wg-panel--location">
              <LiveLocationCard />
            </Land>
          </div>

          {/* ════════════════════════════════════════════
              ACTIVITY section (heatmap + events)
              ════════════════════════════════════════════ */}
          <div className="wg-dash__section-head">
            <span className="wg-dash__section-title">
              Detection activity
              <Info size={13} className="wg-kpi-card__info" />
            </span>
          </div>

          <Reveal direction="up" className="wg-panel wg-panel--heatmap" style={{ marginBottom:'1rem' }}>
            <PanelHead icon={Activity} title="Detection Heatmap"
              hint="Day × time-of-day" />
            <HeatmapGrid heatmap={heatmap} />
          </Reveal>

          <Land index={10} className="wg-panel wg-panel--recent" style={{ marginBottom:'1rem' }}>
            <PanelHead icon={Zap} title="Recent Detection Events"
              action={
                <Link className="wg-panel__link" to="/history">
                  View all <ArrowRight size={13} />
                </Link>
              } />
            <RecentEvents events={recentEvents} />
          </Land>
        </>
      )}
    </div>
  );
}

/* ── sub-components ──────────────────────────────────────────── */

function DashboardLoading() {
  return (
    <div className="wg-dash__loading" role="status" aria-live="polite">
      <span className="wg-dash__spinner" />
      Loading monitoring data…
    </div>
  );
}

function PanelHead({ icon: Icon, title, hint, accent, action }) {
  return (
    <div className={`wg-panel__header ${accent ? `wg-panel__header--${accent}` : ''}`}>
      <div className="wg-panel__title">
        <span className="wg-panel__icon"><Icon size={15} /></span>
        <h2>{title}</h2>
        {hint && <span className="wg-panel__hint">{hint}</span>}
      </div>
      {action}
    </div>
  );
}

function EmptyState({ icon: Icon, text }) {
  return (
    <div className="wg-empty" role="status">
      <Icon size={22} aria-hidden="true" />
      <span>{text}</span>
    </div>
  );
}

function RiskGauge({ summary }) {
  const h = Number(summary?.high_risk_events   ?? 0);
  const m = Number(summary?.medium_risk_events ?? 0);
  const l = Number(summary?.low_risk_events    ?? 0);
  const tot = h + m + l;
  const pct = (n) => tot ? (n / tot) * 100 : 0;

  return (
    <div className="wg-risk__body">
      <div
        className="wg-risk-gauge"
        style={{ '--risk-high': `${pct(h)}%`, '--risk-medium': `${pct(m)}%` }}
        role="img"
        aria-label={`Risk: ${h} high, ${m} medium, ${l} low`}
      >
        <div className="wg-risk-gauge__hole">
          <div className="wg-risk-gauge__center">
            <strong>{fmtNum(tot)}</strong>
            <span>risk events</span>
          </div>
        </div>
      </div>

      <div className="wg-risk__levels">
        {[
          ['HIGH',   h, RISK_COLORS.HIGH,   pct(h),   0.1],
          ['MEDIUM', m, RISK_COLORS.MEDIUM, pct(m),   0.2],
          ['LOW',    l, RISK_COLORS.LOW,    pct(l),   0.3],
        ].map(([label, value, color, percent, delay]) => (
          <div className="wg-risk__row" key={label}>
            <span className="wg-risk__dot" style={{ background: color }} />
            <div className="wg-risk__info">
              <span className="wg-risk__name">{label}</span>
              <ProgressBar percent={percent} color={color} height={4} delay={delay} />
            </div>
            <strong className="wg-risk__count">{fmtNum(value)}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}

function buildHeatmap(events) {
  const days    = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const periods = ['12am–6am', '6am–12pm', '12pm–6pm', '6pm–12am'];
  const grid    = days.map(day => ({ day, values: [0, 0, 0, 0] }));

  for (const ev of events) {
    const d = new Date(ev.timestamp);
    if (Number.isNaN(d.getTime())) continue;
    const period = d.getHours() < 6 ? 0 : d.getHours() < 12 ? 1 : d.getHours() < 18 ? 2 : 3;
    grid[d.getDay()].values[period] += Number(ev.total_detections ?? 1);
  }

  return { grid, periods, max: Math.max(1, ...grid.flatMap(r => r.values)) };
}

function HeatmapGrid({ heatmap }) {
  const { grid, periods, max } = heatmap;
  return (
    <div className="wg-heatmap" role="img" aria-label="Detection frequency heatmap">
      <div className="wg-heatmap__corner" />
      {periods.map(p => <div className="wg-heatmap__period" key={p}>{p}</div>)}
      {grid.map(row => (
        <React.Fragment key={row.day}>
          <div className="wg-heatmap__day">{row.day}</div>
          {row.values.map((v, idx) => {
            const intensity = v ? Math.round(15 + (v / max) * 85) : 0;
            return (
              <div
                key={`${row.day}-${idx}`}
                className="wg-heatmap__cell"
                title={`${row.day}, ${periods[idx]}: ${v} detection${v !== 1 ? 's' : ''}`}
                style={{
                  background: v
                    ? `color-mix(in srgb, var(--wg-c1) ${intensity}%, var(--wg-well))`
                    : 'var(--wg-well)',
                  opacity: v ? 0.5 + (intensity / 100) * 0.5 : 0.4,
                }}
              >
                {v > 0 ? v : ''}
              </div>
            );
          })}
        </React.Fragment>
      ))}
    </div>
  );
}

function RecentEvents({ events }) {
  if (!events.length) return <EmptyState icon={Camera} text="No recent detection events" />;
  return (
    <Stagger className="wg-events">
      {events.map(ev => {
        const details = Array.isArray(ev.details) ? ev.details : [];
        const top     = details[0];
        const species = top?.species_name ? top.species_name.replace(/_/g, ' ') : 'Unknown species';
        const conf    = top?.confidence != null ? `${Math.round(top.confidence * 100)}%` : '—';
        const risk    = (ev.risk_level || 'LOW').toUpperCase();
        return (
          <StaggerItem key={ev.id} className="wg-event">
            <div className="wg-event__preview">
              <img src={resolveImageUrl(ev.annotated_image_url)} alt="" loading="lazy"
                onError={e => { e.currentTarget.src = 'https://placehold.co/80x80/1a242b/79b6e3?text=N%2FA'; }} />
            </div>
            <div className="wg-event__main">
              <strong>{species}</strong>
              <span>{ev.location_tag || ev.camera_id || 'Unknown location'}</span>
            </div>
            <div className="wg-event__meta">
              <span className="wg-event__meta-label">Confidence</span>
              <strong>{conf}</strong>
            </div>
            <span className={`wg-event__risk wg-event__risk--${risk.toLowerCase()}`}>{risk}</span>
            <time className="wg-event__time">{fmtDate(ev.timestamp)}</time>
            <Link to="/history" className="wg-event__inspect" aria-label={`Inspect ${species} event`}>
              <Eye size={14} />
            </Link>
          </StaggerItem>
        );
      })}
    </Stagger>
  );
}

function LiveLocationCard() {
  const [loc,     setLoc]     = React.useState(null);
  const [err,     setErr]     = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const watchRef = React.useRef(null);

  const startWatch = () => {
    setLoading(true); setErr('');
    if (!navigator.geolocation) { setErr('Geolocation not supported.'); setLoading(false); return; }
    if (watchRef.current) navigator.geolocation.clearWatch(watchRef.current);
    watchRef.current = navigator.geolocation.watchPosition(
      pos => {
        setLoc({
          lat: pos.coords.latitude.toFixed(6),
          lng: pos.coords.longitude.toFixed(6),
          accuracy: Math.round(pos.coords.accuracy),
          updated: new Date().toLocaleTimeString(),
        });
        setLoading(false);
      },
      geoErr => {
        setErr(geoErr.code === 1 ? 'Location permission denied.' : 'Could not obtain location.');
        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 },
    );
  };

  React.useEffect(() => {
    startWatch();
    return () => { if (watchRef.current) navigator.geolocation.clearWatch(watchRef.current); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const mapUrl = loc
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${(+loc.lng - 0.02).toFixed(5)},${(+loc.lat - 0.015).toFixed(5)},${(+loc.lng + 0.02).toFixed(5)},${(+loc.lat + 0.015).toFixed(5)}&layer=mapnik&marker=${loc.lat},${loc.lng}`
    : null;

  return (
    <>
      <PanelHead icon={MapPin} title="Live Location"
        action={
          <button type="button" className="wg-location__refresh" onClick={startWatch}>
            <RefreshCw size={12} /> Refresh
          </button>
        } />
      <div className="wg-location__body">
        {loading && (
          <div className="wg-location__status">
            <span className="wg-dash__spinner" /> Acquiring GPS…
          </div>
        )}
        {err && <div className="wg-location__error" role="alert">{err}</div>}
        {loc && (
          <>
            <div className="wg-location__data">
              {[['Latitude', `${loc.lat}°`], ['Longitude', `${loc.lng}°`],
                ['Accuracy', `±${loc.accuracy} m`], ['Updated', loc.updated]
              ].map(([label, value]) => (
                <div className="wg-location__row" key={label}>
                  <span>{label}</span><strong>{value}</strong>
                </div>
              ))}
            </div>
            <div className="wg-location__map">
              {mapUrl && <iframe title="live-location-map" src={mapUrl} width="100%" height="100%" loading="lazy" />}
            </div>
            <a className="wg-location__external"
              href={`https://www.openstreetmap.org/?mlat=${loc.lat}&mlon=${loc.lng}#map=14/${loc.lat}/${loc.lng}`}
              target="_blank" rel="noopener noreferrer">
              Open in OpenStreetMap <ArrowRight size={12} />
            </a>
          </>
        )}
      </div>
    </>
  );
}
