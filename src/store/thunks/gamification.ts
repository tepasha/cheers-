/** Застосовує винагороди, оновлює локальний прогрес і відновлює його з хмари без зменшення вже набраного XP. */

import { queueSync } from './outbox';
import type { AppThunk } from '../hooks';
import { gamificationStateSet } from '../slices/gamificationSlice';
import { applyBonusXp, applyCheckIn, CheckInInput, CheckInResult } from '../../logic/gamification';
import { selectGamification } from '../selectors';
import { sounds } from '../../services/soundService';
import { firestoreSyncService } from '../../services/firestoreSyncService';
import { captureSession } from '../sessionGuard';

/** Застосовує чистий розрахунок винагороди до прогресу поточного акаунта й запускає синхронізацію. */
export const recordCheckIn =
  (data: CheckInInput): AppThunk<CheckInResult> =>
  (dispatch, getState) => {
    const state = getState();
    const userId = state.auth.user.id;
    const result = applyCheckIn(selectGamification(state), data);

    dispatch(gamificationStateSet({ userId, state: result.updatedState }));
    if (result.didLevelUp) sounds.playMatchCheer();
    else sounds.playClink();
    dispatch(queueSync('syncGamification', 'gamification', [userId, result.updatedState]));
    return result;
  };

/** Змінює XP поточного акаунта на передану величину; від’ємне значення використовується для повернення бонусу. */
export const addBonusXp =
  (amount: number, _reason?: string): AppThunk<{ didLevelUp: boolean }> =>
  (dispatch, getState) => {
    const state = getState();
    const userId = state.auth.user.id;
    const { updatedState, didLevelUp } = applyBonusXp(selectGamification(state), amount);

    dispatch(gamificationStateSet({ userId, state: updatedState }));
    if (didLevelUp) sounds.playMatchCheer();
    else if (amount > 0) sounds.playClink();
    dispatch(queueSync('syncGamification', 'gamification', [userId, updatedState]));
    return { didLevelUp };
  };

/**
 * A new phone or a reinstall starts at 0 XP while the account's progress sits in Firestore. Without this the first
 * reward on the new device would overwrite the cloud copy with a lower total. The higher of the two wins (the local
 * copy can be ahead while its write is still queued); check-in history is device-only and kept as is.
 */
export const restoreGamificationFromCloud =
  (): AppThunk<Promise<void>> =>
  async (dispatch, getState) => {
    const { user } = getState().auth;
    if (!user.isLoggedIn || !user.id) return;
    const current = captureSession(getState);
    const cloud = await firestoreSyncService.getUserGamification(user.id);
    if (!current() || !cloud) return;
    const local = selectGamification(getState());
    if (cloud.xp <= local.xp) return;
    const achievements = Array.from(new Set([...local.achievements, ...cloud.achievements]));
    dispatch(gamificationStateSet({ userId: user.id, state: { ...local, xp: cloud.xp, level: cloud.level, totalMeetups: Math.max(local.totalMeetups, cloud.totalMeetups), achievements } }));
  };

