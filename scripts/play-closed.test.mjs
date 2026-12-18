import test from 'node:test';
import assert from 'node:assert/strict';
import { planClosedRelease, planClosedProduction, validateClosedTrack } from './play-promote.mjs';

const release = { versionCodes: ['42'], status: 'completed', name: 'Test' };
const internalTrack = { track: 'internal', releases: [release] };
const closedTrack = { track: 'alpha', releases: [] };
const base = { internalTrack, closedTrack, trackName: 'alpha', versionCode: '42' };
const prod = { ...base, productionTrack: { track: 'production', releases: [] }, rollout: 1, confirmed: true };
test('publish existing internal release to closed track only', () => {
  assert.deepEqual(planClosedRelease(base).track, { track: 'alpha', releases: [release] });
});
test('re-running same closed release is a no-op', () => {
  assert.equal(planClosedRelease({ ...base, closedTrack: { track: 'alpha', releases: [release] } }), null);
});
test('closed track must exist and must not be an internal/open/production track', () => {
  for (const track of ['qa', 'internal', 'production', 'beta', 'open', 'wear:alpha']) assert.throws(() => validateClosedTrack(track));
  assert.throws(() => planClosedRelease({ ...base, closedTrack: null }));
});
test('reject missing or draft internal release and version downgrade', () => {
  assert.throws(() => planClosedRelease({ ...base, internalTrack: null }));
  assert.throws(() => planClosedRelease({ ...base, internalTrack: { releases: [{ ...release, status: 'draft' }] } }));
  assert.throws(() => planClosedRelease({ ...base, closedTrack: { track: 'alpha', releases: [{ ...release, versionCodes: ['43'] }] } }));
});
test('never promote internal-only release or unconfirmed production', () => {
  assert.throws(() => planClosedProduction(prod));
  assert.throws(() => planClosedProduction({ ...prod, closedTrack: { track: 'alpha', releases: [release] }, confirmed: false }));
  assert.throws(() => planClosedProduction({ ...prod, closedTrack: { track: 'alpha', releases: [{ ...release, status: 'draft' }] } }));
});
test('promote confirmed closed release with exact versionCode', () => {
  assert.deepEqual(planClosedProduction({ ...prod, closedTrack: { track: 'alpha', releases: [release] } }).track, { track: 'production', releases: [release] });
  assert.throws(() => planClosedProduction({ ...prod, versionCode: '43', closedTrack: { track: 'alpha', releases: [release] } }));
});
test('continue existing production rollout without requiring closed track still contains version', () => {
  const productionTrack = { track: 'production', releases: [{ ...release, status: 'inProgress', userFraction: .1 }] };
  assert.equal(planClosedProduction({ ...prod, productionTrack, rollout: .5 }).track.releases[0].userFraction, .5);
  assert.equal(planClosedProduction({ ...prod, productionTrack }).track.releases[0].status, 'completed');
});
