import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);

async function read(relativePath) {
  return readFile(new URL(relativePath, root), 'utf8');
}

const [dashboard, css, api] = await Promise.all([
  read('src/pages/Dashboard.jsx'),
  read('src/pages/Dashboard.css'),
  read('src/services/api.js'),
]);

assert.match(dashboard, /getAnalyticsSummary/, 'Dashboard must load analytics summary');
assert.match(dashboard, /getSpeciesAnalytics/, 'Dashboard must load species analytics');
assert.match(dashboard, /getTimelineAnalytics/, 'Dashboard must load timeline analytics');
assert.match(dashboard, /getEvents/, 'Dashboard must load recent events');
assert.match(dashboard, /\[7, 14, 30\]/, 'Dashboard must provide 7, 14 and 30 day filters');
assert.match(dashboard, /navigator\.geolocation/, 'Dashboard must preserve browser GPS');
assert.match(dashboard, /openstreetmap\.org/, 'Dashboard must preserve OpenStreetMap');
assert.match(dashboard, /import Land/, 'Dashboard must use Land');
assert.match(dashboard, /import Count/, 'Dashboard must use Count');
assert.match(dashboard, /HIGH/, 'Dashboard must display high risk');
assert.match(dashboard, /MEDIUM/, 'Dashboard must display medium risk');
assert.match(dashboard, /LOW/, 'Dashboard must display low risk');
assert.match(dashboard, /No timeline data available/, 'Dashboard must handle empty timeline');
assert.match(dashboard, /No species detections yet/, 'Dashboard must handle empty species');
assert.match(dashboard, /No recent detection events/, 'Dashboard must handle empty events');

assert.match(css, /@media \(max-width: 720px\)/, 'Dashboard must include tablet/mobile layout');
assert.match(css, /prefers-reduced-motion/, 'Dashboard must include reduced-motion CSS');
assert.match(css, /var\(--wg-text\)/, 'Dashboard CSS should use theme-aware WildGuard tokens');

assert.match(api, /getTimelineAnalytics/, 'Existing timeline API integration must remain');
assert.doesNotMatch(dashboard, /Corbel Supply|storeName|Shop|sales data/i, 'Dashboard must not contain Corbel sales content');

console.log('Dashboard redesign: all source checks passed');
