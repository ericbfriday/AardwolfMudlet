# Search and Destroy (SnD) — Command Reference

> Mob hunting, campaign management, and indexed result navigation for AardwolfMudlet.

Search and Destroy extends AardwolfMudlet with a streamlined workflow for locating, navigating to, and hunting mobs — particularly during campaigns. It integrates directly into the existing `aard` namespace, mapper, GMCP handlers, and GUIframe.

**Policy compliant**: SnD provides navigation assistance only. The player always initiates combat. No auto-kill, no AFK automation.

---

## Mob Hunting

### `ht [mob]` — Hunt Trick

Sends the `hunt` command with automatic sequential counting.

```
ht goblin       → stores "goblin", sends "hunt 1.goblin"
ht              → increments counter, sends "hunt 2.goblin"
ht              → sends "hunt 3.goblin"
ht rat          → new keyword, resets counter, sends "hunt 1.rat"
```

The hunt trick is useful when multiple copies of the same mob exist in an area. Each `ht` increments the counter so you cycle through them without retyping the full command.

**Triggers**: When the game responds with a hunt direction (e.g., "You are confident a goblin is north from here."), SnD captures and stores the direction for use with `ah`.

### `ah` — Auto Hunt

Follows the last hunt direction, then hunts again.

```
[SnD] Hunt direction: north. Type 'ah' to follow.
ah              → moves north, then sends "hunt 2.goblin" after a short delay
```

- Aborts automatically if you enter combat (`aard.state == 8`)
- In `single` mode (default), each step requires you to type `ah`
- In `auto` mode (`vconfig snd_huntmode auto`), `ah` continues stepping automatically up to a 50-step safety limit, stopping on combat, `found`, or `lost`
- If the mob is right here, displays a notification instead of moving

### `ak` — Awesome Kill

Sends your configured attack command against the last mob.

```
ak              → sends "hammer goblin" (uses vconfig attack1 setting)
```

Uses `aard.config.attack1` as the attack command. Configure it with `vconfig attack1 <command>`.

### `qs` — Quick Scan

Sends `scan` and temporarily highlights lines containing the current mob keyword in the output.

```
qs              → sends "scan", highlights "goblin" in results for 3 seconds
```

### `qw [mob]` — Quick Where

Enhanced `where` command that stores the mob keyword and populates the result index.

```
qw goblin       → stores "goblin", sends "where goblin"
qw              → uses stored keyword, sends "where goblin"
```

Results from `where` are captured by the existing `wheretarget` trigger and also indexed for `go`/`nx` navigation.

---

## Result Navigation

All search commands (`rf`, `rfa`, `qw`, `xcp`) populate a shared result list. Navigate through results with:

### `go <n>` — Go To Result

Navigate to a specific numbered result.

```
rf academy
  [SnD] Use 'go <n>' or 'nx' to navigate results.
go 3            → speedwalks to the 3rd result
```

### `nx` — Next Result

Advance to the next result in the list.

```
nx              → moves to result 4 (if you were at 3)
nx              → moves to result 5
nx              → "End of results." (at the last entry)
```

### `xrt <area>` — Portal-Aware Runto

Navigates to an area using marked start rooms (`xset mark`) or `aard.snd.portals` shortcuts if configured, falling back to `runto <area>`.

```
xrt aylor       → uses marked room or portal if set, otherwise sends "runto aylor"
```

### Enhanced `rf` and `rfa`

The existing `rf` (room find) and `rfa` (room find area) commands now also populate the SnD result index. All existing clickable links still work — the numbered index is an addition, not a replacement.

```
rf temple       → existing clickable output + [SnD] index populated
rfa guard       → same, filtered to current area
```

---

## Campaign Management

### `xcp` — Campaign Display

Shows your current campaign mob list with kill status. If no campaign is loaded, sends `cp check` to fetch it.

```
xcp
  [SnD] Campaign (area) — 3/5 remaining
  [1] a kobold guard
  [2] a mean-looking gnome [KILLED]
  [3] a small rat
  [4] a training dummy [KILLED]
  [5] an academy student
  Use: go <n> | nx | ht <mob>
```

Campaign mobs also populate the result index, so `go 1` navigates to the first alive mob.

### `xq` — Quest Display

Shows your current quest status and target. Works with the quest integration system.

```
xq
  [SnD] Quest Status: ACTIVE
  Target: a goblin scout
  Time: 15 min remaining
  Commands: ht | qw a goblin scout | go <n> | ak
```

**Status values:**
| Status | Meaning |
|--------|---------|
| `ACTIVE` | Quest in progress, mob not yet killed |
| `COMPLETED` | Quest mob killed, turn in at questmaster |
| `READY` | New quest available at questmaster |
| `WAITING` | Timer until next quest becomes available |

When a quest is active, you can use all SnD mob hunting commands (`ht`, `qw`, `ak`, `go`, `nx`) with the quest target.

### Campaign Triggers

SnD automatically parses `cp check` output and tracks campaign progress:

| Game Output | SnD Action |
|-------------|------------|
| `You still have to kill...` | Starts parsing campaign mob list |
| `  a kobold guard` (indented mob lines) | Adds mob to campaign tracker |
| Blank line after mob list | Finishes parsing, displays campaign |
| `Congratulations, that was one of your campaign targets!` | Marks mob as killed, updates display |
| `You have completed your campaign.` | Clears campaign data, shows quest status (if ready) |

### Campaign→Quest Handoff

When a campaign completes, SnD automatically checks quest status and notifies you:

```
[SnD] Campaign complete!
[SnD] Quest is ready! Visit a questmaster to start.
```

This helps you transition smoothly from campaign grinding to questing.

### Campaign Noexp

When only 1 campaign mob remains, SnD automatically sends `noexp` to prevent accidentally leveling past your campaign. This is controlled by the `snd_cpnoexp` config key.

### Campaign GUI Panel

A "Campaign" tab appears in the bottom-left GUIframe panel showing campaign progress. It updates automatically when mobs are killed or campaign status changes.

---

## Configuration

### `xset` — Settings

```
xset mark       → marks current room as the area start room
xset speed      → toggles between "run" (speedwalk) and "walk" (step-by-step) mode
xset            → shows available settings
```

### vconfig Keys

These keys are managed through the existing `vconfig` system and are saved per-character:

| Key | Default | Description |
|-----|---------|-------------|
| `snd_cpnoexp` | `on` | Auto-send `noexp` when 1 campaign mob remains |
| `snd_speed` | `run` | Movement mode: `run` (speedwalk) or `walk` (one room at a time) |
| `snd_huntmode` | `single` | Hunt stepping: `single` (manual `ah`) or `auto` |

---

## Room Notes

### `roomnote [text]` — Room Notes

Store or view notes on the current room. Notes are saved using Mudlet's room user data and persist across sessions.

```
roomnote Dangerous mob spawns here
  [SnD] Room note set: Dangerous mob spawns here

roomnote
  [SnD] Room note: Dangerous mob spawns here
```

---

## Help System

### `xhelp [topic]` — In-Game Help

```
xhelp           → shows overview of all commands
xhelp ht        → detailed help for hunt trick
xhelp ah        → detailed help for auto hunt
xhelp ak        → detailed help for awesome kill
xhelp qs        → detailed help for quick scan
xhelp qw        → detailed help for quick where
xhelp go        → detailed help for go to result
xhelp nx        → detailed help for next result
xhelp xcp       → detailed help for campaign list
xhelp xq        → detailed help for quest display
xhelp xset      → detailed help for settings
```

---

## Hunt State

All mob hunting commands share state through `aard.snd`:

| Variable | Type | Purpose |
|----------|------|---------|
| `aard.snd.lastMob` | string | Current mob keyword (shared by ht, qw, ak, qs) |
| `aard.snd.huntCount` | number | Sequential counter for hunt trick |
| `aard.snd.huntDir` | string | Last direction from hunt response |
| `aard.snd.huntStatus` | string | `idle`, `hunting`, `found`, or `lost` |
| `aard.snd.results` | table | Indexed search results for go/nx |
| `aard.snd.currentIndex` | number | Current position in results |
| `aard.snd.campaign` | table | Active campaign data (or nil) |
| `aard.snd.quest` | table | Active quest data (or nil) — see Quest Integration |

### Quest Integration

SnD integrates with Aardwolf's quest system via GMCP. The `gmcp.comm.quest` handler populates `aard.snd.quest`:

**Quest State Structure:**
```lua
aard.snd.quest = {
    status = "waiting" | "ready" | "active" | "completed",
    target = "mob keyword",     -- from qTarget trigger
    room = "room name",         -- from where response
    area = "area name",          -- from where response  
    timer = minutes remaining   -- from GMCP
}
```

**State Transitions:**
| GMCP Event | aard.snd.quest.status |
|------------|----------------------|
| `gmcp.comm.quest.wait` | "waiting" |
| `gmcp.comm.quest.status == "ready"` | "ready" |
| `gmcp.comm.quest.action == "start"` | "active" |
| Quest mob killed | "completed" |

When a quest target is assigned by a questmaster:
- `aard.snd.lastMob` is automatically set to the quest target name
- `aard.snd.huntCount` resets to 0 for fresh hunting
- The `ht`, `qw`, `ak`, and `qs` commands work seamlessly with quest targets

**Workflow:**
```
quest request → qTarget trigger fires → aard.snd.lastMob = "target mob"
ht              → hunt 1.target mob
qw              → where target mob (populates results for navigation)
go 1            → navigate to quest target location
ak              → attack quest target
```

### Combat Abort

If you enter combat while hunting (`aard.state == 8`), SnD automatically:
- Clears the hunt direction
- Resets hunt status to `idle`
- Displays a notification

This prevents `ah` from trying to move you while you're fighting.

---

## Trigger Reference

All SnD triggers are prefixed with `snd_` and grouped under a `TriggerGroup` named "snd":

| Trigger | Pattern | Action |
|---|---|---|---------|
| `snd_hunt_direction` | `You are confident .+ is (\w+) from here.` | Store direction, notify |
| `snd_hunt_direction_uncertain` | `You are almost certain .+ is (\w+) from here.` | Store direction (uncertain) |
| `snd_hunt_found` | `Right here!` | Mark mob found |
| `snd_hunt_notfound` | `No one in this area by that name.` | Mark mob lost |
| `snd_hunt_nowhere` | `You couldn't find .+ anywhere.` | Mark mob lost |
| `snd_hunt_unable` | `You seem unable to hunt anyone.` | Reset hunt state |
| `snd_cp_kill` | `Congratulations, that was one of your campaign targets!` | Mark campaign mob killed |
| `snd_cp_complete` | `You have completed your campaign.` | Clear campaign data |
| `snd_cp_start` | `You still have to kill` | Begin parsing campaign mobs |
| `snd_cp_mob_line` | `^   (.+)$` (indented line) | Parse individual campaign mob |
| `snd_cp_end` | Blank line | End campaign parsing |
| `snd_quest_kill` | `Valcor has awarded you \d+ quest points for completing this quest.` | Mark quest completed |
| `snd_gquest_kill` | `^Congratulations, that was one of the GLOBAL QUEST mobs!$` | Notify and play Gquest alert |
| `snd_dxp_on` | `^Double experience for (\d+) minutes? courtesy of (.+?)(?:'s .+)?\.$` | Set `aard.dxp = true`, notify and alert |
| `snd_dxp_off` | `^.*double experience has ended.*$` | Set `aard.dxp = false`, notify |
| `snd_tick` | `^--> TICK <--$` | Sync `aard.gui.tickTimer.lastTick` |
| `snd_scan_highlight` | `^(.*)$` (disabled by default) | Highlight mob name in scan output |

---

## Related Documentation

- [SnD Quickstart Guide](SND-QUICKSTART.md) — Get up and running in 2 minutes
- [SnD PRD](snd-prd.md) — Full product requirements document
- [SnD Implementation Guide](snd-implementation-guide.md) — Technical details and code insertion points
- [SnD Overlap Matrix](snd-overlap-matrix.md) — Feature coverage vs original MUSHclient SnD
