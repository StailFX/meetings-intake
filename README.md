# Реплика · Оболочка, повестка и источники

Владелец зоны — участник 1 и 4. Репозиторий соответствует приложению BroJS `meetings-intake`. Это стартовый экран для разработки.

## Локальный запуск

Из корня этого репозитория на Node 22.12+ выполните `npm ci` и `npm run dev`. Превью открывается на http://localhost:5173. Исходники экрана в `src/`, точка входа BroJS — `src/entry.tsx`. Для проверки запустите `npm run typecheck`, `npm test` и `npm run build:prod`. Результат — System.register в `dist/index.js`.

Рабочая база — ветка `develop`. Для задачи создайте свою ветку и откройте pull request в develop. Общие контракты согласуйте с владельцем оболочки; секреты сервиса агента остаются на сервере.

[ТЗ и дизайн команды](https://telegra.ph/Porucheniya-iz-vstrech--arhitektura-proekta-12-10) · [Оболочка](https://github.com/StailFX/meetings-intake) · [Протокол](https://github.com/StailFX/meetings-protocol) · [Доска](https://github.com/StailFX/meetings-board) · [Сводка](https://github.com/StailFX/meetings-followup)
# BroJS F4 versioned sandbox

Jenkins `BRANCH_NAME_PARAM=f4-v1` / `f4-v2` / `f4-v3` publishes `dist/index.js` and `dist/preview.html`.
The public entry is `https://static.brojs.ru/meetings-intake/f4-v3/preview.html` using real Fire.app 1.8.4.
The shell keeps Fire.app's pathname and uses `#/meetings`, `#/sources/...`, `#/board` internally, so nested links reload on the CDN and on the shared course origin.

Standalone and preview use version-only module resolution. The query parameter or feature `features['meetings-intake'].boardVersion` accepts exactly `f4-v1` or `f4-v2`, selecting `https://static.brojs.ru/meetings-board/<version>/index.js` independently of the shell. The v3 shell accepts the host's active `{on:true,key:'boardVersion',value:'f4-v1'}` feature object and legacy preview strings. Disabled or invalid values default to board `f4-v2`; shell v3 never requests a board v3. Protocol and followup are pinned to their `f4-v1` CDN directories; VPS continues using its same-origin module URLs and HTTP API. В hosted-запуске через Les эти preview-настройки не участвуют: Intake использует полный набор URL, переданный Les.

On the shared BroJS origin, use only synthetic data. Imported transcripts and immutable source revisions use the existing `replica-meetings-preview` IndexedDB; agendas use `replica-agendas-preview`. Both names and schemas are identical across versions. A new tab in the same browser profile and origin shares these data. A separate browser profile does not. This is a local sandbox, not shared PostgreSQL. Board and followup receive an honest empty publication list; publication and GigaChat are available through the clearly labeled protected link `https://replica.readmepls.ru`.

Fallback preview rollback rehearsal: keep the original pathname and hash source link, change only query values. `?shellVersion=f4-v3&boardVersion=f4-v1` rolls back board; `?shellVersion=f4-v1&boardVersion=f4-v1` then rolls back shell. Shell `f4-v2` remains supported. On ift-1 use the real application-card shell version and board feature flag instead. Only the three shell versions and two board versions above are accepted, never arbitrary asset URLs. Old source links retain their revision after reimport and both rollbacks. Published v1/v2 artifacts remain immutable.

