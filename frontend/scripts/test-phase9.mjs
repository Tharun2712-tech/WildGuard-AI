import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = (path) => readFile(new URL(path, root), 'utf8');

const [app, dashboard, detect, history, analytics, alerts, settings, profile, login, register] = await Promise.all([
  read('src/App.jsx'),
  read('src/pages/Dashboard.jsx'),
  read('src/pages/Detect.jsx'),
  read('src/pages/EventHistory.jsx'),
  read('src/pages/Analytics.jsx'),
  read('src/pages/Alerts.jsx'),
  read('src/pages/Settings.jsx'),
  read('src/pages/ProfileSettings.jsx'),
  read('src/pages/Login.jsx'),
  read('src/pages/Register.jsx'),
]);

assert.match(app, /lazy\(/, 'Application routes must use lazy loading');
assert.match(app, /Suspense/, 'Lazy routes must have a loading fallback');
assert.match(app, /ProtectedRoute/, 'Protected route guard must remain');
assert.match(app, /<Route path="\/intro"/, 'WildGuard intro route must remain');

assert.match(dashboard, /getAnalyticsSummary/, 'Dashboard API summary integration must remain');
assert.match(detect, /api\.detectWildlife/, 'Detection API integration must remain');
assert.match(history, /api\.getEvents/, 'History API integration must remain');
assert.match(history, /api\.deleteEvent/, 'History deletion API integration must remain');
assert.match(analytics, /api\.getTimelineAnalytics/, 'Analytics timeline API integration must remain');
assert.match(alerts, /api\.getAlerts/, 'Alerts API integration must remain');
assert.match(alerts, /api\.acknowledgeAlert/, 'Alert acknowledgement integration must remain');
assert.match(settings, /api\.getModelInfo/, 'Model settings integration must remain');
assert.match(profile, /api\.updateProfile/, 'Profile update integration must remain');
assert.match(profile, /api\.testSMS/, 'SMS test integration must remain');
assert.match(profile, /api\.testEmail/, 'Email test integration must remain');
assert.match(login, /\/api\/auth\/login/, 'Login integration must remain');
assert.match(register, /\/api\/auth\/verify-otp/, 'OTP integration must remain');

assert.doesNotMatch(
  `${dashboard}${detect}${history}${analytics}${alerts}${settings}${profile}${login}${register}`,
  /Corbel Supply|corbelsupply|Shop now|sales data/i,
  'Redesign must not expose Corbel sales terminology',
);

console.log('Phase 9 route and integration audit: all source checks passed');
