import test from 'node:test';
import assert from 'node:assert/strict';
import { safeNextPath } from '../src/lib/redirect';

const ORIGIN = 'https://grimoire.example';

test('safeNextPath keeps only same-origin paths', () => {
  assert.equal(safeNextPath('/characters/abc?tab=spells', ORIGIN), '/characters/abc?tab=spells');
  assert.equal(safeNextPath('/import', ORIGIN), '/import');
  assert.equal(safeNextPath(null, ORIGIN), '/dashboard');
  assert.equal(safeNextPath('', ORIGIN), '/dashboard');

  // Reported bypass: browsers treat a backslash as a slash, so /\evil.com leaves the site.
  assert.equal(safeNextPath('/\\evil.com', ORIGIN), '/dashboard');
  assert.equal(safeNextPath('\\\\evil.com', ORIGIN), '/dashboard');
  assert.equal(safeNextPath('//evil.com', ORIGIN), '/dashboard');
  assert.equal(safeNextPath('https://evil.com/', ORIGIN), '/dashboard');
  assert.equal(safeNextPath('https://evil.com\\@grimoire.example', ORIGIN), '/dashboard');
  assert.equal(safeNextPath('http://grimoire.example/import', ORIGIN), '/dashboard');
  assert.equal(safeNextPath('javascript:alert(1)', ORIGIN), '/dashboard');

  // Absolute URLs on the same origin are reduced to a path.
  assert.equal(safeNextPath('https://grimoire.example/characters/1?x=1#top', ORIGIN), '/characters/1?x=1#top');
  assert.equal(safeNextPath('/dashboard', 'not a url'), '/dashboard');
});
