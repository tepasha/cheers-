/** Тести: Формат технічного звіту для копіювання та підтримки. */

import { describe, expect, it } from 'vitest';
import { formatErrorReport } from '@/logic/errorReport';
import { primarySupportLink, readSupportContacts, supportMailto } from '@/logic/support';

const now = new Date('2026-11-06T12:00:00Z');

describe('formatErrorReport', () => {
  it('has the version, platform, place, error and a trimmed stack', () => {
    const error = new TypeError('x is undefined');
    error.stack = ['TypeError: x is undefined', ...Array.from({ length: 20 }, (_, i) => `    at f${i} (index.bundle:1:${i})`)].join('\n');
    const report = formatErrorReport({ where: 'MapScreen', error, appVersion: '1.0.0', platform: 'android', osVersion: 36, now });
    expect(report).toContain('Budmo! 1.0.0 · android 36');
    expect(report).toContain('Time: 2026-11-06T12:00:00.000Z');
    expect(report).toContain('Where: MapScreen');
    expect(report).toContain('Error: TypeError: x is undefined');
    expect(report).toContain('at f10');
    expect(report).not.toContain('at f11');
    expect(report.trimEnd().endsWith('…')).toBe(true);
  });

  it('describes a failure without an exception (the map that never loaded)', () => {
    const report = formatErrorReport({ where: 'MapScreen', description: 'Map tiles did not load within 15 s', now });
    expect(report).toContain('What: Map tiles did not load within 15 s');
    expect(report).not.toContain('Error:');
    expect(report).not.toContain('Stack:');
  });

  it('includes the component stack and copes with non-Error throws', () => {
    const report = formatErrorReport({ where: 'app', error: { code: 42 }, componentStack: '\n    in MapScreen\n    in Tabs', now });
    expect(report).toContain('Error: {"code":42}');
    expect(report).toContain('Components:\nin MapScreen\nin Tabs');
  });
});

describe('support contacts', () => {
  it('keeps only a valid e-mail and https links', () => {
    expect(readSupportContacts({ email: 'help@budmo.app', url: 'https://t.me/budmo', donationUrl: 'http://x' })).toEqual({ email: 'help@budmo.app', url: 'https://t.me/budmo' });
    expect(readSupportContacts({ email: 'not-an-email', url: 'javascript:alert(1)' })).toEqual({});
    expect(readSupportContacts(undefined)).toEqual({});
  });

  it('the single support button goes to Telegram first, then e-mail', () => {
    expect(primarySupportLink({ url: 'https://t.me/cheers_support_bot', email: 'help@budmo.app' })).toBe('https://t.me/cheers_support_bot');
    expect(primarySupportLink({ email: 'help@budmo.app' })).toBe('mailto:help@budmo.app');
    expect(primarySupportLink({})).toBeUndefined();
  });

  it('builds a prefilled mailto link', () => {
    expect(supportMailto('help@budmo.app')).toBe('mailto:help@budmo.app');
    expect(supportMailto('help@budmo.app', 'Помилка', 'a & b\nc')).toBe(`mailto:help@budmo.app?subject=${encodeURIComponent('Помилка')}&body=a%20%26%20b%0Ac`);
  });
});
