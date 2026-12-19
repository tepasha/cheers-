/** Форми входу й реєстрації та вибір провайдера авторизації; відображає результати операцій Firebase. */

import React, { useEffect, useMemo, useState } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { KeyboardAvoidingView, Linking, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import appIcon from '../../assets/logo.png'; // 256 px copy: the 1024 px store icon would cost 1 MB of bundle
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Field, SegmentedControl } from '../components/ui';
import { BirthDatePicker } from '../components/BirthDatePicker';
import { colors, radius, spacing, typography } from '../theme';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { authNoticeSet, authErrorSet, authOperationSet } from '../store/slices/uiSlice';
import { profileUpdated } from '../store/slices/authSlice';
import { prefillGoogleBirthDate } from '../store/thunks/auth';
import { authService, describeAuthError } from '../services/authService';
import { firebaseConfigured } from '../services/firebase';
import { analyticsService } from '../services/analyticsService';
import { calculateAge } from '../utils/ageUtils';
import { parseBirthDateInput } from '../logic/dateInput';
import { MIN_AGE, isValidEmail, validatePassword } from '../logic/session';
import { useTr } from '../hooks/useT';
import { LegalLinks } from '../components/LegalLinks';
import { isGoogleSignInConfigured } from '../services/googleSignIn';
import { AppleSignInButton } from '../components/AppleSignInButton';
import { isAppleSignInAvailable } from '../services/appleSignIn';
import Constants from 'expo-constants';

const supportEmail = Constants.expoConfig?.extra?.support?.email;
const SUPPORT_URI = typeof supportEmail === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail) ? `mailto:${supportEmail}` : undefined;

type Mode = 'login' | 'register';

export const AuthScreen = () => {
  const tr = useTr();
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<Mode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [birthInput, setBirthInput] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const birthIso = useMemo(() => parseBirthDateInput(birthInput), [birthInput]);
  const age = birthIso ? calculateAge(birthIso) : null;
  const registering = mode === 'register';

  const errors = {
    email: isValidEmail(email) ? null : tr('Введіть коректний email'),
    password: registering ? validatePassword(password) : password ? null : tr('Введіть пароль'),
    name: registering && !name.trim() ? tr('Вкажіть імʼя') : null,
    birth: !registering
      ? null
      : birthIso === null
        ? tr('Оберіть дату народження')
        : age === null
          ? tr('Некоректна дата народження')
          : age < MIN_AGE
            ? tr('Додаток доступний з {MIN_AGE} років', { MIN_AGE })
            : null,
  };
  const hasErrors = Object.values(errors).some(Boolean);

  const underageNotice = useAppSelector((s) => s.ui.authNotice === 'underage');


  /** Google or Apple: the auth listener signs the person in; a new account is asked for its birth date next */
  // Sign in with Apple exists on iOS 13+ only (App Store Guideline 4.8 asks for it next to Google)
  const [appleAvailable, setAppleAvailable] = useState(false);
  useEffect(() => {
    let alive = true;
    void isAppleSignInAvailable().then((ok) => alive && setAppleAvailable(ok));
    return () => {
      alive = false;
    };
  }, []);

  const providerSignIn = async (method: 'google' | 'apple') => {
    // Google and Apple need none of the form fields: drop hints left by an earlier submit of the form
    setSubmitted(false);
    setError(null);
    setInfo(null);
    dispatch(authNoticeSet(null));
    if (!firebaseConfigured) {
      setError(tr('Демо-режим: Firebase не налаштовано, вхід недоступний. Заповніть .env (див. .env.example).'));
      return;
    }
    setBusy(true);
    dispatch(authOperationSet(true));
    try {
      if (method === 'google') {
        const result = await authService.loginWithGoogle();
        if (result?.birthDate) dispatch(prefillGoogleBirthDate(result.user.uid, result.birthDate));
        if (result) analyticsService.trackEvent(result.isNewUser ? 'sign_up' : 'login', { method });
        else setInfo(tr('Вікно Google закрилося без завершення входу. Якщо ви його не закривали, перевірте налаштування Google-входу'));
      } else {
        const result = await authService.loginWithApple();
        if (result) {
          analyticsService.trackEvent(result.isNewUser ? 'sign_up' : 'login', { method });
          // Apple tells the name once, after the auth listener has already run: hand it to the profile now
          if (result.fullName) dispatch(profileUpdated({ name: result.fullName.slice(0, 60) }));
        }
      }
    } catch (err) {
      // The generic message hides the cause; keep it in the log so a misconfigured provider can be diagnosed
      if (describeAuthError(err) === describeAuthError(null)) console.warn(`[auth] ${method} sign-in failed:`, err);
      setError(tr(describeAuthError(err)));
    } finally {
      setBusy(false);
      dispatch(authOperationSet(false));
    }
  };

  const submit = async () => {
    setSubmitted(true);
    setError(null);
    setInfo(null);
    dispatch(authNoticeSet(null));
    if (hasErrors) return;
    if (!firebaseConfigured) {
      setError(tr('Демо-режим: Firebase не налаштовано, вхід недоступний. Заповніть .env (див. .env.example).'));
      return;
    }

    setBusy(true);
    dispatch(authOperationSet(true));
    try {
      if (registering && birthIso) {
        await authService.register({ email, password, name, birthDate: birthIso });
        // The auth listener signs the user in; keep the details they just typed
        dispatch(profileUpdated({ name: name.trim(), birthDate: birthIso, serverEligible: true }));
        analyticsService.trackEvent('sign_up', { method: 'email' });
      } else {
        await authService.login(email, password);
        analyticsService.trackEvent('login', { method: 'email' });
      }
    } catch (err) {
      setError(tr(describeAuthError(err)));
      if (registering) dispatch(authErrorSet(true));
    } finally {
      setBusy(false);
      dispatch(authOperationSet(false));
    }
  };

  const forgotPassword = async () => {
    setError(null);
    setInfo(null);
    if (!isValidEmail(email)) {
      setSubmitted(true);
      setError(tr('Введіть email, на який надіслати лист'));
      return;
    }
    setBusy(true);
    try {
      await authService.resetPassword(email);
    } catch {
      // Same message either way: do not reveal whether an account exists for this address
    } finally {
      setBusy(false);
      setInfo(tr('Якщо акаунт існує, ми надіслали лист для відновлення пароля'));
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior="padding">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.xl }]}
      >
        <View style={styles.hero}>
          <Image source={appIcon} style={styles.logo} />
          <Text style={[typography.title, { fontSize: 26 }]}>{tr('Будьмо!')}</Text>
          <Text style={[typography.small, { textAlign: 'center', lineHeight: 18 }]}>
            {tr('Знаходь компанію для посиденьок, створюй спільні сходки та спілкуйся у зашифрованих чатах')}
          </Text>
        </View>

        <SegmentedControl<Mode>
          value={mode}
          onChange={(m) => {
            setMode(m);
            setSubmitted(false);
            setError(null);
            setInfo(null);
          }}
          options={[
            { value: 'login', label: tr('Вхід') },
            { value: 'register', label: tr('Реєстрація') },
          ]}
        />
        <View style={{ height: spacing.lg }} />

        {registering && (
          <>
            <Field label={tr('ІМ’Я')} value={name} onChangeText={setName} placeholder={tr('Як до тебе звертатись')} autoCapitalize="words" maxLength={40} />
            {submitted && errors.name && <Text style={styles.error}>{tr(errors.name)}</Text>}
          </>
        )}
        <Field
          label="EMAIL"
          value={email}
          onChangeText={setEmail}
          placeholder="you@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
        />
        {submitted && errors.email && <Text style={styles.error}>{tr(errors.email)}</Text>}
        <Field
          // A fresh field per mode: iOS keeps its "strong password" cover view where the field was when the content
          // type switches in place, and it then sits over the email field
          key={registering ? 'new-password' : 'current-password'}
          label={tr('ПАРОЛЬ')}
          value={password}
          onChangeText={setPassword}
          placeholder={registering ? tr('Щонайменше 8 символів, літери й цифри') : tr('Ваш пароль')}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete={registering ? 'new-password' : 'current-password'}
          textContentType={registering ? 'newPassword' : 'password'}
        />
        {submitted && errors.password && <Text style={styles.error}>{tr(errors.password)}</Text>}
        {registering && (
          <>
            <BirthDatePicker value={birthInput} onChange={setBirthInput} disabled={busy} />
            {age !== null && age >= MIN_AGE && <Text style={styles.hint}>{tr('Вік: {age}', { age })}</Text>}
            {(submitted || (birthIso && age !== null && age < MIN_AGE)) && errors.birth && <Text style={styles.error}>{tr(errors.birth)}</Text>}
          </>
        )}

        {underageNotice && (
          <Text style={[styles.error, { marginTop: 0, marginBottom: spacing.md, fontSize: 14, fontWeight: '600' }]} accessibilityRole="alert">
            {tr('Ще трохи треба почекати, вік користування застосунком {MIN_AGE}', { MIN_AGE })}
          </Text>
        )}

        {!firebaseConfigured && (
          <Text style={[styles.hint, { color: colors.amberSoft, marginTop: 0, marginBottom: spacing.md }]} accessibilityRole="alert">
            {tr('Демо-режим: Firebase не налаштовано, вхід недоступний. Заповніть .env (див. .env.example).')}
          </Text>
        )}

        {!!error && (
          <Text style={[styles.error, { marginBottom: spacing.md }]} accessibilityRole="alert">
            {error}
          </Text>
        )}
        {!!info && <Text style={[styles.hint, { marginBottom: spacing.md }]}>{info}</Text>}

        <Button label={registering ? tr('Створити акаунт') : tr('Увійти')} icon="arrow-right" onPress={submit} loading={busy} />
        {isGoogleSignInConfigured(Platform.OS) && (
          <Button
            label={registering ? tr('Зареєструватися через Google') : tr('Увійти через Google')}
            leading={<Ionicons name="logo-google" size={17} color={colors.text} />}
            variant="secondary"
            onPress={() => providerSignIn('google')}
            disabled={busy}
            style={{ marginTop: spacing.sm }}
          />
        )}
        {/* The account is created on first sign-in either way, so both tabs run the same Apple flow */}
        {appleAvailable && (
          <AppleSignInButton
            label={registering ? tr('Зареєструватися через Apple') : tr('Увійти через Apple')}
            onPress={() => providerSignIn('apple')}
            disabled={busy}
          />
        )}
        {!registering && <Button label={tr('Забули пароль?')} variant="ghost" small onPress={forgotPassword} disabled={busy} style={{ marginTop: spacing.sm }} />}

        <Text style={[typography.tiny, { textAlign: 'center', marginTop: spacing.lg, lineHeight: 15 }]}>
          {registering
            ? tr('Ми надішлемо лист для підтвердження email. Реєструючись, ти підтверджуєш, що тобі виповнилось {MIN_AGE} років.', { MIN_AGE })
            : tr('Вхід захищений Firebase Authentication. Пароль не зберігається на пристрої.')}
        </Text>
        {registering && (
          <Text style={[typography.tiny, { textAlign: 'center', marginTop: spacing.sm, marginBottom: spacing.sm, lineHeight: 15 }]}>
            {tr('Реєструючись, ти погоджуєшся з Умовами користування та Політикою конфіденційності. Образливий контент і переслідування заборонені: на такі акаунти можна поскаржитися, їх буде заблоковано.')}
          </Text>
        )}
        <LegalLinks />
        {SUPPORT_URI && <Button label={tr('Підтримка')} variant="ghost" icon="mail" small onPress={() => Linking.openURL(SUPPORT_URI)} style={{ marginTop: spacing.sm }} />}
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.xl, gap: 2 },
  hero: { alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xl },
  logo: { width: 84, height: 84, borderRadius: radius.xl },
  error: { color: colors.red, fontSize: 12, marginTop: -spacing.sm, marginBottom: spacing.md },
  hint: { color: colors.green, fontSize: 12, marginTop: -spacing.sm, marginBottom: spacing.md },
});
