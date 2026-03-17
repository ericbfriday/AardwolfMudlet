# Search and Destroy — Feature Overlap Matrix

> **Purpose**: Map every SnD functional requirement against AardwolfMudlet's existing capabilities.
> **Legend**: ✅ Fully covered | 🟡 Partially covered | ❌ Not implemented | 🔄 Needs adaptation

---

## 1. Core Navigation & Room Search

| # | SnD Feature | SnD Command | AardwolfMudlet Equivalent | Coverage | Gap Description |
|---|-------------|-------------|--------------------------|----------|-----------------|
| 1.1 | Room search (all areas) | `xmall <keyword>` | `rf <keyword>` → `aard.roomFind()` | 🟡 80% | Works, but output lacks numbered indexing for `go <n>` navigation. Uses clickable echo links instead. |
| 1.2 | Room search (current area) | `xm <keyword>` | `rfa <keyword>` → `aard.roomFindArea()` | 🟡 80% | Same clickable link approach; no numbered result list or `go`/`nx` system. |
| 1.3 | Navigate to search result | `go <index>` | Clickable `Go` links in rf/rfa output | 🟡 50% | No numbered index system. User must click specific link, can't type `go 3`. No `nx` (next) command. |
| 1.4 | Navigate to next result | `nx` | — | ❌ 0% | Not implemented. No result iteration concept. |
| 1.5 | Area navigation | `xrunto <area>` / `xrt` | `runto <area>` / `rt` | 🟡 70% | Handles vidblain areas, but no user-defined area start rooms (`xset mark`). Falls back to game's `runto` command. |
| 1.6 | Speedwalk path display | `showpath` | `aard.echoPath(from, to)` + `showSpeedWalk()` | ✅ 90% | Path display with clickable links. Integrated into `rf`/`rfa` output. |
| 1.7 | Speedwalk execution | (automatic after `go`) | `doSpeedWalk()` + `gotoRoom()` | ✅ 90% | Full speedwalk with door handling via `buildSpeedWalk()`. |
| 1.8 | Door auto-open during walk | (integrated) | `checkDoor()` / `openDoor()` in numpad + `buildSpeedWalk()` | 🟡 60% | Works for numpad navigation. `buildSpeedWalk()` includes `open` commands. Not tested with all SnD navigation flows. |
| 1.9 | Vidblain area handling | (special case routing) | `vidblain()` + `aard.coordrun()` | 🟡 70% | Handles sendhian, darklight, imperial nation. Uses timer-based `coordrun` for incremental movement. Not generalized to all special areas. |

## 2. Mob Hunting

| # | SnD Feature | SnD Command | AardwolfMudlet Equivalent | Coverage | Gap Description |
|---|-------------|-------------|--------------------------|----------|-----------------|
| 2.1 | Quick Where (mob locate) | `qw <mob>` | `where <mob>` alias | 🟡 40% | Sends `where` command and enables wheretarget trigger to capture response. But no enhanced output with speedwalk links, no mob keyword storage. |
| 2.2 | Hunt Trick (sequential hunt) | `ht [mob]` | — | ❌ 0% | Not implemented. No `1.mob`, `2.mob`, `3.mob` sequential hunting logic. |
| 2.3 | Auto Hunt (follow trail) | `ah` | — | ❌ 0% | Not implemented. No hunt response parsing (direction, found, fail). |
| 2.4 | Awesome Kill (kill mob) | `ak` | — | ❌ 0% | Not implemented. No "last searched mob" tracking or kill command. |
| 2.5 | Quick Scan | `qs` | — | ❌ 0% | Not implemented. No scan-for-last-mob functionality. |
| 2.6 | Hunt response parsing | (trigger-based) | — | ❌ 0% | No triggers for "You are confident...", "You couldn't find...", "You are almost...", "Right here!" patterns. |
| 2.7 | Where response parsing | (trigger-based) | `wheretarget` trigger (line ~3227) | 🟡 30% | Trigger exists and captures where response, but processing is minimal. No enhanced clickable speedwalk output. |
| 2.8 | Last mob keyword tracking | (state variable) | — | ❌ 0% | No shared `last_mob` state across ht/qw/ak/qs commands. |
| 2.9 | Combat state detection | (abort on combat) | `aard.state` from GMCP `onStatus` | 🟡 50% | State tracking exists (`aard.state == 8` = combat). Not wired to abort hunt/navigation. |

## 3. Campaign Management

| # | SnD Feature | SnD Command | AardwolfMudlet Equivalent | Coverage | Gap Description |
|---|-------------|-------------|--------------------------|----------|-----------------|
| 3.1 | Campaign mob list | `xcp` | — | ❌ 0% | Not implemented. No campaign mob parsing, storage, or display. |
| 3.2 | Campaign type detection | (auto) | — | ❌ 0% | No parsing of `cp check` output to determine area vs room campaign. |
| 3.3 | Campaign mob navigation | `go <n>` (on cp list) | — | ❌ 0% | No campaign-specific navigation. |
| 3.4 | Campaign noexp toggle | (auto) | `onStatus` handler (~line 7676) | 🟡 40% | Toggles noexp based on TNL threshold. But no campaign-aware logic (e.g., noexp before last cp mob). |
| 3.5 | Campaign completion tracking | (state) | — | ❌ 0% | No tracking of killed vs remaining campaign mobs. |
| 3.6 | Campaign mob where lookup | (auto per mob) | — | ❌ 0% | No automated `where` lookup for campaign mobs. |
| 3.7 | Campaign level tracking | `aard.cpLevel` | `aard.cpLevel` exists | 🟡 30% | Variable exists but not wired to campaign management logic. |

## 4. GUI & Display

| # | SnD Feature | SnD Command | AardwolfMudlet Equivalent | Coverage | Gap Description |
|---|-------------|-------------|--------------------------|----------|-----------------|
| 4.1 | GUI framework | (windowing system) | GUIframe v1.4.1 + Geyser + CSSMan | ✅ 100% | Full windowing system with 6 containers, resizable frames. |
| 4.2 | Campaign display window | (SnD panel) | — | ❌ 0% | No campaign/hunt panel. GUIframe ready to host one via `GUIframe.addWindow()`. |
| 4.3 | Search results display | (numbered list) | `echoRoomList*()` functions | 🟡 50% | Displays results with clickable links but no numbered index, no persistent result list. |
| 4.4 | Status bar / info display | (SnD status) | Footer gauges (HP/MN/MV/TNL/Enemy/Align) | 🟡 30% | Gauges exist for vitals. No SnD-specific status (current mob, campaign progress). |
| 4.5 | Color-coded output | (cecho formatting) | `cecho()` used throughout | ✅ 90% | Consistent color output patterns. |
| 4.6 | Clickable output links | (echoLink) | `echoLink()` used in room search results | ✅ 90% | Pattern established for Go/ShowPath/ShowRecallPath links. |
| 4.7 | Audio alerts | (sound on events) | `aard.audioAlert()` used for quest/gquest/war/pk | ✅ 80% | Audio system exists. Can extend to hunt/campaign events. |
| 4.8 | Chat tab routing | (channel display) | `onChannel` → 8 MiniConsoles | ✅ 100% | Fully implemented channel routing. |

## 5. Configuration

| # | SnD Feature | SnD Command | AardwolfMudlet Equivalent | Coverage | Gap Description |
|---|-------------|-------------|--------------------------|----------|-----------------|
| 5.1 | Config system | `xset` | `vconfig` alias + per-character files | ✅ 80% | Robust config with defaults, per-char persistence, clickable UI. Needs SnD-specific keys added. |
| 5.2 | Set area start room | `xset mark` | — | ❌ 0% | No per-area start room concept. |
| 5.3 | Walk/run speed toggle | `xset speed` | — | ❌ 0% | No walk vs run mode toggle. |
| 5.4 | PK flag display | `xset pk` | PK/Scry trigger exists | 🟡 30% | PK scry detection exists. No configurable display toggle for PK flag on/off. |
| 5.5 | Campaign level config | `xset cplvl` | `aard.configDefault.cplvl` exists | ✅ 80% | Config key exists in vconfig system. |
| 5.6 | Campaign XP config | `xset cpexp` | `aard.configDefault.cpexp` exists | ✅ 80% | Config key exists in vconfig system. |
| 5.7 | Attack/debuff commands | `xset attack1/debuff1/debuff2` | `aard.configDefault.attack1/debuff1/debuff2` | ✅ 80% | Config keys exist. Need to wire to SnD combat commands. |
| 5.8 | Help system | `xhelp` | — | ❌ 0% | No help system for SnD commands. |

## 6. Mapper Integration

| # | SnD Feature | SnD Command | AardwolfMudlet Equivalent | Coverage | Gap Description |
|---|-------------|-------------|--------------------------|----------|-----------------|
| 6.1 | Room search by name | (mapper query) | `aard.searchRoom()` / `aard.searchRoomExact()` | ✅ 90% | Cached `searchRoom()` wrapper with "(road)" stripping. |
| 6.2 | Room search by area | (area-filtered) | `aard.searchRoomArea()` | ✅ 90% | Uses `getRoomArea()` for area filtering. |
| 6.3 | Area name lookup | (area ID mapping) | `aard.areaInfo` + `aard.areaIndex` (~295 entries) | ✅ 95% | Comprehensive bidirectional area lookup with level ranges. |
| 6.4 | Path calculation | (shortest path) | `getPath()` + `buildSpeedWalk()` | ✅ 90% | Full path calculation with door handling. |
| 6.5 | Current room tracking | (GMCP) | `aard.map.current_room` via `parseGmcpRoom` | ✅ 95% | Real-time room tracking from GMCP. |
| 6.6 | Zone change detection | (GMCP) | `aard.map:parseGmcpRoom()` zone change logic | ✅ 90% | Zone change detection with `aard.newzone` flag. |
| 6.7 | Room notes | `roomnote` | — | ❌ 0% | Not implemented. Mudlet has `setRoomUserData()` available. |
| 6.8 | Level-filtered room display | (area level ranges) | `echoRoomList()` filters via `aard.areaIndex` level ranges | ✅ 85% | Filters results by level range from areaIndex. |

## 7. Event Handling & GMCP

| # | SnD Feature | SnD Command | AardwolfMudlet Equivalent | Coverage | Gap Description |
|---|-------------|-------------|--------------------------|----------|-----------------|
| 7.1 | GMCP room data | (room info) | `onRoom` → `parseGmcpRoom` | ✅ 95% | Full GMCP room processing with exit linking. |
| 7.2 | GMCP char status | (state/enemy) | `onStatus` handler | ✅ 90% | State, enemy name/pct, alignment tracking. |
| 7.3 | GMCP vitals | (HP/MN/MV) | `onVitals` handler | ✅ 95% | Full vital tracking with gauge updates. |
| 7.4 | GMCP quest data | (quest timer) | `onQuest` handler | ✅ 80% | Quest timer tracking from GMCP. |
| 7.5 | Quest ready notification | (quest available) | `quest` trigger group | ✅ 90% | "You may now quest again" → timer reset + audio. |
| 7.6 | Group data | (party info) | `onGroup` → group gauges | ✅ 90% | Full group member gauge rendering. |
| 7.7 | Campaign GMCP | (campaign data) | — | ❌ 0% | No `gmcp.comm.quest` campaign-specific handling. Needs parsing for campaign start/check/complete. |
| 7.8 | Event-driven architecture | (raise/register) | `raiseEvent()` / `registerAnonymousEventHandler()` | ✅ 100% | Mudlet's native event system used throughout. |

## 8. Policy Compliance

| # | SnD Feature | Requirement | AardwolfMudlet Status | Coverage | Notes |
|---|-------------|-------------|----------------------|----------|-------|
| 8.1 | No auto-kill | Navigation only, no auto-attack | ✅ | N/A | AardwolfMudlet has no auto-kill. SnD must maintain this. |
| 8.2 | No AFK automation | Player must be present | ✅ | N/A | No AFK automation in AardwolfMudlet. SnD must maintain this. |
| 8.3 | Manual kill trigger | Player types kill command | ✅ | N/A | All combat commands are player-initiated. |
| 8.4 | Speedwalk only | Movement automation only | ✅ | N/A | `doSpeedWalk()` is movement only. |
| 8.5 | Telnet 102 AFK detection | Future: detect AFK state | ❌ 0% | Optional. Could use `channel102[100]` if available. |

---

## Summary Statistics

| Category | Total FRs | ✅ Fully | 🟡 Partial | ❌ Missing |
|----------|-----------|----------|------------|-----------|
| Navigation & Room Search | 9 | 2 | 6 | 1 |
| Mob Hunting | 9 | 0 | 3 | 6 |
| Campaign Management | 7 | 0 | 2 | 5 |
| GUI & Display | 8 | 4 | 2 | 2 |
| Configuration | 8 | 3 | 1 | 4 |
| Mapper Integration | 8 | 6 | 0 | 2 |
| Event Handling & GMCP | 8 | 6 | 0 | 2 |
| Policy Compliance | 5 | 4 | 0 | 1 |
| **TOTAL** | **62** | **25 (40%)** | **14 (23%)** | **23 (37%)** |

### Key Takeaway

**40% of SnD features already exist** in AardwolfMudlet — primarily mapper, GMCP, GUI framework, config, and event handling infrastructure. The **37% that's missing** is concentrated in three areas:

1. **Mob Hunting** (ht, ah, ak, qs) — the core SnD loop, entirely new
2. **Campaign Management** (xcp, mob list, tracking) — entirely new
3. **Result Indexing** (go/nx numbered navigation) — enhancement to existing search

This means the SnD extension can focus on **application logic** rather than infrastructure — the hard plumbing is already done.
