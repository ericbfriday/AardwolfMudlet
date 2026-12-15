# Mudlet API Coverage Tracker

This document enumerates the sections of the Mudlet API we must fully type within this package to ensure parity with the [Mudlet Wiki documentation](https://wiki.mudlet.org/w/Category:Mudlet_API).

Progress involves validating the arguments, return values, specific types (using union types and `LuaMultiReturn` where appropriate) and translating documentation into standard TSDoc comments across the source files.

## Priority 1: Mudlet API Lua Functions
*Primary interface hooks used in base Mudlet scripts.*
- [x] `cecho`, `decho`, `hecho`
- [x] `echo`, `echoInfo` (echoInfo skipped, not a builtin)
- [x] `send`, `sendAll`
- [x] `syslog`
- [x] `openUrl`
- [x] `print`, `printCmdLine`
- [x] `expandAlias`, `clearCmdLine`

## Priority 2: Basic Essentials
*Core scripting environment methods regarding items and persistence.*
- [x] `exists`
- [x] `killTimer`, `enableTimer`, `disableTimer`
- [x] `tempTimer`, `tempRegexTrigger`, `tempAlias`, `tempComplexRegexTrigger`
- [x] `permTimer`, `permAlias`, `permRegexTrigger`
- [x] `enableAlias`, `disableAlias`
- [x] `enableTrigger`, `disableTrigger`
- [x] `registerNamedTimer`, `registerNamedEventHandler`
- [x] `permGroup`, `enableKey`, `disableKey`

## Priority 3: Networking
*Methods to handle protocols, connections, downloads.*
- [x] `connectToServer`, `disconnect`
- [x] `sendGMCP`, `sendIrc`, `sendSocket`
- [x] `downloadFile`
- [x] `installPackage`, `uninstallPackage`, `reloadModule`

## Priority 4: String
*Mudlet String functions (Usually extensions to the Lua standard library vs custom globals).*
- [x] `string.trim` (polyfilled natively by TSTL if using `.trim()` but Mudlet might expose variants)
- [x] `f`. String interpolation.
- [x] Ensure formatting behaviors and Regex matching logic (`rex` module) are accurately typed.

## Priority 5: Table
*Mudlet specific or extended table utility functions.*
- [x] `table.contains`
- [x] `table.is_empty`
- [x] `table.update`
- [x] `table.size`

## Priority 6: Mudlet Object Functions
*UI stuff.*
- [x] `createLabel`, `createGauge`
- [x] `setLabelStyleSheet`
- [x] `setLabelClickCallback`
- [x] `echoPopup`
- [x] `moveWindow`, `resizeWindow`
- [x] `setGaugeStyleSheet`, `setGaugeText`

## Post-Core Completion Backlog
- [x] Geyser UI Framework Types
- [x] DB Framework Types (e.g., `db:create`, `db:add`)
- [x] Variables / Core Lua Math additions (if any)
