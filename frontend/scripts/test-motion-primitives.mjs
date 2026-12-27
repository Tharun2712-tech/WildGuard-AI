import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);

async function source(name) {
  return readFile(new URL(`src/components/motion/${name}`, root), 'utf8');
}

const [land, count, odometer, toast, css, barrel] = await Promise.all([
  source('Land.jsx'),
  source('Count.jsx'),
  source('Odometer.jsx'),
  source('Toast.jsx'),
  source('motion.css'),
  source('index.js'),
]);

assert.match(land, /from 'motion\/react'/, 'Land must use motion/react');
assert.match(land, /useReducedMotion/, 'Land must support reduced motion');
assert.match(land, /animate=\{\{ opacity: 1, y: 0, scale: 1 \}\}/, 'Land must animate to a settled state');

assert.match(count, /from 'motion\/react'/, 'Count must use motion/react');
assert.match(count, /useReducedMotion/, 'Count must support reduced motion');
assert.match(count, /motionValue\.set\(value\)/, 'Count must skip to the final value for reduced motion');

assert.match(odometer, /useReducedMotion/, 'Odometer must support reduced motion');
assert.match(odometer, /role="text"/, 'Odometer must expose its value to assistive technology');

assert.match(toast, /ToastProvider/, 'Toast system must provide a provider');
assert.match(toast, /useToast/, 'Toast system must expose a hook');
assert.match(toast, /aria-live="polite"/, 'Toast region must announce notifications');
assert.match(toast, /role=\{toast\.type === 'error' \? 'alert' : 'status'\}/, 'Toast items must have status roles');
assert.match(toast, /useReducedMotion/, 'Toast must support reduced motion');

assert.match(css, /--wg-card/, 'Motion surfaces must use theme tokens');
assert.match(css, /@media \(prefers-reduced-motion: reduce\)/, 'CSS must support reduced motion');
assert.match(barrel, /Land/, 'Motion barrel must export Land');
assert.match(barrel, /Count/, 'Motion barrel must export Count');
assert.match(barrel, /Odometer/, 'Motion barrel must export Odometer');
assert.match(barrel, /ToastProvider/, 'Motion barrel must export ToastProvider');

console.log('Motion primitives: all source checks passed');
