/**
 * NavDock — Left side navigation dock (desktop ≥ 1024px)
 *
 * Phase 2 — WildGuard App Shell
 * Visible on all authenticated routes. Hidden on login/register/intro.
 * Uses --wg-* design tokens from wildguard-tokens.css.
 */

import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Camera,
  Menu,
  Settings as SettingsIcon,
  User,
  Sun,
  Moon,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function NavDock() {
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();

  return (
    <aside
      className="wg-dock"
      aria-label="Main navigation"
    >
      <nav className="wg-dock__nav">
        <button
          onClick={() => navigate('/monitoring')}
          className="wg-dock__icon-btn"
          title="Monitoring"
          aria-label="Monitoring"
        >
          <Menu className="wg-dock__menu-icon" size={19} strokeWidth={1.75} />
        </button>
        <NavLink
          to="/detect"
          className={({ isActive }) =>
            'wg-dock__link' + (isActive ? ' wg-dock__link--active' : '')
          }
          title="Detection"
          aria-label="Detection"
        >
          <span className="wg-dock__link-icon">
            <Camera size={19} strokeWidth={1.75} />
          </span>
        </NavLink>
        <span className="wg-dock__divider" role="separator" />
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            'wg-dock__link' + (isActive ? ' wg-dock__link--active' : '')
          }
          title="Settings"
          aria-label="Settings"
        >
          <span className="wg-dock__link-icon">
            <SettingsIcon size={19} strokeWidth={1.75} />
          </span>
        </NavLink>
        <NavLink
          to="/profile"
          className={({ isActive }) =>
            'wg-dock__link' + (isActive ? ' wg-dock__link--active' : '')
          }
          title="Profile"
          aria-label="Profile"
        >
          <span className="wg-dock__link-icon">
            <User size={19} strokeWidth={1.75} />
          </span>
        </NavLink>
        <span className="wg-dock__divider" role="separator" />
        <button
          onClick={toggle}
          className="wg-dock__icon-btn"
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark'
            ? <Sun size={19} strokeWidth={1.75} />
            : <Moon size={19} strokeWidth={1.75} />}
        </button>
      </nav>
    </aside>
  );
}
