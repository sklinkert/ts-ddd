# CLAUDE.md

This file guides Claude and other coding agents. The canonical agent instructions
live in [`AGENTS.md`](AGENTS.md). Read that file first, then
[`DDD_CQRS_PRINCIPLES.md`](DDD_CQRS_PRINCIPLES.md) when you need the rationale
behind a pattern.

## Non-negotiable rules

- `src/modules/*/domain/**` and `src/shared/domain/**` are pure TypeScript.
  Do not import `@nestjs/*`, `@mikro-orm/*`, `class-validator`,
  `class-transformer`, `application/`, `infrastructure/`, or `interface/`.
  `npm run lint` enforces this with `no-restricted-imports`.
- Persist only `ValidatedSeller` / `ValidatedProduct` produced by
  `toValidated()`. The compiler is the guard; do not weaken repository signatures.
- Use branded IDs (`SellerId`, `ProductId`). Cross-aggregate references are IDs
  only.
- Money is `Money` — integer minor units plus ISO 4217 currency. No floats.
- Domain events are written to the transactional outbox inside the same
  `em.transactional(...)` as the aggregate. Handlers never call
  `EventBus.publish()`.
- Scaffold new aggregates by following the Seller recipe in `AGENTS.md` and the
  README. Copy existing files; do not invent a new folder layout.

## Before you finish

```bash
npm run lint
npm run format:check
npm run build
npm run test:unit
npm run openapi:generate   # if the HTTP API changed
```

Integration tests (`npm run test:e2e`) need Docker. Node.js 24+ is required.
