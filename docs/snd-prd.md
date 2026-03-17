# Search and Destroy Extension for AardwolfMudlet — Product Requirements Document

> **Version**: 1.0
> **Date**: March 2026
> **Scope**: Extend the AardwolfMudlet package with Search and Destroy (SnD) mob hunting and campaign management features.
> **Approach**: Integrate into the existing `aard` namespace, GUIframe, vconfig, and GMCP infrastructure rather than building a standalone plugin.

---

## 1. Executive Summary

Search and Destroy (SnD) is an Aardwolf MUD quality-of-life tool originally built for MUSHclient by Crowley (v5.99, 10,110 lines). It provides mob hunting assistance, campaign management, and enhanced room navigation — all while strictly complying with Aardwolf's automation policies (no auto-kill, no AFK operation).

This PRD defines the requirements for porting SnD's functionality into the existing **AardwolfMudlet** package (forked at `ericbfriday/AardwolfMudlet`). AardwolfMudlet already provides ~40% of the underlying infrastructure (mapper, GMCP, GUI, config). This extension focuses on the **application logic** that makes SnD unique: mob hunting workflows, campaign tracking, and indexed result navigation.

### 1.1 Design Principles

1. **Extend, don't replace** — SnD features integrate into AardwolfMudlet's existing architecture (`aard.*` namespace, GUIframe, vconfig)
2. **Policy-compliant by design** — Navigation assistance only. No auto-kill, no AFK automation. The player always initiates combat.
3. **Leverage existing infrastructure** — Use `aard.searchRoom()`, `buildSpeedWalk()`, `gotoRoom()`, `aard.areaIndex`, `vconfig`, GUIframe, GMCP handlers
4. **Progressive enhancement** — Each phase delivers standalone value; later phases build on earlier ones
5. **Consistent UX** — Match AardwolfMudlet's existing patterns: `cecho()` colors, `echoLink()` clickables, `aard.audioAlert()` sounds

---

## 2. User Personas & Use Cases

### 2.1 Primary Persona: Campaign Runner
A mid-to-high level Aardwolf player who runs campaigns frequently. They need:
- Quick lookup of campaign mob locations
- One-command navigation to each mob
- Tracking of which campaign mobs are killed vs remaining
- Smart noexp management near campaign completion

### 2.2 Secondary Persona: Explorer / Leveler
A player exploring areas and hunting mobs for experience. They need:
- Fast mob location via `where` with enhanced output
- Sequential mob hunting when multiples exist (`hunt trick`)
- Quick navigation to found mobs

### 2.3 Core Use Case Flow
```
Player receives campaign → types `cp check`
  → SnD parses mob list, displays in GUI panel
  → Player types `go 1` to navigate to first mob
  → SnD speedwalks to mob's area/room
  → Player types `ht` to hunt mob (sequential attempts)
  → SnD sends `hunt 1.mob`, parses response, follows trail
  → Mob found → Player types kill command manually
  → SnD marks mob as killed, updates display
  → Player types `go 2` or `nx` for next mob
  → Repeat until campaign complete
```

---

## 3. Functional Requirements

### 3.1 Phase 1 — Mob Hunting Core (MVP)

**Goal**: Enable the core SnD hunt loop — locate, navigate to, and hunt mobs.

#### FR-1.1: Hunt Trick (`ht`)
- **Command**: `ht [mob_keyword]`
- **Behavior**:
  - If `mob_keyword` provided: store as `aard.snd.lastMob`, send `hunt 1.<mob_keyword>`
  - If no argument: use `aard.snd.lastMob`, increment counter, send `hunt <n>.<lastMob>`
  - Track hunt attempt counter per mob keyword
  - Reset counter when keyword changes or mob found
- **Integration**: Store state in `aard.snd.lastMob`, `aard.snd.huntCount`
- **Policy**: Sends ONE hunt command per invocation. Player must type `ht` each time.

#### FR-1.2: Hunt Response Parsing (Triggers)
- **Trigger patterns**:
  - `^You are confident .* is (north|south|east|west|up|down) of here\.$` → store direction
  - `^You couldn't find .* anywhere\.$` → mob not in area, notify user
  - `^You are almost certain .* is (north|south|east|west|up|down) from here\.$` → store direction (less confident)
  - `^Right here!$` → mob in current room, notify user
  - `^You seem unable to hunt anyone\.$` → hunting unavailable
  - `^No one in this area by that name\.$` → mob not found
- **Output**: Color-coded direction indicator. Store last hunt direction in `aard.snd.huntDir`.

#### FR-1.3: Auto Hunt (`ah`)
- **Command**: `ah`
- **Behavior**:
  - If `aard.snd.huntDir` has a direction: move in that direction
  - Then send `hunt <n>.<lastMob>` again
  - Repeat until "Right here!" or failure
  - Abort if `aard.state == 8` (combat) or `aard.state == 11` (sleeping)
- **Policy**: Each step requires the `ah` command. NOT a continuous loop — player re-types `ah` to follow each step of the trail. (Alternative: timer-based with combat abort — requires careful policy review)

#### FR-1.4: Quick Where Enhanced (`qw`)
- **Command**: `qw <mob_keyword>`
- **Behavior**:
  - Store keyword as `aard.snd.lastMob`
  - Send `where <mob_keyword>`
  - Existing `wheretarget` trigger captures response
  - **Enhancement**: Parse where response lines, add clickable speedwalk links with room vnum lookups
  - Display results with numbered index for `go <n>` navigation
- **Integration**: Extend existing `wheretarget` trigger handler

#### FR-1.5: Awesome Kill (`ak`)
- **Command**: `ak`
- **Behavior**: Send `kill <aard.snd.lastMob>` using the configured attack command from vconfig (`aard.config.attack1`)
- **Policy**: Single kill command, player-initiated. No auto-repeat.

#### FR-1.6: Quick Scan (`qs`)
- **Command**: `qs`
- **Behavior**: Send `scan` and highlight lines containing `aard.snd.lastMob` in the output
- **Implementation**: Enable a temporary trigger that highlights scan results matching lastMob

#### FR-1.7: Last Mob State Management
- **State**: `aard.snd.lastMob` (string), `aard.snd.huntCount` (int), `aard.snd.huntDir` (string|nil)
- **Shared across**: ht, qw, ak, qs — any command that operates on "the current mob"
- **Reset**: Counter resets on new keyword. Direction resets on new hunt or area change.

### 3.2 Phase 2 — Indexed Result Navigation

**Goal**: Add numbered result lists and `go`/`nx` navigation to all search/where outputs.

#### FR-2.1: Search Result Indexing
- **State**: `aard.snd.results` — ordered array of `{vnum, roomName, areaName, areaId}`
- **Populated by**: `rf`, `rfa`, `qw`, `xcp` outputs
- **Display**: Numbered list `[1] Room Name (Area) [Go] [Path]`

#### FR-2.2: Go Command (`go <n>`)
- **Command**: `go <index>`
- **Behavior**:
  - Look up `aard.snd.results[index]`
  - Set `aard.snd.currentIndex = index`
  - Navigate to room using `gotoRoom(vnum)` or `doSpeedWalk()` with `buildSpeedWalk()`
- **Fallback**: If index out of range, display error with valid range

#### FR-2.3: Next Command (`nx`)
- **Command**: `nx`
- **Behavior**: Increment `aard.snd.currentIndex`, navigate to next result
- **Wrap**: Optional wrap-around or stop at end with notification

#### FR-2.4: Enhanced Room Search Output
- **Modify**: `aard.roomFind()` and `aard.roomFindArea()` to populate `aard.snd.results` and display numbered output
- **Backward compatible**: Existing clickable links still work alongside numbered indices

### 3.3 Phase 3 — Campaign Management

**Goal**: Full campaign mob tracking with navigation and completion status.

#### FR-3.1: Campaign Check Parsing
- **Trigger**: Parse output of `cp check` command
- **Detection patterns**:
  - Area campaign: `^You still have to kill .*mob.* in (.+)\.$` + individual mob lines
  - Room campaign: `^You still have to kill:$` + mob lines with room names
  - Campaign complete: `^You have completed your campaign\.$`
  - No campaign: `^You don't have an active campaign\.$`
- **Storage**: `aard.snd.campaign = {type="area"|"room", mobs={}, killed={}, area=nil}`

#### FR-3.2: Campaign Mob List (`xcp`)
- **Command**: `xcp`
- **Behavior**:
  - If no active campaign: send `cp check` and parse response
  - Display campaign mobs with status (alive/killed)
  - Numbered list populating `aard.snd.results` for `go <n>` navigation
  - For area campaigns: show area name, auto-lookup mob rooms via `where`
  - For room campaigns: show room name directly

#### FR-3.3: Campaign Mob Kill Detection
- **Trigger**: Parse kill confirmation or GMCP data indicating campaign mob killed
- **Patterns**: `Congratulations, that was one of your campaign targets!` or similar
- **Action**: Mark mob as killed in `aard.snd.campaign.killed`, update GUI

#### FR-3.4: Campaign Noexp Management
- **Enhancement**: Extend existing `onStatus` noexp logic
- **Behavior**: If campaign active and only 1 mob remaining, auto-enable noexp (configurable)
- **Config**: `aard.config.snd_cpnoexp` — toggle this behavior

#### FR-3.5: Campaign GUI Panel
- **Display**: GUIframe window showing:
  - Campaign type (area/room)
  - Mob list with killed/alive status
  - Clickable mob entries for navigation
  - Campaign progress (X of Y killed)
- **Implementation**: `GUIframe.addWindow()` in an appropriate container (likely `bottomleft` or new panel)

### 3.4 Phase 4 — Area Configuration & Polish

**Goal**: User-configurable area settings and help system.

#### FR-4.1: Area Start Room (`xset mark`)
- **Command**: `xset mark` (while in a room)
- **Behavior**: Store current room vnum as the "start room" for the current area
- **Storage**: `aard.config.snd_marks[areaId] = vnum` — persisted via vconfig
- **Use**: When navigating to an area, go to the marked start room instead of any random room

#### FR-4.2: Walk Speed Toggle (`xset speed`)
- **Command**: `xset speed`
- **Behavior**: Toggle between walk mode (one room at a time with delay) and run mode (speedwalk)
- **Storage**: `aard.config.snd_speed = "run"|"walk"`

#### FR-4.3: Help System (`xhelp`)
- **Command**: `xhelp [topic]`
- **Behavior**: Display formatted help text for SnD commands
- **Topics**: `ht`, `ah`, `ak`, `qs`, `qw`, `go`, `nx`, `xcp`, `xset`, overview
- **Format**: Color-coded `cecho()` output matching AardwolfMudlet style

#### FR-4.4: Room Notes
- **Command**: `roomnote [text]` / `roomnote area`
- **Behavior**: Store/retrieve room notes using Mudlet's `setRoomUserData()` / `getRoomUserData()`
- **Display**: Show room note when entering a noted room

---

## 4. Non-Functional Requirements

### 4.1 Performance
- Hunt response parsing triggers must fire within 1 game tick (~100ms)
- Room search results should display within 500ms for typical queries
- Speedwalk calculation reuses existing `buildSpeedWalk()` performance characteristics

### 4.2 Compatibility
- Must work within AardwolfMudlet's monolithic XML structure
- Must not break any existing aliases, triggers, or key bindings
- Must work with Mudlet 4.x+ (same as existing AardwolfMudlet requirement)
- Per-character config via existing `config-{charname}.lua` pattern

### 4.3 Error Handling
- Graceful degradation when mapper data is incomplete
- Clear user feedback for failed operations ("No results found", "Not in a campaign")
- No silent failures — always echo status to user

### 4.4 Policy Compliance (HARD REQUIREMENTS)
- **P-1**: NEVER auto-send kill/attack commands without explicit player command
- **P-2**: NEVER operate while player is AFK
- **P-3**: Navigation assistance only — movement commands are automated, combat is not
- **P-4**: Hunt trick sends ONE hunt per `ht` invocation
- **P-5**: Auto-hunt (`ah`) sends ONE move + ONE hunt per invocation (or uses timer with combat-abort — TBD based on policy review)
- **P-6**: Include visible warnings in help text about automation policy

---

## 5. Architecture Integration

### 5.1 Namespace
```lua
aard.snd = aard.snd or {}
aard.snd.lastMob = nil        -- Current mob keyword
aard.snd.huntCount = 0        -- Hunt trick counter
aard.snd.huntDir = nil        -- Last hunt direction
aard.snd.results = {}         -- Indexed search/where/cp results
aard.snd.currentIndex = 0     -- Current result index for go/nx
aard.snd.campaign = nil       -- Active campaign data
```

### 5.2 Config Keys (added to vconfig)
```lua
-- Add to aard.configDefault:
snd_cpnoexp = "on"            -- Auto-noexp on last campaign mob
snd_speed = "run"             -- walk|run mode
snd_marks = {}                -- Per-area start rooms {areaId = vnum}
snd_huntmode = "single"       -- single|auto hunt behavior
```

### 5.3 XML Structure (new additions)
```xml
<!-- New alias group under aard -->
<AliasGroup name="snd">
  <!-- ht, ah, ak, qs, qw, go, nx, xcp, xset, xhelp -->
</AliasGroup>

<!-- New trigger group under aard -->
<TriggerGroup name="snd">
  <!-- hunt response, campaign check, campaign kill, where enhancement -->
</TriggerGroup>

<!-- New script section -->
<ScriptGroup name="snd">
  <!-- aard.snd namespace, hunt logic, campaign logic, result indexing -->
</ScriptGroup>
```

### 5.4 Existing Functions to Reuse
| Function | Purpose in SnD |
|----------|---------------|
| `aard.searchRoom(query)` | Room lookup for campaign/where results |
| `aard.searchRoomArea(query)` | Area-filtered room lookup |
| `aard.roomFind(query)` | Base for enhanced `rf` with indexing |
| `aard.roomFindArea(query)` | Base for enhanced `rfa` with indexing |
| `buildSpeedWalk(from, to)` | Path calculation for `go` command |
| `gotoRoom(vnum)` | Direct navigation |
| `doSpeedWalk()` | Speedwalk execution |
| `aard.echoPath(from, to)` | Path display |
| `aard.audioAlert()` | Sound notifications for hunt/campaign events |
| `aard.areaIndex[shortname]` | Area level range filtering |
| `findAreaID(name)` | Area name → ID lookup |
| `echoLink()` | Clickable output links |

---

## 6. Phased Delivery Plan

| Phase | Scope | Dependencies | Estimated Effort |
|-------|-------|-------------|-----------------|
| **Phase 1** | Mob hunting (ht, ah, ak, qs, qw) + hunt triggers + last mob state | None — standalone | Medium |
| **Phase 2** | Result indexing (go, nx) + enhanced rf/rfa output | Phase 1 (shared results state) | Small-Medium |
| **Phase 3** | Campaign management (xcp, cp parsing, kill tracking, GUI panel) | Phase 2 (go/nx navigation) | Large |
| **Phase 4** | Config polish (xset mark/speed, xhelp, roomnote) | Phase 1-3 | Small |

### 6.1 Phase 1 Deliverables
- [ ] `aard.snd` namespace initialization
- [ ] `ht` alias with hunt trick logic
- [ ] `ah` alias with auto-hunt follow
- [ ] `ak` alias with kill command
- [ ] `qs` alias with scan highlight
- [ ] `qw` alias enhancing existing `where`
- [ ] Hunt response trigger group (6 patterns)
- [ ] Last mob state management
- [ ] Config keys added to `aard.configDefault`

### 6.2 Phase 2 Deliverables
- [ ] `aard.snd.results` array management
- [ ] `go <n>` alias
- [ ] `nx` alias
- [ ] Enhanced `aard.roomFind()` output with numbering
- [ ] Enhanced `aard.roomFindArea()` output with numbering
- [ ] Enhanced `qw` output with numbering (from Phase 1)

### 6.3 Phase 3 Deliverables
- [ ] `cp check` response trigger and parser
- [ ] `xcp` alias with campaign display
- [ ] Campaign mob kill detection trigger
- [ ] Campaign noexp enhancement
- [ ] Campaign GUI panel in GUIframe
- [ ] Campaign completion notification

### 6.4 Phase 4 Deliverables
- [ ] `xset mark` alias
- [ ] `xset speed` alias
- [ ] `xhelp` alias with help text
- [ ] `roomnote` alias with room user data
- [ ] Polish and testing

---

## 7. Success Criteria

### 7.1 Phase 1 Complete When:
- Player can type `ht goblin` and see hunt response with direction
- Player can type `ah` to follow hunt trail step by step
- Player can type `ak` to send configured attack command
- Player can type `qw goblin` and see enhanced where output
- Hunt state persists across ht/qw/ak/qs commands
- No policy violations (manual kill only, no continuous automation)

### 7.2 Phase 2 Complete When:
- `rf` and `rfa` results show numbered indices
- Player can type `go 3` to navigate to third result
- Player can type `nx` to go to next result
- Results persist until new search

### 7.3 Phase 3 Complete When:
- `cp check` output is parsed and stored
- `xcp` shows campaign mob list with killed/alive status
- `go <n>` works on campaign mob list
- Campaign kill triggers update status
- GUI panel shows campaign progress

### 7.4 Full Success When:
- All 62 functional requirements from the overlap matrix are addressed (✅ or justified deferral)
- Existing AardwolfMudlet functionality is unaffected
- Policy compliance verified for all commands
- Help system documents all new commands

---

## 8. Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Monolithic XML makes merge conflicts likely | High | Work on a feature branch, make atomic commits per phase |
| `ah` auto-hunt may push policy boundaries | High | Default to single-step mode; document policy clearly |
| Campaign parsing depends on exact game output format | Medium | Use flexible regex; document known patterns; allow user pattern overrides |
| GUIframe container space limited | Low | Use existing container or add collapsible panel |
| Breaking existing aliases (name collision) | Medium | Prefix all SnD aliases clearly; test existing commands after each change |
| Mapper data incomplete for some areas | Medium | Graceful fallback: display "room not mapped" instead of error |

---

## Appendix A: Command Reference (Target State)

| Command | Description | Phase |
|---------|-------------|-------|
| `ht [mob]` | Hunt trick — sequential mob hunting | 1 |
| `ah` | Auto hunt — follow hunt trail | 1 |
| `ak` | Awesome kill — attack last mob | 1 |
| `qs` | Quick scan — scan for last mob | 1 |
| `qw <mob>` | Quick where — enhanced where | 1 |
| `go <n>` | Navigate to numbered result | 2 |
| `nx` | Navigate to next result | 2 |
| `xcp` | Campaign mob list | 3 |
| `xset mark` | Set area start room | 4 |
| `xset speed` | Toggle walk/run | 4 |
| `xhelp [topic]` | Help system | 4 |
| `roomnote [text]` | Room notes | 4 |

## Appendix B: Related Documents

- [Feature Overlap Matrix](snd-overlap-matrix.md) — Detailed FR-by-FR coverage analysis
- [Implementation Guide](snd-implementation-guide.md) — Code insertion points and patterns
- [Original SnD Analysis](../../mudlet-snd/Search_and_Destroy_Mudlet_Port_Analysis.md) — Base research document
- [Original SnD Source](../../mudlet-snd/snd-original/Search-and-Destroy-master/) — Crowley v5.99 reference
