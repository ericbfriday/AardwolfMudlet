# AardPsi Mudlet installer bundle

This bundle contains a **single-script installer** for Mudlet that creates:

- psionist combat aliases
- auto-buff triggers
- a repeating mana-management timer
- GMCP event handlers for `Char.Vitals`, `Char.Maxstats`, and `Char.Status`

It uses Aardwolf GMCP for vitals and status, which is supported in Mudlet 2.0+ and exposes `char.vitals`, `char.maxstats`, and `char.status` data for HP, mana, max stats, and combat state. It also includes in-game commands like `protocols gmcp sendchar`, `sendmax`, `sendstatus`, and `sendvitals` to force a refresh. citeturn507310view0turn509007search0

Mudlet supports persistent aliases, triggers, scripts, and timers via functions like `permAlias`, `permRegexTrigger`, `permTimer`, and `permGroup`, and supports duplicate-safe named event handlers and named timers via `registerNamedEventHandler` and `registerNamedTimer`. citeturn509007search0turn729614view1turn117403view1

## Install

1. Open Mudlet on your Aardwolf profile.
2. Open the Script Editor.
3. Create a **new top-level script** named `AardPsi Installer`.
4. Paste in the contents of `AardPsi_Mudlet_Installer.lua`.
5. Save the script.
6. Reconnect once, or type:
   - `lua AardPsi.install()`
   - `lua AardPsi.help()`

## Commands added

- `pt <target>` — set target
- `pt` — clear target
- `prep` — core buff stack
- `prepbig` — expensive buff stack
- `lock` — opening control rotation
- `psi` — standard burst chain
- `burst` — heavier burst chain
- `fin` — finisher
- `aoe` — AoE opener
- `heal` — self-heal sequence
- `mana` — mana recovery sequence
- `panic` — emergency escape
- `autobuff` — toggle automatic rebuffing
- `automana` — toggle automatic mana recovery
- `bigbuffs` — toggle expensive buffs in auto mode
- `psimode conserve|standard|aggressive` — threshold policy
- `psistate` — print current state
- `psirebuff` — force a manual rebuff pass
- `psirequest` — force a GMCP refresh from the server
- `psibuffs on` / `psibuffs off` — mark all tracked buffs on or off

## Notes

The wear-off trigger texts for buff loss are **best-effort defaults**. Some Aardwolf messages may differ from your exact client output, spell variant, or color settings. If a buff does not flip off correctly, edit the matching trigger under `AardPsi/Triggers` and adjust the regex.

The automation is intentionally conservative:

- It does not try to run a full combat bot.
- It prefers one action per tick.
- It uses a reserve mana floor so it does not buff itself empty.
- It uses `Char.Status.state == 8` and enemy presence as combat detection. citeturn507310view0

## Files

- `AardPsi_Mudlet_Installer.lua`
- `README_AardPsi_Mudlet.md`
