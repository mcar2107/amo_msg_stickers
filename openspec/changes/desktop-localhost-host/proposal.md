## Why

(issue не заведён)

Десктопное приложение amo (Electron) показывает окно со страницей `https://localhost`: DOM тот же, что у Worker-версии
amo web, которую расширение уже поддерживает (`amoDomWorker`). Боевое расширение запускается только на
`https://*.amo.tm/*`, поэтому в приложении кнопки стикеров нет.

## What Changes

- В `manifest.json` оба content script-а (`content.js` на `document_idle`, `page.js` в мире MAIN на `document_start`)
  получают `https://localhost/*` рядом с `https://*.amo.tm/*`. Шаблон без порта в Chrome подходит к любому порту.
- Цена, принятая владельцем: новое хост-разрешение — Chrome попросит существующих пользователей подтвердить его при
  обновлении, пока расширение не включат заново.
- Dev-адреса `pnpm watch` (`http://localhost:3000/*` и т. п.) не меняются: у них другая схема, дубля с
  `https://localhost/*` нет.
- Userscript остаётся на `https://*.amo.tm/*`: в приложении нет менеджера скриптов.
- Тест: боевой `manifest.json` обязан нести `https://localhost/*` в обоих content script-ах.
- Документация (ru и en): где работает расширение.

Не входит: подъём версии (его делает PR релиза), изменения кода ядра и страницы.

## Capabilities

### New Capabilities

— нет.

### Modified Capabilities

- `runtime-hosts`: требование «Браузерное расширение» — боевая сборка запускается также на `https://localhost/*`.

## Impact

- `src/extension/manifest.json` — `matches` обоих content script-ов.
- `build.mjs` — комментарий о хостах боевой сборки.
- Тесты: новый `tests/extensionMatches.test.ts`.
- `CLAUDE.md`, `.claude/rules/build.md` — «Боевая сборка…»; `docs/content/faq.md`, `docs/content/en/faq.md`,
  `docs/content/install/index.md`, `docs/content/en/install/index.md`.
