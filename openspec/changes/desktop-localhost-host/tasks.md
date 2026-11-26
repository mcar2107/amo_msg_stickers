## 1. Manifest

- [x] 1.1 `manifest.json`: `https://localhost/*` в `matches` обоих content script-ов; `build.mjs`: комментарий о хостах. Новый `tests/extensionMatches.test.ts`: оба content script-а несут `https://*.amo.tm/*` и `https://localhost/*`, ни один `matches` не содержит дублей — `pnpm test` зелёный, тест падает без записи в manifest

## 2. Документация

- [x] 2.1 `CLAUDE.md`, `.claude/rules/build.md`: боевая сборка работает на `https://*.amo.tm/*` и `https://localhost/*`
- [x] 2.2 `docs/content/faq.md`, `docs/content/en/faq.md`, `docs/content/install/index.md`, `docs/content/en/install/index.md`: расширение работает и в десктопном приложении amo — одним PR в обоих языках

## 3. Проверка

- [x] 3.1 `pnpm lint`, `pnpm test`, `pnpm build`, `pnpm size` зелёные; `dist/extension/manifest.json` несёт `https://localhost/*` в `content_scripts`
- [ ] 3.2 Руками: расширение загружено в приложение amo на `https://localhost` — кнопка стикеров в поле ввода, стикер уходит
