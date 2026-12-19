/** Сторінка помилки з повторною спробою, поверненням додому й копіюванням технічного звіту для підтримки. */

import React, { useEffect, useRef, useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import * as Clipboard from 'expo-clipboard';
import { colors, spacing } from '../theme';
import { Button } from './ui';
import { tr } from '../services/i18nService';
import { supportContacts } from '../services/support';
import { supportMailto, type SupportContacts } from '../logic/support';
import type { AppLanguage } from '../types';
import seagull from '../../assets/oops-seagull.svg';

interface Props {
  lang: AppLanguage;
  message: string;
  onRetry: () => void;
  /** Optional "To the main screen" */
  onHome?: () => void;
  /** Technical details (logic/errorReport): copied by "Copy error" and put into the support e-mail */
  report: string;
  /** Overridable for tests; defaults to this build's SUPPORT_EMAIL / SUPPORT_URL */
  support?: SupportContacts;
}

/**
 * The "Oops, something went wrong" page with the crest seagull: shown by the error boundaries (a crashed screen or
 * the whole app) and by screens whose content failed to load (the map). Takes the language as a prop, so it also
 * works for the root boundary.
 */
export const OopsView = ({ lang, message, onRetry, onHome, report, support = supportContacts }: Props) => {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    await Clipboard.setStringAsync(report);
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2000);
  };

  const contactSupport = async () => {
    if (support.url) {
      // Support lives in Telegram: a t.me link cannot carry a message, so the report goes to the clipboard to paste there
      await copy();
      await Linking.openURL(support.url);
    } else if (support.email) {
      await Linking.openURL(supportMailto(support.email, tr('Помилка в застосунку «Будьмо!»', lang), report));
    }
  };
  const hasSupport = !!(support.email || support.url);

  return (
    <View style={styles.root} accessibilityRole="alert">
      <Image source={seagull} style={styles.art} contentFit="contain" accessible={false} />
      <Text style={styles.title}>{tr('Упс, щось пішло не так', lang)}</Text>
      <Text style={styles.body}>{message}</Text>
      <View style={styles.actions}>
        <Button label={tr('Спробувати ще раз', lang)} onPress={onRetry} icon="refresh-cw" />
        {onHome ? <Button label={tr('На головну', lang)} onPress={onHome} variant="secondary" icon="home" /> : null}
        <View style={styles.row}>
          <Button
            label={copied ? tr('Скопійовано', lang) : tr('Скопіювати помилку', lang)}
            icon={copied ? 'check' : 'copy'}
            variant="ghost"
            small
            onPress={() => void copy().catch(() => {})}
            style={styles.half}
          />
          {hasSupport ? (
            <Button label={tr('Технічна підтримка', lang)} icon={support.url ? 'send' : 'mail'} variant="ghost" small onPress={() => void contactSupport().catch(() => {})} style={styles.half} />
          ) : null}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.md },
  art: { width: 200, height: 200, marginBottom: spacing.sm },
  title: { color: colors.text, fontSize: 22, fontWeight: '800', textAlign: 'center' },
  body: { color: colors.textMuted, fontSize: 15, lineHeight: 21, textAlign: 'center', maxWidth: 340, marginBottom: spacing.sm },
  actions: { alignSelf: 'stretch', gap: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.sm, justifyContent: 'center' },
  half: { flex: 1 },
});
