# types-ts-to-lua-mudlet

Ambient TypeScript type declarations (`index.d.ts`) for the Mudlet Lua API, designed for use with `typescript-to-lua` (TSTL) targeting Lua 5.1.

## Setup

```bash
bun install
```

## Typecheck

```bash
bunx tsc --noEmit
```

## Files

- `index.d.ts` — Mudlet Lua API type definitions
- `MUDLET_API_TRACKER.md` — API coverage checklist
- `AGENTS.md` — Guidelines for authoring TSTL-compatible Mudlet declarations
- `tsconfig.json` — TypeScript and `tstl` compiler configuration
