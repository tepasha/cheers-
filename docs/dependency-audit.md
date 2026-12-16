# Перевірка залежностей перед релізом

Стан перевірки: **2026-11-30**. Запуск: `node scripts/dependency-audit.mjs` після `npm ci` у корені та `functions/`. Цей gate включений до CI; нові advisories, завершення строку винятку чи помилка registry зупиняють перевірку.

`npm audit` показує **0** записів і для root, і для `functions/`. Активних винятків немає ([dependency-audit-exceptions.json](dependency-audit-exceptions.json) порожній).

## Що змінено 2026-11-30

- `npm audit fix` (без `--force`) у root і `functions/` оновив транзитивні пакети, зокрема `node-forge` до 1.4.4 (закриває GHSA-86w9-cpqp-85rv) і `braces`/`micromatch` (закриває GHSA-vfj7-8cjw-p6xm). Попередні винятки для цих advisories прострочилися 2026-11-06 і видалені.
- `@expo/fingerprint` тягнув вразливу версію `minimatch`; її піднято через `overrides` у `package.json` (`"@expo/fingerprint": { "minimatch": "11.0.9" }`). Fingerprint runtime version до і після зміни однаковий, тож наявні dev/preview збірки й OTA-оновлення сумісні.
- Після оновлення пройшли lint, tests, export bundle, `expo prebuild` і build Cloud Functions.

## Правила

Нові винятки додавайте лише з обмеженим строком і обґрунтуванням; вони не прибирають advisory і не гарантують безпечності пакета. Не використовуйте `npm audit fix --force` без перевірки SDK, native plugins і tests. Повторіть gate на точному коміті релізу; registry advisory database може змінитися після цього звіту. Відсутність npm advisories не доводить відсутності всіх дефектів.
