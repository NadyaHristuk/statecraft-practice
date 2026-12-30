# StateCraft — Resilient Frontend Challenge

Frontend engineering · API integration · state management · v0.1 · UA / EN

## Українська версія

### 1. Мета та формат

Створити інтерфейс вигаданої онлайн-бібліотеки курсів, який не ламається через затримки, помилки, повторні запити та конкурентні оновлення. Це не завдання на копіювання дизайну: головний результат — передбачувані стани UI. Рекомендовано React + TypeScript, але допустимий інший стек. Не потрібні зовнішні ключі чи реальні акаунти.

### 2. Ролі й екрани

Гість читає каталог. Учасник демо зберігає курси та редагує власний план навчання. S01 — каталог із пошуком, трьома фільтрами, пагінацією. S02 — деталі курсу. S03 — обране. S04 — план навчання з нотаткою та статусом. S05 — діагностична панель mock API (лише dev/test), яка перемикає один із сценаріїв відповіді.

### 3. Функціональні вимоги

F01. Параметри пошуку, категорії, рівня та сторінки відображаються в URL. Перехід назад/вперед відновлює стан. F02. Пошук з затримкою 300 мс після вводу (налаштовувана). Скасувати старий запит або відкинути його результат; відповідь на давній запит не замінює нові дані. F03. Loading (перший запит), background refresh (з попередніми даними), empty, error, offline, success — окремі стани. Не показувати empty до завершення запиту. F04. Повтор GET вручну; автоматично максимум дві спроби лише для тимчасової мережевої помилки або 5xx, не для 400/401/403/404. Для 429 показати паузу; якщо є Retry-After, поважати його. F05. Оптимістична зміна обраного з rollback; двічі натиснута кнопка не створює суперечливі записи. PUT /me/favorites/:id з desiredSaved та key є ідемпотентним; застаріла відповідь не скасовує новий намір. F06. План навчання редагується з expectedVersion; 409 показує серверний і локальний варіант, не перезаписує мовчки. F07. Нотатка до 500 символів, статус planned/in_progress/done, контрольовані поля, зрозумілі повідомлення. F08. Offline: читати останню успішно отриману публічну сторінку, з позначкою stale; мутації заблоковані, черга запису поза MVP. F09. Перехід на іншу роль/вихід очищує персональний кеш і незавершений UI; перехід між сторінками не залишає незакриті запити.

### 4. API — чернетка контракту

GET /courses?q&category&level&page&limit → {items,total,page,limit}; GET /courses/:id → курс; GET /me/favorites → {items}; PUT /me/favorites/:id {desiredSaved:boolean} + Idempotency-Key → {courseId,saved}; GET /me/plan → {items,version}; PATCH /me/plan/:id {status,note,expectedVersion} + Idempotency-Key → {item,version}; 409 → {code:'VERSION_CONFLICT',current:{...},version}; інші помилки → {code,message}. Локальний Node.js mock v0.2 реалізовано: GET/PUT/PATCH, сценарії M01–M12, version/idempotency, reset. Публічний demo-member token, тільки synthetic state в RAM; не production backend.

### 5. Початкові демонстраційні дані

Записи course: id, title, category (web/ui/testing), level (beginner/intermediate), durationMinutes, description, updatedAt. Готовий JSON: 48 курсів, 3 категорії, 2 рівні, 12 обраних, 8 записів плану та 12 mock-сценаріїв; усі вигадані. Перевірені унікальність ID та зв'язки. Файл є джерелом точних значень: [seed.json](statecraft/seed.json). Mock server та OpenAPI 3.1 готові. Контракт: [OpenAPI](statecraft/openapi.json); код, дані, README та тести: [README](README.md). Запуск node statecraft/server.mjs (127.0.0.1:8781).

### 6. Матриця mock-сценаріїв

M01 success 200, delay 300 ms; M02 slow success 200, delay 2 500 ms; M03 empty 200, items=[]; M04 network failure; M05 503 потім success на retry; M06 429 Retry-After=5; M07 401 (403 — невірний demo token); M08 404 detail; M09 409 version conflict; M10 race: запит A delay 1 800 ms, запит B 200 ms; M11 favorite PUT fails 503 → rollback; M12 offline then reconnect. Mock має фіксований сценарій та reset test state; request-ID logging — додаткове завдання. Не використовувати випадкові збої в автоматичних тестах.

### 7. Критерії приймання

A01. URL з фільтрами відкриває той самий результат; back/forward працює. A02. M10: переможе останній намір, не остання відповідь. A03. M02: skeleton лише на першому завантаженні; refresh зберігає попередній контент. A04. M03, M04, M07, M08 мають різні повідомлення. A05. M05 не більше двох автоматичних retry; M06 не повторюється раніше часу. A06. M11 повертає попередній стан і дозволяє нову спробу. A07. M09 зберігає локальний draft і показує конфлікт. A08. M12 показує stale, не вдає успіх запису. A09. Жодних console errors, секретів, неконтрольованих запитів. A10. 375/768/1440 px, клавіатура, focus, labels, status announcements.

### 8. Deliverables і оцінювання

Frontend: код, README, схема state transitions, mock setup, unit тести reducer/state, інтеграційні сценарії M01–M12, 2 end-to-end сценарії, документація обмежень. Розподіл 100 балів: коректність станів 30; API/конкурентність 25; UI/доступність 15; тести 20; читабельність/README 10. Backend track: реалізувати API, version/idempotency та ізоляцію; full-stack: інтегрувати. AI-assisted: показати, які баги було знайдено тестами та як перевірено згенерований код. Бонус: query cache eviction та virtualized list. Не вимагати AI чи платних сервісів.

## English version

### 1. Goal and scope

Build a resilient front end for a fictional learning-course library. The core challenge is API failure handling, ordering and predictable state, not copying a design. React + TypeScript recommended; other stacks allowed. Guest browses; demo member saves courses and edits their own learning plan. No real accounts or keys.

### 2. Screens

S01 catalog with URL-synced search/category/level/page. S02 course detail. S03 favorites. S04 learning-plan editor. S05 dev-only mock scenario selector.

### 3. Requirements

F01 URL navigation restores filter and page. F02 Debounced search (default 300 ms), cancel or discard stale requests; latest intent wins. F03 Distinguish initial loading, background refresh, empty, error, offline and success. F04 At most two automatic retries only for temporary network/5xx reads; 429 respects Retry-After; no auto retry 4xx. F05 Optimistic favorite update with rollback, desired-state idempotent PUT and ordering protection. F06 Expected version on plan update; show 409 conflict, preserve local draft. F07 Note max 500 chars, status planned/in_progress/done, field validation. F08 Offline last successful public response labeled stale; block writes, no offline enqueue in MVP. F09 Clear private cache and unfinished UI on role change/logout; cancel obsolete reads.

### 4. API and data

GET /courses?q&category&level&page&limit → {items,total,page,limit}; GET /courses/:id; GET /me/favorites; PUT /me/favorites/:id {desiredSaved} + Idempotency-Key; GET /me/plan; PATCH /me/plan/:id {status,note,expectedVersion} + Idempotency-Key. Error {code,message}; conflict also current and version. Course fields id,title,category,level,durationMinutes,description,updatedAt. Verified JSON seed contains 48 courses, 12 favorites, 8 plan items and 12 scenario definitions. Exact IDs and values: [seed.json](statecraft/seed.json). OpenAPI 3.1 and runnable local Node.js mock are ready: [OpenAPI](statecraft/openapi.json). Package: [README](README.md). Seven HTTP integration test groups cover all twelve mock scenarios, pagination, validation, replay, reset and CORS headers. Real auth, database persistence, reference UI and UI acceptance tests remain pending.

### 5. Reproducible testing

M01 normal 200/300ms; M02 slow 200/2500ms; M03 empty; M04 network failure; M05 503 then success; M06 429 Retry-After 5; M07 auth failure; M08 missing detail; M09 version conflict; M10 older A takes 1800ms, newer B 200ms; M11 failed favorite optimistic mutation; M12 offline/reconnect. Scripted states and reset, no random failures in automated tests.

### 6. Acceptance

A01 URL round-trip/back/forward. A02 latest intent wins despite out-of-order response. A03 refresh preserves visible data. A04 distinct empty/error/auth/not-found states. A05 bounded retries and delayed 429. A06 rollback and retry. A07 conflict retains draft. A08 stale cached read; no fake offline success. A09 clean console/no keys. A10 responsive at 375/768/1440, keyboard and focus, labels/announcements.

### 7. Deliverables and rubric

Frontend: README, state diagram, mock setup, reducer/unit tests, mock integration scenarios plus two E2E journeys. 100 points: states 30; API/concurrency 25; UX/accessibility 15; tests 20; code+README 10. Backend: implement contract with authorization, idempotency and versioning; full-stack: integrate. AI-assisted optional; document verification and bugs found, not just generated output. Bonus cache eviction and virtualized list. No paid service required. Challenge specification v0.1; local mock available, learner UI not included.
