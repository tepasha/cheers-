# Креативи для App Store і Google Play

Усе, що завантажується в консолі сторів. Скріншоти зроблені з реального застосунку (staging, демо-акаунти «Андрій» і «Олена»), без реклами й без кнопки інструментів розробника.

## App Store Connect (`app-store/`)

| Файл | Розмір | Куди |
|---|---|---|
| `icon-1024.png` | 1024×1024, без прозорості | App Information → App Icon (EAS бере іконку з `assets/icon.png`, цей файл для ручного завантаження) |
| `iphone-6.9/01…05.png` | 1320×2868 | iPhone 6.9" Display (обов'язковий набір) |
| `iphone-6.5/01…05.png` | 1284×2778 | iPhone 6.5" Display (необов'язковий, App Store масштабує 6.9") |

iPad-скріншоти не потрібні: `supportsTablet: false` в `app.json`.

## Google Play Console (`google-play/`)

| Файл | Розмір | Куди |
|---|---|---|
| `icon-512.png` | 512×512 | Store listing → App icon |
| `feature-graphic-1024x500.png` | 1024×500 | Store listing → Feature graphic (обов'язковий) |
| `phone/01…05.png` | 1080×1920 (9:16) | Store listing → Phone screenshots (мінімум 2, до 8) |
| `listing.md` | — | Назва, короткий і повний опис для uk, en |

Тексти App Store (назва, підзаголовок, опис, ключові слова) лежать у `store.config.json` у корені й завантажуються командою `eas metadata:push`.

## Скріншоти

1. Знайди компанію поруч — стрічка людей поруч
2. Бари й столики на мапі — темна мапа
3. Приєднуйся до столика — відкритий клич
4. Домовляйся в чаті — зашифрований чат
5. Рівні та досягнення — профіль і XP

Підписи українською. Для інших мов поміняйте `SLIDES` у `tools/make_screenshots.py` і перегенеруйте.

## Як перегенерувати

```bash
python3 -m venv .venv-store && .venv-store/bin/pip install pillow
.venv-store/bin/python store-assets/tools/make_icons.py
.venv-store/bin/python store-assets/tools/make_screenshots.py
```

Вихідні знімки екранів — у `source-screens/ios` і `source-screens/android` (без статус-бару, його обрізає скрипт).

## Що варто знати

- **Мапа на обох наборах знята з Android.** iOS-симулятор на цьому Mac не малює тайли Apple Maps (заливає червоним). На реальному iPhone мапа темна так само.
- **Чат обрізаний.** У тестовій розмові на початку були англійські тестові повідомлення; скрипт лишає заголовок і українську частину.
- **Шрифт** у підписах — Arial (системний на macOS). Для фірмового вигляду замініть `FONT`/`FONT_BOLD` у скриптах.
