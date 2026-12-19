/** Нормалізація кешу після перезапуску: скидає тимчасові ознаки, відновлює чергу та обмежує обсяг локальних списків. */

import type { PersistedState } from 'redux-persist';
import { detectLanguageFromGeo, SUPPORTED_LANGUAGES } from '../services/i18nService';

const SUPPORTED_LANGUAGE_CODES: readonly string[] = SUPPORTED_LANGUAGES.map((l) => l.code);

const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** Run on every hydration: in-flight network work cannot survive a process restart. */
export function normalizePersistedState(state: PersistedState): PersistedState {
  if (!state) return state;
  const next = { ...state } as PersistedState & Record<string, unknown>;
  if (record(next.auth) && record(next.auth.user)) {
    // Кеш не є доказом доступу: claims потрібно знову отримати з актуальної Firebase-сесії.
    next.auth = { ...next.auth, user: { ...next.auth.user, serverEligible: false } };
  }
  // Only Ukrainian and English are offered now: a phone that chose another language falls back to the position rule
  if (record(next.settings) && typeof next.settings.language === 'string' && !SUPPORTED_LANGUAGE_CODES.includes(next.settings.language)) {
    const where = record(next.location) && record(next.location.current) ? next.location.current : null;
    const coords = where && typeof where.lat === 'number' && typeof where.lng === 'number' ? { lat: where.lat, lng: where.lng } : null;
    const detected = detectLanguageFromGeo(coords);
    next.settings = { ...next.settings, language: detected.lang, languageHint: detected.locationHint, languageIsManual: false };
  }
  if (record(next.settings) && (state._persist?.version ?? 0) < 2) {
    next.settings = { ...next.settings, shareLocation: false };
  }
  if (record(next.outbox) && Array.isArray(next.outbox.jobs)) {
    // Процес, який виконував sending, уже завершився; повертаємо його завдання до повторюваного стану.
    next.outbox = { jobs: next.outbox.jobs.slice(-200).filter(record).map((job) => ({ ...job, status: job.status === 'sending' ? 'queued' : job.status, nextAt: job.status === 'sending' ? 0 : job.nextAt })) };
  }
  if (record(next.chats) && Array.isArray(next.chats.threads)) {
    next.chats = { ...next.chats, threads: next.chats.threads.slice(-100).filter(record).map((thread) => ({ ...thread, messages: Array.isArray(thread.messages) ? thread.messages.slice(-100) : [] })) };
  }
  if (record(next.notifications) && Array.isArray(next.notifications.items)) next.notifications = { ...next.notifications, items: next.notifications.items.slice(0, 100) };
  return next;
}
