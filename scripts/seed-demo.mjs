#!/usr/bin/env node
/** Наповнює демонстраційне середовище тестовими акаунтами та даними для перевірки інтерфейсу й знімків екрана. */

/**
 * Fills the LOCAL Firebase emulators (`npm run emulators:demo`) with invented demo data for store screenshots and
 * manual testing: a signed-up, verified, 21+ demo account, people nearby in central Kyiv, live tables, meetups and
 * encrypted chats. Refuses to run unless every Admin SDK call is pointed at an emulator of the `demo-budmo` project
 * (a `demo-` project id can never reach real Google services).
 *
 *   npm run seed:demo        (re-runnable: it wipes the emulators first)
 *
 * Sign in to the app with DEMO_EMAIL / DEMO_PASSWORD below (emulator-only account).
 */
import { createRequire } from 'node:module';
import { gcm } from '@noble/ciphers/aes.js';
import { hkdf } from '@noble/hashes/hkdf.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { randomBytes } from 'node:crypto';
import { geohashForLocation } from 'geofire-common';

export const PROJECT_ID = 'demo-budmo';
export const DATABASE_ID = 'budmo-demo';
export const DEMO_EMAIL = 'demo@budmo.test';
export const DEMO_PASSWORD = 'Budmo-demo-2026';
const HOST = process.env.EMULATOR_HOST ?? '127.0.0.1';

process.env.FIREBASE_AUTH_EMULATOR_HOST = `${HOST}:9099`;
process.env.FIRESTORE_EMULATOR_HOST = `${HOST}:8080`;
process.env.GCLOUD_PROJECT = PROJECT_ID;

// firebase-admin lives in the Cloud Functions package
const require = createRequire(new URL('../functions/package.json', import.meta.url));
const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, Timestamp } = require('firebase-admin/firestore');

const TERMS_VERSION = '2026-10-07'; // functions/src/access.ts
const KYIV = { lat: 50.4501, lng: 30.5234 };

// Same key derivation as src/services/cryptoService.ts (v2), so the app decrypts what is seeded here
const APP_SECRET_SALT = 'budmo_kyiv_e2ee_2026_salt_v1';
const enc = new TextEncoder();
function encrypt(text, chatId) {
  const key = hkdf(sha256, enc.encode(APP_SECRET_SALT), enc.encode('budmo/chat-key/v2'), enc.encode(chatId), 32);
  const iv = new Uint8Array(randomBytes(12));
  const b64 = (u) => Buffer.from(u).toString('base64');
  return `enc:v2:${b64(iv)}:${b64(gcm(key, iv).encrypt(enc.encode(text)))}`;
}

const at = (dLat, dLng) => ({ lat: +(KYIV.lat + dLat).toFixed(5), lng: +(KYIV.lng + dLng).toFixed(5) });
const coarse = (n) => Math.round(n * 50) / 50;
const clock = (ms) => new Date(ms).toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Kyiv' });

const ME = {
  uid: 'demo_me', name: 'Олена', age: 27, birthDate: '1999-04-12', ...at(0, 0),
  tagline: 'Шукаю компанію на крафт після роботи', bio: 'Дизайнерка, люблю настолки й нові бари на Подолі.',
  preferredDrinks: ['craft', 'cocktail'], currentMood: 'board_games', paymentRule: 'split_50_50',
  favoriteBars: ['Пивна на Подолі', 'Коктейль-бар «Ліхтар»'], talkTopics: ['дизайн', 'настолки', 'подорожі'],
};

const PEOPLE = [
  { uid: 'demo_andriy', name: 'Андрій', age: 29, ...at(0.004, 0.006), tagline: 'Крафт і футбол — ідеальний вечір', bio: 'Інженер, вболіваю за збірну.', preferredDrinks: ['craft', 'beer'], currentMood: 'sports_football', paymentRule: 'rounds', favoriteBars: ['Спорт-паб «Штанга»'], talkTopics: ['футбол', 'техніка'] },
  { uid: 'demo_iryna', name: 'Ірина', age: 31, ...at(-0.006, 0.003), tagline: 'Вино, джаз і довгі розмови', bio: 'Перекладачка. Люблю живу музику.', preferredDrinks: ['wine'], currentMood: 'live_music', paymentRule: 'each_for_themselves', favoriteBars: ['Винний льох'], talkTopics: ['музика', 'книжки'] },
  { uid: 'demo_maksym', name: 'Максим', age: 26, ...at(0.009, -0.005), tagline: 'Айтішник, шукаю компанію на коктейлі', bio: 'Бекенд-розробник. Говорю про все, крім продакшну.', preferredDrinks: ['cocktail', 'whiskey'], currentMood: 'coding_it', paymentRule: 'split_50_50', favoriteBars: ['Коктейль-бар «Ліхтар»'], talkTopics: ['IT', 'стартапи'] },
  { uid: 'demo_sofia', name: 'Софія', age: 24, ...at(-0.003, -0.009), tagline: 'Барний тур по Подолу? Я в ділі!', bio: 'Студентка магістратури, фотографую місто.', preferredDrinks: ['cider', 'cocktail'], currentMood: 'bar_crawl', paymentRule: 'each_for_themselves', favoriteBars: ['Сидрова на Ярославовій'], talkTopics: ['фото', 'мандри'] },
  { uid: 'demo_taras', name: 'Тарас', age: 34, ...at(0.012, 0.01), tagline: 'Віскі та філософія', bio: 'Викладач історії. Можу розповісти про кожен будинок.', preferredDrinks: ['whiskey'], currentMood: 'deep_philosophy', paymentRule: 'i_treat', favoriteBars: ['Віскі-бар «Дубова бочка»'], talkTopics: ['історія', 'філософія'] },
  { uid: 'demo_kateryna', name: 'Катерина', age: 28, ...at(-0.01, 0.008), tagline: 'Безалкогольне, але весело', bio: 'Бігаю марафони, люблю настолки.', preferredDrinks: ['non_alcoholic'], currentMood: 'board_games', paymentRule: 'split_50_50', favoriteBars: ['Антикафе «Кубик»'], talkTopics: ['спорт', 'настолки'] },
  { uid: 'demo_oleh', name: 'Олег', age: 30, ...at(0.002, -0.013), tagline: 'Просто поспілкуватись за келихом', bio: 'Маркетолог, новий у Києві.', preferredDrinks: ['beer', 'craft'], currentMood: 'chill_talk', paymentRule: 'rounds', favoriteBars: ['Пивна на Подолі'], talkTopics: ['маркетинг', 'кіно'] },
];

function assertEmulatorOnly() {
  for (const v of ['FIREBASE_AUTH_EMULATOR_HOST', 'FIRESTORE_EMULATOR_HOST']) {
    if (!process.env[v]) throw new Error(`${v} is not set: refusing to seed a real project`);
  }
  if (!PROJECT_ID.startsWith('demo-')) throw new Error('Seed only a demo- project');
}

async function wipe() {
  const opts = { method: 'DELETE' };
  await fetch(`http://${HOST}:8080/emulator/v1/projects/${PROJECT_ID}/databases/${DATABASE_ID}/documents`, opts);
  await fetch(`http://${HOST}:9099/emulator/v1/projects/${PROJECT_ID}/accounts`, opts);
}

async function main() {
  assertEmulatorOnly();
  await wipe();
  initializeApp({ projectId: PROJECT_ID });
  const auth = getAuth();
  const db = getFirestore(DATABASE_ID);
  const now = Date.now();
  const iso = (ms) => new Date(ms).toISOString();

  // Accounts: verified e-mail and the server-issued 21+ claim, as completeOnboarding would leave them
  for (const p of [ME, ...PEOPLE]) {
    const isMe = p.uid === ME.uid;
    await auth.createUser({
      uid: p.uid, displayName: p.name, emailVerified: true,
      email: isMe ? DEMO_EMAIL : `${p.uid}@budmo.test`,
      password: isMe ? DEMO_PASSWORD : `${DEMO_PASSWORD}-${p.uid}`,
    });
    await auth.setCustomUserClaims(p.uid, { age_21: true, terms_version: TERMS_VERSION });
    const { uid, birthDate, lat, lng, ...pub } = p;
    await db.doc(`users/${uid}`).set({
      id: uid, ...pub, avatar: '', shareLocation: !isMe, // nearby visibility is opt-in; the demo account starts hidden
      ...(isMe ? {} : { lat: coarse(lat), lng: coarse(lng), geohash: geohashForLocation([coarse(lat), coarse(lng)], 9) }),
      lastSeenAt: iso(now - 5 * 60_000), updatedAt: iso(now),
    });
    await db.doc(`users/${uid}/private/profile`).set({
      email: isMe ? DEMO_EMAIL : `${uid}@budmo.test`, birthDate: birthDate ?? '1996-06-01',
      termsVersion: TERMS_VERSION, termsAcceptedAt: iso(now - 30 * 86400_000),
    });
  }

  // Live tables (expire after 4 h, like the app's own). `drink` is free text in the app, not a DrinkType code
  const tables = [
    { by: PEOPLE[0], bar: 'Спорт-паб «Штанга»', area: 'Поділ', drink: 'Крафтове пиво', text: 'Дивимось матч, є два вільних місця 🍺', slots: 2, joined: [PEOPLE[6].uid], ago: 20 },
    { by: PEOPLE[1], bar: 'Винний льох', area: 'Печерськ', drink: 'Сухе вино', text: 'Джаз-вечір, шукаю компанію на дегустацію', slots: 3, joined: [], ago: 45 },
    { by: PEOPLE[3], bar: 'Сидрова на Ярославовій', area: 'Золоті ворота', drink: 'Сидр і коктейлі', text: 'Стартуємо барний тур, приєднуйтесь!', slots: 4, joined: [PEOPLE[2].uid], ago: 10 },
  ];
  for (const [i, t] of tables.entries()) {
    const id = `demo_table_${i + 1}`;
    const created = now - t.ago * 60_000;
    await db.doc(`hangouts/${id}`).set({
      id, userId: t.by.uid, userName: t.by.name, userAvatar: '', barName: t.bar, locationArea: t.area,
      drinkPreference: t.drink, description: t.text, createdAt: iso(created), createdAtTimestamp: created,
      expiresAt: created + 4 * 3600_000, slotsAvailable: t.slots, participantsCount: 1 + t.joined.length,
      lat: t.by.lat, lng: t.by.lng, status: 'active', joinedUsers: t.joined,
    });
  }

  // Group meetups in the coming days
  const part = (p, role, status) => ({ userId: p.uid, userName: p.name, userAvatar: '', role, status, joinedAt: iso(now - 3600_000) });
  const meetups = [
    { by: PEOPLE[4], title: 'Історична прогулянка + віскі', desc: 'Пройдемося Андріївським узвозом, потім — дегустація у «Дубовій бочці».', venue: 'Віскі-бар «Дубова бочка»', addr: 'Андріївський узвіз, 10', inDays: 1, hour: 19, drink: 'Віскі', max: 8, tag: 'deep_philosophy', guests: [part(ME, 'member', 'going'), part(PEOPLE[1], 'member', 'going'), part(PEOPLE[6], 'member', 'invited')] },
    { by: PEOPLE[5], title: 'Вечір настолок', desc: 'Каркасон, Діксіт і Кодові імена. Новачкам пояснимо правила!', venue: 'Антикафе «Кубик»', addr: 'вул. Саксаганського, 21', inDays: 2, hour: 18, drink: 'Лимонади та чай', max: 6, tag: 'board_games', guests: [part(PEOPLE[2], 'member', 'going'), part(PEOPLE[3], 'member', 'going')] },
    { by: ME, title: 'Крафтова п’ятниця', desc: 'Пробуємо нові сезонні сорти. Ділимо рахунок навпіл.', venue: 'Пивна на Подолі', addr: 'вул. Сагайдачного, 25', inDays: 3, hour: 20, drink: 'Крафтове пиво', max: 6, tag: 'chill_talk', guests: [part(PEOPLE[0], 'member', 'going'), part(PEOPLE[6], 'member', 'going'), part(PEOPLE[2], 'member', 'invited')] },
  ];
  for (const [i, m] of meetups.entries()) {
    const id = `demo_meetup_${i + 1}`;
    const start = new Date(now + m.inDays * 86400_000);
    start.setUTCHours(m.hour - 2, 0, 0, 0); // Kyiv is UTC+2 in November
    const participants = Object.fromEntries([part(m.by, 'host', 'going'), ...m.guests].map((p) => [p.userId, p]));
    await db.doc(`group_meetups/${id}`).set({
      id, title: m.title, description: m.desc, venueName: m.venue, venueAddress: m.addr,
      scheduledDate: start.toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', timeZone: 'Europe/Kyiv' }),
      scheduledTime: `${m.hour}:00`, dateTimeIso: start.toISOString(), endsAt: start.getTime() + 24 * 3600_000,
      drinkPreference: m.drink, maxParticipants: m.max, participants, creatorId: m.by.uid, creatorName: m.by.name,
      creatorAvatar: '', status: 'upcoming', lat: m.by.lat, lng: m.by.lng, createdAt: iso(now - 86400_000), topicTag: m.tag,
      updatedAt: iso(now),
    });
  }

  // Encrypted chats: two direct messages and one group
  const dmId = (a, b) => `dm_${[a, b].sort().join('_')}`;
  const chats = [
    { id: dmId(ME.uid, PEOPLE[0].uid), with: [PEOPLE[0]], msgs: [
      [PEOPLE[0], 'Привіт! Бачив, ти теж любиш крафт 🍺', 95], [ME, 'Привіт! Так, особливо IPA', 90],
      [PEOPLE[0], 'Сьогодні в «Штанзі» матч, приєднуйся', 30], [ME, 'Звучить круто, буду о 19:30!', 25], [PEOPLE[0], 'Будьмо! 🍻', 24]] },
    { id: dmId(ME.uid, PEOPLE[1].uid), with: [PEOPLE[1]], msgs: [
      [PEOPLE[1], 'Дякую за вчорашній вечір, було дуже затишно', 300], [ME, 'Взаємно! Повторимо на джазі?', 280], [PEOPLE[1], 'Обов’язково 🎷', 260]] },
    { id: 'group_demo_kraft', group: { name: 'Крафтова п’ятниця', topic: 'Пивна на Подолі, п’ятниця 20:00' }, with: [PEOPLE[0], PEOPLE[6], PEOPLE[2]], msgs: [
      [ME, 'Всім привіт! Бронюю стіл на шістьох', 180], [PEOPLE[6], 'Супер, я з другом можу?', 170], [ME, 'Звісно, місця є', 165],
      [PEOPLE[2], 'Я трохи запізнюсь, візьміть мені щось темне 😄', 60]] },
  ];
  for (const c of chats) {
    const members = [ME.uid, ...c.with.map((p) => p.uid)];
    const msgs = c.msgs.map(([who, text, minsAgo], i) => ({ id: `${c.id}_m${i + 1}`, who, text, ms: now - minsAgo * 60_000 }));
    const last = msgs[msgs.length - 1];
    const lastCipher = encrypt(last.text, c.id);
    await db.doc(`chats/${c.id}`).set({
      members, isGroup: !!c.group,
      profiles: Object.fromEntries([ME, ...c.with].map((p) => [p.uid, { name: p.name, avatar: '' }])),
      ...(c.group ? {
        createdBy: ME.uid, groupName: c.group.name, groupTopic: c.group.topic, groupAvatar: '',
        participants: [{ id: ME.uid, name: ME.name, avatar: '', role: 'admin' }, ...c.with.map((p) => ({ id: p.uid, name: p.name, avatar: '', role: 'member' }))],
      } : {}),
      lastMessageId: last.id, lastCipherPayload: lastCipher, lastSenderId: last.who.uid, lastMessageTime: clock(last.ms), updatedAt: iso(last.ms),
    });
    for (const m of msgs) {
      await db.doc(`chats/${c.id}/messages/${m.id}`).set({
        id: m.id, chatId: c.id, senderId: m.who.uid, senderName: m.who.name, senderAvatar: null,
        cipherPayload: m === last ? lastCipher : encrypt(m.text, c.id), type: 'text', proposalData: null,
        timestamp: clock(m.ms), isEncrypted: true, createdAt: Timestamp.fromMillis(m.ms),
      });
    }
  }

  // Friends of the demo account
  for (const p of [PEOPLE[0], PEOPLE[1], PEOPLE[4]]) {
    await db.doc(`users/${ME.uid}/friends/${p.uid}`).set({
      id: p.uid, userId: ME.uid, friendId: p.uid, friendName: p.name, friendAvatar: '', tagline: p.tagline,
      locationName: '', drinkPreference: p.preferredDrinks[0], addedAt: iso(now - 7 * 86400_000),
    });
  }

  console.log(`Seeded ${PEOPLE.length + 1} users, ${tables.length} tables, ${meetups.length} meetups, ${chats.length} chats.`);
  console.log(`Sign in as ${DEMO_EMAIL} (password: see scripts/seed-demo.mjs).`);
}

main().catch((err) => { console.error(err); process.exit(1); });
