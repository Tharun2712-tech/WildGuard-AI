/**
 * TopSegmentBar — Horizontal segment navigation bar
 *
 * Phase 2 — WildGuard App Shell
 * Sits below the top accent strip. Shows the project brand, section links,
 * account identity, and backend health status.
 * Uses --wg-* design tokens.
 */

import React from 'react';
import { NavLink } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const SEGMENTS = [
  { name: 'Monitoring', path: '/monitoring' },
  { name: 'Detection',  path: '/detect' },
  { name: 'History',    path: '/history' },
  { name: 'Analytics',  path: '/analytics' },
  { name: 'Alerts',     path: '/alerts' },
  { name: 'Settings',   path: '/settings' },
];

export default function TopSegmentBar({ alertCount = 0, healthStatus = 'checking' }) {
  const { user } = useAuth();
  const isOnline = healthStatus === 'online';
  const accountName = user?.username?.trim() || 'Account';
  const accountInitials = accountName === 'Account'
    ? 'WG'
    : accountName.slice(0, 2).toUpperCase();

  return (
    <header className="wg-topbar">
      <div className="wg-topbar__left">
        <NavLink to="/monitoring" className="wg-topbar__brand" aria-label="WildGuard AI monitoring">
          <span className="wg-topbar__brand-mark">
            <ShieldAlert size={20} strokeWidth={1.8} />
          </span>
          <span className="wg-topbar__brand-name">WildGuard AI</span>
        </NavLink>
      </div>

      <nav className="wg-topbar__segments" aria-label="Section navigation">
        {SEGMENTS.map(({ name, path }) => (
          <NavLink
            key={path}
            to={path}
            className={({ isActive }) =>
              'wg-topbar__seg' + (isActive ? ' wg-topbar__seg--active' : '')
            }
            aria-label={name}
          >
            <span>{name}</span>
            {name === 'Alerts' && alertCount > 0 && (
              <span className="wg-topbar__pill-badge">
                {alertCount > 9 ? '9+' : alertCount}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="wg-topbar__right">
        <span
          className={`wg-topbar__health-dot wg-topbar__health-dot--${isOnline ? 'online' : 'offline'}`}
          title={isOnline ? 'Backend online' : 'Backend offline'}
          role="img"
          aria-label={isOnline ? 'Backend online' : 'Backend offline'}
        />
        <NavLink
          to="/profile"
          className="wg-topbar__account"
          aria-label={`${accountName} profile`}
          title="Account profile"
        >
          <span className="wg-topbar__account-name">{accountName}</span>
          <span className="wg-topbar__avatar" aria-hidden="true">{accountInitials}</span>
        </NavLink>
      </div>
    </header>
  );
}
