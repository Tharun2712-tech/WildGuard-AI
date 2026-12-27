/**
 * WildGuard AI — Settings (Phase 7 redesign)
 * Route: /settings (protected)
 *
 * Sections:
 *   1. Detection Model        — GET /api/model/info (+ preserved POST /api/model/reload)
 *   2. Interface Preference    — ThemeContext dark/light (wg_theme persisted)
 *   3. Species Alert Rules     — GET/POST /api/alerts/configs (preserved payload),
 *                                per-species confidence/count/severity/enabled editing,
 *                                validation, Save + Cancel
 *
 * All logic, endpoints and payloads preserved verbatim from the prior page —
 * only the presentation layer was replaced.
 *
 * Tokens: --wg-* · Motion: Land · Toast: useToast
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle, Cpu, Moon, Palette, RotateCcw, Save,
  RefreshCw, Server, ShieldAlert, SlidersHorizontal, Sun,
} from 'lucide-react';
import { api } from '../services/api';
import { useTheme } from '../context/ThemeContext';
import Land from '../components/motion/Land';
import { useToast } from '../components/motion/Toast';
import './Workspace.css';

const cloneConfigs = (configs) => configs.map((config) => ({ ...config }));

/* ── shared panel header (Corbel accent-stripe style) ────────── */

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

export default function Settings() {
  const toast = useToast();
  const { theme, toggle } = useTheme();

  const [modelInfo,        setModelInfo]        = useState(null);
  const [configs,          setConfigs]          = useState([]);
  const [originalConfigs,  setOriginalConfigs]  = useState([]);
  const [loading,          setLoading]          = useState(true);
  const [saving,           setSaving]           = useState(false);
  const [reloading,        setReloading]        = useState(false);
  const [error,            setError]            = useState('');
  const [validationErrors, setValidationErrors] = useState({});

  /* ── load: GET /api/model/info + GET /api/alerts/configs (preserved) ── */
  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [model, alertConfigs] = await Promise.all([
        api.getModelInfo(),
        api.getAlertConfigs(),
      ]);
      const nextConfigs = Array.isArray(alertConfigs) ? cloneConfigs(alertConfigs) : [];
      setModelInfo(model || null);
      setConfigs(nextConfigs);
      setOriginalConfigs(cloneConfigs(nextConfigs));
    } catch (loadError) {
      const message = loadError?.response?.data?.detail
        || loadError?.message
        || 'Could not load settings.';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const dirty = useMemo(
    () => JSON.stringify(configs) !== JSON.stringify(originalConfigs),
    [configs, originalConfigs],
  );

  const change = (index, field, value) => {
    setConfigs((current) => current.map((config, configIndex) =>
      configIndex === index ? { ...config, [field]: value } : config,
    ));
    setValidationErrors((current) => {
      const next = { ...current };
      delete next[`${index}-${field}`];
      return next;
    });
  };

  /* ── validation (preserved ranges) ── */
  const validate = () => {
    const errors = {};
    configs.forEach((config, index) => {
      const confidence = Number(config.min_confidence);
      const count = Number(config.min_count);
      if (!Number.isFinite(confidence) || confidence < 0.1 || confidence > 1) {
        errors[`${index}-min_confidence`] = 'Confidence must be between 10% and 100%.';
      }
      if (!Number.isInteger(count) || count < 1 || count > 50) {
        errors[`${index}-min_count`] = 'Count must be between 1 and 50.';
      }
    });
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  /* ── save: POST /api/alerts/configure per species (preserved payload) ── */
  const saveChanges = async () => {
    if (!validate()) {
      toast.error('Resolve the invalid threshold values before saving.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await Promise.all(configs.map((config) => api.updateAlertConfig({
        species_name: config.species_name,
        min_confidence: Number(config.min_confidence),
        min_count: Number(config.min_count),
        severity: config.severity,
        is_enabled: Boolean(config.is_enabled),
      })));
      setOriginalConfigs(cloneConfigs(configs));
      toast.success('Species alert configurations saved.');
    } catch (saveError) {
      const message = saveError?.response?.data?.detail
        || saveError?.message
        || 'Could not save alert configurations.';
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  /* ── cancel restores original values (preserved) ── */
  const cancelChanges = () => {
    setConfigs(cloneConfigs(originalConfigs));
    setValidationErrors({});
    toast.info('Changes cancelled.');
  };

  /* ── reload model: POST /api/model/reload (preserved) ── */
  const reloadModel = async () => {
    setReloading(true);
    setError('');
    try {
      const response = await api.reloadModel();
      setModelInfo((current) => ({
        ...current,
        model_name: response.active_model,
        is_custom_trained: response.is_custom_model,
      }));
      toast.success('Detection model reloaded.');
    } catch (reloadError) {
      const message = reloadError?.response?.data?.detail
        || reloadError?.message
        || 'Could not reload the model.';
      setError(message);
      toast.error(message);
    } finally {
      setReloading(false);
    }
  };

  const enabledCount = configs.filter(c => Boolean(c.is_enabled)).length;

  return (
    <div className="wgx-page wgx-page--settings">

      {/* ── Header ── */}
      <Land index={0} className="wgx-header">
        <div>
          <div className="wgx-eyebrow"><span className="wgx-pulse" />System Configuration</div>
          <h1 className="wgx-title">Settings</h1>
          <p className="wgx-subtitle">Detection model, species alert rules and interface preferences</p>
        </div>
        <div className="wgx-head-right">
          {configs.length > 0 && (
            <span className={`wgx-chip ${dirty ? 'wgx-chip--danger' : 'wgx-chip--safe'}`}>
              <SlidersHorizontal size={12} /> {dirty ? 'Unsaved changes' : 'Rules in sync'}
            </span>
          )}
          <button type="button" className="wgx-btn" onClick={load} disabled={loading}>
            <RefreshCw size={13} className={loading ? 'wgx-spin' : ''} /> Refresh
          </button>
        </div>
      </Land>

      {error && (
        <div className="wgx-error" role="alert">
          <AlertTriangle size={15} /> {error}
          <button type="button" onClick={load}>Try Again</button>
        </div>
      )}

      {loading ? (
        <div className="wgx-panel"><div className="wgx-loading"><span className="wgx-spin" />Loading configuration…</div></div>
      ) : (
        <>
          {/* ── Top grid: model + interface preference ── */}
          <div className="wgx-grid wgx-grid--split wgx-settings-grid">

            <Land index={1} className="wgx-panel wgx-settings-panel wgx-settings-panel--model">
              <PanelHead icon={Cpu} title="Detection Model" accent="blue"
                action={
                  <button type="button" className="wgx-btn" onClick={reloadModel} disabled={reloading}>
                    <RefreshCw size={13} className={reloading ? 'wgx-spin' : ''} />
                    {reloading ? 'Reloading…' : 'Reload model'}
                  </button>
                } />
              {modelInfo ? (
                <div className="wgx-panel__body wgx-form">
                  <div className="wgx-identity wgx-settings__identity">
                    <span className="wgx-avatar wgx-settings__logo"><Cpu size={22} /></span>
                    <div className="wgx-settings__identity-copy">
                      <span className="wgx-settings__eyebrow">Active detection model</span>
                      <strong>{modelInfo.model_name || 'Model name unavailable'}</strong>
                      <span className="wgx-settings__description">
                        {modelInfo.is_custom_trained ? 'Custom fine-tuned model' : 'Configured detection model'}
                      </span>
                    </div>
                    <span className="wgx-settings__status"><i />Configured</span>
                  </div>

                  <div className="wgx-meta">
                    <div className="wgx-meta__cell">
                      <div className="wgx-meta__label"><Server size={12} /> Device</div>
                      <div className="wgx-meta__value">{modelInfo.device ? String(modelInfo.device).toUpperCase() : '—'}</div>
                    </div>
                    <div className="wgx-meta__cell">
                      <div className="wgx-meta__label"><ShieldAlert size={12} /> Output classes</div>
                      <div className="wgx-meta__value">
                        {modelInfo.class_count ?? (Array.isArray(modelInfo.classes_supported) ? modelInfo.classes_supported.length : '—')}
                      </div>
                    </div>
                    <div className="wgx-meta__cell">
                      <div className="wgx-meta__label"><Cpu size={12} /> Training mode</div>
                      <div className="wgx-meta__value">{modelInfo.is_custom_trained ? 'Custom' : 'Baseline'}</div>
                    </div>
                  </div>

                  {Array.isArray(modelInfo.classes_supported) && modelInfo.classes_supported.length > 0 && (
                    <div>
                      <div className="wgx-meta__label wgx-settings__species-label">
                        Supported species ({modelInfo.classes_supported.length})
                      </div>
                      <div className="wgx-row__species">
                        {modelInfo.classes_supported.map((species) => (
                          <span className="wgx-schip" key={species}>
                            {String(species).replace(/_/g, ' ')}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="wgx-empty"><Cpu size={22} />Model information unavailable.</div>
              )}
            </Land>

            <Land index={2} className="wgx-panel wgx-settings-panel wgx-settings-panel--preference">
              <PanelHead icon={Palette} title="Interface Preference" accent="green" />
              <div className="wgx-panel__body wgx-form">
                <div className="wgx-identity wgx-settings__identity">
                  <span className="wgx-avatar wgx-settings__logo">
                    {theme === 'dark' ? <Moon size={20} /> : <Sun size={20} />}
                  </span>
                  <div className="wgx-settings__identity-copy">
                    <span className="wgx-settings__eyebrow">Current appearance</span>
                    <strong>{theme === 'dark' ? 'Dark theme' : 'Light theme'}</strong>
                    <span className="wgx-settings__description">Saved on this device and applied across the app.</span>
                  </div>
                </div>

                <div className="wgx-seg wgx-settings__theme-switch" role="group" aria-label="Theme preference">
                  <button type="button" className={theme === 'dark' ? 'is-active' : ''}
                    aria-pressed={theme === 'dark'} onClick={() => theme !== 'dark' && toggle()}>
                    <Moon size={13} /> Dark
                  </button>
                  <button type="button" className={theme === 'light' ? 'is-active' : ''}
                    aria-pressed={theme === 'light'} onClick={() => theme !== 'light' && toggle()}>
                    <Sun size={13} /> Light
                  </button>
                </div>

                <p className="wgx-note wgx-settings__note">
                  Theme changes take effect immediately throughout WildGuard AI.
                </p>
              </div>
            </Land>
          </div>

          {/* ── Species alert rules ── */}
          <Land index={3} className="wgx-panel">
            <PanelHead
              icon={ShieldAlert}
              title="Species Alert Rules"
              accent="amber"
              action={
                configs.length > 0 ? (
                  <div className="wgx-actions">
                    <span className="wgx-chip wgx-chip--info">{enabledCount} / {configs.length} enabled</span>
                    <button type="button" className="wgx-btn" onClick={cancelChanges} disabled={!dirty || saving}>
                      <RotateCcw size={13} /> Cancel
                    </button>
                    <button type="button" className="wgx-btn wgx-btn--primary" onClick={saveChanges} disabled={!dirty || saving}>
                      {saving ? <RefreshCw size={13} className="wgx-spin" /> : <Save size={13} />}
                      {saving ? 'Saving…' : 'Save changes'}
                    </button>
                  </div>
                ) : null
              }
            />

            {configs.length === 0 ? (
              <div className="wgx-empty">
                <span className="wgx-empty__icon"><ShieldAlert size={26} /></span>
                <span className="wgx-empty__title">No Species Rules</span>
                <span className="wgx-empty__sub">No species alert configurations were returned by the backend.</span>
              </div>
            ) : (
              <div className="wgx-rowlist">
                {configs.map((config, index) => {
                  const speciesLabel = String(config.species_name || 'unknown');
                  return (
                    <div className="wgx-rule" key={config.id ?? config.species_name}>
                      <div className="wgx-rule__species">
                        <span className="wgx-avatar">{speciesLabel.charAt(0).toUpperCase()}</span>
                        <div style={{ minWidth: 0 }}>
                          <strong>{speciesLabel.replace(/_/g, ' ')}</strong>
                          <small>Species rule</small>
                        </div>
                      </div>

                      <div className="wgx-rule__conf">
                        <label htmlFor={`confidence-${index}`}>
                          Confidence <b>{Math.round(Number(config.min_confidence || 0) * 100)}%</b>
                        </label>
                        <input
                          id={`confidence-${index}`}
                          className="wgx-range"
                          type="range"
                          min="0.10"
                          max="1"
                          step="0.05"
                          value={config.min_confidence ?? 0.35}
                          onChange={(event) => change(index, 'min_confidence', Number(event.target.value))}
                        />
                        {validationErrors[`${index}-min_confidence`] && (
                          <small className="wgx-invalid">{validationErrors[`${index}-min_confidence`]}</small>
                        )}
                      </div>

                      <div className="wgx-fieldblock wgx-rule__count">
                        <label htmlFor={`count-${index}`}>Min count</label>
                        <input
                          id={`count-${index}`}
                          className="wgx-input"
                          type="number"
                          min="1"
                          max="50"
                          value={config.min_count ?? 1}
                          onChange={(event) => change(index, 'min_count', event.target.value)}
                        />
                        {validationErrors[`${index}-min_count`] && (
                          <small className="wgx-invalid">{validationErrors[`${index}-min_count`]}</small>
                        )}
                      </div>

                      <div className="wgx-fieldblock wgx-rule__sev">
                        <label htmlFor={`severity-${index}`}>Severity</label>
                        <select
                          id={`severity-${index}`}
                          className="wgx-select"
                          value={config.severity || 'LOW'}
                          onChange={(event) => change(index, 'severity', event.target.value)}
                        >
                          <option value="HIGH">HIGH</option>
                          <option value="MEDIUM">MEDIUM</option>
                          <option value="LOW">LOW</option>
                        </select>
                      </div>

                      <label className={`wgx-switch ${config.is_enabled ? '' : 'is-disabled'}`} style={{ opacity: 1 }}>
                        <input
                          type="checkbox"
                          checked={Boolean(config.is_enabled)}
                          onChange={(event) => change(index, 'is_enabled', event.target.checked)}
                        />
                        <i />
                        <b>{config.is_enabled ? 'Enabled' : 'Disabled'}</b>
                      </label>
                    </div>
                  );
                })}
              </div>
            )}
          </Land>
        </>
      )}
    </div>
  );
}
