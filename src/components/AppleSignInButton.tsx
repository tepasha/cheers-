/** Кнопка авторизації Apple з текстом мовою застосунку; запускає переданий обробник входу. */

import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { spacing } from '../theme';

/**
 * "Sign in / Sign up with Apple" in the app's own language (the system button follows the phone's language, not the
 * app's). Apple's Human Interface Guidelines allow a custom button in white with the black Apple logo and this
 * wording. iOS only: the web build replaces this file with a no-op.
 */
export const AppleSignInButton = ({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={label}
    onPress={onPress}
    disabled={disabled}
    style={({ pressed }) => [styles.button, { opacity: disabled ? 0.45 : pressed ? 0.8 : 1 }]}
  >
    <Ionicons name="logo-apple" size={18} color="#000" />
    <Text style={styles.label}>{label}</Text>
  </Pressable>
);

const styles = StyleSheet.create({
  button: {
    marginTop: spacing.sm,
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  label: { color: '#000', fontSize: 15, fontWeight: '700' },
});
