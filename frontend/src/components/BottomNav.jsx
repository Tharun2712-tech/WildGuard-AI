/**
 * BottomNav — Mobile bottom navigation dock (< 1024px)
 *
 * Phase 2 — WildGuard App Shell
 * Renders only 5 primary items + an overflow "more" tray for the rest.
 * Uses --wg-* design tokens.
 */

import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Activity,
  Camera,
  Bell,
  LayoutGrid,
  User,
  X,
  History,
  BarChart3,
  Settings as SettingsIcon,
  LogOut,
  Sun,
  Moon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

/** Primary 5 items always visible in bottom bar */
const PRIMARY = [
  { name: 'Monitor',   path: '/monitoring', icon: Activity },
  { name: 'Detect',    path: '/detect',     icon: Camera   },
  { name: 'Alerts',    path: '/alerts',     icon: Bell     },
  { name: 'Profile',   path: '/profile',    icon: User     },
  { name: 'More',      path: null,          icon: LayoutGrid },
];

/** Secondary items shown in the "More" tray */
const SECONDARY = [
  { name: 'History',   path: '/history',   icon: History     },
  { name: 'Analytics', path: '/analytics', icon: BarChart3   },
  { name: 'Settings',  path: '/settings',  icon: SettingsIcon },
];

export default function BottomNav({ alertCount = 0 }) {
  const [trayOpen, setTrayOpen]  = useState(false);
  const { logout, isAuthenticated } = useAuth();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    setTrayOpen(false);
    logout();
    navigate('/login');
  };

  return (
    <>
      {/* More tray overlay */}
      {trayOpen && (
        <div className="wg-tray-overlay" onClick={() => setTrayOpen(false)}>
          <div className="wg-tray" onClick={e => e.stopPropagation()}>
            <div className="wg-tray__header">
              <span className="wg-tray__title">More</span>
              <button className="wg-tray__close" onClick={() => setTrayOpen(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="wg-tray__items">
              {SECONDARY.map(({ name, path, icon: Icon }) => (
                <NavLink
                  key={path}
                  to={path}
                  className={({ isActive }) =>
                    'wg-tray__link' + (isActive ? ' wg-tray__link--active' : '')
                  }
                  onClick={() => setTrayOpen(false)}
                >
                  <Icon size={20} strokeWidth={1.75} />
                  <span>{name}</span>
                </NavLink>
              ))}
            </div>

            <div className="wg-tray__divider" />

            <div className="wg-tray__actions">
              <button onClick={toggle} className="wg-tray__action-btn">
                {theme === 'dark'
                  ? <><Sun size={17} /> <span>Light mode</span></>
                  : <><Moon size={17} /> <span>Dark mode</span></>}
              </button>

              {isAuthenticated && (
                <button onClick={handleLogout} className="wg-tray__action-btn wg-tray__action-btn--danger">
                  <LogOut size={17} />
                  <span>Logout</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Bottom dock bar */}
      <nav className="wg-bottom-nav" aria-label="Mobile navigation">
        {PRIMARY.map(({ name, path, icon: Icon }) => {
          if (path === null) {
            // "More" button opens the tray
            return (
              <button
                key="more"
                className={`wg-bottom-nav__item${trayOpen ? ' wg-bottom-nav__item--active' : ''}`}
                onClick={() => setTrayOpen(v => !v)}
              >
                <span className="wg-bottom-nav__icon">
                  <Icon size={20} strokeWidth={1.75} />
                </span>
                <span className="wg-bottom-nav__label">{name}</span>
              </button>
            );
          }

          return (
            <NavLink
              key={path}
              to={path}
              className={({ isActive }) =>
                'wg-bottom-nav__item' + (isActive ? ' wg-bottom-nav__item--active' : '')
              }
            >
              <span className="wg-bottom-nav__icon">
                <Icon size={20} strokeWidth={1.75} />
                {name === 'Alerts' && alertCount > 0 && (
                  <span className="wg-bottom-nav__badge">
                    {alertCount > 9 ? '9+' : alertCount}
                  </span>
                )}
              </span>
              <span className="wg-bottom-nav__label">{name}</span>
            </NavLink>
          );
        })}
      </nav>
    </>
  );
}
