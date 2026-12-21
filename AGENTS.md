# AGENTS.md

Instructions for AI coding agents working in `ts-ddd`. Follow these rules on every
change. Human contributors should read them too — they encode the same invariants
as [`DDD_CQRS_PRINCIPLES.md`](DDD_CQRS_PRINCIPLES.md) and the ESLint boundary
guard in [`eslint.config.mjs`](eslint.config.mjs).

## What this repository is

Opinionated NestJS / TypeScript Domain-Driven Design template, modelled on
[`sklinkert/go-ddd`](https://github.com/sklinkert/go-ddd). Two example aggregates
(`Seller`, `Product`) demonstrate the patterns. Prefer copying an existing
module over inventing a new layout.

## Layering (dependencies point inward)

```
interface  →  application  →  domain  ←  infrastructure
```

| Layer          | Path                                              | May import                                                       | Must not import                                                                                                      |
| -------------- | ------------------------------------------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Domain         | `src/modules/*/domain/**`, `src/shared/domain/**` | Other domain files, Node stdlib                                  | `@nestjs/*`, `@mikro-orm/*`, `class-validator`, `class-transformer`, `application/`, `infrastructure/`, `interface/` |
| Application    | `src/modules/*/application/**`                    | Domain, Nest CQRS, MikroORM `EntityManager` for the unit of work | HTTP (`interface/`), ORM entities                                                                                    |
| Infrastructure | `src/**/infrastructure/**`                        | Domain interfaces, MikroORM                                      | Controllers / DTOs                                                                                                   |
| Interface      | `src/**/interface/**`                             | Application commands/queries, DTOs                               | Domain aggregates for writes, ORM entities                                                                           |

`npm run lint` fails if a domain file imports a forbidden package or outer layer.

## Domain invariants

1. **Domain purity.** Aggregates, value objects, branded IDs, domain events, and
   repository _interfaces_ live in `domain/` and are plain TypeScript. No Nest
   decorators, no MikroORM entities, no `class-validator`.
2. **Private constructors.** Aggregates are created with `create()` (new, records
   an event) or `rehydrate()` (loaded from storage, no event). Behaviour methods
   mutate private fields, bump `updatedAt`, re-run `validate()`, and record events.
3. **Compile-time persistence guard.** Repositories accept only
   `ValidatedSeller` / `ValidatedProduct`. The only way to obtain one is
   `aggregate.toValidated()`, which re-runs `validate()`. Never add a `save()`
   overload that takes the bare aggregate.
4. **Branded IDs.** Use `SellerId` / `ProductId` (and new brands from
   `src/shared/domain/branded-id.ts`). Do not pass raw `string` IDs across
   aggregate boundaries. IDs are UUIDv7, generated in the domain.
5. **Cross-aggregate references are IDs only.** `Product.sellerId: SellerId`.
   No navigation properties, no eager-loaded joins on the domain model, no ORM
   relations between aggregates.
6. **Money is integer minor units.** Prices are `Money` (`amountCents` + ISO 4217
   currency). Never use floats. Construct with `Money.of(cents, currency)`.
   Postgres stores the amount as `bigint`.
7. **Defaults live in the domain factory**, not in the database. UUID and
   timestamps are assigned in `create()`.
8. **Typed domain errors.** Throw subclasses of `DomainError`.
   `DomainExceptionFilter` maps them to HTTP. Domain code never knows status codes.

## Application and infrastructure

- One command = one aggregate = one `em.transactional(...)` unit of work.
- Command handlers call `repository.save(aggregate.toValidated())`. They do **not**
  call `EventBus.publish()`.
- **Transactional outbox.** `save()` pulls domain events and inserts `OutboxRow`s
  in the same transaction as the aggregate write. `OutboxPublisher` relays them
  at-least-once with `SELECT … FOR UPDATE SKIP LOCKED`. Subscribers must be
  idempotent.
- Queries may read through the repository; they must not mutate aggregates.
- Controllers translate DTOs into commands/queries and results into responses.
  They never touch the domain or the ORM directly.
- HTTP validation (`class-validator`) belongs on DTOs in `interface/` only.
- Idempotent writes use the `Idempotency-Key` header and the existing middleware.
  Do not invent a second claim/replay path.

## Scaffolding a new aggregate / bounded context

Use `Seller` as the canonical reference. Work in this order:

1. Branded ID — `src/modules/<ctx>/domain/<entity>-id.ts`
2. Domain events — one class per event, implements `DomainEvent`
3. Aggregate — private constructor, `create()`, `rehydrate()`, behaviour methods,
   private `validate()`, `toValidated()`
4. `Validated<Entity>` wrapper — private constructor + module-private `Symbol` guard
5. Repository interface as an abstract class (Nest DI token)
6. ORM entity in `infrastructure/persistence/` — IDs only, no relations to other
   aggregates. Import decorators from `@mikro-orm/decorators/legacy`
7. Mapper — static `toDomain` (`rehydrate`) / `toOrm`
8. Repository implementation — persist outbox rows in the same `flush()`
9. CQRS command + handler per write, query + handler per read
10. Request DTOs (`class-validator` + `@ApiProperty`) and response class
11. Controller — DTO in, command/query out
12. Nest module — `CqrsModule`, `MikroOrmModule.forFeature`, repository binding
13. Wire into `AppModule` and `mikro-orm.config.ts`
14. Migration under `src/shared/infrastructure/mikro-orm/migrations/` **and** the
    mirrored DDL in `test/integration/setup/jest-global-setup.ts`
15. `npm run openapi:generate` (CI fails on drift)
16. Unit tests for invariants, mapper, validated wrapper; integration test for HTTP

If a use case seems to need two aggregates in one transaction, the boundary is
wrong or the second aggregate should react to a domain event.

## Commands

```bash
npm ci
npm run lint
npm run format:check
npm run build
npm run test:unit
npm run test:e2e          # needs Docker / Testcontainers
npm test
npm run openapi:generate  # then commit api/openapi.yaml if the API changed
```

Node.js 24+ is required. Integration tests need Docker.

## Do not

- Import Nest, MikroORM, or class-validator from `domain/`
- Persist an aggregate without `toValidated()`
- Publish domain events from a command handler
- Reference another aggregate by object
- Store money as `number` with a decimal point
- Put business defaults in migrations or ORM entities
- Skip the outbox and publish from the request path
- Weaken the ESLint `no-restricted-imports` domain guard
