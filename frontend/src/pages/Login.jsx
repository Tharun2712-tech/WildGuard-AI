/**
 * WildGuard AI — Login (Phase 8 redesign)
 * Route: /login (public)
 *
 * Auth contract preserved exactly:
 *   POST /api/auth/login — multipart FormData (username, password)
 *   Success → { access_token, username } → AuthContext.login() persists
 *   wg_token / wg_username → navigate('/intro')
 *   Failure → backend `detail` message surfaced inline + toast
 *
 * No session-persistence toggle is offered: the backend issues a token
 * without any such flag, so none is simulated.
 *
 * Tokens: --wg-* · Motion: Land + motion/react · Toast: useToast
 */

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity, AlertTriangle, ArrowRight, Bell, Eye, EyeOff,
  Lock, Shield, TrendingUp, User,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import Land from '../components/motion/Land';
import { useToast } from '../components/motion/Toast';
import './Authentication.css';

const HERO_POINTS = [
  { icon: Activity,   text: 'Live perimeter monitoring with instant detection telemetry' },
  { icon: TrendingUp, text: 'Species analytics, risk distribution and detection trends' },
  { icon: Bell,       text: 'Per-animal intrusion alerts delivered through your channels' },
];

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const toast = useToast();
  const reduceMotion = useReducedMotion();

  const [username,     setUsername]     = useState('');
  const [password,     setPassword]     = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading,      setLoading]      = useState(false);
  const [error,        setError]        = useState('');

  /* ── submit: preserved FormData request + response handling ── */
  const submitLogin = async (event) => {
    event.preventDefault();
    setError('');

    if (!username.trim() || !password) {
      const message = 'Enter both username and password.';
      setError(message);
      toast.error(message);
      return;
    }

    setLoading(true);
    try {
      const form = new FormData();
      form.append('username', username.trim());
      form.append('password', password);

      const response = await fetch('/api/auth/login', {
        method: 'POST',
        body: form,
      });
      const data = await response.json();

      if (!response.ok) {
        const message = data.detail || 'Invalid username or password';
        setError(message);
        toast.error(message);
        return;
      }

      login(data.access_token, data.username);
      toast.success('Signed in successfully.');
      navigate('/intro');
    } catch (loginError) {
      const message = 'Connection failed. Make sure the backend is running.';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="wg-auth">
      <div className="wg-auth__mesh" aria-hidden="true" />

      <div className="wg-auth__layout">

        {/* ── Brand + hero (desktop) ── */}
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
            <h2 className="wg-auth__hero-title">Sign in to your monitoring workspace</h2>
            <p className="wg-auth__hero-sub">
              Perimeter cameras, species analytics and intrusion alerts — unified in one
              operations console for forest and agricultural buffer zones.
            </p>
            <ul className="wg-auth__hero-points">
              {HERO_POINTS.map(({ icon: Icon, text }) => (
                <li key={text}><Icon size={14} /> {text}</li>
              ))}
            </ul>
          </div>
        </Land>

        {/* ── Sign-in card ── */}
        <Land index={1} className="wg-auth__card">
          <div className="wg-auth__card-head">
            <span><Lock size={11} /> Account access</span>
            <h1>Sign in</h1>
            <p>Continue to the monitoring workspace</p>
          </div>

          <form onSubmit={submitLogin} noValidate>
            <div className="wg-auth__field">
              <label htmlFor="login-username">Username</label>
              <div>
                <User size={16} aria-hidden="true" />
                <input
                  id="login-username"
                  type="text"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  placeholder="Enter username"
                  autoComplete="username"
                  aria-invalid={Boolean(error)}
                />
              </div>
            </div>

            <div className="wg-auth__field">
              <label htmlFor="login-password">Password</label>
              <div>
                <Lock size={16} aria-hidden="true" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter password"
                  autoComplete="current-password"
                  aria-invalid={Boolean(error)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <motion.div
                className="wg-auth__message wg-auth__message--error"
                role="alert"
                initial={reduceMotion ? false : { opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <AlertTriangle size={15} />
                <span>{error}</span>
              </motion.div>
            )}

            <button type="submit" className="wg-auth__submit" disabled={loading}>
              {loading
                ? <><span className="wg-auth__spinner" /> Signing in…</>
                : <>Sign in <ArrowRight size={16} /></>}
            </button>
          </form>

          <div className="wg-auth__foot">
            <span>New to WildGuard?</span>
            <Link to="/register">Create account <ArrowRight size={13} /></Link>
          </div>
        </Land>

        <Land index={2} className="wg-auth__footer">
          WildGuard AI · Karnataka wildlife monitoring
        </Land>
      </div>
    </main>
  );
}
