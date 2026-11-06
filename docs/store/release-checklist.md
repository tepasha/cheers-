# Перший реліз у Google Play: стан на 2026-11-06

Повний опис конвеєра: [DEPLOY.md](../../DEPLOY.md). Тексти й графіка для Play Console: [google-play-listing.md](google-play-listing.md).

## Перевірено

| Перевірка | Результат |
|---|---|
| ESLint + TypeScript | без помилок |
| Unit-тести (vitest) | 498/498 |
| Правила Firestore на емуляторі (`npm run test:rules`) | 130/130 |
| Збірка Cloud Functions | ok |
| `expo-doctor` | 21/21 (після оновлення 11 пакетів Expo до патчів SDK 57) |
| Аудит залежностей (`scripts/dependency-audit.mjs`, CI gate) | ok: app 13 записів, усі переглянуті; functions 0 |
| Нативна debug-збірка Android (Gradle) | ok |
| `release-check --project` | ok |

Ручне тестування на Android-емуляторі (API 36) з локальним бекендом (`npm run emulators:demo` + `npm run seed:demo`):

- Реєстрація → підтвердження email → вік/згода (server `completeOnboarding`) → головний екран.
- Пошук людей поруч (callable `discoverNearby`), додавання в друзі, банери й сповіщення.
- Створення столика, приєднання до чужого (лічильник і «Повно» оновлюються).
- Особистий чат: повідомлення зберігається зашифрованим (`enc:v2`), спрацьовує trigger `onChatMessage`.
- Перемикання мови (EN), вихід і повторний вхід, скасування Google-входу.
- Видалення акаунта з повторним паролем (`deleteMyAccount`): профіль, auth-акаунт, власні столики й участь в інших видалені.
- Мапа з ключем Google Maps і сторінка «Упс» при збої мапи.

## Виправлено під час перевірки

- Android 15+ (edge-to-edge): клавіатура закривала поле повідомлення в чаті та поля у формах. `KeyboardAvoidingView` тепер працює й на Android.
- Назва наступного рівня в профілі не перекладалась (EN/PL/DE).
- «тобі виповнилось 21 років», «з 21 років» → граматично правильні формулювання.
- «Сесія: 35 год» → «Повторний вхід через …» (це час до обов'язкового повторного входу).
- Аудит: оновлено залежності, знято застарілі винятки; glob/minimatch (лише інструменти збірки Expo) записані як переглянуті до 2026-12-06.
- `store.config.json`: `supportUrl` → Telegram-бот.

## Залишилось зробити вам (блокери релізу)

1. **Ключ Google Maps для релізу.** У ключі «Maps SDK for Android (cheers.app)» зараз лише debug SHA-1 для `com.budmo.app`. Додайте SHA-1 сертифіката EAS (`eas credentials --platform android`) і Play App Signing (Play Console → Цілісність застосунку), інакше в релізі мапа покаже сторінку «Упс».
2. **Публічні сторінки** (https): політика конфіденційності, умови користування, сторінка видалення акаунта. Чернетки: [privacy-policy.uk.md](privacy-policy.uk.md), [terms.uk.md](terms.uk.md), [account-deletion.md](account-deletion.md). У них ще є `[email]`, `[НАЗВА / ПІБ, адреса]`.
3. **Змінні EAS `production`**, яких бракує: `PRIVACY_POLICY_URL`, `TERMS_URL`, `SUPPORT_EMAIL`, `SENTRY_DSN`, `SENTRY_ORG`, `SENTRY_PROJECT`, `SENTRY_AUTH_TOKEN`, `ADMOB_ANDROID_APP_ID` (перевірено `eas env:exec production`).
4. **`store.config.json`**: 11 `REPLACE_ME` (правовласник, контакт для App Review, тестовий акаунт, `privacyPolicyUrl`). Потрібно для App Store; `release-check --store` не пройде без них.
5. **Тестовий акаунт для рецензентів** у production Firebase: підтверджений email і пройдений онбординг 21+.
6. **Play Console**: створити застосунок `com.budmo.app`, заповнити анкети (доступ, реклама, IARC, цільова аудиторія 18+, безпека даних, ідентифікатор реклами) за [google-play-listing.md](google-play-listing.md).
7. **Перший AAB у Play Console завантажується вручну**: Google не дозволяє API (`eas submit`) створити найперший реліз. Зберіть `eas build -p android --profile production`, завантажте `.aab` у внутрішнє тестування, далі працює автоматичний `eas submit`.
8. **Workflow «Production release» збирає Android і iOS разом** і вимагає секрети Apple (`APP_STORE_CONNECT_*`, `APPLE_TEAM_ID`, `ASC_APP_ID`) та `STORE_RELEASES=true`. Якщо спершу лише Google Play, запускайте Android-збірку окремо (`build-android.yml` або `eas build`) або тимчасово відокремте iOS-крок.
9. **Смоук-тест на фізичному Android** з production-збіркою (push, Google-вхід з release SHA-1, реклама AdMob з реальними ID).

## Відомі дрібниці (не блокують)

- Після першого входу нового користувача одноразове попередження «Could not update presence» (пінг присутності раніше за перше збереження профілю); перехоплюється, на роботу не впливає.
- Немає скриншотів для iPhone (потрібен Mac із Simulator).
