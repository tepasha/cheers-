#!/usr/bin/env node
/** Google Play promotion without uploading an AAB twice: internal → closed → production.
 * Production requires explicit Play Console confirmation; the API track status cannot attest to 12/14.
 * Node 22, no dependencies.
 */
import { createSign } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const API = 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications';
const SCOPE = 'https://www.googleapis.com/auth/androidpublisher';
const FROM_TRACK = 'internal';
const TO_TRACK = 'production';

/** Reject the open, production and internal tracks (including the API alias qa). */
export function validateClosedTrack(track) {
  if (typeof track !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9 _.-]{0,79}$/.test(track) || ['internal', 'qa', 'beta', 'production', 'open'].includes(track.toLowerCase())) {
    throw new Error('PLAY_CLOSED_TRACK must be the exact name of an existing closed testing track (e.g. alpha)');
  }
  return track;
}

const validCode = (value) => /^[1-9]\d*$/.test(String(value));

/** Publish an already uploaded AAB to an existing closed track, without uploading it again. */
export function planClosedRelease({ internalTrack, closedTrack, trackName, versionCode }) {
  validateClosedTrack(trackName);
  const code = String(versionCode);
  if (!validCode(code)) throw new Error('Invalid versionCode');
  if (!closedTrack || closedTrack.track !== trackName) throw new Error(`Create the closed track ${trackName} in Play Console first`);
  const existing = (closedTrack.releases ?? []).find(hasVersion(code));
  if (existing?.status === 'completed') return null; // idempotent retry
  if ((closedTrack.releases ?? []).some((release) => (release.versionCodes ?? []).some((v) => BigInt(v) > BigInt(code)))) {
    throw new Error('Refusing to replace a newer closed release with an older versionCode');
  }
  const source = (internalTrack?.releases ?? []).find(hasVersion(code));
  if (source?.status !== 'completed') throw new Error(`versionCode ${code} is not a completed internal release`);
  // Only release metadata, not track-specific fractions/country targeting, follows the selected AAB.
  const release = { versionCodes: [code], status: 'completed' };
  for (const name of ['name', 'releaseNotes', 'inAppUpdatePriority']) if (source[name] != null) release[name] = source[name];
  return { track: { track: trackName, releases: [release] }, summary: `internal → ${trackName}: versionCode ${code}` };
}

/** Production requires a completed closed release on the selected track and human confirmation in Play Console.
 * A release status alone does NOT prove that the 12/14 requirement was met or that production access was granted.
 */
export function planClosedProduction({ closedTrack, productionTrack, trackName, versionCode, rollout, confirmed }) {
  validateClosedTrack(trackName);
  if (!confirmed) throw new Error('Confirm the closed test and production access in Play Console first');
  if (!validCode(versionCode)) throw new Error('Invalid versionCode');
  const code = String(versionCode);
  const live = (productionTrack?.releases ?? []).find(hasVersion(code));
  const tested = (closedTrack?.releases ?? []).find((release) => release.status === 'completed' && hasVersion(code)(release));
  if (!live && (closedTrack?.track !== trackName || !tested)) {
    throw new Error(`versionCode ${code} has no completed release on ${trackName}`);
  }
  return planRollout({ internalTrack: { releases: tested ? [tested] : [] }, productionTrack, versionCode: code, rollout, sourceTrack: trackName });
}

/** "0.1" → 0.1. Above 0 and at most 1; anything else (empty, "10%", "1.5", "0") is refused */
export function parseRollout(text) {
  const value = String(text ?? '').trim();
  if (!/^(0(\.\d+)?|1(\.0+)?)$/.test(value) || Number(value) <= 0) {
    throw new Error(`rollout must be a fraction above 0 and at most 1 (0.1, 0.5, 1), got "${value}"`);
  }
  return Number(value);
}

const hasVersion = (versionCode) => (release) => (release.versionCodes ?? []).map(String).includes(versionCode);

/**
 * Decides the production track update. Pure: takes the two tracks as the API returns them ({ releases: [...] },
 * or null when the track has none) and returns the body for tracks.update plus a one-line description.
 */
export function planRollout({ internalTrack, productionTrack, versionCode, rollout, sourceTrack = FROM_TRACK }) {
  const code = String(versionCode);
  if (!/^\d+$/.test(code)) throw new Error(`versionCode must be a positive integer, got "${code}"`);
  const complete = rollout === 1;
  const withStatus = (release) => {
    const { userFraction: _old, status: _status, ...rest } = release;
    return complete ? { ...rest, status: 'completed' } : { ...rest, status: 'inProgress', userFraction: rollout };
  };

  const live = (productionTrack?.releases ?? []).find(hasVersion(code));
  if (live) {
    if (live.status === 'completed') throw new Error(`versionCode ${code} is already rolled out to 100% on ${TO_TRACK}`);
    // Play does not let a rollout shrink; to stop it, halt the release in Play Console
    if (!complete && typeof live.userFraction === 'number' && rollout < live.userFraction) {
      throw new Error(`versionCode ${code} is already at ${live.userFraction} on ${TO_TRACK}; a rollout cannot be lowered (halt it in Play Console instead)`);
    }
    return {
      track: { track: TO_TRACK, releases: [withStatus(live)] },
      summary: `${TO_TRACK}: versionCode ${code} ${live.status}${live.userFraction ? ` ${live.userFraction}` : ''} → ${complete ? 'completed (100%)' : `inProgress ${rollout}`}`,
    };
  }

  const tested = (internalTrack?.releases ?? []).find(hasVersion(code));
  if (!tested) {
    throw new Error(`versionCode ${code} is not on the ${sourceTrack} track: promote only the tested build`);
  }
  // Only this versionCode is promoted, even if the internal release bundled others
  const release = withStatus({ ...tested, versionCodes: [code] });
  return {
    track: { track: TO_TRACK, releases: [release] },
    summary: `${sourceTrack} → ${TO_TRACK}: versionCode ${code} ${complete ? 'completed (100%)' : `inProgress ${rollout}`}`,
  };
}

const base64url = (value) => Buffer.from(value).toString('base64url');

/** OAuth 2.0 access token for a service account (JWT bearer grant), as google-auth-library does it */
async function accessToken(key) {
  const now = Math.floor(Date.now() / 1000);
  const tokenUri = key.token_uri || 'https://oauth2.googleapis.com/token';
  const header = base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claims = base64url(JSON.stringify({ iss: key.client_email, scope: SCOPE, aud: tokenUri, iat: now, exp: now + 3600 }));
  const signature = createSign('RSA-SHA256').update(`${header}.${claims}`).sign(key.private_key, 'base64url');
  const response = await fetch(tokenUri, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${header}.${claims}.${signature}` }),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || !body.access_token) {
    throw new Error(`Google refused the service account (${response.status} ${body.error ?? ''} ${body.error_description ?? ''})`.trim());
  }
  return body.access_token;
}

function playClient(token, packageName) {
  return async (method, path, body, { allow404 = false } = {}) => {
    const response = await fetch(`${API}/${encodeURIComponent(packageName)}${path}`, {
      method,
      headers: { authorization: `Bearer ${token}`, ...(body ? { 'content-type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (allow404 && response.status === 404) return null;
    const text = await response.text();
    if (!response.ok) {
      let message = text;
      try {
        message = JSON.parse(text).error?.message ?? text;
      } catch {
        // not JSON: keep the raw text
      }
      throw new Error(`Play API ${method} ${path}: ${response.status} ${message}`);
    }
    return text ? JSON.parse(text) : {};
  };
}

function args(argv) {
  const value = (name) => {
    const i = argv.indexOf(name);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  return { packageName: value('--package'), versionCode: value('--version-code'), rollout: value('--rollout'), keyFile: value('--key'), target: value('--target'), trackName: value('--closed-track'), confirmed: argv.includes('--confirmed') };
}

async function main(argv) {
  const { packageName, versionCode, rollout: rolloutText, keyFile, target, trackName, confirmed } = args(argv);
  if (!packageName || !validCode(versionCode) || !keyFile || !['closed', 'production'].includes(target)) {
    throw new Error('usage: play-promote.mjs --package <id> --version-code <n> --target closed|production --closed-track <name> --key <service-account.json> [--rollout <0..1> --confirmed]');
  }
  validateClosedTrack(trackName);
  if (target === 'production' && !confirmed) throw new Error('Confirm closed testing and production access in Play Console');
  const rollout = target === 'production' ? parseRollout(rolloutText) : 1;
  const key = JSON.parse(readFileSync(keyFile, 'utf8'));
  if (key.type !== 'service_account' || !key.client_email || !key.private_key) throw new Error('--key is not a Google service account JSON key');

  const play = playClient(await accessToken(key), packageName);
  const edit = await play('POST', '/edits', {});
  try {
    // API calls use the exact configured track name; do not auto-create or change tester memberships.
    const tracks = await play('GET', `/edits/${edit.id}/tracks`);
    const closedTrack = (tracks.tracks ?? []).find((track) => track.track === trackName);
    const internalTrack = (tracks.tracks ?? []).find((track) => ['internal', 'qa'].includes(track.track) && (track.releases ?? []).some(hasVersion(String(versionCode))));
    const productionTrack = (tracks.tracks ?? []).find((track) => track.track === TO_TRACK);
    const plan = target === 'closed'
      ? planClosedRelease({ internalTrack, closedTrack, trackName, versionCode })
      : planClosedProduction({ closedTrack, productionTrack, trackName, versionCode, rollout, confirmed });
    if (!plan) {
      await play('DELETE', `/edits/${edit.id}`);
      console.log('play-promote: version already available on closed track; nothing changed');
      return;
    }
    console.log(`play-promote: ${plan.summary}`);
    await play('PUT', `/edits/${edit.id}/tracks/${encodeURIComponent(plan.track.track)}`, plan.track);
    await play('POST', `/edits/${edit.id}:commit`);
    console.log('play-promote: committed');
    return plan.summary;
  } catch (error) {
    // Nothing was committed: drop the edit instead of leaving it open
    await play('DELETE', `/edits/${edit.id}`).catch(() => {});
    throw error;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).then(
    () => process.exit(0),
    (error) => {
      console.error(`${process.env.GITHUB_ACTIONS === 'true' ? '::error::' : ''}play-promote: ${error.message}`);
      process.exit(1);
    }
  );
}
