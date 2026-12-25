# GiftCityDekho

Property listing and discovery site for GIFT City, Gandhinagar, with an admin at `/admin`. Next.js 16,
React 19, TypeScript, Postgres with Drizzle. Package manager: bun.

**Deploying it:** [`docs/deployment.md`](docs/deployment.md).

## Run locally

Needs Node 24, Bun and Docker.

```bash
cp .env.example .env.local      # set DATABASE_URL and BETTER_AUTH_SECRET
bun install
bun run db:up                   # Postgres on 127.0.0.1:5434
bun run db:migrate
bun run db:seed                 # wipes and refills with the data in git
bun run dev                     # http://localhost:3000
```

The first admin: `ADMIN_EMAIL=... ADMIN_PASSWORD=... bun run admin:create`.

Checks: `bun run typecheck`, `bun run lint`, `bun run test`, `bun run test:db`, `bun run build`.

## Documents

| File                                                       | What it holds                                        |
| ---------------------------------------------------------- | ---------------------------------------------------- |
| [`CLAUDE.md`](CLAUDE.md)                                   | Scope, structure and the rules that must hold        |
| [`docs/TASKS.md`](docs/TASKS.md)                           | Open work and where to resume                        |
| [`docs/deployment.md`](docs/deployment.md)                 | Server set-up, updates, backups, launch blockers     |
| [`docs/privacy-operations.md`](docs/privacy-operations.md) | Privacy routine, processors, breach steps            |
| [`docs/db-schema.md`](docs/db-schema.md)                   | Database design                                      |
| [`docs/ui-data-needs.md`](docs/ui-data-needs.md)           | What the screens need, and what is still placeholder |
| [`docs/gift-city.md`](docs/gift-city.md)                   | Facts about GIFT City, with sources                  |
