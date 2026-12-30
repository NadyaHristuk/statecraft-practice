# StateCraft reference frontend (optional solution)

This is a first-pass AI-assisted example implementation for instructors and reviewers, separate from the learner assignment. It uses browser-native JavaScript, HTML and CSS rather than introducing a framework. The mock API remains the original in-memory fixture.

## Start

From repository root, run `node reference/server.mjs` and open http://127.0.0.1:8782. Both UI and API bind only to loopback; stop with Ctrl+C. No external account or runtime dependency is needed.

The demo starts as a signed-in fictional member. The scenario selector allows one deterministic mock mode at a time; choose M01 to reconnect. Selecting M09 and saving a plan item reproduces a version conflict. The "Keep my draft and retry" action explicitly retries against the new version.

## What is implemented

- URL-synchronized catalog search, filters, page and browser history; 300 ms debounce, abortable reads and outcome guards.
- Separate loading and refreshing messages, empty, failed, rate-limited, expired session and stale offline states; bounded retries for temporary GET failures.
- Detail and saved views; optimistic favorite mutation with per-course write guard and rollback; versioned plan editing with explicit conflict resolution.
- In-memory public read cache (not persisted), demo role toggle and private state reset.
- Responsive layout and native form controls. No learner submission is included in the default assignment.

## Browser checks

`browser-test.mjs` uses Playwright. From repository root, optionally install an exact test-only version:

```sh
npm install --no-save --no-package-lock playwright@1.62.1
npx playwright install chromium
node reference/browser-test.mjs
```

Tests start isolated, ephemeral UI/API ports. Set `CHROMIUM_PATH` to use a compatible local executable, or `SCREENSHOT_PATH` to save a browser screenshot. Run `npm test` for the separate mock contract suite. The reference workflow installs Chromium in CI and executes the browser test.

## Limitations

This is a local teaching example, not a production app. It has fictional authentication, no persistent cache/service worker, no queued offline mutations, no real accounts, and no comprehensive accessibility audit. The browser suite is representative, not proof of every acceptance criterion. Further work: exhaustive keyboard/accessibility verification, automated tests for role changes during in-flight writes, full state-machine/unit coverage, and a cache eviction policy.

## Українською

Еталонний приклад для викладача, не завдання для студента. Запуск: `node reference/server.mjs`, адреса http://127.0.0.1:8782. Інтерфейс підтримує каталог, пошук, обране, план навчання, симуляцію помилок та відновлення після них. Сценарії перевіряються браузерним скриптом Playwright; обмеження описані вище. Дані й авторизація демонстраційні, без зовнішніх сервісів.
