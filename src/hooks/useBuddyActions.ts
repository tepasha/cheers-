/** Спільні дії з профілем людини для пошуку, друзів та інших списків: чат, дружба й тост. */

import { useMemo } from 'react';
import { useTr } from './useT';
import { useNavigation } from '@react-navigation/native';
import { BuddyProfile } from '../types';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { dialogs as Alert } from '../services/dialogs';
import { addFriend, matchWithBuddy, openDirectChat, removeFriend } from '../store/thunks/social';
import { recordCheckIn } from '../store/thunks/gamification';
import type { BuddyActions } from '../components/BuddyViews';

/** Shared buddy interactions (open chat, friend toggle, "Будьмо!" toast) for every list of people */
export function useBuddyActions(handlers: Pick<BuddyActions, 'onReport' | 'onDetails'> & { onMatched?: (buddy: BuddyProfile, chatId: string) => void }): BuddyActions {
  const dispatch = useAppDispatch();
  const tr = useTr();
  const navigation = useNavigation();
  const { onReport, onDetails, onMatched } = handlers;
  const friendIds = useAppSelector((s) => s.friends.ids);

  return useMemo(
    () => ({
      onOpenChat: (buddy) => {
        const chatId = dispatch(openDirectChat(buddy));
        navigation.navigate('ChatRoom', { chatId });
      },
      onToggleFriend: (buddy) => {
        if (!friendIds.includes(buddy.id)) {
          dispatch(addFriend(buddy));
          return;
        }
        // Removing is easy to hit by accident next to "add" and takes the friend XP back, so it asks (as the Friends tab does)
        Alert.alert(tr('Прибрати з друзів?'), tr('{name} більше не буде у вашому списку друзів.', { name: buddy.name }), [
          { text: tr('Скасувати'), style: 'cancel' },
          { text: tr('Прибрати'), style: 'destructive', onPress: () => dispatch(removeFriend(buddy.id)) },
        ]);
      },
      onToast: (buddy) => {
        // A toast earns XP and opens (or creates) the conversation
        dispatch(
          recordCheckIn({
            barName: buddy.activeCheckIn?.barName || buddy.favoriteBars[0] || tr('Барний тост'),
            area: buddy.locationName,
            buddyName: buddy.name,
            note: tr('Тост келихами та знайомство з {name}! 🍻', { name: buddy.name }),
            type: 'cheers_toast',
          })
        );
        const chatId = dispatch(matchWithBuddy(buddy));
        onMatched?.(buddy, chatId);
      },
      onReport,
      onDetails,
    }),
    [dispatch, navigation, tr, friendIds, onReport, onDetails, onMatched]
  );
}
