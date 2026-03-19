# Building a Mudlet package for Aardwolf MUD: comprehensive reference

Aardwolf is one of the most active MUDs still running (~374 players online average), yet its Mudlet ecosystem is significantly underdeveloped compared to its official MUSHclient package. The most feature-complete Mudlet package is **ericbfriday/AardwolfMudlet**, a fork of Jieiku's original that adds a full Search and Destroy (SnD) implementation and the beginning of class-specific scripting. Aardwolf's **excellent GMCP implementation** — one of the best among MUDs — provides rich structured data that eliminates the need for fragile text parsing in most cases. What follows is the complete technical reference needed to build on or extend this package.

---

## Aardwolf's 7 classes, 21 subclasses, and multiclass system

Aardwolf has exactly **7 playable classes** (Vampire is a race, not a class): Warrior, Mage, Cleric, Thief, Ranger, Paladin, and Psionicist. Each class has **3 subclasses** (called "guilds"), and only the player's primary class receives subclass benefits. Primary class choice is the single most important character decision — primary offensive abilities deal roughly **3-4× more damage** than the same abilities used as a secondary class.

| Class | Role | Primary Stat | Subclasses |
|-------|------|-------------|------------|
| **Warrior** | Melee DPS/Tank | STR | Barbarian, Soldier, Blacksmith |
| **Mage** | Offensive Spellcaster | INT | Elementalist, Enchanter, Sorcerer |
| **Cleric** | Healer/Support | WIS | Priest, Oracle, Harmer |
| **Thief** | Burst Melee DPS | DEX | Assassin, Ninja, Bandit, Venomist* |
| **Ranger** | Fighter/Nature Hybrid | CON | Shaman, Hunter, Crafter |
| **Paladin** | Warrior/Cleric Hybrid | CON+INT | Guardian, Knight, Avenger |
| **Psionicist** | Mystical Spellcaster | INT+WIS | Mentalist, Navigator, Necromancer |

*Thief uniquely has 4 documented subclasses. The subclass system is described as "a current work in progress" by the developers.*

**Warrior** gets up to 6 autoattacks per round, shield block, Hammerswing (stun), and a chance to instantly kill on melee hits. **Mage** has the game's best high-level damage spell but weak melee. **Cleric** offers Rally, Pure Faith, Party Sanctuary, Healing Touch, and Voice of God. **Thief** relies on enhanced backstab (up to 5 stabs with Assassin subclass) and Spiral for burst damage. **Ranger** has Gaia's Revenge (extra autoattacks), the unique Skin ability (creating items from corpses), and Call Lightning. **Paladin** gets Terminate (instant kill at ≤15% HP), Apocalypse, and alignment-scaled abilities. **Psionicist** has Combat Mind, Pyromania, and Desolation, with subclass options ranging from Necromancer (undead specialization) to Navigator (teleport beacons and quest/campaign tools).

### Stat system and priorities

Six stats cap at **200 each**: Strength (melee damage, carry capacity), Intelligence (spell damage for Mage/Psi/Paladin), Wisdom (healing, sanctuary, practices), Dexterity (attacks per round, dodge/parry), Constitution (HP per level, damage resistance), and Luck (universal bonus — dodge, crits, enchanting, bonus trains). Training cost increases with stat level. The recommended Superhero training order is: max primary stats → max Luck → reach ~15k HP → fill remaining stats favoring WIS and CON.

### Remort, tier, and leveling mechanics

Levels run **1–200**, with Superhero at 201. Players remort 7 times (once per class) per tier, gaining each class's skills cumulatively. **10 tiers** (0–9) exist, with Tier 9 repeatable infinitely. Each tier grants: **+10 equipment level bonus**, skills available 10 levels earlier, 2% extra dodge/parry/blink chance, 5% miracle chance, +1 QP per quest, and auction tax reduction. XP per level ranges from 1,000 (Tier 0, first remort) to 10,000 (Tier 9, later remorts). Tiering resets stats but keeps gold, quest points, trivia points, clan membership, and equipment.

Combat is **round-based on a 3-second cycle**. Each round, players get autoattack attempts determined by DEX, class, and buffs. Aardwolf uses **variable resistance per damage type** instead of traditional armor class. Damage types include Slash, Pierce, Bash, Fire, Acid, Lightning, Shadow, Light, Magic, and more. Hitroll affects hit chance; Damroll affects damage per blow.

---

## Mudlet package architecture and Lua API

### Package structure

A `.mpackage` file is a **ZIP archive** containing: `config.lua` (metadata, package name), `<packagename>.xml` (all Mudlet item definitions), and optional resource files (images, Lua libraries, sounds) extracted to `getMudletHomeDir()/<packagename>/`. The XML contains sections for `<TriggerPackage>`, `<AliasPackage>`, `<TimerPackage>`, `<ScriptPackage>`, `<KeyPackage>`, and `<ActionPackage>`.

Installation methods include drag-and-drop, `installPackage("/path/to/file.mpackage")`, URL-based install, the `mpkg` package manager, or GMCP `Client.GUI` auto-push. For development, **Muddler** (by demonnic) is the recommended build tool, providing a convention-over-configuration project structure with separate directories for aliases, scripts, triggers, timers, and resources — enabling IDE-based development with git-friendly diffs.

### Core API surface

**Triggers** support 7 pattern types: substring, begin-of-line substring, Perl regex, exact match, Lua function, color trigger, and prompt trigger. Captures are accessed via `matches[1]` (full match), `matches[2]+` (capture groups), and `multimatches[n][m]` for multi-line triggers. Programmatic creation uses `tempRegexTrigger()`, `tempTrigger()`, `tempBeginOfLineTrigger()`, and permanent variants `permRegexTrigger()`, `permSubstringTrigger()`.

**Commands** are sent via `send("command")`, `sendAll("cmd1", "cmd2")`, and `expandAlias()` (use sparingly — causes recursion in aliases). Aliases use Perl regex patterns matching user input, with `matches[2]+` for captures.

**Timers** use `tempTimer(seconds, function)` for one-shot delays, `permTimer()` for persistent timers, and `registerNamedTimer()` (Mudlet 4.14+) to prevent duplicate stacking. Zero-second timers (`tempTimer(0, fn)`) run after all current processing completes.

**Events** are the decoupling backbone: `registerNamedEventHandler("namespace", "handlerName", "eventName", handler)` is strongly preferred over anonymous handlers to prevent stacking. Key built-in events include `sysLoadEvent`, `sysConnectionEvent`, `sysExitEvent`, `sysDataSendRequest`, and all `gmcp.*` events. Custom events via `raiseEvent("pkg_event", args)`.

**GMCP** data arrives as parsed JSON in the global `gmcp` table and fires hierarchical events. Send GMCP data via `sendGMCP("Core.Supports.Set [\"Char 1\", \"Room 1\"]")`.

### Geyser UI framework

Geyser is the object-oriented UI framework with `Container`, `Label`, `Gauge`, `MiniConsole`, `HBox`, `VBox`, `Mapper`, and `UserWindow` widgets. Positions support percentages, pixels, negative offsets, and character-based units for responsive design. Labels support CSS styling via `setStyleSheet()`, click callbacks, hover events, and tooltips. Gauges update via `setValue(current, max, "overlay text")`. MiniConsoles provide scrollable text output with `echo()`, `cecho()`, and font control. `Adjustable.Container` allows users to drag/resize panels.

---

## Existing Aardwolf Mudlet packages and the gap analysis

### ericbfriday/AardwolfMudlet — the active fork (primary reference)

The canonical starting point for any new work is **github.com/ericbfriday/AardwolfMudlet**, a fork of Jieiku's original that adds the most significant feature advancement in the Mudlet ecosystem: a full **Search and Destroy (SnD)** implementation. This fork also contains a `psionist/` directory indicating the beginning of class-specific scripting — the first in the Mudlet Aardwolf space. It is the most feature-complete Mudlet package for Aardwolf and should be treated as the upstream baseline for all new development.

Key additions over the Jieiku fork: full SnD with GMCP quest integration (`aard.snd` state machine), hunt trick (`ht`), auto-hunt (`ah`), awesome kill (`ak`), quick scan (`qs`), quick where (`qw`), indexed result navigation (`go <n>`, `nx`), campaign panel with auto-noexp, room notes persisted via Mudlet room user data, and a comprehensive in-game help system (`xhelp`). All SnD behavior is documented in three companion files: `SND.md` (complete command reference), `SND-QUICKSTART.md` (2-minute guide), and a `docs/` directory containing `snd-prd.md`, `snd-implementation-guide.md`, and `snd-overlap-matrix.md` (MUSHclient feature parity matrix).

Installation: extract the repo zip to the Mudlet profile directory, install `aardwolf/aardwolf.xml` as a synced module via Module Manager, relaunch Mudlet twice.

### Jieiku/AardwolfMudlet (upstream) — dormant since ~2020

The original package at github.com/Jieiku/AardwolfMudlet (26 stars) provides the foundation ericbfriday extends: GMCP-based mapper using Mudlet's native mapping engine, clickable quest/campaign links, group interface with damage meters, tabbed chat, drag-and-drop GUI layout, per-character config, campaign leveling with auto-noexp, room search (`rf`/`rfa`), ASCII minimap, and color-coded `consider all`. All code lives in a single `aardwolf.xml` module file. Development paused when the original author stepped away from the game.

### MAG — Mudlet Aardwolf GUI (Zaxes) — unmaintained since 2012

The first Aardwolf Mudlet package, documented on AardWiki and referenced by Aardwolf's GMCP wiki page. Features: chat log window, stat bars, tick timer, auto re-spellup, barter watcher, extensive aliases (ga, da, sa, bed, rep, loop), keyboard shortcuts, and Channel 102 integration. Released through version 1.0.7+. Superseded by all later packages.

### MUSHclient package (Fiendish/Lasher) — cross-client gold standard

At github.com/fiendish/aardwolfclientpackage (84+ stars), this is Aardwolf's official recommended client package, actively maintained (r2326, Feb 2024). Includes mapper, its own Search and Destroy plugin, spellups plugin, quest tracker, scan plugin, health bars, and extensive GMCP integration. The bastmush extension (github.com/endavis/bastmush, 22 stars, 1,508 commits) adds further depth. Useful as a behavioral reference when implementing Mudlet equivalents — the `docs/snd-overlap-matrix.md` file in ericbfriday's repo explicitly tracks feature parity against this package.

### Remaining functionality gaps

With ericbfriday/AardwolfMudlet as the baseline, the significant remaining gaps are: comprehensive **inventory management** (dINV-style with SQLite backend and clickable UI — partially in-progress in the `itemDB/` code), **area portal handling** in the mapper (a Mudlet forum post by Vadi documents the approach), **nomap room support** (vnum=-1 rooms; possible via roomname+direction tracking, analogous to ZMud's approach), a **full spellup manager** using GMCP state detection and Channel 102 spellup tags, and expanded **class-specific scripts** (the `psionist/` directory is a meaningful start, but all 7 classes and 21 subclasses need coverage). The Vidblain speedwalk issue (mapper functions don't handle Vidblain's entry correctly) and the area index (requires manual updates when new Aardwolf areas are added) are also open known issues documented in the repo's own TODO.

---

## Search and Destroy (SnD) — implementation reference

SnD is implemented in the `aard` namespace as `aard.snd` and is policy-compliant by design: it provides navigation assistance only, never initiates combat or operates AFK. All combat requires an explicit player keystroke. The following is the condensed technical reference for agents building on or extending the system.

### State table: `aard.snd`

| Variable | Type | Purpose |
|---|---|---|
| `aard.snd.lastMob` | string | Current mob keyword, shared by `ht`, `qw`, `ak`, `qs` |
| `aard.snd.huntCount` | number | Sequential counter for hunt trick |
| `aard.snd.huntDir` | string | Last direction from hunt response |
| `aard.snd.huntStatus` | string | `idle`, `hunting`, `found`, or `lost` |
| `aard.snd.results` | table | Indexed search results for `go`/`nx` navigation |
| `aard.snd.currentIndex` | number | Current position in results list |
| `aard.snd.campaign` | table | Active campaign data, or nil |
| `aard.snd.quest` | table | Active quest data, or nil |

### Quest state structure

```lua
aard.snd.quest = {
    status = "waiting" | "ready" | "active" | "completed",
    target = "mob keyword",   -- from qTarget trigger
    room   = "room name",     -- from where response
    area   = "area name",     -- from where response
    timer  = minutes          -- from gmcp.comm.quest
}
```

GMCP drives all quest state transitions: `gmcp.comm.quest.wait` → `"waiting"`, `status == "ready"` → `"ready"`, `action == "start"` → `"active"`. Quest target assignment automatically populates `aard.snd.lastMob` and resets `huntCount`, so `ht`, `qw`, `ak`, and `qs` work immediately against quest targets with no additional setup.

### Command surface

| Command | Signature | Description |
|---|---|---|
| `ht` | `ht [mob]` | Hunt trick — increments counter on repeat, resets on new keyword |
| `ah` | `ah` | Follow last hunt direction, then hunt again; aborts if `aard.state == 8` |
| `ak` | `ak` | Attack with `aard.config.attack1` against `aard.snd.lastMob` |
| `qs` | `qs` | Send `scan`, highlight mob keyword in output for 3 seconds |
| `qw` | `qw [mob]` | Enhanced `where`, populates result index |
| `go` | `go <n>` | Navigate to nth result from shared index |
| `nx` | `nx` | Advance to next result in index |
| `xcp` | `xcp` | Display campaign list; sends `cp check` if no active campaign |
| `xq` | `xq` | Display quest status and target |
| `xset` | `xset [option]` | Mark room, toggle speed mode; shows options with no args |
| `roomnote` | `roomnote [text]` | Set or view room note via Mudlet room user data |
| `xhelp` | `xhelp [topic]` | In-game help; topics match command names |

All search commands (`rf`, `rfa`, `qw`, `xcp`) populate the shared result index. Existing clickable links remain intact — the numbered index is additive, not a replacement.

### Trigger taxonomy

All SnD triggers are prefixed `snd_` and grouped under a `TriggerGroup` named `"snd"`:

| Trigger | Pattern | Action |
|---|---|---|
| `snd_hunt_direction` | `You are confident .+ is (\w+) from here.` | Store direction, notify player |
| `snd_hunt_direction_uncertain` | `You are almost certain .+ is (\w+) from here.` | Store direction (uncertain flag) |
| `snd_hunt_found` | `Right here!` | Set `huntStatus = "found"` |
| `snd_hunt_notfound` | `No one in this area by that name.` | Set `huntStatus = "lost"` |
| `snd_hunt_nowhere` | `You couldn't find .+ anywhere.` | Set `huntStatus = "lost"` |
| `snd_hunt_unable` | `You seem unable to hunt anyone.` | Reset hunt state to `idle` |
| `snd_cp_kill` | `Congratulations, that was one of your campaign targets!` | Mark mob killed, update panel |
| `snd_cp_complete` | `You have completed your campaign.` | Clear campaign data |
| `snd_cp_start` | `You still have to kill` | Begin parsing campaign mob list |
| `snd_cp_mob_line` | `^ (.+)$` (indented line, gated by cp_start state) | Parse mob into campaign list |
| `snd_cp_end` | Blank line (while parsing) | End campaign list, render panel |
| `snd_quest_kill` | `Valcor has awarded you \d+ quest points for completing this quest.` | Mark quest completed |
| `snd_scan_highlight` | `^(.*)$` (disabled by default, temp-enabled by `qs`) | Highlight mob keyword in scan output |

### vconfig keys

| Key | Default | Description |
|---|---|---|
| `snd_cpnoexp` | `on` | Auto-send `noexp` when 1 campaign mob remains |
| `snd_speed` | `run` | Movement mode: `run` (speedwalk) or `walk` (step-by-step) |
| `snd_huntmode` | `single` | Hunt stepping: `single` (manual `ah`) or `auto` |

### Campaign→quest handoff

When a campaign completes, SnD automatically checks quest status and displays a notification. When only one campaign mob remains, `noexp` is sent automatically (controlled by `snd_cpnoexp`). This handles the common leveling scenario where a player would accidentally advance past their campaign level range.

### Integration points for extending agents

SnD integrates at three seams: the `aard.snd` state table (extend with new fields), the shared result index (`aard.snd.results` / `aard.snd.currentIndex`, populated by any search command), and the `vconfig` system (add new `snd_*` keys and they auto-persist per character). New class-specific hunting behaviors should set `aard.snd.lastMob` and call existing `ht`/`ah` logic rather than reimplementing navigation from scratch.

---

## Aardwolf's output patterns, protocols, and trigger reference

### Prompt format

The default prompt displays `<hp/maxhp mana/maxmana moves/maxmoves tnl>`. Customizable via `prompt` (regular) and `bprompt` (battle) commands using variables: `%h/%H` (HP), `%m/%M` (mana), `%v/%V` (moves), `%X` (TNL), `%b/%B` (enemy HP% — bprompt only), `%r` (room name), `%e` (exits), `%q` (quest timer), `%d` (double XP), `%t` (pending tells), `%a` (alignment), `%g` (gold). Color codes use Aardwolf's `@` prefix system: `@r`/`@R` (red), `@g`/`@G` (green), `@b`/`@B` (blue), `@w`/`@W` (white), `@y`/`@Y` (yellow), `@m`/`@M` (magenta), `@c`/`@C` (cyan), `@D` (gray).

### Combat output

Combat text follows standard Diku/ROM format: `Your <attack> <damage_verb> <target>!` and `<mob>'s <attack> <damage_verb> you!`. **Damage numbers are NOT displayed** — only damage verbs indicate relative damage, ascending from `misses` through `tickles`, `wounds`, `DECIMATES`, `OBLITERATES`, up to decorated forms like `-=- VAPORIZES -=-` and `<*><*><*> EVAPORATES <*><*><*>`. Kill confirmation follows: `<mob> is DEAD!!` → `You receive <n> experience points.` → `You get <n> gold coins from the corpse of <mob>.`

### Essential trigger patterns

```
^(.+) is DEAD!!$                                          # Kill confirmation
^You receive (\d+) experience points?\.$                  # XP gain
^You get (\d+) gold coins? from the corpse of (.+)\.$    # Loot
^Congratulations, that was one of your CAMPAIGN mobs!$    # Campaign kill
^Congratulations, that was one of the GLOBAL QUEST mobs!$ # GQuest kill
^QUEST: You may now quest again\.$                        # Quest ready
^You feel less (.+)\.$                                     # Buff wear-off
^The (.+) spell has worn off\.$                           # Spell expiry
^--> TICK <--$                                             # MUD tick
```

### GMCP: the preferred data source

Aardwolf's GMCP is comprehensive and should be **preferred over text triggers** wherever possible. Subscribe via `Core.Supports.Set ["Char 1", "Comm 1", "Room 1", "Group 1"]`. Key modules:

**`char.base`** — name, class (0-6: Mage/Cleric/Thief/Warrior/Ranger/Paladin/Psionicist), subclass, race, clan, tier, remorts, level, pups. **`char.vitals`** — hp, mana, moves (frequent updates). **`char.stats`** — str/int/wis/dex/con/luck/hr/dr/saves. **`char.maxstats`** — max values for HP/mana/moves/stats. **`char.status`** — level, tnl, hunger, thirst, align, state (3=active, 8=combat, 9=sleeping, 11=resting), pos, enemy name, enemypct. **`char.worth`** — gold, bank, qp, tp, trains, pracs. **`room.info`** — vnum (num), name, zone, terrain, exits with destination vnums, continent coordinates. **`group`** — full party data with per-member HP/mana/moves/level/presence. **`comm.channel`** — structured channel messages with chan/msg/player. **`comm.quest`** — full quest lifecycle (start/killed/comp/fail/timeout/ready) with rewards breakdown.

The `char.status.state` field is **critical** for scripts — it prevents sending commands during note mode, pager prompts, or other inappropriate states. Non-mappable rooms return `num: -1`. Aardwolf also has a legacy **Channel 102** telnet protocol for spellup tags, statmon, map tags, and other structured data, but GMCP is the preferred protocol going forward.

---

## Mudlet best practices for large package architecture

### Namespace and module organization

The primary pattern is a **single global table namespace** with sub-tables: `MyPkg = MyPkg or {}; MyPkg.config = MyPkg.config or {}`. Heavy use of `local` variables is essential — they use register-based lookups (faster) versus global hash lookups. All Geyser element names must be package-prefixed. ericbfriday's fork uses the `aard` table as the top-level namespace with `aard.snd` as the SnD sub-namespace — extend this pattern for new modules.

### Event-driven architecture

`registerNamedEventHandler("MyPkg", "handlerName", "eventName", handler)` (Mudlet 4.14+) is **strongly recommended** over anonymous handlers — it automatically replaces old handlers on re-registration, preventing handler stacking. Custom events should use package-prefixed names: `raiseEvent("aard_snd_hunt_found", mobName)`. The standard initialization pattern hooks into `sysLoadEvent` for setup, raises a custom `"pkg_loaded"` event for dependent scripts, and hooks `sysExitEvent` for saving state.

### Persistence and configuration

Use `table.save(getMudletHomeDir() .. "/pkg_config.lua", configTable)` and `table.load()` with `io.exists()` guards. The `vconfig` system in ericbfriday's fork handles all per-character config persistence automatically — new config keys are added by registering them in the vconfig table and providing a default value.

### Trigger performance optimization

Trigger speed hierarchy (benchmarked fail throughput): begin-of-line (**12M/sec**) > exact match (7M/sec) > substring (5M/sec) > regex (5M/sec) > Lua function (slowest). The key optimization pattern is **substring gate triggers**: a fast substring parent trigger gates an expensive regex child trigger with line delta 0, dramatically reducing processing overhead. Use `registerNamedTrigger()` instead of manual tempTrigger management to prevent stacking. Always use function references rather than string code in temp triggers to avoid memory leaks.

---

## Conclusion

ericbfriday/AardwolfMudlet is the most viable foundation for new Aardwolf Mudlet tooling. It fills the single biggest historical gap (Search and Destroy) with a well-structured, GMCP-native, policy-compliant implementation, and it introduces the `psionist/` directory as the seed of class-specific scripting. The most impactful next areas for AI-assisted development are: expanding class-specific combat scripts for all 7 classes using `char.base.class` and `char.base.subclass` as dispatch keys, completing the inventory management system with SQLite backend (the `itemDB/` scaffold already exists), implementing a spellup manager that reads buff state from GMCP and Channel 102 spellup tags, and resolving the Vidblain speedwalk issue in `buildSpeedWalk()`. All new modules should integrate with the `aard` namespace, the `vconfig` persistence system, and the `aard.snd` result index where navigation is involved.
