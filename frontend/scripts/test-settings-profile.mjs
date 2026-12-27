import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = (path) => readFile(new URL(path, root), 'utf8');

const [settings, settingsCss, profile, profileCss, api] = await Promise.all([
  read('src/pages/Settings.jsx'),
  read('src/pages/Settings.css'),
  read('src/pages/ProfileSettings.jsx'),
  read('src/pages/ProfileSettings.css'),
  read('src/services/api.js'),
]);

assert.match(settings, /api\.getModelInfo/, 'Settings must load model information');
assert.match(settings, /api\.getAlertConfigs/, 'Settings must load alert configurations');
assert.match(settings, /api\.updateAlertConfig/, 'Settings must save alert configurations');
assert.match(settings, /api\.reloadModel/, 'Settings must preserve model reload');
assert.match(settings, /confidence must be between 10% and 100%/i, 'Invalid confidence must be rejected');
assert.match(settings, /cancelChanges/, 'Settings must restore cancelled threshold changes');
assert.match(settings, /useTheme/, 'Settings must integrate the theme context');
assert.match(settingsCss, /prefers-reduced-motion/, 'Settings must support reduced motion');

assert.match(profile, /api\.getMe/, 'Profile must load current user');
assert.match(profile, /api\.updateProfile/, 'Profile must save profile changes');
assert.match(profile, /full_name/, 'Profile payload must use backend field names');
assert.match(profile, /api\.getUserSettings/, 'Profile must load notification settings');
assert.match(profile, /api\.updateSMSSettings/, 'Profile must save SMS settings');
assert.match(profile, /api\.updateEmailSettings/, 'Profile must save email settings');
assert.match(profile, /api\.testSMS/, 'Profile must test SMS');
assert.match(profile, /api\.testEmail/, 'Profile must test email');
assert.match(profile, /testResponse/, 'Profile must display actual test responses');
assert.match(profile, /useToast/, 'Profile must use reusable notifications');
assert.match(profileCss, /prefers-reduced-motion/, 'Profile must support reduced motion');

assert.match(settingsCss, /@media \(max-width: 760px\)/, 'Settings must include mobile layout');
assert.match(profileCss, /@media \(max-width: 760px\)/, 'Profile must include mobile layout');
assert.match(settingsCss, /var\(--wg-text\)/, 'Settings must use WildGuard theme tokens');
assert.match(profileCss, /var\(--wg-text\)/, 'Profile must use WildGuard theme tokens');

assert.match(api, /reloadModel/, 'Reload model API integration must exist');
assert.match(api, /testSMS/, 'SMS test API integration must remain');
assert.match(api, /testEmail/, 'Email test API integration must remain');

console.log('Settings and profile redesign: all source checks passed');
