# Google Play: дані для сторінки застосунку

Play Console → Зростання → Присутність у магазині → Основна сторінка. `store.config.json` заповнює лише App Store
(`eas metadata`); для Google Play тексти й графіку вносять у консоль вручну (або через Play Developer API).

## Графіка

| Поле | Файл | Вимога Play |
|---|---|---|
| Значок застосунку | [graphics/play-icon-512.png](graphics/play-icon-512.png) | 512×512 PNG |
| Графічний банер (feature graphic) | [graphics/feature-graphic.png](graphics/feature-graphic.png) | 1024×500, без прозорості |
| Скриншоти телефона | [screenshots/android](screenshots/android) (12 шт.) | 2–8 шт. на мову, 1080×1920 (9:16) |

Порада: для першого запуску достатньо 8 найсильніших скриншотів: 03 пошук, 11 мапа, 04 кличі, 05 зустрічі, 07 чати,
08 листування, 12 картка на мапі, 09 профіль.

## Тексти (ліміти Play: назва 30, короткий опис 80, повний опис 4000 символів)

### Українська (uk-UA, основна)

- **Назва:** Будьмо! Компанія на вечір
- **Короткий опис:** Знайди компанію в бар поруч: столики, зустрічі та зашифровані чати. 21+
- **Повний опис:** текст `info.uk.description` зі `store.config.json`.

### English (en-US)

- **Title:** Budmo! Company for the evening
- **Short description:** Find company for a bar nearby: open tables, meetups and encrypted chats. 21+
- **Full description:** `info.en-US.description` from `store.config.json`.

### Polski (pl-PL)

- **Tytuł:** Budmo! Towarzystwo na wieczór
- **Krótki opis:** Znajdź towarzystwo do baru w pobliżu: stoliki, spotkania i szyfrowane czaty. 21+
- **Pełny opis:** `info.pl.description` ze `store.config.json`.

### Deutsch (de-DE)

- **Titel:** Budmo! Gesellschaft am Abend
- **Kurzbeschreibung:** Gesellschaft für die Bar nebenan: Tische, Treffen, verschlüsselte Chats. 21+
- **Vollständige Beschreibung:** `info.de-DE.description` aus `store.config.json`.

## Контакти та посилання

- **Підтримка:** https://t.me/cheers_support_bot (у Play Console потрібна ще й email-адреса розробника).
- **Політика конфіденційності:** публічний https URL (див. [privacy-policy.uk.md](privacy-policy.uk.md)), обов'язково:
  застосунок запитує геолокацію й має акаунти.
- **Видалення акаунта:** публічний https URL сторінки з [account-deletion.md](account-deletion.md), обов'язково для
  застосунків з акаунтами (Політика → Безпека даних → Видалення даних).

## Анкети в Play Console (Політика → Вміст застосунку)

- **Доступ до застосунку:** «Деякі функції обмежені» → дайте рецензентам тестовий акаунт з підтвердженим email і
  пройденим онбордингом (21+), як у `store.config.json` → `apple.review.notes`.
- **Реклама:** «Так, містить рекламу» (AdMob).
- **Рейтинг вмісту (IARC):** згадки алкоголю (тематика барів), спілкування між користувачами, обмін місцезнаходженням.
- **Цільова аудиторія:** лише 18+ (застосунок 21+); не для дітей.
- **Безпека даних:** за таблицею [data-disclosure.md](data-disclosure.md).
- **Ідентифікатор реклами:** так (AdMob, дозвіл `AD_ID`).
- **Застосунок для новин / медичний / фінансовий / державний:** ні.
