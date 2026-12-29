# StateCraft — Resilient Frontend Challenge

[Technical specification (UA + EN)](SPEC.md) · [OpenAPI 3.1](statecraft/openapi.json) · [Synthetic dataset](statecraft/seed.json)

Build an accessible learning-course interface that stays predictable across slow requests, network errors, optimistic mutations, and version conflicts. This is an original Developer Practice Lab educational challenge, prepared with AI assistance. **Learner frontend intentionally not included.**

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

Submit a README, source, state diagram and evidence of tests. AI tools optional; explain how you verified the result. No external paid services needed. This repository currently supplies the assignment, mock API and four HTTP test groups, not a finished product.

## Українською
Навчальне завдання з керування станом, інтеграції API, оптимістичних оновлень, конкурентних запитів та обробки помилок. [Повне ТЗ](SPEC.md). Для запуску — Node.js 20+, `npm test`, `npm start`. Використовуйте локальний mock або реалізуйте власний backend. Дані вигадані, frontend ще належить розробити. Авторизація демонстраційна, стан у пам'яті.
