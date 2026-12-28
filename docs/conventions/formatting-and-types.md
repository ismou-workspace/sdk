# Formatting and types

- Biome formats and lints (`pnpm lint`, `pnpm format`).
- TypeScript is strict, with `verbatimModuleSyntax`, `erasableSyntaxOnly` (no enums, namespaces or parameter properties) and `noUncheckedIndexedAccess`.
- Object shapes use `interface`, and unions and derived types use `type`.
- Comments explain _why_ or document a contract. They never restate code.
