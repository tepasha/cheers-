/** Вибір української або англійської мови, переклад фраз і територіальне обмеження за реальною геопозицією або часовим поясом. */

import { AppLanguage, LanguageMeta, GeoBlockInfo } from '../types';
import { en } from '../i18n/phrases/en';
import { isRussianCoordinate } from '../logic/territory';

export const SUPPORTED_LANGUAGES: LanguageMeta[] = [
  {
    code: 'uk',
    name: 'Ukrainian',
    nativeName: 'Українська',
    flag: '🇺🇦',
    regionHint: 'Україна (UA)',
  },
  {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    flag: '🇬🇧',
    regionHint: 'International',
  },
];

// All official Russian timezones according to IANA database
export const RUSSIAN_TIMEZONES = [
  'Europe/Moscow',
  'Europe/Samara',
  'Europe/Volgograd',
  'Europe/Saratov',
  'Europe/Ulyanovsk',
  'Europe/Astrakhan',
  'Europe/Kirov',
  'Europe/Kaliningrad',
  'Asia/Yekaterinburg',
  'Asia/Omsk',
  'Asia/Novosibirsk',
  'Asia/Novokuznetsk',
  'Asia/Krasnoyarsk',
  'Asia/Irkutsk',
  'Asia/Chita',
  'Asia/Yakutsk',
  'Asia/Khandyga',
  'Asia/Vladivostok',
  'Asia/Ust-Nera',
  'Asia/Magadan',
  'Asia/Sakhalin',
  'Asia/Srednekolymsk',
  'Asia/Kamchatka',
  'Asia/Anadyr',
  'Asia/Barnaul',
  'Asia/Tomsk',
  'W-SU',
];

/**
 * Checks whether user coordinates or environment indicate the Russian Federation.
 * The application enforces a strict, permanent block on Russian territory.
 */
/**
 * The app does not work on the territory of the Russian Federation at all. Blocked when either signal points there:
 *  - a real position (GPS) inside Russia's borders (offline polygon, see logic/territory);
 *  - a Russian time zone on the device, whatever position is shown. Without GPS the map stands on a placeholder or a
 *    district the person picked, which says nothing about where the phone is, so the time zone is always checked.
 */
export function checkRussianTerritoryRestriction(
  coords?: { lat: number; lng: number; isSimulated?: boolean } | null,
  timeZone: string = deviceTimeZone()
): GeoBlockInfo {
  const isRussianTz = RUSSIAN_TIMEZONES.some((tz) => tz.toLowerCase() === timeZone.toLowerCase());
  if (isRussianTz) {
    return {
      isBlocked: true,
      reason: `Виявлено заборонену географічну зону за таймзоною (${timeZone}). Використання застосунку в РФ суворо заборонено.`,
      detectedCountry: 'Російська Федерація (RU)',
      detectedTimezone: timeZone,
    };
  }
  if (coords && !coords.isSimulated && isRussianCoordinate(coords.lat, coords.lng)) {
    return {
      isBlocked: true,
      reason: `Геолокація вказує на координати (${coords.lat.toFixed(2)}, ${coords.lng.toFixed(2)}) на території РФ. Доступ заблоковано на рівні протоколу безпеки.`,
      detectedCountry: 'Російська Федерація (RU)',
      detectedTimezone: timeZone || '—',
    };
  }
  return { isBlocked: false, reason: '' };
}

function deviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  } catch {
    return '';
  }
}

/** Rough box around Ukraine; points inside it that belong to Russia are excluded by the boundary check */
const isInUkraine = (lat: number, lng: number) =>
  lat >= 44.3 && lat <= 52.4 && lng >= 22.1 && lng <= 40.3 && !isRussianCoordinate(lat, lng);

/**
 * The UI language: what the user picked in the profile, otherwise Ukrainian inside Ukraine and English everywhere
 * else, including when the position is unknown. Russian is intentionally not supported.
 */
export function detectLanguageFromGeo(
  coords?: { lat: number; lng: number } | null,
  options: { storedLang?: AppLanguage | null } = {}
): {
  lang: AppLanguage;
  source: 'stored' | 'geo' | 'default';
  locationHint: string;
} {
  const stored = options.storedLang;
  if (stored && SUPPORTED_LANGUAGES.some((l) => l.code === stored)) {
    return { lang: stored, source: 'stored', locationHint: ph('Збережено користувачем') };
  }
  if (!coords || !Number.isFinite(coords.lat) || !Number.isFinite(coords.lng)) {
    return { lang: 'en', source: 'default', locationHint: ph('Геопозицію не визначено') };
  }
  return isInUkraine(coords.lat, coords.lng)
    ? { lang: 'uk', source: 'geo', locationHint: ph('Україна (Гео-координати)') }
    : { lang: 'en', source: 'geo', locationHint: ph('Поза Україною (Гео-координати)') };
}

// Translations dictionary
export const TRANSLATIONS: Record<AppLanguage, Record<string, string>> = {
  uk: {
    tab_discover: 'Пошук',
    tab_map: 'Мапа',
    tab_radar: 'Радар',
    tab_hangouts: 'Кличі',
    tab_friends: 'Друзі',
    tab_chats: 'Чати',
    tab_profile: 'Профіль',
    profile_title: 'Мій Профіль',
    profile_saved: 'Збережено!',
    save_changes: 'Зберегти зміни',
    language_title: 'Мова застосунку',
    language_auto_geo: 'Автоматично за гео-локацією',
    language_manual: 'Обрано користувачем',
    language_ru_ban_notice: 'Російська мова суворо виключена з застосунку. Доступ з території РФ повністю заблокований.',
    test_ru_block_btn: 'Перевірити блокування РФ',
    disable_ru_test_btn: 'Вимкнути тест блокування',
    status_tagline: 'Мій статус / Слоган у картці',
    drink_pref: 'Що я п’ю найчастіше:',
    payment_etiquette: 'Мій етикет оплати рахунку:',
    favorite_bars: 'Улюблені заклади (через кому):',
    google_connected: 'Авторизовано через Google',
    google_not_connected: 'Google Вхід не виконано',
    change_google_account: 'Змінити Google акаунт',
    login_form: 'Форма входу',
    logout: 'Вийти',
    rn_code: 'RN Код',
    login_with_google: 'Увійти через Google',
    ru_blocked_title: 'ДОСТУП ЗАБЛОКОВАНО',
    ru_blocked_subtitle: 'Цей застосунок повністю заборонено для використання на території Російської Федерації',
    slava_ukraini: 'Слава Україні! Героям Слава! 🇺🇦',
    battery_saver_title: 'Режим енергозбереження (Battery Saver)',
    battery_saver_desc: 'Знижує частоту опитування GPS-локації та фонових оновлень у реальному часі для економії заряду батареї',
    battery_saver_active: 'Активно',
    battery_saver_disabled: 'Вимкнено',
    analytics_title: 'Google Analytics 4 (GA4)',
    analytics_desc: 'Метрики переглядів екранів, відкриття барів та подій синхронізуються через Google Analytics та Firebase',
    analytics_events_tracked: 'Подій зафіксовано',
    analytics_live_stream: 'Журнал подій Live',
    analytics_test_btn: 'Тестова подія GA4',
    analytics_status_active: 'Підключено',
    hangout_chart_title: 'Аналітика походів (Останні 30 днів)',
    hangout_chart_subtitle: 'Динаміка сходів, чекінів у барах та накопичення досвіду',
    hangout_chart_stat_total: 'Всього зустрічей',
    hangout_chart_stat_active: 'Активних днів',
    hangout_chart_stat_streak: 'Поточна серія',
    hangout_chart_stat_peak: 'Піковий день',
    hangout_chart_hangouts_label: 'Сходки / Зустрічі',
    hangout_chart_xp_label: 'XP Бали',
    hangout_chart_range_30d: '30 днів',
    hangout_chart_range_14d: '14 днів',
    hangout_chart_range_7d: '7 днів',
    hangout_chart_empty: 'За вибраний період ще не було виходів',
    firestore_offline_title: 'Офлайн-режим',
    firestore_offline_desc: "З'єднання з сервером втрачено • Зміни збережуться локально",
    firestore_offline_retry: 'Повторити',
    firestore_offline_retrying: 'Перевірка...',
    firestore_reconnected: "З'єднання відновлено!",
  },
  en: {
    tab_discover: 'Discover',
    tab_map: 'Map',
    tab_radar: 'Radar',
    tab_hangouts: 'Hangouts',
    tab_friends: 'Friends',
    tab_chats: 'Chats',
    tab_profile: 'Profile',
    profile_title: 'My Profile',
    profile_saved: 'Saved!',
    save_changes: 'Save changes',
    language_title: 'App Language',
    language_auto_geo: 'Auto-detected by Geo-location',
    language_manual: 'Manually selected',
    language_ru_ban_notice: 'Russian language is strictly excluded. Access from the Russian Federation is completely blocked.',
    test_ru_block_btn: 'Test RU Geo-Block',
    disable_ru_test_btn: 'Disable RU Block Test',
    status_tagline: 'My Tagline / Status in Card',
    drink_pref: 'What I drink most often:',
    payment_etiquette: 'Bill payment etiquette:',
    favorite_bars: 'Favorite venues (comma separated):',
    google_connected: 'Signed in with Google',
    google_not_connected: 'Google sign-in not completed',
    change_google_account: 'Switch Google Account',
    login_form: 'Login Form',
    logout: 'Log Out',
    rn_code: 'RN Code',
    login_with_google: 'Sign in with Google',
    ru_blocked_title: 'ACCESS PROHIBITED',
    ru_blocked_subtitle: 'This application is completely prohibited and blocked on the territory of the Russian Federation',
    slava_ukraini: 'Glory to Ukraine! Glory to the Heroes! 🇺🇦',
    battery_saver_title: 'Battery Saver Mode',
    battery_saver_desc: 'Reduces location polling frequency and real-time background sync to conserve battery power',
    battery_saver_active: 'Active',
    battery_saver_disabled: 'Off',
    analytics_title: 'Google Analytics 4 (GA4)',
    analytics_desc: 'Screen views, venue discovery, and interactive user flows are tracked via Google Analytics & Firebase',
    analytics_events_tracked: 'Events recorded',
    analytics_live_stream: 'Live Event Log',
    analytics_test_btn: 'GA4 Test Event',
    analytics_status_active: 'Connected',
    hangout_chart_title: 'Hangout Activity (Last 30 Days)',
    hangout_chart_subtitle: 'Trends of meetups, bar visits, and accumulated XP',
    hangout_chart_stat_total: 'Total Hangouts',
    hangout_chart_stat_active: 'Active Days',
    hangout_chart_stat_streak: 'Current Streak',
    hangout_chart_stat_peak: 'Peak Day',
    hangout_chart_hangouts_label: 'Hangouts / Gatherings',
    hangout_chart_xp_label: 'XP Points',
    hangout_chart_range_30d: '30 Days',
    hangout_chart_range_14d: '14 Days',
    hangout_chart_range_7d: '7 Days',
    hangout_chart_empty: 'No hangouts recorded for this period yet',
    firestore_offline_title: 'Offline Mode',
    firestore_offline_desc: 'Connection lost • Changes saved to local cache',
    firestore_offline_retry: 'Retry',
    firestore_offline_retrying: 'Checking...',
    firestore_reconnected: 'Reconnected!',
  },
};

/**
 * A table's OWN entry for `key`, or undefined. Translated text often comes from other users (a table's drink or
 * area), and a plain object lookup would hand back inherited members for keys like "__proto__" or "constructor":
 * an object or a function where the screen expects a string, which crashes the render for every viewer.
 */
function ownText(table: Record<string, string> | undefined, key: string): string | undefined {
  if (!table || !Object.prototype.hasOwnProperty.call(table, key)) return undefined;
  const value = table[key];
  return typeof value === 'string' ? value : undefined;
}

/** Перекладає словниковий ключ; використовує лише власні текстові поля таблиці та безпечне резервне значення. */
export function t(key: string, lang?: string | AppLanguage): string {
  const safeLang = (lang as AppLanguage) || 'uk';
  return ownText(TRANSLATIONS[safeLang], key) || ownText(TRANSLATIONS['uk'], key) || key;
}

// ─── Phrase translation ─────────────────────────────────────────────────────
// Screens and thunks write the Ukrainian text in code and wrap it: tr('Скарга на {name}', lang, { name }).
// The Ukrainian text doubles as the lookup key; a unit test guarantees every key exists in en and
// that no Ukrainian UI literal is left outside tr()/ph().

const PHRASES: Record<Exclude<AppLanguage, 'uk'>, Record<string, string>> = { en };

export type TrParams = Record<string, string | number>;

const interpolate = (text: string, params?: TrParams) =>
  params ? text.replace(/\{(\w+)\}/g, (match, name: string) => (name in params ? String(params[name]) : match)) : text;

/** Перекладає українську фразу й підставляє параметри; невідомий переклад залишає вихідний текст. */
export function tr(text: string, lang: AppLanguage | string | undefined, params?: TrParams): string {
  const dictionary =
    lang && lang !== 'uk' && Object.prototype.hasOwnProperty.call(PHRASES, lang) ? PHRASES[lang as Exclude<AppLanguage, 'uk'>] : undefined;
  // Remote data typed as string may still not be one: never let a non-string reach the screen
  const source = typeof text === 'string' ? text : String(text ?? '');
  return interpolate(ownText(dictionary, source) ?? source, params);
}

/** Позначає фразу для перевірок локалізації та повертає її без перекладу для пізнішого відображення. */
/**
 * Marks a Ukrainian phrase that lives in data (labels, level names, validation messages) and is translated
 * where it is displayed: `tr(item.label, lang)`. It returns the text unchanged; its job is to make the
 * phrase discoverable so the tests can demand translations for it.
 */
export const ph = (text: string): string => text;

/** BCP 47 locale for date/number formatting in the given UI language */
export const LOCALE_BY_LANG: Record<AppLanguage, string> = { uk: 'uk-UA', en: 'en-GB' };
