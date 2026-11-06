import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { colors, spacing } from '../theme';
import { Button } from './ui';
import seagull from '../../assets/oops-seagull.svg';

interface Props {
  /** Already translated */
  title: string;
  message: string;
  retryLabel: string;
  onRetry: () => void;
  /** Optional second action (e.g. "To the main screen"), already translated */
  secondaryLabel?: string;
  onSecondary?: () => void;
}

/**
 * The "Oops, something went wrong" page with the puzzled seagull: shown by the error boundaries (a crashed screen or
 * the whole app) and by screens whose content failed to load (the map). Texts come in translated, so it also works
 * outside the store (the root boundary passes its own language).
 */
export const OopsView = ({ title, message, retryLabel, onRetry, secondaryLabel, onSecondary }: Props) => (
  <View style={styles.root} accessibilityRole="alert">
    <Image source={seagull} style={styles.art} contentFit="contain" accessibilityIgnoresInvertColors accessible={false} />
    <Text style={styles.title}>{title}</Text>
    <Text style={styles.body}>{message}</Text>
    <View style={styles.actions}>
      <Button label={retryLabel} onPress={onRetry} icon="refresh-cw" />
      {secondaryLabel && onSecondary ? <Button label={secondaryLabel} onPress={onSecondary} variant="secondary" icon="home" /> : null}
    </View>
  </View>
);

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.md },
  art: { width: 220, height: 220, marginBottom: spacing.sm },
  title: { color: colors.text, fontSize: 22, fontWeight: '800', textAlign: 'center' },
  body: { color: colors.textMuted, fontSize: 15, lineHeight: 21, textAlign: 'center', maxWidth: 340, marginBottom: spacing.sm },
  actions: { alignSelf: 'stretch', gap: spacing.sm, maxWidth: 360, width: '100%', marginHorizontal: 'auto' },
});
