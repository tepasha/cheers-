/** Перевірка контактів підтримки з конфігурації та формування посилань для звернення. */

/**
 * Support contacts from `extra.support` (SUPPORT_EMAIL, SUPPORT_URL, DONATION_URL in app.config.ts). Only well-formed
 * values are kept: a bad variable hides its button instead of opening a broken link.
 */
export interface SupportContacts {
  email?: string;
  /** https page of the support service: the Telegram bot by default (app.config.ts) */
  url?: string;
  donationUrl?: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const isHttps = (v: unknown): v is string => typeof v === 'string' && v.startsWith('https://');

export function readSupportContacts(extra: unknown): SupportContacts {
  const s = (typeof extra === 'object' && extra !== null ? extra : {}) as Record<string, unknown>;
  return {
    ...(typeof s.email === 'string' && EMAIL.test(s.email) ? { email: s.email } : {}),
    ...(isHttps(s.url) ? { url: s.url } : {}),
    ...(isHttps(s.donationUrl) ? { donationUrl: s.donationUrl } : {}),
  };
}

/** mailto: link, optionally with a subject and a prefilled body (an error report) */
export function supportMailto(email: string, subject?: string, body?: string): string {
  const query = [subject && `subject=${encodeURIComponent(subject)}`, body && `body=${encodeURIComponent(body)}`].filter(Boolean).join('&');
  return `mailto:${email}${query ? `?${query}` : ''}`;
}

/** The one support link to show where there is room for a single button: Telegram (url) first, then e-mail */
export function primarySupportLink(contacts: SupportContacts): string | undefined {
  return contacts.url ?? (contacts.email ? supportMailto(contacts.email) : undefined);
}
