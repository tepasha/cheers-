/** Похідні дані Redux для інтерфейсу й перевірки доступу: видимі профілі, чати, лічильники та відфільтровані списки. */

import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from './index';
import { BuddyProfile, HangoutAlert, GroupMeetup, UserGamificationState } from '../types';
import { calculateDistanceKm, formatDistance } from '../services/geoService';
import { checkRussianTerritoryRestriction, ph } from '../services/i18nService';
import { EMPTY_GAMIFICATION_STATE, getLevelInfo } from '../logic/gamification';
import { NEARBY_MAX_PROFILES, NEARBY_RADIUS_KM } from '../logic/nearby';
import { checkAge } from '../logic/session';

export const selectUser = (s: RootState) => s.auth.user;

/**
 * Спільний допуск до читання й публікації соціальних даних: активний вхід, підтверджена
 * пошта, допустимий вік, відсутність serverEligible=false та територіального блокування.
 * Під час відновлення сесії serverEligible скидається до перевірки Firebase-токена.
 * Мемоізація враховує всі п’ять входів, включно з поточною позицією.
 */
export const selectCanUseApp = createSelector(
  [(s: RootState) => s.auth.user.isLoggedIn, (s: RootState) => s.auth.user.emailVerified, (s: RootState) => s.auth.user.birthDate,
    (s: RootState) => s.auth.user.serverEligible, (s: RootState) => s.location.current],
  (isLoggedIn, emailVerified, birthDate, eligible, location): boolean =>
    isLoggedIn === true && emailVerified === true && eligible !== false && checkAge(birthDate) === 'ok' && !checkRussianTerritoryRestriction(location).isBlocked
);
export const selectLocation = (s: RootState) => s.location.current;
export const selectSettings = (s: RootState) => s.settings;
export const selectLanguage = (s: RootState) => s.settings.language;
export const selectChatThreads = (s: RootState) => s.chats.threads;
export const selectBlockedUsers = (s: RootState) => s.safety.blockedUsers;
export const selectNotifications = (s: RootState) => s.notifications.items;
export const selectActiveBanner = (s: RootState) => s.ui.activeBanner;
export const selectIsOnline = (s: RootState) => s.ui.isOnline;

const selectBlockedIds = createSelector([selectBlockedUsers], (blocked) => new Set(blocked.map((u) => u.userId)));
const selectFriendIds = createSelector([(s: RootState) => s.friends.ids], (ids) => new Set(ids));

export const selectGeoBlock = createSelector(
  [selectLocation],
  (location) => checkRussianTerritoryRestriction(location)
);

/**
 * Live buddies with distance recomputed from the current position, blocked users hidden.
 * A buddy whose source object, distance and friend flag are unchanged keeps the very same output object, so the
 * memoized list rows (BuddyCard / BuddyTile) do not re-render when only something else in the list moved.
 */
const derivedBuddies = new Map<string, { source: BuddyProfile; out: BuddyProfile }>();
export const selectBuddies = createSelector(
  [(s: RootState) => s.buddies.items, selectLocation, selectBlockedIds, selectFriendIds],
  (items, location, blocked, friendIds): BuddyProfile[] => {
    const seen = new Set<string>();
    const result = items
      .filter((b) => !blocked.has(b.id))
      .map((b) => {
        const distanceKm = calculateDistanceKm(location.lat, location.lng, b.coordinates.lat, b.coordinates.lng);
        const isFriend = friendIds.has(b.id);
        seen.add(b.id);
        const cached = derivedBuddies.get(b.id);
        if (cached && cached.source === b && cached.out.distanceKm === distanceKm && cached.out.isFriend === isFriend) return cached.out;
        const out = { ...b, distanceKm, isFriend };
        derivedBuddies.set(b.id, { source: b, out });
        return out;
      })
      .sort((a, b) => a.distanceKm - b.distanceKm);
    for (const id of derivedBuddies.keys()) if (!seen.has(id)) derivedBuddies.delete(id);
    // The stream is already limited to the area; this applies the exact 3 km from the current position and the cap
    return result.filter((b) => b.distanceKm <= NEARBY_RADIUS_KM).slice(0, NEARBY_MAX_PROFILES);
  }
);

/** Приховує столики заблокованих авторів і перераховує відстань від поточної позиції перед сортуванням. */
export const selectHangouts = createSelector(
  [(s: RootState) => s.hangouts.items, selectLocation, selectBlockedIds],
  (items, location, blocked): HangoutAlert[] =>
    items
      .filter((h) => !blocked.has(h.userId))
      .map((h) => {
        if (typeof h.lat !== 'number' || typeof h.lng !== 'number') return h;
        const distanceKm = calculateDistanceKm(location.lat, location.lng, h.lat, h.lng);
        return { ...h, distanceKm, distanceFormatted: formatDistance(distanceKm) };
      })
      .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999))
);

/** Повертає зустрічі, організатори яких не входять до локального списку блокувань. */
export const selectMeetups = createSelector(
  [(s: RootState) => s.meetups.items, selectBlockedIds],
  (items, blocked): GroupMeetup[] => items.filter((m) => !blocked.has(m.creatorId))
);

/** Friends, refreshed with the live profile when that friend is currently online */
export const selectFriends = createSelector(
  [(s: RootState) => s.friends, selectBuddies],
  (friends, buddies): BuddyProfile[] => {
    const live = new Map(buddies.map((b) => [b.id, b]));
    return friends.ids
      .map((id) => live.get(id) ?? friends.profiles[id])
      .filter((b): b is BuddyProfile => Boolean(b))
      .map((b) => ({ ...b, isFriend: true, friendSince: b.friendSince || ph('Нещодавно') }));
  }
);

export const selectFriendsCount = (s: RootState) => s.friends.ids.length;
/** Chats the user should see: not with a blocked person, and not a group created by one */
export const selectVisibleChatThreads = createSelector([selectChatThreads, selectBlockedIds], (threads, blocked) =>
  threads.filter((t) => (t.isGroup ? !(t.createdBy && blocked.has(t.createdBy)) : !blocked.has(t.buddy.id)))
);
export const selectUnreadChatsCount = createSelector([selectVisibleChatThreads], (threads) =>
  threads.reduce((acc, t) => acc + t.unreadCount, 0)
);
export const selectUnreadNotificationsCount = createSelector(
  [selectNotifications],
  (items) => items.filter((n) => !n.isRead).length
);

/** Добирає прогрес саме поточного акаунта; за відсутності запису повертає порожній стан. */
export const selectGamification = (s: RootState): UserGamificationState =>
  s.gamification.byUser[s.auth.user.id] ?? EMPTY_GAMIFICATION_STATE;

export const selectLevelProgress = createSelector([selectGamification], (g) => getLevelInfo(g.xp));

/** Створює селектор однієї розмови за ID; відсутній або невідомий ID дає undefined. */
export const makeSelectChat = (chatId: string | undefined) => (s: RootState) =>
  chatId ? s.chats.threads.find((t) => t.id === chatId) : undefined;
