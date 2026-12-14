# Випуск в App Store — чек-лист

Стан на 2026-12-01. Bundle ID `cheers.app`, версія 1.0.0, збірка профілем EAS `production` (iOS збирається в хмарі EAS, Mac з Xcode не потрібен). Загальний конвеєр — [DEPLOY.md](../../DEPLOY.md).

## 1. Уже готово

- EAS `production`: `GOOGLE_IOS_CLIENT_ID`, `EXPORT_ENCRYPTION_CLASSIFICATION=exempt` (у збірці `ITSAppUsesNonExemptEncryption=false`), Firebase, Sentry, юридичні посилання.
- Firebase: iOS-застосунок із bundle ID `cheers.app` уже існує.
- `app.json`: назва на головному екрані «Будьмо!» (uk) / «Cheers!» (en), зрозумілий текст запиту геолокації двома мовами ([locales/](../../locales)); вхід через Apple увімкнено (`usesAppleSignIn`).
- [store.config.json](../../store.config.json): назва, підзаголовок, описи uk/en-US, ключові слова, категорії, вікова анкета (алкоголь — часто), посилання на підтримку й політику, контакт App Review, демо-акаунт `play.review@cheers-app.test`, нотатки для рев'ю.
- Скріншоти iPhone 6.9" і 6.5" (4 шт.): `store-assets/app-store/`; іконка 1024: `store-assets/app-store/icon-1024.png`.

## 2. Що зробити власнику

1. **Apple Developer Program** ($99/рік): https://developer.apple.com/programs/enroll/ — особистий акаунт (Individual). Верифікація триває від кількох годин до 1–2 днів.
2. **Телефон для App Review:** впишіть замість `REPLACE_ME` у `store.config.json` → `apple.review.phone` (формат `+380…`). Це останній заповнювач; без нього `release-check --store` не проходить.
3. ~~AdMob для iOS~~ — зроблено 2026-12-01: застосунок «Cheers App iOS» (`~4250021481`), блоки `banner` і `inline`, значення в EAS `production`. Після публікації в App Store прив'яжіть застосунок в AdMob до App Store (Add store).
4. **App Store Connect:** My Apps → «+» → New App: платформа iOS, назва «Будьмо! Компанія на вечір», мова Ukrainian, bundle ID `cheers.app` (з'явиться після першого `eas build` або створіть у Certificates, Identifiers & Profiles), SKU `budmo-ios-app`, Full Access.
5. **Підписування:** один раз у терміналі (потрібен вхід в Apple ID і 2FA):

   ```bash
   npx eas-cli credentials -p ios
   ```

   EAS створить сертифікат дистрибуції, профіль і ключ APNs (push).
6. **App Store Connect API key** для автоматичного `eas submit` і `eas metadata:push`: Users and Access → Integrations → App Store Connect API → ключ з роллю App Manager. Потім GitHub-секрети `APP_STORE_CONNECT_API_KEY_BASE64`, `APP_STORE_CONNECT_KEY_ID`, `APP_STORE_CONNECT_ISSUER_ID`, змінні `APPLE_TEAM_ID`, `ASC_APP_ID`.

## 3. Перша збірка і TestFlight

```bash
npx eas-cli env:exec production 'node scripts/release-check.mjs --env --platform ios'
```

```bash
EXPO_NO_DOTENV=1 npx eas-cli build --platform ios --profile production
```

```bash
npx eas-cli submit --platform ios --profile production --latest
```

Збірка з'явиться в App Store Connect → TestFlight приблизно через 10–30 хв після обробки Apple. Внутрішні тестувальники (до 100 людей з вашої команди ASC) отримують її без рев'ю.

## 4. Сторінка в App Store

```bash
npx eas-cli metadata:push
```

Завантажує тексти, категорії, вікову анкету й контакт рев'ю зі `store.config.json`. Вручну в App Store Connect:

- скріншоти 6.9" і 6.5" з `store-assets/app-store/`;
- **пароль демо-акаунта** (App Review Information → Password): значення `REVIEW_PASSWORD` з `.env.qa.local`. У `store.config.json` його навмисно немає, щоб пароль не потрапив у git;
- App Privacy (аналог Data safety): ті самі типи даних, що в [data-disclosure.md](data-disclosure.md); «Used for tracking» = ні;
- ціна: безкоштовно; доступність: усі країни, крім Росії.

## 5. Що перевірити на реальному iPhone з TestFlight

Реєстрація та вхід (email, Google, Apple), геолокація й відмова в дозволі, столик, зустріч, чат, push, скарга й блокування, видалення акаунта, реклама (після кроку 2.3).
