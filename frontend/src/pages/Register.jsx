/**
 * WildGuard AI — Register + OTP verification (Phase 8 redesign)
 * Route: /register (public)
 *
 * Auth contracts preserved exactly:
 *   POST /api/auth/register    — JSON { username, email, password }
 *     → { requires_otp, ntfy_topic, message } drives the OTP step
 *   POST /api/auth/verify-otp — JSON { username, otp }
 *     → success navigates to /login (preserved flow)
 *   POST /api/auth/resend-otp  — JSON { username } → 30s cooldown (preserved)
 *
 * OTP cannot be bypassed: step 2 only appears when the backend
 * responds with requires_otp, and verification always round-trips
 * the real endpoint.
 *
 * Tokens: --wg-* · Motion: Land + motion/react · Toast: useToast
 */

import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle, ArrowLeft, ArrowRight, AtSign, CheckCircle2, Eye,
  EyeOff, KeyRound, Lock, Mail, RotateCw, Shield, Smartphone, Timer, User,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useToast } from '../components/motion/Toast';
import Land from '../components/motion/Land';
import './Authentication.css';

/* ── field primitive ──────────────────────────────────────────── */

function AuthField({
  id, label, icon: Icon, type = 'text', value, onChange,
  placeholder, autoComplete, showPassword, onToggle, invalid,
}) {
  return (
    <div className="wg-auth__field">
      <label htmlFor={id}>{label}</label>
      <div>
        <Icon size={16} aria-hidden="true" />
        <input
          id={id}
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-invalid={invalid ? 'true' : undefined}
        />
        {onToggle && (
          <button type="button" onClick={onToggle}
            aria-label={showPassword ? 'Hide password' : 'Show password'}>
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        )}
      </div>
    </div>
  );
}

function AuthMessage({ type, message, reduceMotion }) {
  const Icon = type === 'success' ? CheckCircle2 : AlertTriangle;
  return (
    <motion.div
      className={`wg-auth__message wg-auth__message--${type}`}
      role={type === 'error' ? 'alert' : 'status'}
      initial={reduceMotion ? false : { opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <Icon size={15} />
      <span>{message}</span>
    </motion.div>
  );
}

/* ── page ────────────────────────────────────────────────────── */

export default function Register() {
  const navigate = useNavigate();
  const toast = useToast();
  const reduceMotion = useReducedMotion();

  const [step, setStep] = useState(1);           // 1 = details · 2 = OTP
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [ntfyTopic, setNtfyTopic] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [resendSeconds, setResendSeconds] = useState(0);

  const otpRefs = useRef([]);

  /* Preserved resend cooldown ticker */
  useEffect(() => {
    if (resendSeconds <= 0) return undefined;
    const timer = window.setTimeout(() => setResendSeconds((s) => s - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [resendSeconds]);

  /* Preserved validation rules (also surfaced as live hints) */
  const validateRegistration = () => {
    if (!username.trim() || !email.trim() || !password || !confirmPassword) {
      return 'Complete every registration field.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return 'Enter a valid email address.';
    }
    if (password !== confirmPassword) {
      return 'Passwords do not match.';
    }
    if (password.length < 6) {
      return 'Password must be at least 6 characters.';
    }
    return '';
  };

  /* ── POST /api/auth/register (preserved JSON payload + response handling) ── */
  const handleRegister = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    const validationError = validateRegistration();
    if (validationError) {
      setError(validationError);
      toast.error(validationError);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.trim(),
          email: email.trim(),
          password,
        }),
      });
      const data = await response.json();

      if (!response.ok) {
        const message = data.detail || 'Registration failed';
        setError(message);
        toast.error(message);
        return;
      }

      if (data.requires_otp) {
        setNtfyTopic(data.ntfy_topic || `wildguard-${username.toLowerCase()}`);
        setSuccess(data.message);
        setStep(2);
        setResendSeconds(30);
        toast.info(data.message || 'OTP verification required.');
        window.setTimeout(() => otpRefs.current[0]?.focus(), 250);
      } else {
        setSuccess(data.message);
        toast.success(data.message || 'Registration completed.');
        window.setTimeout(() => navigate('/login'), 1800);
      }
    } catch (registrationError) {
      const message = 'Could not reach the backend.';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  /* ── POST /api/auth/verify-otp (preserved; 6-digit gate enforced) ── */
  const handleVerify = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (!/^\d{6}$/.test(otp)) {
      const message = 'Enter the 6-digit OTP.';
      setError(message);
      toast.error(message);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, otp }),
      });
      const data = await response.json();

      if (!response.ok) {
        const message = data.detail || 'Verification failed';
        setError(message);
        toast.error(message);
        return;
      }
      setSuccess(data.message);
      toast.success(data.message || 'Verification completed.');
      window.setTimeout(() => navigate('/login'), 1800);
    } catch (verificationError) {
      const message = 'Could not reach the backend.';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  /* ── POST /api/auth/resend-otp (preserved; cooldown respected) ── */
  const handleResend = async () => {
    if (resendSeconds > 0 || loading) return;
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const response = await fetch('/api/auth/resend-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username }),
      });
      const data = await response.json();
      if (!response.ok) {
        const message = data.detail || 'Resend failed';
        setError(message);
        toast.error(message);
        return;
      }
      setSuccess(data.message);
      setResendSeconds(30);
      toast.success(data.message || 'A new OTP was sent.');
    } catch (resendError) {
      const message = 'Could not reach the backend.';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  /* Segmented OTP input: single `otp` string, digits only, auto-advance */
  const setOtpDigit = (index, raw) => {
    const digit = raw.replace(/\D/g, '').slice(-1);
    const next = otp.split('');
    next[index] = digit;
    const joined = next.join('').replace(/\D/g, '').slice(0, 6);
    setOtp(joined);
    if (digit && index < 5) otpRefs.current[index + 1]?.focus();
  };

  const onOtpKeyDown = (index, event) => {
    if (event.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const onOtpPaste = (event) => {
    const pasted = (event.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    event.preventDefault();
    setOtp(pasted);
    otpRefs.current[Math.min(pasted.length, 5)]?.focus();
  };

  const pwLong  = password.length >= 6;
  const pwMatch = password.length > 0 && password === confirmPassword;

  return (
    <main className="wg-auth">
      <div className="wg-auth__mesh" aria-hidden="true" />

      <div className="wg-auth__layout wg-auth__layout--register">

        {/* ── Brand + hero ── */}
        <Land index={0} className="wg-auth__brand">
          <motion.div
            className="wg-auth__brand-mark"
            initial={reduceMotion ? false : { scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: reduceMotion ? 0 : 0.55, ease: [0.16, 1, 0.3, 1] }}
          >
            <Shield size={28} />
          </motion.div>

          <div>
            <strong>WildGuard <b>AI</b></strong>
            <span>Wildlife intrusion monitoring · Karnataka deployment</span>
          </div>

          <div className="wg-auth__hero">
            <h2 className="wg-auth__hero-title">Create your operator account</h2>
            <p className="wg-auth__hero-sub">
              Registration is verified with a one-time code delivered over ntfy
              notifications, keeping alert delivery trusted from the first sign-in.
            </p>
            <ul className="wg-auth__hero-points">
              <li><KeyRound size={14} /> OTP-verified onboarding over your ntfy topic</li>
              <li><Smartphone size={14} /> Intrusion alerts pushed to SMS, email and ntfy</li>
              <li><Shield size={14} /> JWT-protected access to every workspace route</li>
            </ul>
          </div>
        </Land>

        {/* ── Card (details / OTP) ── */}
        <Land index={1} className="wg-auth__card">
          <div className="wg-auth__card-head">
            <span>{step === 1 ? <User size={11} /> : <Smartphone size={11} />}
              {step === 1 ? 'New account' : 'Identity verification'}
            </span>
            <h1>{step === 1 ? 'Create account' : 'Verify OTP'}</h1>
            <p>{step === 1
              ? 'Set up your WildGuard workspace'
              : 'Enter the six-digit ntfy notification code'}</p>

            <div className="wg-auth__steps" aria-hidden="true">
              <span className={`wg-auth__step ${step === 1 ? 'is-active' : 'is-done'}`}>
                <i>1</i> Details
              </span>
              <span className="wg-auth__step-rule" />
              <span className={`wg-auth__step ${step === 2 ? 'is-active' : ''}`}>
                <i>2</i> Verify
              </span>
            </div>
          </div>

          {step === 1 ? (
            <form onSubmit={handleRegister} noValidate>
              <AuthField id="register-username" label="Username" icon={User}
                value={username} onChange={setUsername}
                placeholder="Choose a username" autoComplete="username" />

              <AuthField id="register-email" label="Email address" icon={Mail}
                type="email" value={email} onChange={setEmail}
                placeholder="you@example.com" autoComplete="email" />

              <AuthField id="register-password" label="Password" icon={Lock}
                type={showPassword ? 'text' : 'password'}
                value={password} onChange={setPassword}
                placeholder="Minimum 6 characters" autoComplete="new-password"
                showPassword={showPassword}
                onToggle={() => setShowPassword((v) => !v)} />

              <AuthField id="register-confirm" label="Confirm password" icon={AtSign}
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword} onChange={setConfirmPassword}
                placeholder="Repeat password" autoComplete="new-password" />

              <div className="wg-auth__hints" aria-hidden="true">
                <span className={`wg-auth__hint ${pwLong ? 'is-ok' : ''}`}>
                  <CheckCircle2 size={11} /> 6+ characters
                </span>
                <span className={`wg-auth__hint ${pwMatch ? 'is-ok' : ''}`}>
                  <CheckCircle2 size={11} /> Passwords match
                </span>
              </div>

              {error   && <AuthMessage type="error"   message={error}   reduceMotion={reduceMotion} />}
              {success && <AuthMessage type="success" message={success} reduceMotion={reduceMotion} />}

              <button type="submit" className="wg-auth__submit" disabled={loading}>
                {loading
                  ? <><span className="wg-auth__spinner" /> Creating account…</>
                  : <>Create account <ArrowRight size={16} /></>}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerify} noValidate>
              <div className="wg-auth__otp-guide">
                <div><Smartphone size={16} /> ntfy verification</div>
                <ol>
                  <li>Open ntfy and subscribe to the topic below.</li>
                  <li>Use the 6-digit code from the latest notification.</li>
                </ol>
                <code>{ntfyTopic}</code>
              </div>

              <div className="wg-auth__otp">
                <label htmlFor="otp-code">6-digit OTP</label>
                <div className="wg-auth__otp-boxes">
                  {[0, 1, 2, 3, 4, 5].map((index) => (
                    <input
                      key={index}
                      ref={(el) => { otpRefs.current[index] = el; }}
                      className={`wg-auth__otp-box ${otp[index] ? 'wg-auth__otp-box--filled' : ''}`}
                      id={index === 0 ? 'otp-code' : `otp-code-${index}`}
                      type="text"
                      inputMode="numeric"
                      autoComplete={index === 0 ? 'one-time-code' : 'off'}
                      value={otp[index] ?? ''}
                      maxLength={1}
                      aria-label={`OTP digit ${index + 1}`}
                      onChange={(event) => setOtpDigit(index, event.target.value)}
                      onKeyDown={(event) => onOtpKeyDown(index, event)}
                      onPaste={onOtpPaste}
                    />
                  ))}
                </div>
              </div>

              {error   && <AuthMessage type="error"   message={error}   reduceMotion={reduceMotion} />}
              {success && <AuthMessage type="success" message={success} reduceMotion={reduceMotion} />}

              <button type="submit" className="wg-auth__submit" disabled={loading || otp.length !== 6}>
                {loading
                  ? <><span className="wg-auth__spinner" /> Verifying…</>
                  : <>Verify and continue <ArrowRight size={16} /></>}
              </button>

              <button type="button" className="wg-auth__resend"
                onClick={handleResend} disabled={loading || resendSeconds > 0}>
                {resendSeconds > 0
                  ? <span className="wg-auth__resend-count"><Timer size={12} /> Resend available in {resendSeconds}s</span>
                  : <><RotateCw size={13} /> Resend OTP via ntfy</>}
              </button>
            </form>
          )}

          <div className="wg-auth__foot">
            {step === 1 ? (
              <>
                <span>Already have an account?</span>
                <Link to="/login"><ArrowLeft size={13} /> Sign in</Link>
              </>
            ) : (
              <button type="button" className="wg-auth__back" onClick={() => setStep(1)}>
                <ArrowLeft size={13} /> Change registration details
              </button>
            )}
          </div>
        </Land>

        <Land index={2} className="wg-auth__footer">
          WildGuard AI · Karnataka wildlife monitoring
        </Land>
      </div>
    </main>
  );
}
