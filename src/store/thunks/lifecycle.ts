/** Обробляє завершення столиків і зустрічей, сповіщає учасників та дає господарю поновити столик. */

import type { AppThunk } from '../hooks';
import type { HangoutAlert } from '../../types';
import { expiredHangoutsPruned, hangoutPublished, hangoutsSynced } from '../slices/hangoutsSlice';
import { archivedMeetupsPruned } from '../slices/meetupsSlice';
import { endedTableAcknowledged, endedTablesNoticed } from '../slices/uiSlice';
import { isHangoutExpired } from '../../logic/lifecycle';
import { firestoreSyncService } from '../../services/firestoreSyncService';
import { notifyTableSeat } from './notifications';
import { trFor } from './lang';

/** Tables that ended while this person was part of them (hosted or took a seat): they get the "ended" modal */
const endedAmongMine = (items: HangoutAlert[], myId: string, now: number): HangoutAlert[] =>
  items.filter((h) => typeof h.expiresAt === 'number' && isHangoutExpired(h, now) && (h.userId === myId || !!h.joinedUsers?.includes(myId)));

/** A Firestore snapshot of live tables. A table of mine that is missing from it because its time ran out is announced. */
export const syncHangouts =
  (incoming: HangoutAlert[]): AppThunk =>
  (dispatch, getState) => {
    const state = getState();
    const now = Date.now();
    const arrived = new Set(incoming.map((h) => h.id));
    const gone = state.hangouts.items.filter((h) => !arrived.has(h.id));
    const myId = state.auth.user.id;
    const ended = endedAmongMine(gone, myId, now);
    if (ended.length > 0) dispatch(endedTablesNoticed(ended));
    const guests = newGuestsAtMyTables(state.hangouts.items, incoming, myId);
    dispatch(hangoutsSynced(incoming));
    // Only tables already on screen are compared, so a cold start or the first snapshot announces nobody
    const tr = trFor(getState);
    for (const { table, guestId } of guests) {
      const known = state.buddies.items.find((b) => b.id === guestId);
      dispatch(notifyTableSeat({
        venueName: table.barName,
        guestName: known?.name || tr('Гість'),
        guestAvatar: known?.avatar,
        hangoutId: table.id,
      }));
    }
  };

/** People who took a seat at one of my tables since the previous snapshot */
const newGuestsAtMyTables = (previous: HangoutAlert[], incoming: HangoutAlert[], myId: string) => {
  const before = new Map(previous.map((h) => [h.id, new Set(h.joinedUsers ?? [])]));
  return incoming.flatMap((table) => {
    const seen = table.userId === myId ? before.get(table.id) : undefined;
    if (!seen) return [];
    return (table.joinedUsers ?? []).filter((id) => id !== myId && !seen.has(id)).map((guestId) => ({ table, guestId }));
  });
};

/** Timer-driven cleanup of what is on screen (the quiet-feed case, where no snapshot arrives) */
export const pruneExpiredContent =
  (now = Date.now()): AppThunk =>
  (dispatch, getState) => {
    const state = getState();
    const ended = endedAmongMine(state.hangouts.items, state.auth.user.id, now);
    if (ended.length > 0) dispatch(endedTablesNoticed(ended));
    dispatch(expiredHangoutsPruned(now));
    dispatch(archivedMeetupsPruned(now));
  };

/** The host brings the ended table back for another 4 hours (guests have to take a seat again if it was already removed) */
export const renewHangout =
  (table: HangoutAlert): AppThunk<Promise<boolean>> =>
  async (dispatch, getState) => {
    if (getState().auth.user.id !== table.userId) return false;
    dispatch(endedTableAcknowledged(table.id));
    try {
      const expiresAt = await firestoreSyncService.renewHangout(table);
      dispatch(hangoutPublished({ ...table, expiresAt, participantsCount: Math.max(1, table.participantsCount), status: 'active' }));
      return true;
    } catch (err) {
      console.warn('Renewing the table failed:', err);
      return false;
    }
  };

/** Прибирає підтверджене сповіщення про завершення конкретного столика. */
export const acknowledgeEndedTable =
  (tableId: string): AppThunk =>
  (dispatch) => {
    dispatch(endedTableAcknowledged(tableId));
  };
