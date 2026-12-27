/**
 * WildGuard AI — Profile & Notifications (Phase 7 redesign)
 * Route: /profile (protected)
 *
 * Panels:
 *   1. Personal Information   — GET /api/auth/me · PUT /api/user/profile (preserved payload)
 *   2. Email Notifications   — PUT /api/user/settings/email · POST /api/user/test-email
 *   3. SMS Notifications      — PUT /api/user/settings/sms   · POST /api/user/test-sms
 *   4. Secondary Contact      — PUT /api/user/settings/secondary-contact
 *   5. Security               — POST /api/auth/change-password
 *
 * Notification preferences are loaded from GET /api/user/settings.
 * Every request, payload, response handling and toast notification from the
 * prior page is preserved verbatim — only the presentation layer changed.
 *
 * Tokens: --wg-* · Motion: Land · Toast: useToast
 */

import React, { useEffect, useState } from 'react';
import {
  AlertCircle, Bell, Eye, EyeOff, Mail, MessageSquareText,
  Phone, Save, Shield, User, Users, RotateCcw, Send,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import Land from '../components/motion/Land';
import { useToast } from '../components/motion/Toast';
import './Workspace.css';

const EMPTY_PROFILE = {
  username: '',
  email: '',
  fullName: '',
  phone: '',
  organization: '',
  designation: '',
};

/* ── shared panel header ─────────────────────────────────────── */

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

/* ── field primitives ────────────────────────────────────────── */

function TextField({ label, value, onChange, placeholder, disabled = false }) {
  return (
    <div className="wgx-fieldblock">
      <label>{label}</label>
      <input
        className="wgx-input"
        type="text"
        value={value}
        onChange={(event) => onChange?.(event.target.value)}
        placeholder={placeholder}
        disabled={disabled}
      />
    </div>
  );
}

function PasswordField({ label, value, visible, onToggle, onChange }) {
  return (
    <div className="wgx-fieldblock">
      <label>{label}</label>
      <div className="wgx-pw">
        <input
          className="wgx-input"
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
        <button type="button" onClick={onToggle} aria-label={visible ? `Hide ${label}` : `Show ${label}`}>
          {visible ? <EyeOff size={15} /> : <Eye size={15} />}
        </button>
      </div>
    </div>
  );
}

function ToggleRow({ label, checked, onChange, disabled = false }) {
  return (
    <label className={`wgx-switch ${disabled ? 'is-disabled' : ''}`} style={{ opacity: 1 }}>
      <span>{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        disabled={disabled}
      />
      <i />
    </label>
  );
}

/* ── page ────────────────────────────────────────────────────── */

export default function ProfileSettings() {
  const { user } = useAuth();
  const toast = useToast();

  const [loading,      setLoading]      = useState(true);
  const [saving,       setSaving]       = useState(false);
  const [testingSms,   setTestingSms]   = useState(false);
  const [testingEmail, setTestingEmail] = useState(false);
  const [error,        setError]        = useState('');

  const [profile,         setProfile]         = useState(EMPTY_PROFILE);
  const [originalProfile, setOriginalProfile] = useState(EMPTY_PROFILE);

  const [smsSettings, setSmsSettings] = useState({
    enabled: false,
    phoneNumber: '',
    countryCode: '+91',
    provider: 'twilio',
  });
  const [emailSettings, setEmailSettings] = useState({
    enabled: true,
    primaryEmail: '',
    alertsEnabled: true,
    dailyDigest: false,
    weeklyReport: true,
  });
  const [secondaryContact, setSecondaryContact] = useState({
    enabled: false,
    name: '',
    relationship: 'colleague',
    email: '',
    phone: '',
    countryCode: '+91',
    notifyOnHighAlerts: true,
    notifyOnCritical: true,
  });
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  const [testResponse, setTestResponse] = useState({
    sms: '', smsBad: false, email: '', emailBad: false,
  });

  const profileDirty = JSON.stringify(profile) !== JSON.stringify(originalProfile);

  /* ── load: GET /api/auth/me + GET /api/user/settings (preserved) ── */
  const fetchProfile = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.getMe();
      const nextProfile = {
        username: response.username || '',
        email: response.email || '',
        fullName: response.full_name || '',
        phone: response.phone || '',
        organization: response.organization || '',
        designation: response.designation || '',
      };
      setProfile(nextProfile);
      setOriginalProfile(nextProfile);

      try {
        const settings = await api.getUserSettings();
        if (settings.sms_settings) {
          setSmsSettings({
            enabled: Boolean(settings.sms_settings.enabled),
            phoneNumber: settings.sms_settings.phone_number || '',
            countryCode: settings.sms_settings.country_code || '+91',
            provider: settings.sms_settings.provider || 'twilio',
          });
        }
        if (settings.email_settings) {
          setEmailSettings({
            enabled: settings.email_settings.enabled !== false,
            primaryEmail: settings.email_settings.primary_email || response.email || '',
            alertsEnabled: settings.email_settings.alerts_enabled !== false,
            dailyDigest: Boolean(settings.email_settings.daily_digest),
            weeklyReport: settings.email_settings.weekly_report !== false,
          });
        }
        if (settings.secondary_contact) {
          setSecondaryContact({
            enabled: Boolean(settings.secondary_contact.enabled),
            name: settings.secondary_contact.name || '',
            relationship: settings.secondary_contact.relationship || 'colleague',
            email: settings.secondary_contact.email || '',
            phone: settings.secondary_contact.phone || '',
            countryCode: settings.secondary_contact.country_code || '+91',
            notifyOnHighAlerts: settings.secondary_contact.notify_on_high_alerts !== false,
            notifyOnCritical: settings.secondary_contact.notify_on_critical !== false,
          });
        }
      } catch (settingsError) {
        console.warn('Notification settings unavailable:', settingsError);
      }
    } catch (loadError) {
      const message = loadError?.response?.data?.detail
        || loadError?.message
        || 'Failed to load profile';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchProfile(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── save profile: PUT /api/user/profile (preserved payload) ── */
  const saveProfile = async () => {
    setSaving(true);
    setError('');
    try {
      const response = await api.updateProfile({
        full_name: profile.fullName,
        phone: profile.phone,
        organization: profile.organization,
        designation: profile.designation,
      });
      const savedProfile = response?.user ? {
        username: response.user.username || profile.username,
        email: response.user.email || profile.email,
        fullName: response.user.full_name || '',
        phone: response.user.phone || '',
        organization: response.user.organization || '',
        designation: response.user.designation || '',
      } : profile;
      setProfile(savedProfile);
      setOriginalProfile(savedProfile);
      toast.success(response?.message || 'Profile updated successfully.');
    } catch (saveError) {
      const message = saveError?.response?.data?.detail
        || saveError?.message
        || 'Failed to update profile';
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const cancelProfile = () => {
    setProfile({ ...originalProfile });
    toast.info('Profile changes cancelled.');
  };

  /* ── SMS settings: PUT /api/user/settings/sms (preserved) ── */
  const saveSMSSettings = async () => {
    setSaving(true);
    setError('');
    try {
      const response = await api.updateSMSSettings({
        enabled: smsSettings.enabled,
        phone_number: smsSettings.phoneNumber,
        country_code: smsSettings.countryCode,
        provider: smsSettings.provider,
      });
      toast.success(response?.message || 'SMS settings saved successfully.');
    } catch (saveError) {
      const message = saveError?.response?.data?.detail
        || saveError?.message
        || 'Failed to save SMS settings';
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  /* ── Email settings: PUT /api/user/settings/email (preserved) ── */
  const saveEmailSettings = async () => {
    setSaving(true);
    setError('');
    try {
      const response = await api.updateEmailSettings({
        enabled: emailSettings.enabled,
        primary_email: emailSettings.primaryEmail,
        alerts_enabled: emailSettings.alertsEnabled,
        daily_digest: emailSettings.dailyDigest,
        weekly_report: emailSettings.weeklyReport,
      });
      toast.success(response?.message || 'Email settings saved successfully.');
    } catch (saveError) {
      const message = saveError?.response?.data?.detail
        || saveError?.message
        || 'Failed to save email settings';
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  /* ── Secondary contact: PUT /api/user/settings/secondary-contact (preserved) ── */
  const saveSecondaryContact = async () => {
    setSaving(true);
    setError('');
    try {
      const response = await api.updateSecondaryContact({
        enabled: secondaryContact.enabled,
        name: secondaryContact.name,
        relationship: secondaryContact.relationship,
        email: secondaryContact.email,
        phone: secondaryContact.phone,
        country_code: secondaryContact.countryCode,
        notify_on_high_alerts: secondaryContact.notifyOnHighAlerts,
        notify_on_critical: secondaryContact.notifyOnCritical,
      });
      toast.success(response?.message || 'Secondary contact saved successfully.');
    } catch (saveError) {
      const message = saveError?.response?.data?.detail
        || saveError?.message
        || 'Failed to save secondary contact';
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  /* ── change password: POST /api/auth/change-password (preserved) ── */
  const changePassword = async () => {
    setError('');
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      const message = 'New passwords do not match';
      setError(message);
      toast.error(message);
      return;
    }
    if (passwordData.newPassword.length < 3) {
      const message = 'Password must be at least 3 characters';
      setError(message);
      toast.error(message);
      return;
    }

    setSaving(true);
    try {
      const response = await api.changePassword(passwordData.currentPassword, passwordData.newPassword);
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success(response?.message || 'Password changed successfully.');
    } catch (saveError) {
      const message = saveError?.response?.data?.detail
        || saveError?.message
        || 'Failed to change password';
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  /* ── test SMS: POST /api/user/test-sms (preserved; real response shown) ── */
  const testSMS = async () => {
    setTestingSms(true);
    setTestResponse((current) => ({ ...current, sms: '', smsBad: false }));
    setError('');
    try {
      const response = await api.testSMS();
      const message = response?.message || 'Test SMS sent successfully.';
      setTestResponse((current) => ({ ...current, sms: message, smsBad: false }));
      toast.success(message);
    } catch (testError) {
      const message = testError?.response?.data?.detail
        || testError?.message
        || 'Failed to send test SMS.';
      setTestResponse((current) => ({ ...current, sms: message, smsBad: true }));
      setError(message);
      toast.error(message);
    } finally {
      setTestingSms(false);
    }
  };

  /* ── test email: POST /api/user/test-email (preserved; real response shown) ── */
  const testEmail = async () => {
    setTestingEmail(true);
    setTestResponse((current) => ({ ...current, email: '', emailBad: false }));
    setError('');
    try {
      const response = await api.testEmail();
      const message = response?.message || 'Test email sent successfully.';
      setTestResponse((current) => ({ ...current, email: message, emailBad: false }));
      toast.success(message);
    } catch (testError) {
      const message = testError?.response?.data?.detail
        || testError?.message
        || 'Failed to send test email.';
      setTestResponse((current) => ({ ...current, email: message, emailBad: true }));
      setError(message);
      toast.error(message);
    } finally {
      setTestingEmail(false);
    }
  };

  if (loading) {
    return (
      <div className="wgx-page wgx-page--profile">
        <div className="wgx-panel"><div className="wgx-loading"><span className="wgx-spin" />Loading profile…</div></div>
      </div>
    );
  }

  return (
    <div className="wgx-page wgx-page--profile">

      {/* ── Header ── */}
      <Land index={0} className="wgx-header">
        <div>
          <div className="wgx-eyebrow"><span className="wgx-pulse" />Account Workspace</div>
          <h1 className="wgx-title">Profile &amp; Notifications</h1>
          <p className="wgx-subtitle">Manage account details and alert delivery preferences</p>
        </div>
        <div className="wgx-head-right">
          {user?.username && <span className="wgx-chip wgx-chip--info"><User size={12} /> @{user.username}</span>}
          <button type="button" className="wgx-btn" onClick={fetchProfile} disabled={loading}>
            <RotateCcw size={13} /> Reload
          </button>
        </div>
      </Land>

      {error && (
        <div className="wgx-error" role="alert"><AlertCircle size={15} /> {error}</div>
      )}

      <div className="wgx-layout">

        {/* ── Main column ── */}
        <div className="wgx-grid wgx-grid--full">

          {/* Personal information */}
          <Land index={1} className="wgx-panel">
            <PanelHead icon={User} title="Personal Information" accent="green"
              action={profileDirty ? <span className="wgx-chip wgx-chip--danger">Unsaved changes</span> : null} />
            <div className="wgx-panel__body wgx-form">
              <div className="wgx-identity">
                <span className="wgx-avatar">
                  {(profile.fullName || profile.username || 'WG').slice(0, 2).toUpperCase()}
                </span>
                <div>
                  <strong>{profile.fullName || profile.username}</strong>
                  <small>{profile.designation || 'WildGuard account'}</small>
                </div>
              </div>

              <div className="wgx-fields">
                <TextField label="Username" value={profile.username} disabled />
                <TextField label="Email" value={profile.email} disabled />
                <TextField label="Full name" value={profile.fullName}
                  onChange={(value) => setProfile({ ...profile, fullName: value })}
                  placeholder="Enter full name" />
                <TextField label="Phone number" value={profile.phone}
                  onChange={(value) => setProfile({ ...profile, phone: value })}
                  placeholder="+91 9876543210" />
                <TextField label="Organization" value={profile.organization}
                  onChange={(value) => setProfile({ ...profile, organization: value })}
                  placeholder="Organization" />
                <TextField label="Designation" value={profile.designation}
                  onChange={(value) => setProfile({ ...profile, designation: value })}
                  placeholder="Designation" />
              </div>

              <div className="wgx-foot">
                <button type="button" className="wgx-btn" onClick={cancelProfile} disabled={!profileDirty || saving}>
                  <RotateCcw size={13} /> Cancel
                </button>
                <button type="button" className="wgx-btn wgx-btn--primary" onClick={saveProfile} disabled={saving || !profileDirty}>
                  <Save size={13} /> {saving ? 'Saving…' : 'Save profile'}
                </button>
              </div>
            </div>
          </Land>

          {/* Email notifications + test */}
          <Land index={2} className="wgx-panel">
            <PanelHead icon={Mail} title="Email Notifications" accent="blue"
              action={<span className="wgx-chip">{emailSettings.enabled ? 'Enabled' : 'Disabled'}</span>} />
            <div className="wgx-panel__body wgx-form">
              <ToggleRow label="Enable email notifications"
                checked={emailSettings.enabled}
                onChange={(checked) => setEmailSettings({ ...emailSettings, enabled: checked })} />

              <div className="wgx-fields wgx-fields--single">
                <TextField label="Primary email" value={emailSettings.primaryEmail}
                  onChange={(value) => setEmailSettings({ ...emailSettings, primaryEmail: value })}
                  disabled={!emailSettings.enabled} />
              </div>

              <div className="wgx-form" style={{ gap: '0.55rem' }}>
                <ToggleRow label="Wildlife detection alerts" checked={emailSettings.alertsEnabled}
                  disabled={!emailSettings.enabled}
                  onChange={(checked) => setEmailSettings({ ...emailSettings, alertsEnabled: checked })} />
                <ToggleRow label="Daily summary digest" checked={emailSettings.dailyDigest}
                  disabled={!emailSettings.enabled}
                  onChange={(checked) => setEmailSettings({ ...emailSettings, dailyDigest: checked })} />
                <ToggleRow label="Weekly report" checked={emailSettings.weeklyReport}
                  disabled={!emailSettings.enabled}
                  onChange={(checked) => setEmailSettings({ ...emailSettings, weeklyReport: checked })} />
              </div>

              {testResponse.email && (
                <div className={`wgx-testresp ${testResponse.emailBad ? 'wgx-testresp--bad' : ''}`} role="status">
                  <Mail size={13} style={{ flexShrink: 0, marginTop: 1 }} /> {testResponse.email}
                </div>
              )}

              <div className="wgx-foot">
                <button type="button" className="wgx-btn" onClick={testEmail}
                  disabled={testingEmail || saving || !emailSettings.enabled}>
                  <Send size={13} /> {testingEmail ? 'Testing…' : 'Send test email'}
                </button>
                <button type="button" className="wgx-btn wgx-btn--primary" onClick={saveEmailSettings} disabled={saving}>
                  <Save size={13} /> Save email settings
                </button>
              </div>
            </div>
          </Land>

          {/* SMS notifications + test */}
          <Land index={3} className="wgx-panel">
            <PanelHead icon={Phone} title="SMS Notifications" accent="amber"
              action={<span className="wgx-chip">{smsSettings.enabled ? 'Enabled' : 'Disabled'}</span>} />
            <div className="wgx-panel__body wgx-form">
              <ToggleRow label="Enable SMS notifications"
                checked={smsSettings.enabled}
                onChange={(checked) => setSmsSettings({ ...smsSettings, enabled: checked })} />

              <div className="wgx-phonepair">
                <TextField label="Country code" value={smsSettings.countryCode}
                  onChange={(value) => setSmsSettings({ ...smsSettings, countryCode: value })}
                  disabled={!smsSettings.enabled} />
                <TextField label="Phone number" value={smsSettings.phoneNumber}
                  onChange={(value) => setSmsSettings({ ...smsSettings, phoneNumber: value })}
                  disabled={!smsSettings.enabled} placeholder="9876543210" />
              </div>

              {testResponse.sms && (
                <div className={`wgx-testresp ${testResponse.smsBad ? 'wgx-testresp--bad' : ''}`} role="status">
                  <MessageSquareText size={13} style={{ flexShrink: 0, marginTop: 1 }} /> {testResponse.sms}
                </div>
              )}

              <div className="wgx-foot">
                <button type="button" className="wgx-btn" onClick={testSMS}
                  disabled={testingSms || saving || !smsSettings.enabled}>
                  <Send size={13} /> {testingSms ? 'Testing…' : 'Send test SMS'}
                </button>
                <button type="button" className="wgx-btn wgx-btn--primary" onClick={saveSMSSettings} disabled={saving}>
                  <Save size={13} /> Save SMS settings
                </button>
              </div>
            </div>
          </Land>
        </div>

        {/* ── Side column ── */}
        <div className="wgx-grid wgx-grid--full">

          {/* Secondary contact */}
          <Land index={4} className="wgx-panel">
            <PanelHead icon={Users} title="Secondary Contact" accent="green" />
            <div className="wgx-panel__body wgx-form">
              <ToggleRow label="Enable secondary contact"
                checked={secondaryContact.enabled}
                onChange={(checked) => setSecondaryContact({ ...secondaryContact, enabled: checked })} />

              <div className="wgx-fields wgx-fields--single">
                <TextField label="Contact name" value={secondaryContact.name}
                  onChange={(value) => setSecondaryContact({ ...secondaryContact, name: value })}
                  disabled={!secondaryContact.enabled} />

                <div className="wgx-fieldblock">
                  <label>Relationship</label>
                  <select className="wgx-select" value={secondaryContact.relationship}
                    onChange={(event) => setSecondaryContact({ ...secondaryContact, relationship: event.target.value })}
                    disabled={!secondaryContact.enabled}>
                    <option value="colleague">Colleague</option>
                    <option value="supervisor">Supervisor</option>
                    <option value="manager">Manager</option>
                    <option value="family">Family member</option>
                    <option value="friend">Friend</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <TextField label="Email" value={secondaryContact.email}
                  onChange={(value) => setSecondaryContact({ ...secondaryContact, email: value })}
                  disabled={!secondaryContact.enabled} />
                <TextField label="Phone" value={secondaryContact.phone}
                  onChange={(value) => setSecondaryContact({ ...secondaryContact, phone: value })}
                  disabled={!secondaryContact.enabled} />
              </div>

              <div className="wgx-form" style={{ gap: '0.55rem' }}>
                <ToggleRow label="Notify on high alerts" checked={secondaryContact.notifyOnHighAlerts}
                  disabled={!secondaryContact.enabled}
                  onChange={(checked) => setSecondaryContact({ ...secondaryContact, notifyOnHighAlerts: checked })} />
                <ToggleRow label="Notify on critical alerts" checked={secondaryContact.notifyOnCritical}
                  disabled={!secondaryContact.enabled}
                  onChange={(checked) => setSecondaryContact({ ...secondaryContact, notifyOnCritical: checked })} />
              </div>

              <div className="wgx-foot">
                <button type="button" className="wgx-btn wgx-btn--primary" onClick={saveSecondaryContact} disabled={saving}>
                  <Save size={13} /> Save contact
                </button>
              </div>
            </div>
          </Land>

          {/* Security */}
          <Land index={5} className="wgx-panel">
            <PanelHead icon={Shield} title="Security" accent="red" />
            <div className="wgx-panel__body wgx-form">
              <PasswordField label="Current password" value={passwordData.currentPassword}
                visible={showPasswords.current}
                onToggle={() => setShowPasswords({ ...showPasswords, current: !showPasswords.current })}
                onChange={(value) => setPasswordData({ ...passwordData, currentPassword: value })} />
              <PasswordField label="New password" value={passwordData.newPassword}
                visible={showPasswords.new}
                onToggle={() => setShowPasswords({ ...showPasswords, new: !showPasswords.new })}
                onChange={(value) => setPasswordData({ ...passwordData, newPassword: value })} />
              <PasswordField label="Confirm password" value={passwordData.confirmPassword}
                visible={showPasswords.confirm}
                onToggle={() => setShowPasswords({ ...showPasswords, confirm: !showPasswords.confirm })}
                onChange={(value) => setPasswordData({ ...passwordData, confirmPassword: value })} />

              <div className="wgx-foot">
                <button type="button" className="wgx-btn wgx-btn--primary" onClick={changePassword}
                  disabled={saving || !passwordData.currentPassword || !passwordData.newPassword}>
                  <Shield size={13} /> Change password
                </button>
              </div>
            </div>
          </Land>
        </div>
      </div>
    </div>
  );
}
