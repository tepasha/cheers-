# Випуск у Google Play — чек-лист

Стан на 2026-11-30. Пакет `cheers.app`, версія 1.0.0, AAB збирається профілем EAS `production`. Загальний конвеєр і GitHub-налаштування описані в [DEPLOY.md](../../DEPLOY.md); тут лише те, що потрібно саме для першого релізу в Google Play, у порядку виконання.

## 0. Стан на 2026-11-30 (оновлено)

- EAS `production`: усі змінні для Android задані, `release-check --env --platform android` проходить (Sentry `tepashadev/tepashadev`, AdMob `pub-4499806129725037`, `GOOGLE_SERVICES_JSON`, юридичні посилання, `SUPPORT_EMAIL`, `SUPPORT_URL` = https://t.me/cheers_support_bot).
- Документи опубліковані на Firebase Hosting: https://gen-lang-client-0429616726.web.app/privacy, `/terms`, `/delete-account`; там же `app-ads.txt` для AdMob. У Play Console → Store settings → Website вкажіть **https://gen-lang-client-0429616726.web.app**, інакше AdMob не підтвердить app-ads.txt.
- Firebase: тестові акаунти qa1–qa5 і осиротілі профілі видалені. Акаунт для рев'юерів Google Play: `play.review@cheers-app.test`, пароль у `.env.qa.local` (не в git).
- Кроки 2 і 3 нижче виконані.
- 2026-12-01: застосунок створено в Play Console (ID 4974858834681824914), сторінка магазину з beta-іконкою заповнена, усі декларації «Контент додатків» подані, перша збірка 1.0.0 (versionCode 4) опублікована у **внутрішньому тестуванні**. Посилання для тестувальників: https://play.google.com/apps/internaltest/4701583319445506050
- SHA-1/SHA-256 ключа Play App Signing додані у Firebase (Android-застосунок `cheers.app`) і в обмеження ключа Google Maps.
- 2026-12-03: закрите тестування «Closed testing - Alpha» налаштовано: тестувальники — Google-група спільноти «12 Testers for Google Play» `google-play-dev-test@googlegroups.com`, 176 країн + решта світу (без Росії), випуск 1.0.0 beta (4). 16 змін надіслано на перевірку Google.
  - Посилання для тестувальників: https://play.google.com/apps/testing/cheers.app (веб) і https://play.google.com/store/apps/details?id=cheers.app (Android, після приєднання).
  - 2026-12-03: проєкт «Будьмо! (Cheers!)» зареєстровано в боті @Android12TestersBot (режим Barter, 12 тестувальників, коментар для тестувальників, іконка — https://gen-lang-client-0429616726.web.app/icon-512.png). Mass invite — після схвалення Google.
  - Умова спільноти: щодня відкривати чужі застосунки через бота (My Tests).
- Лишилося: 12 активних тестувальників протягом 14 днів поспіль, потім заявка на production (Dashboard → Apply for production).

## 1. Що вже готово в репозиторії

- Конвеєр: `build-android.yml` (AAB → internal track), `promote.yml` (internal → production зі staged rollout), `release-check.mjs` перевіряє EAS-змінні до збірки.
- Листинг uk та en-US: [listing.md](../../store-assets/google-play/listing.md). Іконка 512, feature graphic 1024×500, 4 скріншоти телефона 1080×1920 у [store-assets/google-play](../../store-assets/google-play).
- Чернетки документів українською та англійською: [політика](privacy-policy.uk.md) / [privacy policy](privacy-policy.en.md), [умови](terms.uk.md) / [terms](terms.en.md), [видалення акаунта](account-deletion.md) (дві мови на одній сторінці), [декларація даних](data-disclosure.md).
- Дозволи Android: лише геолокація (foreground), вібрація, інтернет; `AD_ID` додає AdMob SDK. Зайві дозволи сховища заблоковані.

## 2. Заповнити документи й опублікувати їх

1. Підставте замість `[NAME]`, `[email]`, `[date]`, `[N]`, `[публічний URL]` реальні дані власника в усіх файлах `docs/store/*.md`.
2. Опублікуйте політику, умови й сторінку видалення акаунта за публічними https-адресами (будь-який хостинг: Firebase Hosting, GitHub Pages, сайт). Сторінка видалення потрібна Google окремо: Play Console → App content → Data safety → Delete account URL.
3. Ці адреси підуть у змінні `PRIVACY_POLICY_URL` і `TERMS_URL` (крок 3) і в Play Console.

## 3. Змінні EAS `production`

`node scripts/release-check.mjs --env --platform android` через `eas env:exec production` зараз зупиняється на відсутніх змінних:

| Змінна | Звідки взяти |
|---|---|
| `PRIVACY_POLICY_URL`, `TERMS_URL` | крок 2 |
| `SUPPORT_EMAIL` | пошта підтримки |
| `SENTRY_DSN`, `SENTRY_ORG`, `SENTRY_PROJECT`, `SENTRY_AUTH_TOKEN` | sentry.io → новий проєкт React Native; токен лише з правами на source maps |
| `ADMOB_ANDROID_APP_ID` | apps.admob.com → застосунок Android `cheers.app` |
| `ADMOB_ANDROID_BANNER_ID`, `ADMOB_ANDROID_INLINE_ID` | два банерні блоки в тому ж застосунку AdMob (необов'язкові для перевірки, але без них production покаже тестову рекламу) |
| файл `GOOGLE_SERVICES_JSON` | `google-services.json` того Firebase-проєкту, в який іде production |

Кожну створюйте з видимістю **Plain text** або **Sensitive**, не Secret:

```bash
npx eas-cli env:create --environment production --name SUPPORT_EMAIL --value "you@example.com" --visibility plaintext
```

```bash
npx eas-cli env:create --environment production --name GOOGLE_SERVICES_JSON --type file --value ./google-services.json --visibility sensitive
```

Потім перевірка:

```bash
npx eas-cli env:exec production 'node scripts/release-check.mjs --env --platform android'
```

**Увага:** EAS `production` зараз дивиться на Firebase-проєкт `gen-lang-client-0429616726`, той самий, що й staging/preview, де лежать тестові акаунти QA. Вирішіть до релізу: окремий production-проєкт (тоді оновіть усі `FIREBASE_*`, `GOOGLE_*`, `GOOGLE_SERVICES_JSON`, GitHub Environment `production` і задеплойте rules/functions) або свідомо один проєкт (тоді приберіть тестові акаунти й дані перед відкриттям).

## 4. Play Console: застосунок

1. Створіть застосунок: назва «Будьмо! Компанія на вечір», мова за замовчуванням українська, App, Free.
2. **Main store listing**: тексти з [listing.md](../../store-assets/google-play/listing.md) (додайте переклад en-US), графіка з `store-assets/google-play`. Категорія: Social. Контакт: `SUPPORT_EMAIL`, сайт/підтримка: https://t.me/cheers_support_bot.
3. **App content** (Policy → App content):
   - Privacy policy: `PRIVACY_POLICY_URL`.
   - Ads: **так, містить рекламу**.
   - App access: **частина функцій обмежена** → дайте рев'юеру окремий робочий акаунт (email + пароль, вік 21+, підтверджений email). Не використовуйте акаунти QA зі staging.
   - Content rating (IARC): соціальна взаємодія між користувачами — так; посилання на алкоголь — так; обмін місцезнаходженням — так; купівля алкоголю — ні.
   - Target audience: лише 18+ (застосунок 21+); не позначайте як цікавий дітям.
   - Data safety: за таблицею [data-disclosure.md](data-disclosure.md): Location (approximate і precise — консервативно), Personal info (email, name, DOB), Messages, Photos (аватар), App activity, Device or other IDs (AdMob, Advertising/Fraud prevention), Crash logs (Sentry). Шифрування в транзиті — так. Видалення даних — так, з посиланням на сторінку видалення.
   - News, Government, Financial features, Health: ні.
4. **Advertising ID**: так, використовується (AdMob).

## 5. Перша збірка

1. GitHub → Actions → `build-android.yml` → Run workflow з `main`, `profile: production`, submit **вимкнено**. Або локально:

   ```bash
   npx eas-cli build --platform android --profile production
   ```

2. Завантажте AAB зі сторінки збірки на expo.dev і вручну викладіть його в Play Console → Testing → Internal testing (перша версія через API не приймається).
3. Play Console → Setup → App signing: скопіюйте SHA-1 і SHA-256 ключа Play App Signing і додайте їх:
   - у Firebase → Project settings → Android-застосунок `cheers.app` (без цього не працює вхід через Google у версії зі стору);
   - в обмеження ключа Google Maps (Google Cloud → Credentials).
   Після зміни SHA завантажте новий `google-services.json` у змінну `GOOGLE_SERVICES_JSON` і зберіть ще раз.

## 6. Закрите тестування (нові особисті акаунти розробника)

Особисті акаунти, створені після листопада 2023, мають провести закрите тестування з мінімальною кількістю тестувальників протягом визначеного строку (на момент написання — 12 тестувальників, 14 днів поспіль; актуальні числа перевірте в Play Console → Dashboard). Лише після цього відкривається заявка на production. Закладіть ці два тижні в план.

1. Testing → Closed testing → створіть трек, додайте список email тестувальників.
2. Promote збірку з internal у closed.
3. Після виконання умов: Dashboard → Apply for production.

## 7. Автоматизація після першого релізу

1. Google Cloud → сервісний акаунт → JSON-ключ; Play Console → Users and permissions → запросіть email сервісного акаунта з правом випуску в тестові треки й production.
2. GitHub → секрет репозиторію `GOOGLE_SERVICE_ACCOUNT_BASE64` (`base64 -i key.json`), змінна `STORE_RELEASES=true`.
3. Далі релізи: `release.yml` (збірка + internal), `promote.yml` (`rollout: 0.1` → `0.5` → `1`).

## 8. Перед натисканням «Опублікувати»

- Smoke test production-AAB на фізичному Android: реєстрація, вхід email/Google, геолокація, столик, зустріч, чат, push, скарга/блокування, видалення акаунта, реклама (реальна, не «Test Ad»).
- `eas fingerprint:compare` для першої production-збірки (див. DEPLOY.md, OTA).
- Sentry отримує тестову помилку з release-збірки.
