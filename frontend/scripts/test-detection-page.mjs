import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = (path) => readFile(new URL(path, root), 'utf8');

const [page, css, api] = await Promise.all([
  read('src/pages/Detect.jsx'),
  read('src/pages/Detect.css'),
  read('src/services/api.js'),
]);

assert.match(page, /id: 'image'/, 'Image mode must remain');
assert.match(page, /id: 'video'/, 'Video mode must remain');
assert.match(page, /id: 'webcam'/, 'Webcam mode must remain');
assert.match(page, /id: 'stream'/, 'Stream mode must remain');
assert.match(page, /formData\.append\('file', uploadFile\)/, 'Multipart file field must remain');
assert.match(page, /formData\.append\('confidence_threshold', confidence\)/, 'Confidence contract must remain');
assert.match(page, /formData\.append\('location_tag', effectiveLocation\)/, 'Location contract must remain');
assert.match(page, /formData\.append\('camera_id', effectiveCameraId\)/, 'Camera contract must remain');
assert.match(page, /api\.detectWildlife\(formData\)/, 'Existing detection API function must be used');
assert.match(page, /navigator\.mediaDevices\.getUserMedia/, 'Webcam capture must remain');
assert.match(page, /api\.captureStreamFrame\(streamForm\)/, 'Live streams must use backend frame capture');
assert.match(page, /Capture preview frame/, 'Live stream preview must capture a backend frame');
assert.match(page, /video_timeline/, 'Video results must render timestamped detections');
assert.match(page, /timestamp_seconds/, 'Video detections must retain elapsed timestamps');
assert.match(page, /result\.risk_level/, 'Risk classification must be rendered');
assert.match(page, /timestamp/, 'Detection timestamp must be rendered');
assert.match(page, /useToast/, 'Reusable toast hook must be used');
assert.match(page, /Detection started/, 'Started notification must exist');
assert.match(page, /Detection completed/, 'Completed notification must exist');
assert.match(page, /Detection failed/, 'Failure notification must exist');
assert.match(page, /High-risk species identified/, 'High-risk notification must exist');
assert.match(page, /import Land/, 'Land animation primitive must be used');
assert.match(page, /import Count/, 'Count animation primitive must be used');
assert.match(page, /useReducedMotion/, 'Page motion must honor reduced-motion preference');
assert.match(css, /prefers-reduced-motion/, 'Page CSS must support reduced motion');

assert.match(css, /@media \(max-width: 760px\)/, 'Mobile layout must exist');
assert.match(css, /@media \(max-width: 1180px\)/, 'Tablet layout must exist');
assert.match(css, /var\(--wg-text\)/, 'Theme-aware WildGuard tokens must be used');
assert.match(api, /detectWildlife/, 'Existing API service must remain');
assert.match(api, /\/detect\/stream\/frame/, 'Stream frame capture API must remain');

assert.doesNotMatch(page, /\/api\/detect/, 'Page must use api.detectWildlife instead of a new direct endpoint');
assert.doesNotMatch(page, /mock|fake|sample result/i, 'Page must not introduce mock detection results');

console.log('Detection page redesign: all source checks passed');
