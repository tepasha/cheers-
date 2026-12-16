# AGENTS.md — «Будьмо!» (Cheers!)

Інструкції для AI-агентів, які працюють з цим репозиторієм. Стан на 2026-12-04. Детальні процеси — у [DEPLOY.md](DEPLOY.md), чек-листи сторів — у [docs/store/](docs/store/).

## Що це

Мобільний застосунок для пошуку компанії на вечір: люди поруч, відкриті столики (кличі), зустрічі, зашифровані чати, гейміфікація, реклама AdMob. Аудиторія 21+.

- Expo SDK 57 / React Native 0.86, `expo-dev-client`, EAS Build/Update, runtime = fingerprint.
- Redux Toolkit + redux-persist; Firebase Auth + Firestore (іменована база) + Cloud Functions (`functions/`, Node 22).
- i18n: лише `uk` і `en`. Ключі — українські фрази (`tr()` / `ph()`), переклади — `src/i18n/phrases/en.ts`. Мова обирається за геопозицією (Україна → uk, інакше → en; без координат → en і точка на мапі в Лімі, Перу).
- Застосунок не працює на території Росії (блок за таймзоною або реальними координатами) — логіку не прибирати.
- Пакет / bundle ID: `cheers.app` (не `com.budmo.app`).

## Команди

```bash
npm run lint          # eslint + tsc
npx vitest run        # юніт-тести (476 на 2026-12-04)
node scripts/dependency-audit.mjs   # CI-гейт залежностей (0 вразливостей)
npx eas-cli env:exec production 'node scripts/release-check.mjs --env'   # перевірка змінних релізу
npx eas-cli env:exec production 'node scripts/release-check.mjs --store' # листинг App Store
```

## Підводні камені (обов'язково)

- **Production/preview збірки з ноутбука — тільки з `EXPO_NO_DOTENV=1`.** Локальний `.env` (staging) змінює fingerprint, і EAS падає на кроці «Configure expo-updates».
  `EXPO_NO_DOTENV=1 npx eas-cli build --platform android --profile production`
- **`expo prebuild` переписує скрипти в `package.json`** (`android`/`ios` → `expo run:*`). Після prebuild повертайте `expo start --android` / `expo start --ios`.
- Будь-яка зміна `app.json` / нативних плагінів змінює fingerprint: OTA перестає доходити до вже виданих збірок, потрібна нова збірка.
- Тест i18n падає на «stale entries», якщо прибрати фразу з коду й лишити переклад у `en.ts` — видаляйте переклад теж.
- Змінні EAS створюйте з видимістю Plain text або Sensitive, не Secret (інакше `eas update`/`env:exec` їх не бачать). `eas env:create` без `--non-interactive` питає значення інтерактивно — не підставляйте плейсхолдери.
- `android/`, `ios/` — згенеровані (gitignored). `android/gradle.properties` локально має `-Xmx4096m -XX:MaxMetaspaceSize=1536m`.

## Середовища

| Що | Значення |
|---|---|
| Firebase project (staging **і** production — поки один) | `gen-lang-client-0429616726` |
| Firestore database | `ai-studio-df109a92-91f7-44f7-944f-c92e7aa387b8` |
| EAS project | `@tepasha/budmo-app` |
| Публічні сторінки (Firebase Hosting, `legal-site/`) | https://gen-lang-client-0429616726.web.app — `/privacy`, `/terms`, `/delete-account`, `/child-safety`, `/app-ads.txt`, `/icon-512.png`. Генерація: `.venv-store/bin/python legal-site/tools/build.py`, деплой: `firebase deploy --only hosting` |
| Підтримка | https://t.me/cheers_support_bot |
| Google Play app | Play Console app id `4974858834681824914` |
| AdMob | Android `ca-app-pub-4499806129725037~6367782894`, iOS `~4250021481` (значення в EAS production) |
| Sentry | org `tepashadev`, project `tepashadev` |

Секрети: `.env` (локальний staging), `.env.qa.local` (пароль акаунта рев'юера `play.review@cheers-app.test`) — gitignored, ніколи не комітити й не друкувати в чат.

## Стан релізу

**Android / Google Play**
- 1.0.0 (versionCode 4) опублікована у внутрішньому тестуванні.
- Закрите тестування «Closed testing - Alpha»: тестувальники — Google-група спільноти «12 Testers for Google Play» `google-play-dev-test@googlegroups.com`, усі країни крім Росії. 2026-12-03 надіслано 16 змін на перевірку Google — **чекаємо схвалення**.
- Проєкт зареєстровано в боті спільноти @Android12TestersBot (Barter, 12 тестувальників). **Після схвалення Google** — запустити Mass invite у боті.
- Далі: 12 активних тестувальників 14 днів поспіль → заявка на production → замінити beta-іконку (`icon-512-beta.png`) на звичайну.
- Усі декларації «Контент додатків» подані; ключі Play App Signing додані у Firebase і в обмеження ключа Maps.

**iOS / App Store**
- Конфігурація готова: EAS змінні, `ITSAppUsesNonExemptEncryption=false`, локалізовані назва й текст дозволу геолокації (`locales/`), `store.config.json` проходить `eas metadata:lint`.
- **Блокер:** реєстрація в Apple Developer Program не пройшла («could not be completed»). Власник має завершити через застосунок Apple Developer або підтримку Apple. Далі — `npx eas-cli credentials -p ios` (вхід в Apple ID робить власник), збірка, TestFlight, `eas metadata:push`, пароль демо-акаунта вручну в App Store Connect.

**Відкриті питання**
- Розділити staging і production Firebase-проєкти.
- Перезняти скріншот мапи, коли поруч будуть реальні столики (слайд мапи прибрано).
- Код «улюблених закладів» лишився в store/sync, але UI для нього прибрано разом зі списком барів.

## Тестування у спільнотах

Результати перевірок Android-застосунків, опубліковані відгуки в Reddit і статус доступу до Telegram зафіксовано в [журналі тестування](docs/store/android-community-testing.md).

## Правила для агентів

- Паролі в зовнішні сайти не вводити (Play Console, App Store Connect, Apple ID) — це робить власник; можна скопіювати в буфер обміну й поставити курсор.
- Перед відправкою на перевірку Google/Apple, публікацією випусків, постами в Telegram-групах, видаленням акаунтів чи даних — підтвердження власника.
- Умови/юридичні декларації (ToS, IARC, статус продавця, CSAE) — лише з явної згоди власника.
- Не вмикати «запит відгуків за тестування» в боті спільноти — це порушує правила Google Play.
- Коміти — тільки на прохання власника.
