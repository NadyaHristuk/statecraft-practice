# StateCraft — Resilient Frontend Challenge

[Technical specification (UA + EN)](SPEC.md) · [OpenAPI 3.1](statecraft/openapi.json) · [Synthetic dataset](statecraft/seed.json)

Build an accessible learning-course interface that stays predictable across slow requests, network errors, optimistic mutations, and version conflicts. This is an original Developer Practice Lab educational challenge, prepared with AI assistance. **Learner frontend intentionally not included.**

[![CI](https://github.com/NadyaHristuk/statecraft-practice/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/NadyaHristuk/statecraft-practice/actions/workflows/ci.yml)

## Quick start

Requires Node.js 20+ and npm. No dependencies, API keys or external accounts.
```sh
npm test
npm start
curl 'http://127.0.0.1:8781/courses?limit=5'
curl -H 'Authorization: Bearer demo-member' http://127.0.0.1:8781/me/plan
```
The local mock uses fictional in-memory fixtures; restarting or POST /__test/reset resets data. It is not a production server. Open the OpenAPI JSON in a compatible local API viewer. Use X-Mock-Scenario M01–M12, and X-Mock-Race A/B for M10. See the specification for acceptance criteria.

## Choose your track
- Frontend: implement the UI against the supplied mock, including its failure scenarios.
- Backend: implement the contract and real authorization/persistence; test concurrency, ordering and idempotency. A finished reference frontend is not supplied yet.
- Full-stack: implement both, using the mock and test fixtures as references.

Submit a README, source, state diagram and evidence of tests. AI tools optional; explain how you verified the result. No external paid services needed. This repository currently supplies the assignment, mock API and seven HTTP test groups, not a finished product.

## Verify the mock

`npm test` runs the dependency-free HTTP integration suite, covering all twelve mock scenarios, pagination, validation, idempotency, version conflict, reset and browser CORS response headers. CI is configured for Node.js 20, 22 and 24; Node 22 or 24 is recommended for new local setups. These are server-side integration tests, not browser UI acceptance tests. The learner must still implement and verify the frontend against the acceptance criteria in [SPEC.md](SPEC.md).

## Українською
Навчальне завдання з керування станом, інтеграції API, оптимістичних оновлень, конкурентних запитів та обробки помилок. [Повне ТЗ](SPEC.md). Для запуску — Node.js 20+, `npm test`, `npm start`. Використовуйте локальний mock або реалізуйте власний backend. Дані вигадані, frontend ще належить розробити. Авторизація демонстраційна, стан у пам'яті. Сім груп HTTP-тестів перевіряють усі 12 mock-сценаріїв, скидання даних та CORS-заголовки. Це не тести готового UI; інтерфейс та його приймальні тести залишаються завданням учасника.
