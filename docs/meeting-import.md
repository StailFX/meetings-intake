# Импорт расшифровок встреч

Ветка `feat/meeting-import`, приложение `meetings-intake`. Маршруты добавлены поверх существующего входа, а `Screen.tsx` остаётся точкой входа для экрана повесток.

## Как проверить

```powershell
npm.cmd ci
npm.cmd run typecheck
npm.cmd test
npm.cmd run build:prod
npm.cmd run dev
```

Открой `http://localhost:5173/meetings`, нажми «Импортировать расшифровку». Укажи название, дату и зону. Вставь текст или загрузи UTF-8 TXT/JSON Glossa. Для демонстрации JSON подойдёт `fixtures/glossa_words_sample.json`.

1. Проверь предпросмотр, сохрани встречу, обнови страницу и открой реплику.
2. Скопируй локальную ссылку на реплику, загрузи новую редакцию этой встречи и открой старую ссылку. Она должна показать прежний текст.
3. Попробуй загрузить битый JSON. Должна остаться заполненная форма с сообщением об ошибке, а новая встреча не появится.

## Передача F2 и F4

- `getMeeting(teamId, meetingId)` возвращает метаданные (`date`, `timeZone`, `sourceRevisionId`) и упорядоченные реплики текущей редакции. `getSegment(teamId, meetingId, segmentId)` возвращает реплику и контекст из той же редакции.
- `importMeeting` принимает `requestId`. Повтор с тем же содержимым возвращает прежние ID. Повтор с другим содержимым даёт конфликт. Для обновления встречи передаётся `previous: {meetingId, expectedRevisionId}`. Запись встречи, редакции, реплик и квитанции выполняется атомарно.
- Реальный роутер может использовать `matchMeetingRoute` и `MeetingsScreen` из `src/MeetingsScreen.tsx`, передав `teamId` и конструкторы ссылок `links.protocolHref(meetingId)` и `links.sourceHref(meetingId, segmentId)`. Локальный просмотр реплики работает через `/meetings/:id/segments/:segmentId`; в общей оболочке канонический маршрут/viewer задаёт F4.
- В текущем стартовом проекте сервисы экспортируются и из `src/entry.tsx`. Локальная база импорта `replica-meetings-preview` содержит `meetings`, `sourceRevisions`, `segments` и `receipts`. Перед включением в релиз F4 подключает адаптер к общей оболочке и проверяет откат версии в браузерном профиле.
