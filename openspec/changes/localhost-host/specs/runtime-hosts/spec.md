## MODIFIED Requirements

### Requirement: Браузерное расширение
Система SHALL поставляться как Chrome MV3-расширение, которое в боевой сборке запускается только на страницах `https://*.amo.tm/*` и `https://localhost/*` (шаблон без порта подходит к любому порту). Сборка для разработки (`pnpm watch`) MUST дополнительно запускаться на `http://localhost:3000/*` и `http://127.0.0.1:3000/*`. Расширение MUST запрашивать только разрешение `storage` и доступ к хостам GIPHY, KLIPY и Telegram API. Manifest расширения MUST нести публичный ключ карточки Chrome Web Store, поэтому ID расширения SHALL быть одним и тем же — `abjnjphijggkkdbbmkldhibgepgdcgip` — при установке из Chrome Web Store и при загрузке распакованного архива из любой папки. На тех же страницах расширение MUST подключать агент в мире страницы (требование «Агент в мире страницы»).

#### Scenario: Установка распакованного расширения
- **WHEN** пользователь загружает `dist/extension` как распакованное расширение и открывает web.amo.tm
- **THEN** в поле ввода появляется кнопка стикеров, в консоли страницы строка `[amo-stickers] started (extension)`

#### Scenario: amo на localhost
- **WHEN** расширение установлено и amo открыт на `https://localhost`
- **THEN** оба content script-а запускаются на странице, в поле ввода появляется кнопка стикеров

#### Scenario: Боевая сборка без dev-адресов
- **WHEN** выполняется `pnpm build`
- **THEN** `dist/extension/manifest.json` не содержит `http://localhost`, `http://127.0.0.1` и `127.0.0.1`, заголовок `dist/amo-stickers.user.js` не содержит `localhost` и `127.0.0.1`, а `content_scripts` расширения совпадают только с `https://*.amo.tm/*` и `https://localhost/*`

#### Scenario: Сборка для разработки
- **WHEN** выполняется `pnpm watch`
- **THEN** `dist/extension/manifest.json` содержит `http://localhost:3000/*` и `http://127.0.0.1:3000/*` в `content_scripts`

#### Scenario: ID архива совпадает с ID из стора
- **WHEN** пользователь загружает распакованный архив из релиза на странице расширений браузера
- **THEN** у расширения ID `abjnjphijggkkdbbmkldhibgepgdcgip` — тот же, что у версии из Chrome Web Store

#### Scenario: Распаковка в другую папку сохраняет настройки
- **WHEN** пользователь сохранил ключ GIPHY и, не удаляя расширение из браузера, загрузил архив новой версии из другой папки
- **THEN** ID расширения не меняется, и в «Настройках» стоит сохранённый ранее ключ GIPHY

#### Scenario: Агент расширения
- **WHEN** расширение установлено и открыт чат amo
- **THEN** стикер уходит через очередь amo, а список разрешений расширения не шире, чем требует «Браузерное расширение»: `storage` и хосты amo, `https://localhost`, GIPHY, KLIPY и Telegram API
