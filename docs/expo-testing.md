# Тестові версії через Expo

Кожен push у гілку `stage` запускає [Preview (stage)](https://github.com/tepasha/cheers-/actions/workflows/preview.yml): перевірки коду, Android APK на EAS Build, потім оновлення EAS Update у канал `preview`. Викатка лише на expo.dev: бекенд не деплоїться (staging розгортайте вручну через `deploy-backend.yml`), GitHub Environment `staging` не потрібний. Push у `main` запускає тільки CI. Прапорець `PREVIEW_BUILDS` більше не потрібний. Конвеєр виконується послідовно, щоб старий коміт не перекрив нове оновлення.

## Одноразове підключення

1. GitHub → Settings → Secrets and variables → Actions: додайте секрет `EXPO_TOKEN` з Expo access token акаунта `tepasha`.
2. (Лише для деплою staging-бекенду вручну) GitHub → Settings → Environments → `staging`: задайте `FIREBASE_PROJECT_ID`, `FIRESTORE_DATABASE_ID`, `GCP_WORKLOAD_IDENTITY_PROVIDER`, `GCP_SERVICE_ACCOUNT`. Налаштуйте Workload Identity Federation для деплою Firebase за [DEPLOY.md](../DEPLOY.md).
3. Expo → [budmo-app](https://expo.dev/accounts/tepasha/projects/budmo-app) → Environment variables → `preview`: задайте Firebase/Google змінні, перелічені в [DEPLOY.md](../DEPLOY.md). Legal URL, `SUPPORT_EMAIL`, `SENTRY_*` та реальні AdMob app id для тестового APK й preview-OTA необов'язкові. Без них посилання й email не показуються, моніторинг без DSN вимкнений, source maps без credentials не завантажуються, а AdMob використовує тестові app id. `FIREBASE_PROJECT_ID` та `FIREBASE_FIRESTORE_DATABASE_ID` мають указувати на staging-проєкт: на гілці `stage` CI це не перевіряє. Для CI й OTA використовуйте Plain text або Sensitive; файл `GOOGLE_SERVICES_JSON` також має бути доступний CI.
4. Налаштуйте Android signing credentials в EAS (`eas credentials --platform android`): автоматичний запуск працює без інтерактивних запитів.
5. Злийте зміни в гілку `stage` і зробіть push, або натисніть **Run workflow** в Preview (stage).

Неповна конфігурація зупиняє викатку з конкретною помилкою; тестовий клієнт не переключається автоматично на production Firebase.

## Встановлення та оновлення

- Відкрийте успішний Android job → Summary → посилання **відкрити в EAS**, або [список збірок Expo](https://expo.dev/accounts/tepasha/projects/budmo-app/builds). Встановіть APK на Android.
- Після наступного успішного push JS і ресурси завантажуються через канал `preview`. Закрийте й повторно відкрийте застосунок, щоб застосувати завантажене оновлення.
- Якщо змінилися нативні залежності чи конфігурація, встановіть новий APK: runtime fingerprint не дозволяє старій збірці отримати несумісне оновлення.
- Для iPhone зареєструйте пристрій в EAS і запустіть iOS build вручну з профілем `preview`, `submit=false`. Потрібні Apple signing credentials і змінні App Store Connect з [DEPLOY.md](../DEPLOY.md). Сумісна iOS preview-збірка отримує той самий канал оновлень.
- Expo Go не підтримує всі нативні модулі цього проєкту; для перевірки Google sign-in, реклами й push використовуйте встановлену preview-збірку.

## Продакшн лише по кнопці

Push у будь-яку гілку, тег або розклад не запускає production. Усі production workflow перевіряють, що вихідна подія — `workflow_dispatch`.

- Повний реліз: [Production release (manual)](https://github.com/tepasha/cheers-/actions/workflows/release.yml) → **Run workflow**, гілка `main` або release-тег, що вказує на коміт у `main`. Збережені перевірки `STORE_RELEASES`, ключів сторів та схвалення GitHub Environment `production`.
- JS-оновлення: [OTA update](https://github.com/tepasha/cheers-/actions/workflows/ota.yml) → **Run workflow** → `channel=production`.
- Публікація протестованої збірки користувачам: [Promote to production](https://github.com/tepasha/cheers-/actions/workflows/promote.yml) → **Run workflow**. App Store review запускається в App Store Connect.

Документація Expo: [оновлення через GitHub Actions](https://docs.expo.dev/eas-update/github-actions/), [змінні середовища](https://docs.expo.dev/eas/environment-variables/), [сумісність runtime](https://docs.expo.dev/eas-update/runtime-versions/).

## Локальні емулятори з демо-даними (скриншоти для сторів)

Офлайн-проєкт `demo-budmo` (Auth + Firestore + Functions на цьому комп'ютері, без реального Firebase). Потрібна Java 21+.

1. `npm run emulators:demo`: збирає functions і запускає емулятори (`firebase.demo.json`).
2. `npm run seed:demo`: стирає емулятори й заливає вигадані профілі в центрі Києва, столики, зустрічі та зашифровані чати. Демо-акаунт і пароль вказані в `scripts/seed-demo.mjs`.
3. Запустіть застосунок з `FIREBASE_EMULATOR_HOST=127.0.0.1 npx expo start --dev-client`. На Android-емуляторі прокиньте порти: `adb reverse tcp:9099 tcp:9099`, те саме для `8080` і `5001`. Задайте GPS: `adb emu geo fix 30.5234 50.4501`.

У цьому режимі (лише для dev-збірок) реклама не показується. Скриншоти лежать у `docs/store/screenshots/`.
