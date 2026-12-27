/**
 * WildGuard AI — Analytics (Phase 6 redesign)
 * Route: /analytics (protected)
 *
 * Premium analytics workspace — every number comes from the real backend:
 *   · GET /api/analytics/summary      → KPI values
 *   · GET /api/analytics/species      → species distribution + top species
 *   · GET /api/analytics/timeline?days=N → trend chart (7 / 14 / 30-day filter)
 *   · GET /api/events                 → daily / monthly activity aggregation
 *
 * Sections:
 *   1. Header + range picker + JSON export (preserved)
 *   2. Animated KPI strip (Count + Land)
 *   3. Detection trend area chart (range-filtered)
 *   4. Species distribution bar chart + risk donut
 *   5. Daily & monthly activity bar charts (derived from real events)
 *   6. Top-species rank list + species breakdown table
 *
 * Tokens: --wg-* · Motion: Land, Count, Reveal, ProgressBar
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity, AlertTriangle, BarChart3, CalendarDays, Download,
  PieChart as PieIcon, RefreshCw, TrendingUp, Trophy,
} from 'lucide-react';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend,
  Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { api } from '../services/api';
import Land from '../components/motion/Land';
import Count from '../components/motion/Count';
import Reveal from '../components/motion/Reveal';
import ProgressBar from '../components/motion/ProgressBar';
import './Workspace.css';

/* ── constants / helpers ─────────────────────────────────────── */

const RISK_COLORS = {
  HIGH:   'var(--wg-danger)',
  MEDIUM: 'var(--wg-warn)',
  LOW:    'var(--wg-safe)',
};
const SPECIES_PAL = ['var(--wg-c1)', 'var(--wg-c2)', 'var(--wg-c3)', 'var(--wg-c4)', 'var(--wg-c5)', 'var(--wg-info)'];

const badgeCls = (level) => {
  const l = (level || '').toUpperCase();
  return l === 'HIGH' ? 'wgx-badge--high' : l === 'MEDIUM' ? 'wgx-badge--medium' : 'wgx-badge--low';
};

const countColor = (level) =>
  RISK_COLORS[(level || '').toUpperCase()] ?? RISK_COLORS.LOW;

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

const fmtNum = (v) => Math.round(v).toLocaleString('en-US');

/* Shared chart tooltip */
function Tip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="wgx-tooltip">
      {label != null && <strong>{label}</strong>}
      {payload.map((p, i) => (
        <div key={i}>
          <span style={{ color: p.fill || p.color || p.stroke }}>{p.name}</span>
          <b>{fmtNum(p.value)}</b>
        </div>
      ))}
    </div>
  );
}

function PanelHead({ icon: Icon, title, accent = 'green', action }) {
  return (
    <div className={`wgx-panel__header wgx-panel__header--${accent}`}>
      <div className="wgx-panel__title">
        <span className="wgx-panel__icon"><Icon size={15} /></span>
        <h2>{title}</h2>
      </div>
      {action}
    </div>
  );
}

/* ── page ────────────────────────────────────────────────────── */

export default function Analytics() {
  const [summary,     setSummary]     = useState(null);
  const [speciesStats, setSpecies]   = useState([]);
  const [timeline,    setTimeline]    = useState([]);
  const [events,      setEvents]      = useState([]);
  const [rangeDays,   setRangeDays]   = useState(14);           // 7 | 14 | 30
  const [loading,     setLoading]     = useState(true);
  const [chartLoading, setChartLoading] = useState(false);
  const [error,       setError]       = useState('');
  const [refreshing,  setRefreshing]  = useState(false);

  const loadCore = async ({ quiet = false } = {}) => {
    if (quiet) setRefreshing(true); else setLoading(true);
    setError('');
    try {
      const [s, sp, ev] = await Promise.all([
        api.getAnalyticsSummary(),
        api.getSpeciesAnalytics(),
        api.getEvents({ limit: 100 }),
      ]);
      setSummary(s || null);
      setSpecies(Array.isArray(sp) ? sp : []);
      setEvents(Array.isArray(ev) ? ev : []);
    } catch (e) {
      console.error('Analytics load error:', e);
      setError('Analytics data could not be loaded.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { loadCore(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /* Range-filtered timeline — real endpoint with days param */
  const skipFirst = useRef(true);
  useEffect(() => {
    if (skipFirst.current) { skipFirst.current = false; return; }
    let cancelled = false;
    (async () => {
      setChartLoading(true);
      try {
        const t = await api.getTimelineAnalytics(rangeDays);
        if (!cancelled) setTimeline(Array.isArray(t) ? t : []);
      } catch (e) {
        if (!cancelled) setError('Detection trend could not be refreshed.');
      } finally {
        if (!cancelled) setChartLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [rangeDays]);

  /* Initial timeline fetch with default range */
  useEffect(() => {
    (async () => {
      try {
        const t = await api.getTimelineAnalytics(rangeDays);
        setTimeline(Array.isArray(t) ? t : []);
      } catch { /* surfaced by core error state */ }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ── derived (real data only) ── */

  const riskPie = useMemo(() => ([
    { name: 'High Risk',   value: Number(summary?.high_risk_events   ?? 0), color: RISK_COLORS.HIGH   },
    { name: 'Medium Risk', value: Number(summary?.medium_risk_events ?? 0), color: RISK_COLORS.MEDIUM },
    { name: 'Low Risk',    value: Number(summary?.low_risk_events    ?? 0), color: RISK_COLORS.LOW    },
  ]).filter(d => d.value > 0), [summary]);

  const speciesChart = useMemo(() => speciesStats.map(item => ({
    ...item,
    label: (item.species_name || 'unknown').replace(/_/g, ' '),
    count: Number(item.count ?? 0),
  })), [speciesStats]);

  const topSpecies = useMemo(
    () => [...speciesChart].sort((a, b) => b.count - a.count).slice(0, 5),
    [speciesChart]
  );

  /* Daily activity from real event timestamps, chronologically ordered */
  const dailySeries = useMemo(() => {
    const rows = [];
    const map = new Map();
    events.forEach(ev => {
      const ts = ev.timestamp ? new Date(ev.timestamp) : null;
      if (!ts || Number.isNaN(ts.getTime())) return;
      const key = `${ts.getFullYear()}-${String(ts.getMonth() + 1).padStart(2, '0')}-${String(ts.getDate()).padStart(2, '0')}`;
      map.set(key, (map.get(key) ?? 0) + Number(ev.total_detections ?? 1));
    });
    [...map.keys()].sort().forEach(k => {
      const [, m, d] = k.split('-');
      rows.push({ day: `${Number(m)}/${Number(d)}`, count: map.get(k) });
    });
    return rows;
  }, [events]);

  /* Monthly activity from real event timestamps */
  const monthlySeries = useMemo(() => {
    const map = new Map();
    events.forEach(ev => {
      const ts = ev.timestamp ? new Date(ev.timestamp) : null;
      if (!ts || Number.isNaN(ts.getTime())) return;
      const key = `${ts.getFullYear()}-${String(ts.getMonth()).padStart(2, '0')}`;
      map.set(key, (map.get(key) ?? 0) + Number(ev.total_detections ?? 1));
    });
    return [...map.keys()].sort().map(k => {
      const [y, m] = k.split('-');
      return { month: `${MONTHS[Number(m)]} ${y}`, count: map.get(k) };
    });
  }, [events]);

  const maxSpeciesCount = useMemo(
    () => Math.max(1, ...speciesChart.map(s => s.count)),
    [speciesChart]
  );

  const kpis = [
    { label: 'Total Detections', detail: 'All recorded detection events', value: Number(summary?.total_events ?? 0),             icon: Activity,    tone: 'blue'  },
    { label: 'Animals Detected', detail: 'Animals identified by the system', value: Number(summary?.total_animals_detected ?? 0),  icon: TrendingUp, tone: 'green' },
    { label: 'High-Risk Events', detail: 'Events flagged as high risk', value: Number(summary?.high_risk_events ?? 0),        icon: AlertTriangle, tone: 'red' },
    { label: 'Species Logged',   detail: 'Distinct species with detections', value: speciesChart.length,                            icon: PieIcon,     tone: 'amber' },
  ];

  /* Preserved JSON export of the real payloads */
  const download = () => {
    try {
      const blob = new Blob(
        [JSON.stringify({ generated_at: new Date().toISOString(), summary, speciesStats, timeline }, null, 2)],
        { type: 'application/json' }
      );
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `wildguard_report_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
    } catch (e) {
      console.error('Download error:', e);
    }
  };

  return (
    <div className="wgx-page wgx-page--analytics">

      {/* ── Header ── */}
      <Land index={0} className="wgx-header">
        <div>
          <div className="wgx-eyebrow"><span className="wgx-pulse" />Analytics</div>
          <h1 className="wgx-title">Analytics &amp; Trends</h1>
          <p className="wgx-subtitle">Empirical telemetry on incursions, species densities and hazard distributions</p>
        </div>
        <div className="wgx-head-right">
          <div className="wgx-seg" role="group" aria-label="Date range filter">
            {[7, 14, 30].map(d => (
              <button key={d} type="button"
                className={rangeDays === d ? 'is-active' : ''}
                onClick={() => setRangeDays(d)}>
                {d}D
              </button>
            ))}
          </div>
          <button type="button" className="wgx-btn" onClick={() => loadCore({ quiet: true })} disabled={refreshing || loading}>
            <RefreshCw size={13} className={refreshing ? 'wgx-spin' : ''} /> Refresh
          </button>
          <button type="button" className="wgx-btn" onClick={download}>
            <Download size={13} /> Export JSON
          </button>
        </div>
      </Land>

      {error && (
        <div className="wgx-error" role="alert">
          <AlertTriangle size={15} /> {error}
          <button type="button" onClick={() => loadCore()}>Try Again</button>
        </div>
      )}

      {loading ? (
        <div className="wgx-panel"><div className="wgx-loading"><span className="wgx-spin" />Loading analytics…</div></div>
      ) : (
        <>
          {/* ── KPI strip ── */}
          <div className="wgx-kpis">
            {kpis.map((k, i) => {
              const Icon = k.icon;
              return (
                <Land key={k.label} index={i + 1} className={`wgx-kpi wgx-kpi--${k.tone}`}>
                  <div className="wgx-kpi__head">
                    <span className="wgx-kpi__icon"><Icon size={17} /></span>
                    <span className="wgx-kpi__hint">Live data</span>
                  </div>
                  <div className="wgx-kpi__value">
                    <Count value={k.value} format={fmtNum} duration={0.9} delay={0.06 * i} />
                  </div>
                  <span className="wgx-kpi__label">{k.label}</span>
                  <span className="wgx-kpi__detail">{k.detail}</span>
                </Land>
              );
            })}
          </div>

          {/* ── Trend + top species ── */}
          <div className="wgx-grid wgx-grid--split">
            <Land index={5} className="wgx-panel">
              <PanelHead
                icon={Activity}
                title="Detection Trend"
                accent="green"
                action={<span className="wgx-panel__hint">Last {rangeDays} days</span>}
              />
              <div className={`wgx-chart ${chartLoading ? 'is-loading' : ''}`}>
                {timeline.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={timeline} margin={{ top: 10, right: 8, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="wgxTrendFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="var(--wg-c1)" stopOpacity={0.35} />
                          <stop offset="100%" stopColor="var(--wg-c1)" stopOpacity={0.02} />
                        </linearGradient>
                        <linearGradient id="wgxTrendRisk" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="var(--wg-danger)" stopOpacity={0.2} />
                          <stop offset="100%" stopColor="var(--wg-danger)" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="var(--wg-line)" strokeDasharray="3 5" vertical={false} />
                      <XAxis dataKey="timestamp_label" stroke="var(--wg-faint)" tick={{ fontSize: 11, fill: 'var(--wg-faint)' }} tickLine={false} axisLine={false} />
                      <YAxis stroke="var(--wg-faint)" tick={{ fontSize: 11, fill: 'var(--wg-faint)' }} tickLine={false} axisLine={false} allowDecimals={false} />
                      <Tooltip content={<Tip />} />
                      <Area type="monotone" dataKey="total_count" name="Detections" stroke="var(--wg-c1)" strokeWidth={2.5} fill="url(#wgxTrendFill)" activeDot={{ r: 5 }} />
                      <Area type="monotone" dataKey="high_risk_count" name="High risk" stroke="var(--wg-danger)" strokeWidth={2} fill="url(#wgxTrendRisk)" activeDot={{ r: 4 }} />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="wgx-empty"><Activity size={22} /> No trend data for this range.</div>
                )}
              </div>
            </Land>

            <Land index={6} className="wgx-panel">
              <PanelHead icon={Trophy} title="Most Detected Species" accent="amber" />
              <div className="wgx-panel__body">
                {topSpecies.length > 0 ? (
                  <div className="wgx-rank">
                    {topSpecies.map((s, i) => (
                      <div className="wgx-rank__row" key={s.label}>
                        <span className="wgx-rank__num">{i + 1}</span>
                        <div>
                          <div className="wgx-rank__name">{s.label}</div>
                          <ProgressBar
                            percent={(s.count / maxSpeciesCount) * 100}
                            color={SPECIES_PAL[i % SPECIES_PAL.length]}
                            height={5}
                            delay={0.1 * i}
                          />
                        </div>
                        <span className="wgx-rank__count">{fmtNum(s.count)}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="wgx-empty"><Trophy size={22} /> No species records yet.</div>
                )}
              </div>
            </Land>
          </div>

          {/* ── Species distribution + risk donut ── */}
          <div className="wgx-grid wgx-grid--half">
            <Land index={7} className="wgx-panel">
              <PanelHead icon={BarChart3} title="Species Distribution" accent="blue" />
              <div className="wgx-chart">
                {speciesChart.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={speciesChart} margin={{ top: 8, right: 12, left: -14, bottom: 34 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--wg-line)" vertical={false} />
                      <XAxis dataKey="label" stroke="var(--wg-faint)"
                        tick={{ fontSize: 10.5, fill: 'var(--wg-faint)' }}
                        tickFormatter={v => String(v || '').toUpperCase()}
                        angle={-16} textAnchor="end" interval={0} />
                      <YAxis stroke="var(--wg-faint)" tick={{ fontSize: 11, fill: 'var(--wg-faint)' }} allowDecimals={false} tickLine={false} axisLine={false} />
                      <Tooltip content={<Tip />} />
                      <Bar dataKey="count" name="Detections" radius={[5, 5, 0, 0]} isAnimationActive animationDuration={800}>
                        {speciesChart.map((_, i) => (
                          <Cell key={i} fill={SPECIES_PAL[i % SPECIES_PAL.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="wgx-empty"><BarChart3 size={22} /> No detection records yet.</div>
                )}
              </div>
            </Land>

            <Land index={8} className="wgx-panel">
              <PanelHead icon={PieIcon} title="Risk Distribution" accent="red" />
              <div className="wgx-chart" style={{ display: 'flex', alignItems: 'center' }}>
                {riskPie.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={riskPie} dataKey="value" nameKey="name"
                        cx="50%" cy="50%" innerRadius="60%" outerRadius="88%"
                        paddingAngle={4} isAnimationActive animationDuration={900}>
                        {riskPie.map((e, i) => <Cell key={i} fill={e.color} />)}
                      </Pie>
                      <Tooltip content={<Tip />} />
                      <Legend iconSize={9}
                        formatter={v => <span style={{ color: 'var(--wg-muted)', fontSize: '0.76rem' }}>{v}</span>} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="wgx-empty"><PieIcon size={22} /> No threat events logged yet.</div>
                )}
              </div>
            </Land>
          </div>

          {/* ── Daily + monthly activity (from real events) ── */}
          <Reveal direction="up" className="wgx-grid wgx-grid--half">
            <div className="wgx-panel">
              <PanelHead icon={CalendarDays} title="Daily Detection Activity" accent="green"
                action={<span className="wgx-panel__hint">From event timestamps</span>} />
              <div className="wgx-chart">
                {dailySeries.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dailySeries} margin={{ top: 8, right: 10, left: -18, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--wg-line)" vertical={false} />
                      <XAxis dataKey="day" stroke="var(--wg-faint)" tick={{ fontSize: 10.5, fill: 'var(--wg-faint)' }} tickLine={false} axisLine={false} />
                      <YAxis stroke="var(--wg-faint)" tick={{ fontSize: 11, fill: 'var(--wg-faint)' }} allowDecimals={false} tickLine={false} axisLine={false} />
                      <Tooltip content={<Tip />} />
                      <Bar dataKey="count" name="Detections" fill="var(--wg-c3)" radius={[4, 4, 0, 0]} isAnimationActive animationDuration={700} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="wgx-empty"><CalendarDays size={22} /> No dated events available.</div>
                )}
              </div>
            </div>

            <div className="wgx-panel">
              <PanelHead icon={BarChart3} title="Monthly Detection Activity" accent="blue"
                action={<span className="wgx-panel__hint">Aggregated by month</span>} />
              <div className="wgx-chart">
                {monthlySeries.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlySeries} margin={{ top: 8, right: 10, left: -18, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--wg-line)" vertical={false} />
                      <XAxis dataKey="month" stroke="var(--wg-faint)" tick={{ fontSize: 10.5, fill: 'var(--wg-faint)' }} tickLine={false} axisLine={false} />
                      <YAxis stroke="var(--wg-faint)" tick={{ fontSize: 11, fill: 'var(--wg-faint)' }} allowDecimals={false} tickLine={false} axisLine={false} />
                      <Tooltip content={<Tip />} />
                      <Bar dataKey="count" name="Detections" fill="var(--wg-c5)" radius={[4, 4, 0, 0]} isAnimationActive animationDuration={700} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="wgx-empty"><BarChart3 size={22} /> No monthly activity yet.</div>
                )}
              </div>
            </div>
          </Reveal>

          {/* ── Species breakdown table ── */}
          <Land index={9} className="wgx-panel">
            <PanelHead icon={BarChart3} title="Species Risk &amp; Activity Breakdown" accent="amber"
              action={<span className="wgx-panel__hint">{speciesChart.length} species</span>} />
            <div className="wgx-tablewrap">
              <table className="wgx-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Species</th>
                    <th>Hazard Profile</th>
                    <th>Detections</th>
                    <th>Share of Total</th>
                  </tr>
                </thead>
                <tbody>
                  {speciesChart.length > 0 ? speciesChart.map((item, idx) => (
                    <tr key={idx}>
                      <td className="wgx-td-mono">{idx + 1}</td>
                      <td className="wgx-td-strong">{item.label}</td>
                      <td><span className={`wgx-badge ${badgeCls(item.hazard_level)}`}>{(item.hazard_level || 'LOW').toUpperCase()}</span></td>
                      <td className="wgx-td-mono" style={{ color: countColor(item.hazard_level) }}>{fmtNum(item.count)}</td>
                      <td>
                        <div className="wgx-share">
                          <ProgressBar percent={Number(item.percentage ?? 0)} color="var(--wg-accent)" height={4} delay={0.05 * idx} />
                          <span className="wgx-share__pct">{item.percentage ?? 0}%</span>
                        </div>
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan={5}>
                        <div className="wgx-empty"><BarChart3 size={22} /> No species data to display.</div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Land>
        </>
      )}
    </div>
  );
}
