import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = (path) => readFile(new URL(path, root), 'utf8');

const [login, register, css, authContext, app] = await Promise.all([
  read('src/pages/Login.jsx'),
  read('src/pages/Register.jsx'),
  read('src/pages/Authentication.css'),
  read('src/context/AuthContext.jsx'),
  read('src/App.jsx'),
]);

assert.match(login, /\/api\/auth\/login/, 'Login must preserve existing auth endpoint');
assert.match(login, /form\.append\('username', username\.trim\(\)\)/, 'Login must preserve username form field');
assert.match(login, /form\.append\('password', password\)/, 'Login must preserve password form field');
assert.match(login, /login\(data\.access_token, data\.username\)/, 'Login must store auth through AuthContext');
assert.match(login, /navigate\('\/intro'\)/, 'Login must preserve intro redirect');

assert.match(register, /\/api\/auth\/register/, 'Registration endpoint must remain');
assert.match(register, /\/api\/auth\/verify-otp/, 'OTP verification endpoint must remain');
assert.match(register, /\/api\/auth\/resend-otp/, 'OTP resend endpoint must remain');
assert.match(register, /requires_otp/, 'Registration OTP branch must remain');
assert.match(register, /JSON\.stringify\(\{ username, otp \}\)/, 'Verify OTP payload must remain');
assert.match(register, /JSON\.stringify\(\{ username \}\)/, 'Resend OTP payload must remain');
assert.match(register, /Password must be at least 6 characters/, 'Registration password validation must remain');
assert.match(register, /maxlength|maxLength=|slice\(0, 6\)/, 'OTP input must remain limited to six digits');
assert.match(register, /navigate\('\/login'\)/, 'Registration must preserve login redirect');

assert.match(authContext, /wg_token/, 'JWT token storage key must remain');
assert.match(authContext, /wg_username/, 'Username storage key must remain');
assert.match(authContext, /isAuthenticated/, 'Protected authentication state must remain');
assert.match(app, /ProtectedRoute/, 'Protected routes must remain');
assert.match(app, /<Route path="\/intro"/, 'Intro route must remain');

assert.match(css, /--wg-text/, 'Authentication pages must use WildGuard theme tokens');
assert.match(css, /@media \(max-width: 480px\)/, 'Authentication pages must include mobile layout');
assert.match(css, /prefers-reduced-motion/, 'Authentication pages must support reduced motion');

assert.doesNotMatch(login, /mock|fake|simulate/i, 'Login must not simulate authentication');
assert.doesNotMatch(register, /mock|fake|simulate/i, 'Registration must not bypass OTP');

console.log('Authentication redesign: all source checks passed');
