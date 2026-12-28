# Migrations

1. Change or add a `*.entity.ts` (and re-export it from `src/database/schema.ts`).
2. Run `pnpm --filter <app-api> db:generate` and commit the generated `drizzle/` files.
3. Migrations run automatically at startup (`openDatabase` in `server-kit`).
