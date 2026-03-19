# PACKAGE_SPEC.md — AardwolfMudlet Implementation Specification

> **Version**: 1.0 — March 2026
> **Target**: `ericbfriday/AardwolfMudlet` package
> **Primary file**: `aardwolf/aardwolf.xml` (9,827 lines, monolithic Mudlet XML module)

---

## MODULE 1 — Core Infrastructure

> [AGENT NOTE] The `aard` global namespace is already initialized at `aardwolf.xml:4795`. All new modules MUST extend this namespace — never create parallel global tables. The `AardPsi` module in `psionist/` is a standalone installer that does NOT follow this convention and should be considered a reference implementation only, not a pattern to replicate. When integrating Psionicist helpers into the main package, migrate from the `AardPsi` namespace to `aard.combat.psionicist`.
> [DEPENDS ON] Nothing — this module is the foundation.

### 1.1 Namespace Initialization

**EXISTS — see `aardwolf.xml:4793–4859`**

The `aard` table is initialized in the root `ScriptGroup "aard"` script block:

```lua
-- Guard pattern (already in place)
aard = aard or {}
aard.gui = aard.gui or {}
aard.map = aard.map or {}
aard.log = aard.log or {}
aard.state = aard.state or 0
aard.tnl = aard.tnl or 0
-- ... additional top-level fields
```

**Convention for new sub-namespaces** — all new modules follow this pattern:

```lua
aard.<module> = aard.<module> or {}
```

The `or {}` guard ensures state survives `sysLoadEvent` re-initialization when the module is reloaded. Transient state (timers, temp triggers) must be re-created on load; persistent state (config, tracked data) must not be overwritten.

### 1.2 vconfig Persistence Contract

**EXISTS — see `aardwolf.xml:4377–4475` (alias) and `aardwolf.xml:4991–5010` (defaults)**

The `vconfig` system works as follows:

1. **Registration**: Add a key with a default value to `aard.configDefault` (line 4991).
2. **Runtime access**: Read/write `aard.config[key]`.
3. **User modification**: Player types `vconfig <key> <value>` — alias at line 4377 validates the key exists in `aard.config`, sets it, and calls `table.save()`.
4. **Persistence**: Saved to `getMudletHomeDir().."/aardwolf/config-"..gmcp.char.base.name..".lua"` via Mudlet's `table.save()`/`table.load()`.
5. **Loading**: The `onName()` handler (line 9261, event: `gmcp.char.base`) loads the per-character config file. New keys from `aard.configDefault` are merged in automatically (lines 9267–9273).

**EXTEND**: To add new config keys, insert them into `aard.configDefault` at line 4991. No other changes needed — the `onName()` merge logic handles forward compatibility.

**Limitation**: `vconfig` stores only flat key-value pairs (strings and numbers). Nested tables like `snd_marks` (per-area start rooms) must be serialized to JSON strings or saved in a separate file alongside the config.

### 1.3 aard.state Machine

**EXISTS — see `aardwolf.xml:8714`**

Set by the `onStatus()` GMCP handler from `gmcp.char.status.state`:

| State Value | Meaning | Script Gate |
|---|---|---|
| 3 | Active (standing, normal) | Safe to send commands |
| 8 | Combat | **CRITICAL** — block navigation, spellup, non-combat actions |
| 9 | Sleeping | Block most actions |
| 11 | Resting | Block navigation |
| 12 | Sitting | Limited actions |

Other modules MUST check `aard.state` before sending commands. The established pattern (see `aard.snd:autoHunt()` at line 8221):

```lua
if aard.state == 8 then
    -- abort or defer
    return
end
```

### 1.4 Event Handler Wiring

**EXISTS** — the codebase uses two patterns:

**Pattern A (dominant)**: Script blocks with `<eventHandlerList>` in XML — GMCP events fire named Script blocks directly:
```xml
<Script name="onStatus">
    <script>function onStatus() ... end</script>
    <eventHandlerList>
        <string>gmcp.char.status</string>
    </eventHandlerList>
</Script>
```

**Pattern B (AardPsi)**: `registerNamedEventHandler()` — used in the psionist installer for programmatic registration:
```lua
registerNamedEventHandler("AardPsi", "Vitals", "gmcp.Char.Vitals", AardPsi.handleVitals)
```

**Recommendation for new modules**: Use Pattern A (XML eventHandlerList) for handlers that live inside `aardwolf.xml`. Use Pattern B only for separately installed Lua scripts (like the psionist installer). Pattern B is preferred by modern Mudlet (4.14+) as it prevents handler stacking on reload.

**Initialization chain**:
1. `sysLoadEvent` → ScriptGroup "aard" root script runs → namespace initialized
2. `sysConnectionEvent` → GMCP subscription sent
3. `gmcp.char.base` received → `onName()` fires → config loaded per character
4. `gmcp.char.vitals`, `gmcp.char.status`, `gmcp.room.info` → gauges, state, map updated

### 1.5 Error Handling

**EXISTS (partial)** — `aard.log:debug()`, `aard.log:info()`, `aard.log:error()` at lines 4824–4836.

Convention:
- Wrap risky operations in `pcall()` — already used in SnD GUI updates: `pcall(function() self:updateGUI() end)` (line 8392)
- Use `aard.log:error()` for recoverable errors
- GMCP data may arrive as `nil` during connection setup — always guard: `if not gmcp.char.maxstats then return end` (line 9064)

**EXTEND**: Add `aard.debug` flag to `aard.configDefault`:

```lua
["debug"] = "off",  -- "on"|"off" — gates verbose debug output
```

Conditional debug output pattern:

```lua
if aard.config and aard.config.debug == "on" then
    aard.log:debug("message")
end
```

### 1.6 Existing XML Structure Map

```
aardwolf.xml
├── TriggerPackage
│   └── TriggerGroup "aard"
│       ├── TriggerGroup "adt" (info channel data tracking)
│       ├── [inline triggers: potion count, quest, campaign links, etc.]
│       ├── TriggerGroup "Epics" (damage tracking)
│       ├── TriggerGroup "combat" (combat-related triggers)
│       ├── TriggerGroup "wheretarget" (where command response)
│       └── TriggerGroup "snd" (Search and Destroy triggers) ← EXISTS
├── TimerPackage (empty)
├── AliasPackage
│   └── AliasGroup "aard"
│       ├── gui, vconfig, guisave, rf, rfa, runto, rt, vidblain
│       └── AliasGroup "snd" (ht, ah, ak, qs, qw, go, nx, xcp, xq, xset, roomnote, xhelp) ← EXISTS
├── ScriptPackage
│   └── ScriptGroup "aard"
│       ├── [root script: namespace init, audioAlert, logging]
│       ├── Script "onQuest" (with SnD quest integration)
│       ├── Script "CSSMan", "TableKeyDelete", "config"
│       ├── ScriptGroup "adt" (info data tracking)
│       ├── ScriptGroup "aardMap" (mapper, areaInfo, areaIndex, roomFind, buildSpeedWalk, GUIframe)
│       ├── ScriptGroup "snd" → Script "snd_core" ← EXISTS (lines 8159–8612)
│       ├── ScriptGroup "gmcp" (onStatus, onGroup, onVitals, onRoom, onName, onChannel, onQuest2)
│       └── ScriptGroup "favMenu" (clanshop flyout)
└── KeyPackage
    └── KeyGroup "aard"
        ├── Numpad: / (hp pot), * (mana pot), - (moves pot), + (wield/dual)
        ├── Numpad directions: 8/2/4/6/7/9/0/. with door handling
        ├── F4 (area room count), Shift+F4 (room list with vnums)
        ├── F7 (sqlite3 demo)
        └── F8 (portal mapping helper)
```

---

## MODULE 2 — GMCP Data Layer

> [AGENT NOTE] Aardwolf's GMCP is comprehensive and should ALWAYS be preferred over text triggers. The existing codebase subscribes via `Core.Supports.Set ["Char 1", "Comm 1", "Room 1", "Group 1"]`. The GMCP data arrives pre-parsed into `gmcp.*` tables. Note: the existing code does NOT maintain separate `aard.char`, `aard.vitals`, etc. tables — it stores vitals directly on `aard` (e.g., `aard.hp`, `aard.mp`). New modules should read from `gmcp.*` directly or from `aard.*` where already cached.
> [DEPENDS ON] Module 1 (namespace, event handlers)

### 2.1 GMCP Module Mapping

| GMCP Module | Mudlet Event | Fields Consumed | Stored In | Handler |
|---|---|---|---|---|
| `char.base` | `gmcp.char.base` | name, class, subclass, race, tier, remorts, level, pups, perlevel | `aard.name`, `aard.tnlmax` (partial) | `onName()` at line 9261 |
| `char.vitals` | `gmcp.char.vitals` | hp, mana, moves | `aard.hp`, `aard.mp`, `aard.mv` | `onVitals()` at line 9059 |
| `char.maxstats` | `gmcp.char.maxstats` | maxhp, maxmana, maxmoves | `aard.maxhp`, `aard.maxmp`, `aard.maxmv` | `onVitals()` (shared handler) |
| `char.stats` | `gmcp.char.stats` | str, int, wis, dex, con, luck, hr, dr | **NOT CACHED** — read directly from `gmcp.char.stats` | No dedicated handler |
| `char.status` | `gmcp.char.status` | state, enemy, enemypct, tnl, align, level | `aard.state`, `aard.ename`, `aard.epct`, `aard.tnl` | `onStatus()` at line 8713 |
| `char.worth` | `gmcp.char.worth` | gold, bank, qp, tp, trains, pracs | **NOT CACHED** — read from `gmcp.char.worth` | No dedicated handler |
| `room.info` | `gmcp.room.info` | num, name, zone, terrain, exits | `aard.map.current_room`, `aard.map.current_zone` | `onRoom()` at line 9107 |
| `group` | `gmcp.group` | members array (name, hp, mana, moves, level) | `aard.group` (per-member damage/heal tracking) | `onGroup()` at line 8765 |
| `comm.channel` | `gmcp.comm.channel` | chan, msg, player | Routed to MiniConsoles by channel name | `onChannel()` at line 8670 |
| `comm.quest` | `gmcp.comm.quest` | wait, status, action, timer, rewards | `aard.qtime`, `aard.timerQuest`, `aard.snd.quest` | `onQuest()` at line 4864 |

**EXTEND**: The following GMCP modules are subscribed but lack dedicated storage or handlers:

- `char.stats` → **NEW** handler needed to populate `aard.stats` for the stat panel (Module 3) and class combat helpers (Module 6)
- `char.worth` → **NEW** handler needed for inventory management (Module 8) gold tracking
- `char.base.class` and `char.base.subclass` → **NEW** handler needed for class dispatch (Module 6)

Implementation for new handlers:

```lua
-- Add to ScriptGroup "gmcp" in aardwolf.xml
function onStats()
    if not gmcp.char.stats then return end
    aard.stats = aard.stats or {}
    aard.stats.str = tonumber(gmcp.char.stats.str) or 0
    aard.stats.int = tonumber(gmcp.char.stats.int) or 0
    aard.stats.wis = tonumber(gmcp.char.stats.wis) or 0
    aard.stats.dex = tonumber(gmcp.char.stats.dex) or 0
    aard.stats.con = tonumber(gmcp.char.stats.con) or 0
    aard.stats.luck = tonumber(gmcp.char.stats.luck) or 0
    aard.stats.hr = tonumber(gmcp.char.stats.hr) or 0
    aard.stats.dr = tonumber(gmcp.char.stats.dr) or 0
end
-- eventHandlerList: gmcp.char.stats

function onCharBase()
    if not gmcp.char.base then return end
    aard.char = aard.char or {}
    aard.char.name = gmcp.char.base.name
    aard.char.class = tonumber(gmcp.char.base.class) or 0  -- 0-6
    aard.char.subclass = gmcp.char.base.subclass or ""
    aard.char.tier = tonumber(gmcp.char.base.tier) or 0
    aard.char.remorts = tonumber(gmcp.char.base.remorts) or 0
    aard.char.level = tonumber(gmcp.char.base.level) or 1
    aard.char.pups = tonumber(gmcp.char.base.pups) or 0
    -- Trigger class module load
    if aard.combat and aard.combat.load then
        pcall(aard.combat.load)
    end
end
-- eventHandlerList: gmcp.char.base
```

### 2.2 Channel 102 Telnet Option Handler

**RESEARCH RESOLVED** — Channel 102 is Aardwolf's legacy telnet sub-protocol (option byte 102, sub-option 7 for spellup). It was **deprecated in 2010** in favor of GMCP per the [Aardwolf Blog](https://www.aardwolf.com/blog/2010/07/12/mud-standards-telnet-options-mess/). Mudlet's `sysTelnetEvent` does NOT reliably generate events for unregistered options like 102.

**Recommended approach**: Use **text-based spellup tags** instead. Enable via `tags spellups on` (sent on connection). Tags appear in the regular text stream:

| Tag | Pattern | Description |
|---|---|---|
| `{affon}` | `^\{affon\}(\d+),(\d+)$` | Buff applied: spell_number, duration_ticks |
| `{affoff}` | `^\{affoff\}(\d+)$` | Buff expired: spell_number |
| `{sfail}` | `^\{sfail\}(\d+),(\d+),(\d+),([\-0-9]+)$` | Cast failed: sn, attempt, max, error |
| `{recoff}` | `^\{recoff\}(\d+)$` | Recovery cooldown ended: spell_number |

Example output: `{affon}72,300` — spell #72 (shield) applied, lasts 300 ticks.

Source: [Shindo Spellup Plugin](https://github.com/Shindo-Aardwolf/Spellup-Plugin), [telnet_options.lua](http://www.gammon.com.au/mushclient/plugins/Aardwolf/telnet_options.lua)

**Implementation**:

```lua
-- On connection, enable spellup tags:
registerAnonymousEventHandler("sysConnectionEvent", function()
    tempTimer(2, function() send("tags spellups on") end)
end)

-- Triggers in TriggerGroup "spellup":
-- Pattern: ^\{affon\}(\d+),(\d+)$
-- Action: aard.spellup:onAffectOn(tonumber(matches[2]), tonumber(matches[3]))

-- Pattern: ^\{affoff\}(\d+)$
-- Action: aard.spellup:onAffectOff(tonumber(matches[2]))

-- Pattern: ^\{recoff\}(\d+)$
-- Action: aard.spellup:onRecoveryEnd(tonumber(matches[2]))
```

**Spell number mapping**: Each Aardwolf spell has a numeric SN (e.g., Shield=72, Sanctuary=201). The spellup manager must maintain an `sn_to_name` lookup table. This can be populated from `slist` output or hardcoded for common buffs.

---

## MODULE 3 — HUD and Gauges

> [AGENT NOTE] The existing package already has HP, Mana, Moves, TNL, Enemy, and Alignment gauges. The GUIframe system handles layout with tabbed containers on 4 sides. New gauges should be ADDED to the existing layout, not replace it. The SnD Campaign panel already exists in `bottomleft` via `GUIframe.addWindow()`.
> [DEPENDS ON] Module 1 (namespace), Module 2 (GMCP handlers)

### 3.1 Existing Gauges

**EXISTS** — see `onVitals()` at line 9059 and `onStatus()` at line 8713:

| Gauge | Variable | Geyser Widget | Update Event | Location |
|---|---|---|---|---|
| Health | `Health` | `Geyser.Gauge` | `gmcp.char.vitals` | Footer |
| Mana | `Mana` | `Geyser.Gauge` | `gmcp.char.vitals` | Footer |
| Moves | `Moves` | `Geyser.Gauge` | `gmcp.char.vitals` | Footer |
| TNL | `TNL` (implied) | `Geyser.Gauge` | `gmcp.char.status` | Footer |
| Enemy | `Enemy` | `Geyser.Gauge` | `gmcp.char.status` | Footer |
| Alignment | `Align` | `Geyser.Gauge` | `gmcp.char.status` | Footer |

Color definitions exist at lines 5024–5046 (`aard.hpc1`, `aard.mnc1`, etc.).

### 3.2 New Gauges — EXTEND

#### 3.2.1 Stat Panel

**NEW** — Static display of character stats.

```lua
-- Create in guiLoad() or lazy-init on first gmcp.char.stats event
aard.gui.statPanel = Geyser.Label:new({
    name = "statPanel",
    message = "",
    fontSize = 9,
})
-- Add to GUIframe: GUIframe.addWindow(aard.gui.statPanel, "Stats", "topright")

-- Update on gmcp.char.stats:
function aard.updateStatPanel()
    if not aard.gui.statPanel or not gmcp.char.stats then return end
    local s = gmcp.char.stats
    aard.gui.statPanel:echo(string.format(
        "STR:%s INT:%s WIS:%s DEX:%s CON:%s LCK:%s | HR:%s DR:%s",
        s.str, s.int, s.wis, s.dex, s.con, s.luck, s.hr, s.dr
    ))
end
```

#### 3.2.2 Tick Timer

**NEW** — Countdown to next MUD tick, synced by the `^--> TICK <--$` trigger.

```lua
aard.gui.tickTimer = aard.gui.tickTimer or {}
aard.gui.tickTimer.lastTick = 0
aard.gui.tickTimer.interval = 45  -- Aardwolf tick interval in seconds (approx)

-- Trigger: ^--> TICK <--$
-- Action: aard.gui.tickTimer.lastTick = os.time()

-- Display: Update every second via tempTimer chain
-- Show: "Tick: ~Xs" countdown in a small Label widget
```

> [RESEARCH NEEDED] Confirm the exact Aardwolf tick interval. Most sources say ~45 seconds but it may vary. The existing codebase has no tick timer implementation.

#### 3.2.3 Quest/Campaign Status Line

**EXISTS (partial)** — The SnD Campaign GUI panel already shows campaign and quest status in a MiniConsole (`aardwolf.xml:8548–8610`). This is adequate for Phase 1.

**EXTEND** for a more compact one-line status in the footer area:

```lua
-- One-line format: "CP: 3/5 goblin guard | Quest: ACTIVE - 12min"
-- Update on: campaign state change, quest state change, timer tick
-- Position: Below existing footer gauges or as a Label in the bottom bar
```

#### 3.2.4 Group Panel

**EXISTS** — Full group panel with HP/Mana/Moves bars per member, damage meters. See `onGroup()` at line 8765. Supports 3 display modes controlled by `aard.config.group` (0=normal, 1=compact, 2=compact minimal).

**No changes needed** for this module.

### 3.3 Color Threshold System

For the HP gauge, implement color transitions:

| HP % | Color | CSS Gradient |
|---|---|---|
| > 75% | Green | `aard.hpc1`/`aard.hpc2` (existing) |
| 50–75% | Yellow | `#b0b000` / `#555500` |
| 25–50% | Orange | `#cc6600` / `#663300` |
| < 25% | Red | `#cc0000` / `#660000` |

**EXTEND** `onVitals()` to apply color changes via the CSSMan pattern already used for alignment:

```lua
local hp_pct = getPercent(aard.hp, aard.maxhp)
if hp_pct < 25 then
    HealthFrontCSS:set("background-color", "QLinearGradient(x1:0,y1:0,x2:0,y2:1,stop:0 #cc0000,stop:1 #660000)")
elseif hp_pct < 50 then
    -- orange
elseif hp_pct < 75 then
    -- yellow
else
    -- green (default)
end
Health.front:setStyleSheet(HealthFrontCSS:getCSS())
```

### 3.4 guisave Integration

All new Geyser widgets that are added via `GUIframe.addWindow()` automatically participate in the `guisave` layout persistence. Standalone widgets positioned outside GUIframe must save their coordinates separately in the per-character config.

---

## MODULE 4 — Search and Destroy (SnD) Extensions

> [AGENT NOTE] SnD core is ALREADY IMPLEMENTED in the XML. The snd_core script (lines 8159–8612) contains: hunt trick, auto-hunt, kill, scan, where, result navigation, campaign management, room notes, help system, and GUI panel with quest integration. The SnD alias group and trigger group also exist. This module specifies ONLY what the overlap matrix marks as partial or missing.
> [DEPENDS ON] `SND.md`, `docs/snd-overlap-matrix.md`, existing `aard.snd` code

### 4.1 Features Marked Missing (❌) in Overlap Matrix

#### 4.1.1 GQuest Mob Tracking (overlap item 7.7 — ❌)

**NEW** — The `snd_cp_kill` trigger handles campaign kills, but there is no parallel for Global Quest mobs.

```lua
-- New trigger: snd_gq_kill
-- Pattern: ^Congratulations, that was one of the GLOBAL QUEST mobs!$
-- Action:
function aard.snd:handleGQuestKill()
    cecho("\n<green>[SnD]<reset> Global Quest mob killed!\n")
    if aard.audioAlert then aard.audioAlert("gquest") end
    -- GQuest tracking is simpler than campaigns — no mob list to manage.
    -- Just notify and clear lastMob state.
end
```

#### 4.1.2 Room Notes on Entry Display (overlap item 6.7 — ❌ partial)

**EXISTS (partial)** — `aard.snd:roomNote()` at line 8436 sets/views notes. But notes are NOT displayed automatically on room entry.

**EXTEND** — Add to `onRoom()` handler (line 9107):

```lua
-- Inside onRoom(), after room tracking logic:
if aard.map.current_room then
    local note = getRoomUserData(aard.map.current_room, "snd_note")
    if note and note ~= "" then
        cecho(string.format("\n<yellow>[Note]<reset> %s\n", note))
    end
end
```

### 4.2 Features Marked Partial (🟡) in Overlap Matrix

#### 4.2.1 xrt — Portal-Aware Runto (overlap item 1.5 — 🟡 70%)

**EXISTS (partial)** — `runto`/`rt` aliases exist and handle Vidblain. The `xrt` command from original SnD consults an area portal table for shortcuts.

**EXTEND** — Add portal table and `xrt` alias:

```lua
-- vconfig key: snd_marks (already exists in configDefault)
-- Portal table: aard.snd.portals — maps area shortnames to portal commands
-- These are user-configurable via xset:

aard.snd.portals = aard.snd.portals or {}
-- Example: aard.snd.portals["academy"] = "recall; enter academy"

-- xrt alias:
-- Pattern: ^xrt(?: (.+))?$
-- Action:
function aard.snd:portalRunto(area)
    if not area then
        cecho("\n<yellow>[SnD]<reset> Usage: xrt <area>\n")
        return
    end
    -- Check snd_marks for a start room
    local mark = aard.config and aard.config.snd_marks and aard.config.snd_marks[area]
    if mark then
        gotoRoom(mark)
        return
    end
    -- Check portal table
    if self.portals[area] then
        send(self.portals[area])
        return
    end
    -- Fallback to normal runto
    send("runto " .. area)
end
```

**Vidblain special-case**: Known broken for mapper-based speedwalks (documented in TODO). The `vidblain()` function and `aard.coordrun()` handle recall-based runto. Mapper functions like `gotoRoom()` fail because Vidblain entry requires special navigation. This is a **mapper infrastructure issue**, not an SnD issue.

> [RESEARCH NEEDED] The Vidblain speedwalk fix requires modifying `buildSpeedWalk()` to detect Vidblain area boundaries and insert the portal/coordinate navigation sequence. This is a mapper-level change that affects all navigation, not just SnD.

#### 4.2.2 snd_huntmode = "auto" (overlap item 5.7 — 🟡)

**EXISTS (partial)** — The vconfig key `snd_huntmode` exists with default "single". The continuous-hunt loop is NOT implemented.

**EXTEND** — Implement the auto-hunt loop:

```lua
function aard.snd:autoHuntLoop()
    if aard.config.snd_huntmode ~= "auto" then return end
    if aard.state == 8 then
        cecho("\n<red>[SnD]<reset> Combat detected — auto-hunt stopped.\n")
        self.autoHuntActive = false
        return
    end
    if self.huntStatus == "found" then
        cecho("\n<green>[SnD]<reset> Mob found! Auto-hunt complete.\n")
        self.autoHuntActive = false
        if aard.audioAlert then aard.audioAlert("hunt") end
        return
    end
    if self.huntStatus == "lost" then
        cecho("\n<red>[SnD]<reset> Mob lost — auto-hunt stopped.\n")
        self.autoHuntActive = false
        return
    end
    if self.huntDir then
        send(self.huntDir)
        self.huntDir = nil
        local cmd = string.format("hunt %d.%s", self.huntCount, self.lastMob)
        tempTimer(0.5, function()
            send(cmd)
            -- Continue loop after next hunt response
            tempTimer(1.0, function() aard.snd:autoHuntLoop() end)
        end)
    end
end

-- Player abort: any manual command or entering combat stops the loop
-- Add to onStatus combat check (line 8750):
-- aard.snd.autoHuntActive = false
```

**Mandatory abort mechanisms**:
1. `aard.state == 8` (combat entry) → immediate stop
2. `huntStatus == "lost"` or `"found"` → natural termination
3. Player types any alias → set `aard.snd.autoHuntActive = false`
4. Maximum 50 steps as a safety ceiling

#### 4.2.3 Where Response Enhancement (overlap item 2.7 — 🟡 30%)

**EXISTS (partial)** — `wheretarget` trigger group exists at ~line 3211. Captures where output but processing is minimal.

**EXTEND** — Enhance to populate `aard.snd.results` from where response:

```lua
-- Inside wheretarget trigger handler, when aard.snd.lastMob is set:
-- Parse lines matching "mob_name  Room Name  (Area Name)"
-- Aardwolf's where format: "<mob_keyword> is in <room> (<area>)."
local roomName, areaName = line:match("is in (.+) %((.+)%)%.")
if roomName and areaName then
    local rooms = aard.searchRoomExact(roomName)
    if rooms then
        for vnum, _ in pairs(rooms) do
            table.insert(aard.snd.results, {
                vnum = vnum,
                roomName = roomName,
                areaName = areaName,
                areaId = getRoomArea(vnum)
            })
            break
        end
    end
end
```

---

## MODULE 5 — Spellup Manager

> [AGENT NOTE] This module is ENTIRELY NEW — no code exists in the repository. The AardPsi module in `psionist/` has a partial buff tracking system for Psionicist-specific buffs that can serve as a design reference. The spellup manager must be class-agnostic and handle buffs for all 7 classes.
> [RESEARCH NEEDED] Channel 102 spellup tag format must be confirmed before implementing buff tracking. If unavailable, use text-trigger fallback.
> [DEPENDS ON] Module 1 (namespace, vconfig), Module 2 (GMCP, Channel 102)

### 5.1 Architecture

```lua
aard.spellup = aard.spellup or {}
aard.spellup.list = {}       -- Ordered array of {spell, selfOnly, minMana}
aard.spellup.active = {}     -- Set of currently active buff names (string keys, boolean values)
aard.spellup.running = false -- Whether the spellup iteration is in progress
aard.spellup.paused = false  -- Paused due to combat
```

### 5.2 Spellup List Management

```lua
-- Alias: su add <spell> [minMana]
-- Pattern: ^su add (.+?)(?:\s+(\d+))?$
function aard.spellup:add(spell, minMana)
    spell = spell:lower():match("^%s*(.-)%s*$")
    minMana = tonumber(minMana) or 100
    -- Check for duplicates
    for _, entry in ipairs(self.list) do
        if entry.spell == spell then
            cecho(string.format("\n<yellow>[SU]<reset> %s already in spellup list.\n", spell))
            return
        end
    end
    table.insert(self.list, {spell = spell, selfOnly = true, minMana = minMana})
    self:save()
    cecho(string.format("\n<green>[SU]<reset> Added: %s (min mana: %d)\n", spell, minMana))
end

-- Alias: su remove <spell>
-- Pattern: ^su remove (.+)$
function aard.spellup:remove(spell)
    spell = spell:lower():match("^%s*(.-)%s*$")
    for i, entry in ipairs(self.list) do
        if entry.spell == spell then
            table.remove(self.list, i)
            self:save()
            cecho(string.format("\n<green>[SU]<reset> Removed: %s\n", spell))
            return
        end
    end
    cecho(string.format("\n<yellow>[SU]<reset> %s not found in spellup list.\n", spell))
end

-- Alias: su list
-- Pattern: ^su list$
function aard.spellup:show()
    if #self.list == 0 then
        cecho("\n<yellow>[SU]<reset> Spellup list is empty. Use: su add <spell>\n")
        return
    end
    cecho("\n<cyan>[SU] Spellup List:<reset>\n")
    for i, entry in ipairs(self.list) do
        local status = self.active[entry.spell] and "<green>ON" or "<red>OFF"
        cecho(string.format("  [%d] %s%s<reset> (min mana: %d)\n",
            i, status, entry.spell, entry.minMana))
    end
end

-- Alias: su clear
-- Pattern: ^su clear$

-- Alias: su now
-- Pattern: ^su now$  — force re-cast all regardless of active status
```

### 5.3 Buff Tracking (Primary: Spellup Tags + Fallback: Text Triggers)

**Primary method** — Use `{affon}`/`{affoff}` spellup tags (see Module 2.2):

```lua
function aard.spellup:onAffectOn(sn, duration)
    local name = self.snToName[sn]
    if name then
        self.active[name] = true
        self.activeByNumber[sn] = {expires = os.clock() + (duration * 2), name = name}
    end
end

function aard.spellup:onAffectOff(sn)
    local name = self.snToName[sn]
    if name then
        self.active[name] = false
        self.activeByNumber[sn] = nil
    end
end

function aard.spellup:onRecoveryEnd(sn)
    -- Recovery ended — this spell can now be recast
    local name = self.snToName[sn]
    if name then
        cecho(string.format("\n<cyan>[SU]<reset> %s recovery ended — ready to recast.\n", name))
    end
end
```

**Fallback** — text triggers for buff wear-off (catches cases where tags miss):

```lua
-- Trigger: ^You feel less (.+)\.$
-- Action: aard.spellup.active[buffName:lower()] = false

-- Trigger: ^The (.+) spell has worn off\.$
-- Action: aard.spellup.active[spellName:lower()] = false
```

**SN-to-name mapping** (common spellup buffs — verified from AardWiki):

```lua
aard.spellup.snToName = {
    -- Common cross-class buffs (SNs from AardWiki spell pages)
    [201] = "sanctuary",      -- UNVERIFIED SN
    [72]  = "shield",         -- UNVERIFIED SN
    -- Psionicist buffs (from AardPsi installer)
    [105] = "combat mind",    -- Verified: Sn 105 from AardWiki
    [518] = "gaias revenge",  -- Verified: Sn 518 from AardWiki
    [432] = "rally",          -- Verified: Sn 432 from AardWiki
    [433] = "pure faith",     -- Verified: Sn 433 from AardWiki
    [414] = "party sanctuary",-- Verified: Sn 414 from AardWiki
    [160] = "divine faith",   -- Verified: Sn 160 from AardWiki
    -- Additional SNs must be populated from in-game `slist` output
}
```

> [RESEARCH NEEDED] Complete SN-to-name mapping for all common spellup buffs. Can be built programmatically by parsing `slist` output in-game.

### 5.4 Spellup Iteration Engine

Uses `tempTimer` chaining — NOT a loop:

```lua
function aard.spellup:run(force)
    if self.running then return end
    if aard.state == 8 then
        cecho("\n<red>[SU]<reset> In combat — spellup deferred.\n")
        self.paused = true
        return
    end
    self.running = true
    self:iterate(1, force)
end

function aard.spellup:iterate(index, force)
    if index > #self.list then
        self.running = false
        cecho("\n<green>[SU]<reset> Spellup complete.\n")
        return
    end
    -- Combat check
    if aard.state == 8 then
        self.running = false
        self.paused = true
        cecho("\n<red>[SU]<reset> Combat detected — spellup paused.\n")
        return
    end
    local entry = self.list[index]
    if not force and self.active[entry.spell] then
        -- Already active, skip
        self:iterate(index + 1, force)
        return
    end
    -- Mana check
    if aard.mp < entry.minMana then
        cecho(string.format("\n<yellow>[SU]<reset> Insufficient mana for %s (need %d, have %d). Stopping.\n",
            entry.spell, entry.minMana, aard.mp))
        self.running = false
        return
    end
    -- Cast
    send("cast " .. entry.spell)
    self.active[entry.spell] = true  -- Optimistic tracking
    -- Chain to next with configurable delay
    local delay = 0.4  -- seconds between casts
    tempTimer(delay, function()
        aard.spellup:iterate(index + 1, force)
    end)
end
```

### 5.5 Combat State Integration

Add to `onStatus()` handler (after line 8756):

```lua
-- Resume spellup after combat ends
if aard.state == 3 and aard.spellup and aard.spellup.paused then
    aard.spellup.paused = false
    tempTimer(1.0, function() aard.spellup:run(false) end)
end
```

### 5.6 Persistence

```lua
function aard.spellup:save()
    if not aard.name or aard.name == "" then return end
    local path = getMudletHomeDir() .. "/aardwolf/spellup-" .. aard.name .. ".lua"
    table.save(path, self.list)
end

function aard.spellup:load()
    if not aard.name or aard.name == "" then return end
    local path = getMudletHomeDir() .. "/aardwolf/spellup-" .. aard.name .. ".lua"
    if io.exists(path) then
        table.load(path, self.list)
    elseif aard.char and aard.char.class then
        self:loadDefaults(aard.char.class)
    end
end
```

### 5.7 Class-Specific Defaults

```lua
-- UNVERIFIED — spell names need in-game verification
aard.spellup.classDefaults = {
    [0] = {"armor", "shield", "fly", "sanctuary", "haste", "frenzy"},              -- Mage
    [1] = {"armor", "shield", "fly", "sanctuary", "haste", "frenzy", "bless"},     -- Cleric
    [2] = {"armor", "shield", "fly", "sanctuary", "haste"},                         -- Thief
    [3] = {"armor", "shield", "fly", "sanctuary", "haste", "frenzy"},              -- Warrior
    [4] = {"armor", "shield", "fly", "sanctuary", "haste", "frenzy", "barkskin"}, -- Ranger
    [5] = {"armor", "shield", "fly", "sanctuary", "haste", "frenzy", "bless"},     -- Paladin
    [6] = {"flesh armor", "inertial barrier", "energy shield", "thought shield",
           "intellect fortress", "displacement", "combat mind", "accelerate",
           "heighten senses"},                                                      -- Psionicist
}
```

### 5.8 vconfig Keys

**EXTEND** `aard.configDefault`:

```lua
["su_delay"] = "0.4",      -- Seconds between spellup casts
["su_enabled"] = "on",     -- Master spellup toggle
```

---

## MODULE 6 — Class-Specific Combat Helpers

> [AGENT NOTE] The `psionist/` directory contains a standalone AardPsi module (588 lines) that demonstrates a mature pattern for class-specific scripting. It uses its own `AardPsi` namespace and `permAlias`/`permTrigger` installation — this must be migrated into the `aard.combat.psionicist` namespace for integration with the main package. For other classes, create new files/scripts following the dispatch pattern below.
> [RESEARCH NEEDED — per class] Before specifying command strings and cooldowns, the implementing agent must verify current in-game commands, cooldown durations, and mana costs by consulting AardWiki help files and in-game `help <skillname>` output. Mark any unverified values with `-- UNVERIFIED`.
> [DEPENDS ON] Module 1 (namespace), Module 2 (GMCP char.base for class dispatch)

### 6.1 Dispatch Architecture

```lua
aard.combat = aard.combat or {}

function aard.combat.load()
    local classMap = {
        [0] = "mage", [1] = "cleric", [2] = "thief",
        [3] = "warrior", [4] = "ranger", [5] = "paladin", [6] = "psionicist"
    }
    if not aard.char or not aard.char.class then return end
    local mod = classMap[aard.char.class]
    if mod and not aard.combat[mod] then
        -- Load the class module
        -- In monolithic XML: the script block is always loaded; just gate activation
        aard.combat.current = mod
        cecho(string.format("\n<cyan>[Combat]<reset> Class helper: %s\n", mod))
    end
end
```

Call `aard.combat.load()` from the new `onCharBase()` handler (Module 2).

### 6.2 Psionicist (Class 6) — EXISTS, NEEDS MIGRATION

**EXISTS** — see `psionist/AardPsi_Mudlet_Installer.lua` (588 lines)

**What is complete**:
- Full buff management: 13 buffs tracked (flesh armor, inertial barrier, energy shield, thought shield, intellect fortress, displacement, combat mind, accelerate, heighten senses, globe of invulnerability, holy mirror, ectoplasmic form, lightspeed)
- Buff wear-off triggers with regex patterns
- Cost tracking per spell
- 3 operating modes: conserve, standard, aggressive (threshold tables for mana meditation/cannibalize/channel)
- Combat rotations: `lock` (mind freeze → psychosis → panic → spasm), `psi` (neural overload → megablast → psionic blast → ultrablast), `burst` (neural overload → megablast → ultrablast → detonate), `fin` (disintegrate → desolation), `aoe` (death field → detonate → desolation)
- Healing: psychic healing, cell adjustment, biofeedback
- Mana recovery: meditate, cannibalize, channel energy
- Panic escape: ectoplasmic form → panic → recall
- GMCP handlers for vitals/maxstats/status
- 2.5s tick timer for auto-management (combat safety → mana → core buffs → big buffs)
- Target management (`pt <target>`)

**What is missing/skeletal**:
- No subclass variants (Mentalist/Navigator/Necromancer)
- No `aard.combat.psionicist` namespace integration — uses standalone `AardPsi`
- No vconfig integration — uses its own state table
- No SnD integration (doesn't set `aard.snd.lastMob`)
- Navigator beacon management not implemented
- No leveling helpers

**MIGRATION SPEC**:
- Move all `AardPsi.*` functions to `aard.combat.psionicist.*`
- Replace `permAlias`/`permTrigger` with XML alias/trigger blocks
- Integrate GMCP handlers with existing `onVitals`/`onStatus` instead of duplicate registration
- Add vconfig keys: `psi_mode`, `psi_autobuff`, `psi_automana`, `psi_bigbuffs`
- Wire target to `aard.snd.lastMob` when in combat context

### 6.3 Warrior (Class 3)

**NEW** — No existing code. Verified ability data from AardWiki.

```lua
aard.combat.warrior = aard.combat.warrior or {}
```

**Key Abilities** (verified levels from AardWiki spell list):

| Ability | Level | Type | Command | Sn | Notes |
|---|---|---|---|---|---|
| Shield Block | 13 | Skill | (passive) | — | Extra parry with shield equipped |
| Fifth Attack | 101 | Skill | (passive) | — | 5th autoattack per round |
| Sixth Attack | 131 | Skill | (passive) | — | 6th autoattack per round |
| Hammer | 178 | Skill | `hammer <target>` | 449 | Stun + damage |
| Death Blow | 180 | Skill | `death <target>` | 290 | Instakill chance |

**Rotation aliases**:
- `cr`: `hammer <target>` → tempTimer(0.3) → `bash <target>` — Guard: `aard.state == 8`
- `fin`: `death <target>` — Use when target is low HP

**Combat triggers**:
- `^Your death blow CLEAVES .+ in two!$` → echo "[Warrior] DEATH BLOW!"
- `^You block .+'s attack with your shield$` → echo "[Warrior] Shield Block!" (vconfig toggle)

**Subclass variants**: Barbarian, Soldier, Blacksmith — specific ability differences UNVERIFIED

### 6.4 Mage (Class 0)

**NEW** — No existing code. Verified ability data from AardWiki.

```lua
aard.combat.mage = aard.combat.mage or {}
```

**Key Abilities** (verified levels from AardWiki):

| Ability | Level | Type | Command | Sn | Notes |
|---|---|---|---|---|---|
| Dispel Magic | 30 | Spell | `cast 'dispel magic' <target>` | 38 | Strip buffs |
| Fireball | 38 | Spell | `cast 'fireball' <target>` | 45 | Fire damage |
| Lightning Bolt | 52 | Spell | `cast 'lightning bolt' <target>` | 60 | Lightning damage |
| Acid Blast | 62 | Spell | `cast 'acid blast' <target>` | 3 | Acid damage |

**Rotation aliases**:
- `cr`: `cast 'fireball' <target>` → tempTimer(0.3) → `cast 'acid blast' <target>` — Guard: `aard.state == 8`
- `nuke`: `cast 'dispel magic' <target>` → `cast 'lightning bolt' <target>` → `cast 'acid blast' <target>`

**Subclass variants**: Elementalist, Enchanter, Sorcerer — specific ability differences UNVERIFIED

### 6.5 Cleric (Class 1)

**NEW** — No existing code. Verified ability data from AardWiki.

```lua
aard.combat.cleric = aard.combat.cleric or {}
```

**Key Abilities** (verified levels from AardWiki):

| Ability | Level | Type | Command | Sn | Notes |
|---|---|---|---|---|---|
| Sanctuary | 45 | Spell | `cast 'sanctuary'` | — | 25-47% damage reduction (WIS-scaled) |
| Rally | 77 | Spell | `cast 'rally'` | 432 | Group stat buff (Spellup) |
| Pure Faith | 90 | Spell | `cast 'pure faith'` | 433 | Stat buff (Spellup) |
| Party Sanctuary | 121 | Spell | `cast 'party sanctuary'` | 414 | Group sanctuary |
| Healing Touch | 136 | Spell | `cast 'healing touch' <target>` | — | Powerful single-target heal |
| Holy Word | 160 | Spell | `cast 'holy word' <target>` | 165 | Combat damage |
| Finger of Death | 182 | Spell | `cast 'finger of death' <target>` | — | Combat |
| Voice of God | 189 | Spell | `cast 'voice of god' <target>` | — | Highest Cleric combat spell |

**Rotation aliases**:
- `cr`: `cast 'holy word' <target>` → tempTimer(0.3) → `cast 'finger of death' <target>`
- `gheal`: `cast 'healing touch' <target>` → `cast 'group heal'`
- `spellup`: `cast 'sanctuary'` → `cast 'rally'` → `cast 'pure faith'` → `cast 'party sanctuary'`

**Leveling helper**: Trigger on group member HP < 50% → echo "[Cleric] Party member low! Type 'gheal'"

### 6.6 Thief (Class 2)

**NEW** — No existing code. Verified ability data from AardWiki.

```lua
aard.combat.thief = aard.combat.thief or {}
```

**Key Abilities** (verified levels from AardWiki):

| Ability | Level | Type | Command | Sn | Notes |
|---|---|---|---|---|---|
| Envenom | 36 | Skill | `envenom` | 216 | Apply poison to weapon |
| Enhanced Backstab | 70 | Skill | `backstab <target>` | 287 | Assassin subclass gets 5 hits |
| Spiral | 181 | Skill | `spiral <target>` | 318 | No-fail, max 7 hits (DEX+LUCK) |

**Spiral hit table** (verified from AardWiki):
- DEX 0-49 → 1 hit, DEX 50-149 → 2, DEX 150-299 → 3, DEX 300+ → 5
- LUCK 0-149 → 0 bonus, LUCK 150-299 → +1, LUCK 300+ → +2
- **Maximum**: 7 hits at DEX≥300 + LUCK≥300. Damage ≈ 4.5× initial hit.

**Rotation aliases**:
- `cr`: `backstab <target>` → tempTimer(0.3) → `circle <target>` — Guard: `aard.state == 8`
- `burst`: `backstab <target>` → tempTimer(0.3) → `spiral <target>`

**Subclass variants**:
- **Assassin**: Enhanced backstab hits 5 times (vs standard count) — verified from AardWiki
- **Ninja**, **Bandit**, **Venomist**: Specific ability differences UNVERIFIED

### 6.7 Ranger (Class 4)

**NEW** — No existing code. Verified ability data from AardWiki.

```lua
aard.combat.ranger = aard.combat.ranger or {}
```

**Key Abilities** (verified levels from AardWiki):

| Ability | Level | Type | Command | Sn | Notes |
|---|---|---|---|---|---|
| Gaia's Revenge | 10 | Spell | `cast 'gaias revenge'` | 518 | Spellup: extra autoattack/round (cannot be dodged), scales with moons |
| Skin | 35 | Skill | `skin` | 227 | Create equipment from corpses (unique Ranger ability) |
| Fire Storm | 44 | Spell | `cast 'fire storm' <target>` | 148 | Area fire damage |
| Ice Storm | 59 | Spell | `cast 'ice storm' <target>` | 150 | Area cold damage |
| Call Lightning | 99 | Spell | `cast 'call lightning' <target>` | 8 | Major nature damage |

**Rotation aliases**:
- `cr`: `cast 'call lightning' <target>` → tempTimer(0.3) → `cast 'fire storm' <target>` — Guard: `aard.state == 8`
- `aoe`: `cast 'fire storm'` → tempTimer(0.3) → `cast 'ice storm'`

**Leveling helpers**:
- Skin macro: After `^(.+) is DEAD!!$` trigger, echo "[Ranger] Skin corpse?" with clickable link
- Auto-spellup: `cast 'gaias revenge'` on buff wear-off (integrates with Module 5)

### 6.8 Paladin (Class 5)

**NEW** — No existing code. Verified ability data from AardWiki.

```lua
aard.combat.paladin = aard.combat.paladin or {}
```

**Key Abilities** (verified levels from AardWiki):

| Ability | Level | Type | Command | Sn | Notes |
|---|---|---|---|---|---|
| Holy Fury | 9 | Spell | `cast 'holy fury' <target>` | 393 | Early combat spell |
| Divine Faith | 34 | Spell | `cast 'divine faith'` | 160 | Stat buff (Spellup) |
| Sanctuary | 55 | Spell | `cast 'sanctuary'` | — | Shared with Cleric (Cleric gets at 45) |
| Terminate | 68 | Spell | `cast 'terminate' <target>` | 460 | Instakill at low HP (≤15% — UNVERIFIED threshold) |
| Holy Word | 151 | Spell | `cast 'holy word' <target>` | 165 | Shared with Cleric |
| Apocalypse | 182 | Spell | `cast 'apocalypse'` | 406 | Massive AoE; can only be used from objects by natural casters |

**Rotation aliases**:
- `cr`: `cast 'holy fury' <target>` → tempTimer(0.3) → `cast 'holy word' <target>` — Guard: `aard.state == 8`
- `fin`: `cast 'terminate' <target>` — Use when `aard.epct <= 15`

**Combat triggers** (GMCP-driven):
- In `onStatus()`: when `aard.char.class == 5` and `aard.epct > 0` and `aard.epct <= 15`:
  → `cecho("\n<green>[Paladin]<reset> TERMINATE RANGE! Type 'fin'\n")`
  → Optional: `if aard.audioAlert then aard.audioAlert("terminate") end`

---

## MODULE 7 — Leveling Helpers (Cross-Class)

> [AGENT NOTE] Several of these features already exist in the package. This module specifies what needs extension and what's already complete.
> [DEPENDS ON] Module 1, Module 2, Module 4 (SnD)

### 7.1 Campaign Noexp Automation

**EXISTS** — see `onStatus()` at line 8718.

Current behavior: If `aard.noexp == ""` and `level > cpLevel` and `tnl < cpexp` and `level <= cplvl`, sends `noexp`.

**SnD extension**: `aard.snd:markMobKilled()` at line 8379 also sends `noexp` when `campaign.remaining == 1` and `snd_cpnoexp == "on"`.

**No changes needed** — the two systems complement each other. Campaign-level noexp handles the TNL threshold; SnD noexp handles the last-mob case.

### 7.2 runto Alias

**EXISTS** — `runto` and `rt` aliases exist in the AliasGroup. The `runto` alias uses `findAreaID()` and `gotoRoom()` for navigation.

**No changes needed** for basic runto. Portal-aware `xrt` is specified in Module 4.

### 7.3 Area Index Maintenance

**EXISTS** — `aard.areaInfo` table defined at line 7705 (~295 entries), `aard.areaIndex` built at line 8003.

Format:
```lua
aard.areaInfo["Area Full Name"] = {zone = "shortname", min = 1, max = 201}
-- Built into:
aard.areaIndex["shortname"] = {zone = areaInfo_index, min = N, max = N}
```

**EXTEND** — Add maintenance aliases:

```lua
-- Alias: areaindex add <fullname> <shortname> <min> <max>
-- Pattern: ^areaindex add (.+) (\w+) (\d+) (\d+)$
-- Action: Add to aard.areaInfo, rebuild aard.areaIndex, save to file

-- Alias: areaindex list [filter]
-- Pattern: ^areaindex list(?: (.+))?$
-- Action: Display matching area entries

-- Alias: areaindex lookup <name>
-- Pattern: ^areaindex lookup (.+)$
-- Action: Search both full names and shortnames

-- Persistence: Save additions to aardwolf/areaindex-custom.lua
-- Load custom entries after the built-in table, merging without overwriting
```

### 7.4 Double XP Detector

**NEW**:

```lua
-- Trigger on gmcp.comm.channel for system announcements
-- Pattern in channel message: "DOUBLE EXPERIENCE" or "double exp" -- UNVERIFIED
-- Or text trigger: "^.*DOUBLE EXPERIENCE.*$" -- UNVERIFIED

function aard.onDoubleXP(active)
    aard.dxp = active
    if active then
        cecho("\n<green>*** DOUBLE XP ACTIVE ***<reset>\n")
        if aard.audioAlert then aard.audioAlert("dxp") end
    else
        cecho("\n<yellow>*** Double XP ended ***<reset>\n")
    end
end
```

> [RESEARCH NEEDED] Confirm the exact GMCP channel and message format for double XP announcements. May be on the "info" or "auction" channel.

### 7.5 Consider All Enhancement

**EXISTS** — Trigger exists for colorizing `consider all` output based on level difference.

Color threshold table:
| Level Delta | Color | Meaning |
|---|---|---|
| +10 or more | Red | Much higher level |
| +5 to +9 | Orange | Higher level |
| +1 to +4 | Yellow | Slightly higher |
| 0 | White | Same level |
| -1 to -4 | Green | Slightly lower |
| -5 to -9 | Cyan | Lower level |
| -10 or less | Grey | Much lower |

The delta is computed from `gmcp.char.base.level` vs the mob level parsed from consider output.

**No changes needed.**

### 7.6 Pup Stat Reporter

**EXISTS** — Referenced in README: "pup stat reporter, currently if the groupsize is greater than 5 then it does not fire."

**EXTEND**:
- Add vconfig key: `["pup_report"] = "on"` (master toggle)
- Add vconfig key: `["pup_maxgroup"] = 5` (group size limit override)
- Output format: `[Pup] <player> leveled in <clan> — Stats: <stat_delta>` to group or clan channel

---

## MODULE 8 — Inventory Management (itemDB)

> [AGENT NOTE] The `itemDB/` directory DOES NOT EXIST in the repository despite being mentioned in the README as "in progress." The README says "Most of the Triggers for this are finished in the folder labeled itemDB" — this code may have existed in a prior version or was never committed. The F7 key binding (line ~9507 area) is described as "an example of how to create a simple sqlite3 database." This module must be built from scratch.
> [RESEARCH NEEDED] Confirm the exact format of Aardwolf's `identify` output and `eq` output for stat parsing. The parser must handle enchantment layers (base stats + enchanted stats shown separately).
> [DEPENDS ON] Module 1 (namespace, vconfig), Module 2 (GMCP)

### 8.1 SQLite Schema

```sql
CREATE TABLE IF NOT EXISTS items (
    vnum INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT,          -- weapon, armor, light, held, etc.
    wearslot TEXT,      -- head, body, legs, feet, hands, arms, waist, neck, wrist, finger, etc.
    level INTEGER,
    weight INTEGER,
    stats TEXT,         -- JSON: {"str":2, "int":0, "hr":5, "dr":3, ...}
    flags TEXT,         -- JSON array: ["glow", "hum", "magic", ...]
    enchant_stats TEXT, -- JSON: enchanted stat bonuses (separate from base)
    last_seen INTEGER,  -- epoch timestamp
    source TEXT         -- "identify", "eq", "loot", "auction"
);

CREATE TABLE IF NOT EXISTS equipment (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    char_name TEXT NOT NULL,
    slot TEXT NOT NULL,
    item_vnum INTEGER,
    equipped_at INTEGER,
    FOREIGN KEY (item_vnum) REFERENCES items(vnum)
);

CREATE TABLE IF NOT EXISTS wishlist (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    char_name TEXT NOT NULL,
    item_vnum INTEGER,
    keyword TEXT,
    priority INTEGER DEFAULT 1,
    notes TEXT
);

CREATE TABLE IF NOT EXISTS auction_watch (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    char_name TEXT NOT NULL,
    keyword TEXT NOT NULL,
    max_bid INTEGER DEFAULT 0,
    notify_only INTEGER DEFAULT 1  -- 1 = notify, 0 = auto-bid (NEVER auto-bid by default)
);
```

### 8.2 Capture Triggers

```lua
-- Trigger group: "itemDB"

-- 1. Identify output parser
-- Gate trigger: "^| Keywords   : (.+)$" — starts identify capture
-- Multi-line capture for: Keywords, Name, Type, Wearslot, Level, Weight, Stats, Flags
-- End: blank line or prompt

-- 2. Equipment list parser
-- Gate: "^You are using:$" — starts eq capture
-- Pattern per line: "^<(.+)>%s+(.+)$" (slot → item name)

-- 3. Loot trigger
-- Pattern: "^You get (.+) from the corpse of (.+)\.$"
-- Action: Store item name, optionally auto-send "id <item>" if inv_autoid == "on"

-- 4. Auction trigger
-- Pattern: "^(.+) has put (.+) up for sale" -- UNVERIFIED
-- Action: Check auction_watch keywords, notify if match
```

### 8.3 inv Alias Family

```lua
-- inv list [slot]
-- Pattern: ^inv list(?: (.+))?$
-- Shows items in DB, optionally filtered by wear slot

-- inv compare <item>
-- Pattern: ^inv compare (.+)$
-- Compares item stats against currently equipped item in same slot

-- inv best <slot>
-- Pattern: ^inv best (.+)$
-- Shows best item in DB for the given slot by total stat score

-- inv covet
-- Pattern: ^inv covet$
-- Shows wishlist items and checks auction channel for matches

-- inv drop <keyword>
-- Pattern: ^inv drop (.+)$
-- Suggests items to drop based on stat threshold comparison
```

### 8.4 Clickable UI Integration

When auction output appears with a matching `auction_watch` keyword:

```lua
-- Embed clickable link in main output:
echoLink("[Compare]",
    string.format("aard.itemDB:compare('%s')", itemName),
    "Compare this item against your equipment",
    true)
```

### 8.5 F7 Key Binding

**EXISTS (demo)** — F7 currently demonstrates SQLite3 database creation.

**REPLACE** with inventory summary window toggle:

```lua
-- F7 key action:
if aard.itemDB and aard.itemDB.gui and aard.itemDB.gui.visible then
    aard.itemDB.gui:hide()
else
    aard.itemDB:showSummary()
end
```

### 8.6 vconfig Keys

```lua
["inv_autoid"] = "off",     -- Auto-send "id" on picked up items
["inv_auction_notify"] = "on", -- Notify on auction_watch matches
```

---

## Open Research Tasks

| # | Description | Source | Module.Section | Complexity |
|---|---|---|---|---|
| R1 | ~~Channel 102 spellup tag format~~ **RESOLVED** — Channel 102 deprecated. Use text tags `{affon}`, `{affoff}`, `{recoff}` via `tags spellups on`. See M2.2. | Shindo Spellup Plugin, Aardwolf Blog 2010, telnet_options.lua | M2.2, M5.3 | ~~Medium~~ Done |
| R2 | Confirm Aardwolf MUD tick interval (believed ~45s) | In-game testing with timestamp logging on `^--> TICK <--$` trigger | M3.2.2 | Low |
| R3 | Verify Vidblain entry sequence for mapper-based speedwalks | `buildSpeedWalk()` at ~line 6450, Mudlet forum post by Vadi on area portals | M4.2.1 | High |
| R4 | Confirm double XP announcement format (GMCP channel and message text) | In-game observation during double XP event, or AardWiki event documentation | M7.4 | Low |
| R5 | Verify Warrior abilities: Hammerswing command, cooldown, berserk behavior | AardWiki `help hammerswing`, `help berserk`; in-game `slist warrior` | M6.3 | Medium |
| R6 | Verify Mage abilities: Disintegrate, Meteor Swarm, spell names and mana costs | AardWiki `help disintegrate`; in-game `slist mage` | M6.4 | Medium |
| R7 | Verify Cleric abilities: Rally, Pure Faith, Party Sanctuary, Voice of God | AardWiki `help rally`, etc.; in-game `slist cleric` | M6.5 | Medium |
| R8 | Verify Thief abilities: backstab count by subclass, Spiral, Circle | AardWiki `help backstab`; in-game `slist thief` | M6.6 | Medium |
| R9 | Verify Ranger abilities: Gaia's Revenge mechanics, Skin command, Call Lightning | AardWiki `help gaias revenge`; in-game `slist ranger` | M6.7 | Medium |
| R10 | Verify Paladin abilities: Terminate threshold, Apocalypse command | AardWiki `help terminate`; in-game `slist paladin` | M6.8 | Medium |
| R11 | Verify Psionicist Navigator beacon management commands | AardWiki `help beacon`; in-game `slist psionicist` | M6.2 | Medium |
| R12 | Confirm Aardwolf `identify` output format for stat parsing (base vs enchanted stats) | In-game `identify <item>` output, `fiendish/aardwolfclientpackage` identify parser | M8.2 | Medium |
| R13 | Confirm Aardwolf `eq` (equipment list) output format | In-game `eq` output | M8.2 | Low |
| R14 | Confirm auction channel message format for item matching | In-game auction observation | M8.2, M8.4 | Low |
| R15 | ~~Buff application messages~~ **PARTIALLY RESOLVED** — Use `{affon}` tags instead of application text. Wear-off patterns verified for Psionicist in AardPsi (13 buffs). Other classes still need in-game verification. | AardPsi_Mudlet_Installer.lua buffWearoffPatterns, in-game testing | M5.3 | ~~High~~ Medium |
| R16 | Verify all Psionicist buff wear-off trigger patterns in AardPsi module | In-game testing of each buff, compare against `AardPsi.buffWearoffPatterns` | M6.2 | Medium |

---

## Agent Work Breakdown

| Task | Module | Depends On | Complexity | Files to Create/Modify |
|---|---|---|---|---|
| T1: Add `aard.char`, `aard.stats` GMCP handlers | M2 | None | Small | `aardwolf/aardwolf.xml` (ScriptGroup "gmcp") |
| T2: Add `debug` vconfig key | M1 | None | Trivial | `aardwolf/aardwolf.xml` (configDefault) |
| T3: HP gauge color thresholds | M3 | None | Small | `aardwolf/aardwolf.xml` (onVitals) |
| T4: Stat panel widget | M3 | T1 | Small | `aardwolf/aardwolf.xml` (GUIframe section) |
| T5: Tick timer widget | M3 | R2 | Small | `aardwolf/aardwolf.xml` (new trigger + timer) |
| T6: Room note auto-display on entry | M4 | None | Trivial | `aardwolf/aardwolf.xml` (onRoom) |
| T7: GQuest kill trigger | M4 | None | Trivial | `aardwolf/aardwolf.xml` (TriggerGroup "snd") |
| T8: xrt portal-aware runto | M4 | None | Small | `aardwolf/aardwolf.xml` (AliasGroup "snd") |
| T9: snd_huntmode auto-hunt loop | M4 | None | Medium | `aardwolf/aardwolf.xml` (snd_core script) |
| T10: Where response enhancement | M4 | None | Medium | `aardwolf/aardwolf.xml` (wheretarget trigger) |
| T11: Spellup manager core (add/remove/list/run) | M5 | None | Large | `aardwolf/aardwolf.xml` (new ScriptGroup "spellup") |
| T12: Spellup buff wear-off triggers | M5 | T11 | Medium | `aardwolf/aardwolf.xml` (new TriggerGroup "spellup") |
| T13: Spellup combat pause/resume | M5 | T11 | Small | `aardwolf/aardwolf.xml` (onStatus extension) |
| T14: Spellup class defaults | M5 | T11, R15 | Medium | `aardwolf/aardwolf.xml` (spellup script) |
| T15: Channel 102 handler (if feasible) | M5 | R1 | High | `aardwolf/aardwolf.xml` (new Script) |
| T16: Combat dispatch architecture | M6 | T1 | Small | `aardwolf/aardwolf.xml` (new ScriptGroup "combat") |
| T17: Psionicist migration from AardPsi | M6 | T16 | Large | `aardwolf/aardwolf.xml` (combat script) |
| T18: Warrior combat helper | M6 | T16, R5 | Medium | `aardwolf/aardwolf.xml` (combat script) |
| T19: Mage combat helper | M6 | T16, R6 | Medium | `aardwolf/aardwolf.xml` (combat script) |
| T20: Cleric combat helper | M6 | T16, R7 | Medium | `aardwolf/aardwolf.xml` (combat script) |
| T21: Thief combat helper | M6 | T16, R8 | Medium | `aardwolf/aardwolf.xml` (combat script) |
| T22: Ranger combat helper | M6 | T16, R9 | Medium | `aardwolf/aardwolf.xml` (combat script) |
| T23: Paladin combat helper | M6 | T16, R10 | Medium | `aardwolf/aardwolf.xml` (combat script) |
| T24: Area index maintenance aliases | M7 | None | Small | `aardwolf/aardwolf.xml` (AliasGroup "aard") |
| T25: Double XP detector | M7 | R4 | Small | `aardwolf/aardwolf.xml` (trigger + onChannel) |
| T26: Pup reporter vconfig extension | M7 | None | Trivial | `aardwolf/aardwolf.xml` (configDefault + trigger) |
| T27: itemDB SQLite schema + init | M8 | None | Medium | `aardwolf/aardwolf.xml` (new ScriptGroup "itemDB") |
| T28: itemDB identify parser trigger | M8 | T27, R12 | Large | `aardwolf/aardwolf.xml` (TriggerGroup "itemDB") |
| T29: itemDB eq parser trigger | M8 | T27, R13 | Medium | `aardwolf/aardwolf.xml` (TriggerGroup "itemDB") |
| T30: itemDB inv alias family | M8 | T27 | Medium | `aardwolf/aardwolf.xml` (AliasGroup "itemDB") |
| T31: itemDB auction clickable integration | M8 | T27, R14 | Medium | `aardwolf/aardwolf.xml` (trigger + alias) |
| T32: F7 inventory summary window | M8 | T27, T30 | Medium | `aardwolf/aardwolf.xml` (KeyGroup "aard") |

### Dependency Chains (Sequential)

```
T1 → T4 (stat panel needs GMCP handlers)
T1 → T16 → T17..T23 (class helpers need dispatch, dispatch needs char.base)
T11 → T12 → T13 (spellup iteration → triggers → combat integration)
T11 → T14 (spellup core → class defaults)
T27 → T28..T32 (SQLite schema → all itemDB features)
```

### Parallelizable Groups

These task groups have no cross-dependencies and can be assigned to parallel agents:

- **Group A** (SnD extensions): T6, T7, T8, T9, T10
- **Group B** (HUD): T3, T5, T25, T26
- **Group C** (Spellup): T11 → T12 → T13 → T14
- **Group D** (Class helpers): T16 → T17 (then T18–T23 in parallel)
- **Group E** (Inventory): T27 → T28, T29, T30 (then T31, T32)
- **Group F** (Infrastructure): T1, T2, T24
