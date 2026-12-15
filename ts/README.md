# ts

TypeScript-to-Lua (`typescript-to-lua`) source for the standalone Psionicist Mudlet installer (`AardPsi_Mudlet_Installer.ts`).

## Setup

```bash
bun install
```

## Build

Transpiles `AardPsi_Mudlet_Installer.ts` to `dist/AardPsi_Mudlet_Installer.lua` targeting Lua 5.1:

```bash
bunx tstl
```

## Files

- `AardPsi_Mudlet_Installer.ts` — TypeScript source for the `AardPsi` installer
- `mudlet.d.ts` — Local Mudlet API declarations used by the installer
- `dist/AardPsi_Mudlet_Installer.lua` — Generated Lua output
- `tsconfig.json` — TypeScript and `tstl` compiler configuration
