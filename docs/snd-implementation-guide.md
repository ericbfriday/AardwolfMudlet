# Search and Destroy — Implementation Guide

> **Purpose**: Technical reference for implementing SnD features within AardwolfMudlet's codebase.
> **Target file**: `aardwolf/aardwolf.xml` (8,754 lines, monolithic Mudlet XML package)
> **Namespace**: `aard.snd.*` — extends the existing `aard` global table

---

## 1. Code Insertion Points

AardwolfMudlet is a single XML file containing all aliases, triggers, scripts, timers, and key bindings. New SnD code must be inserted at specific locations to maintain structural consistency.

### 1.1 Script Section — `aard.snd` Namespace

**Insert after**: Line ~7567 (end of existing `<ScriptGroup name="aard">` children, before GMCP handlers)

**Why here**: All core logic belongs in a script section that initializes early in the package load sequence. The existing script sections establish the `aard` namespace and utility functions; SnD logic follows naturally.

```xml
<ScriptGroup name="snd" isActive="yes">
  <Script name="snd_core" isActive="yes">
    <eventHandlerList/>
    <script><![CDATA[
-- =============================================================
-- Search and Destroy Extension
-- Mob hunting, campaign management, and result navigation
-- =============================================================

aard.snd = aard.snd or {}

-- State: Mob Hunting
aard.snd.lastMob = nil          -- Current mob keyword (string)
aard.snd.huntCount = 0          -- Hunt trick counter (int)
aard.snd.huntDir = nil          -- Last hunt direction (string|nil)
aard.snd.huntStatus = "idle"    -- idle|hunting|found|lost

-- State: Result Navigation
aard.snd.results = {}           -- Indexed results: {vnum, roomName, areaName, areaId}
aard.snd.currentIndex = 0       -- Current go/nx position

-- State: Campaign
aard.snd.campaign = nil         -- nil or {type, mobs, killed, area}
aard.snd.cpParsing = false      -- Flag: currently parsing cp check output

-- -------------------------------------------------------
-- Hunt Trick Logic
-- -------------------------------------------------------

function aard.snd:hunt(keyword)
    if keyword and keyword ~= "" then
        self.lastMob = keyword
        self.huntCount = 1
    else
        if not self.lastMob then
            cecho("\n<yellow>[SnD]<reset> No mob keyword set. Usage: ht <mob>\n")
            return
        end
        self.huntCount = self.huntCount + 1
    end

    local cmd = string.format("hunt %d.%s", self.huntCount, self.lastMob)
    send(cmd)
    self.huntStatus = "hunting"
    cecho(string.format("\n<cyan>[SnD]<reset> %s\n", cmd))
end

function aard.snd:autoHunt()
    if not self.lastMob then
        cecho("\n<yellow>[SnD]<reset> No mob keyword set. Use ht <mob> first.\n")
        return
    end

    -- Abort if in combat
    if aard.state == 8 then
        cecho("\n<red>[SnD]<reset> In combat — auto-hunt aborted.\n")
        return
    end

    if self.huntDir then
        send(self.huntDir)
        -- After moving, hunt again
        local cmd = string.format("hunt %d.%s", self.huntCount, self.lastMob)
        tempTimer(0.5, function() send(cmd) end)
        cecho(string.format("\n<cyan>[SnD]<reset> Moving %s, then %s\n", self.huntDir, cmd))
        self.huntDir = nil  -- Clear after use
    elseif self.huntStatus == "found" then
        cecho("\n<green>[SnD]<reset> Mob is right here!\n")
    else
        cecho("\n<yellow>[SnD]<reset> No hunt direction available. Use ht first.\n")
    end
end

function aard.snd:kill()
    if not self.lastMob then
        cecho("\n<yellow>[SnD]<reset> No mob keyword set.\n")
        return
    end
    local attack = aard.config and aard.config.attack1 or "kill"
    local cmd = string.format("%s %s", attack, self.lastMob)
    send(cmd)
    cecho(string.format("\n<cyan>[SnD]<reset> %s\n", cmd))
end

function aard.snd:quickScan()
    if not self.lastMob then
        cecho("\n<yellow>[SnD]<reset> No mob keyword set.\n")
        return
    end
    send("scan")
    -- Enable temporary trigger to highlight scan results
    -- (created in trigger section, enabled here)
    if exists("snd_scan_highlight", "trigger") > 0 then
        enableTrigger("snd_scan_highlight")
        tempTimer(3, function() disableTrigger("snd_scan_highlight") end)
    end
end

function aard.snd:quickWhere(keyword)
    if keyword and keyword ~= "" then
        self.lastMob = keyword
        self.huntCount = 1  -- Reset counter on new keyword
    end
    if not self.lastMob then
        cecho("\n<yellow>[SnD]<reset> No mob keyword set. Usage: qw <mob>\n")
        return
    end
    send("where " .. self.lastMob)
    -- The existing wheretarget trigger will fire
    -- We enhance it in the trigger section to populate aard.snd.results
end

-- -------------------------------------------------------
-- Result Navigation
-- -------------------------------------------------------

function aard.snd:setResults(results)
    self.results = results or {}
    self.currentIndex = 0
end

function aard.snd:displayResults()
    if #self.results == 0 then
        cecho("\n<yellow>[SnD]<reset> No results to display.\n")
        return
    end
    cecho("\n<cyan>[SnD]<reset> Search Results:\n")
    for i, r in ipairs(self.results) do
        local marker = (i == self.currentIndex) and " >> " or "    "
        cecho(string.format("<white>%s[%d]<reset> %s <dim_grey>(%s)<reset>\n",
            marker, i, r.roomName or "?", r.areaName or "?"))
    end
    cecho(string.format("<dim_grey>    Use: go <n> | nx<reset>\n"))
end

function aard.snd:goToResult(index)
    index = tonumber(index)
    if not index or index < 1 or index > #self.results then
        cecho(string.format("\n<yellow>[SnD]<reset> Invalid index. Range: 1-%d\n", #self.results))
        return
    end
    self.currentIndex = index
    local target = self.results[index]
    if target and target.vnum then
        cecho(string.format("\n<cyan>[SnD]<reset> Navigating to [%d] %s (%s)\n",
            index, target.roomName or "?", target.areaName or "?"))
        gotoRoom(target.vnum)
    else
        cecho("\n<red>[SnD]<reset> No vnum for this result.\n")
    end
end

function aard.snd:nextResult()
    if #self.results == 0 then
        cecho("\n<yellow>[SnD]<reset> No results. Run a search first.\n")
        return
    end
    self.currentIndex = self.currentIndex + 1
    if self.currentIndex > #self.results then
        cecho("\n<yellow>[SnD]<reset> End of results.\n")
        self.currentIndex = #self.results
        return
    end
    self:goToResult(self.currentIndex)
end

-- -------------------------------------------------------
-- Campaign Management
-- -------------------------------------------------------

function aard.snd:parseCampaignStart()
    self.cpParsing = true
    self.campaign = {
        type = nil,         -- "area" or "room"
        mobs = {},          -- {keyword, roomName, areaName, vnum, status}
        killed = {},        -- Set of killed mob keywords
        area = nil,         -- Area name for area campaigns
        total = 0,
        remaining = 0
    }
end

function aard.snd:parseCampaignMob(line)
    if not self.cpParsing or not self.campaign then return end
    -- Parse individual mob lines from cp check output
    -- Format varies: area cp = "mob_keyword" per line
    -- Room cp = "mob_keyword  (Room Name)" per line
    local mob, room = line:match("^%s*(.-)%s+%((.+)%)%s*$")
    if mob and room then
        -- Room campaign
        self.campaign.type = "room"
        table.insert(self.campaign.mobs, {
            keyword = mob:match("^%s*(.-)%s*$"),
            roomName = room,
            status = "alive"
        })
    else
        -- Area campaign — just the mob keyword
        mob = line:match("^%s*(.-)%s*$")
        if mob and mob ~= "" then
            self.campaign.type = self.campaign.type or "area"
            table.insert(self.campaign.mobs, {
                keyword = mob,
                status = "alive"
            })
        end
    end
end

function aard.snd:parseCampaignEnd()
    self.cpParsing = false
    if self.campaign then
        self.campaign.total = #self.campaign.mobs
        self.campaign.remaining = self.campaign.total
        self:displayCampaign()
    end
end

function aard.snd:markMobKilled(keyword)
    if not self.campaign then return end
    for _, mob in ipairs(self.campaign.mobs) do
        if mob.keyword == keyword and mob.status ~= "killed" then
            mob.status = "killed"
            self.campaign.remaining = self.campaign.remaining - 1
            cecho(string.format("\n<green>[SnD]<reset> Campaign mob killed: %s (%d/%d remaining)\n",
                keyword, self.campaign.remaining, self.campaign.total))

            -- Noexp check: if 1 mob remaining and config says auto-noexp
            if self.campaign.remaining == 1 and aard.config and aard.config.snd_cpnoexp == "on" then
                send("noexp")
                cecho("\n<yellow>[SnD]<reset> Last campaign mob — noexp toggled.\n")
            end
            return
        end
    end
end

function aard.snd:displayCampaign()
    if not self.campaign or #self.campaign.mobs == 0 then
        cecho("\n<yellow>[SnD]<reset> No active campaign. Type 'cp check' first.\n")
        return
    end

    cecho(string.format("\n<cyan>[SnD] Campaign<reset> (%s) — %d/%d remaining\n",
        self.campaign.type or "?", self.campaign.remaining, self.campaign.total))

    -- Populate results for go/nx
    self.results = {}
    local idx = 0
    for i, mob in ipairs(self.campaign.mobs) do
        local status_color = mob.status == "killed" and "<dim_grey>" or "<white>"
        local status_icon = mob.status == "killed" and " [KILLED]" or ""
        idx = idx + 1
        cecho(string.format("%s  [%d] %s%s<reset>\n",
            status_color, idx, mob.keyword, status_icon))

        if mob.status ~= "killed" then
            table.insert(self.results, {
                roomName = mob.roomName or mob.keyword,
                areaName = mob.areaName or self.campaign.area or "?",
                vnum = mob.vnum,
                mobKeyword = mob.keyword
            })
        end
    end
    self.currentIndex = 0
    cecho(string.format("<dim_grey>    Use: go <n> | nx | ht <mob><reset>\n"))
end

-- -------------------------------------------------------
-- Help System
-- -------------------------------------------------------

function aard.snd:help(topic)
    local topics = {
        overview = function()
            cecho("\n<cyan>═══ Search and Destroy Help ═══<reset>\n")
            cecho("<white>  Mob Hunting:<reset>\n")
            cecho("    ht [mob]  — Hunt trick (sequential mob hunting)\n")
            cecho("    ah        — Auto hunt (follow hunt trail)\n")
            cecho("    ak        — Awesome kill (attack last mob)\n")
            cecho("    qs        — Quick scan (scan for last mob)\n")
            cecho("    qw <mob>  — Quick where (enhanced where)\n")
            cecho("<white>  Navigation:<reset>\n")
            cecho("    go <n>    — Navigate to numbered result\n")
            cecho("    nx        — Navigate to next result\n")
            cecho("<white>  Campaign:<reset>\n")
            cecho("    xcp       — Show campaign mob list\n")
            cecho("<white>  Config:<reset>\n")
            cecho("    xset mark   — Set area start room\n")
            cecho("    xset speed  — Toggle walk/run\n")
            cecho("    xhelp [cmd] — This help system\n")
            cecho("<cyan>═══════════════════════════════<reset>\n")
        end,
        ht = function()
            cecho("\n<cyan>[SnD] ht — Hunt Trick<reset>\n")
            cecho("  Usage: ht [mob_keyword]\n")
            cecho("  First call: stores mob keyword, sends 'hunt 1.<mob>'\n")
            cecho("  Subsequent calls: increments counter, sends 'hunt 2.<mob>', etc.\n")
            cecho("  New keyword resets counter.\n")
        end,
        ah = function()
            cecho("\n<cyan>[SnD] ah — Auto Hunt<reset>\n")
            cecho("  Usage: ah\n")
            cecho("  Follows the last hunt direction, then hunts again.\n")
            cecho("  Aborts if in combat. Use ht first to set mob.\n")
        end,
        ak = function()
            cecho("\n<cyan>[SnD] ak — Awesome Kill<reset>\n")
            cecho("  Usage: ak\n")
            cecho("  Sends configured attack command on last mob.\n")
            cecho("  Uses vconfig attack1 setting.\n")
        end,
        qs = function()
            cecho("\n<cyan>[SnD] qs — Quick Scan<reset>\n")
            cecho("  Usage: qs\n")
            cecho("  Sends 'scan' and highlights last mob in results.\n")
        end,
        qw = function()
            cecho("\n<cyan>[SnD] qw — Quick Where<reset>\n")
            cecho("  Usage: qw <mob_keyword>\n")
            cecho("  Enhanced 'where' with numbered results.\n")
            cecho("  Use go <n> to navigate to a result.\n")
        end,
    }

    topic = topic and topic:lower() or "overview"
    if topics[topic] then
        topics[topic]()
    else
        cecho(string.format("\n<yellow>[SnD]<reset> Unknown topic: %s. Try: xhelp\n", topic))
    end
end

    ]]></script>
  </Script>
</ScriptGroup>
```

### 1.2 Alias Group — SnD Commands

**Insert after**: Line ~4275 (end of existing alias group, after the `vidblain` alias)

```xml
<AliasGroup name="snd" isActive="yes">

  <!-- ht - Hunt Trick -->
  <Alias name="ht" isActive="yes">
    <regex>^ht(?: (.+))?$</regex>
    <script><![CDATA[
      aard.snd:hunt(matches[2])
    ]]></script>
  </Alias>

  <!-- ah - Auto Hunt -->
  <Alias name="ah" isActive="yes">
    <regex>^ah$</regex>
    <script><![CDATA[
      aard.snd:autoHunt()
    ]]></script>
  </Alias>

  <!-- ak - Awesome Kill -->
  <Alias name="ak" isActive="yes">
    <regex>^ak$</regex>
    <script><![CDATA[
      aard.snd:kill()
    ]]></script>
  </Alias>

  <!-- qs - Quick Scan -->
  <Alias name="qs" isActive="yes">
    <regex>^qs$</regex>
    <script><![CDATA[
      aard.snd:quickScan()
    ]]></script>
  </Alias>

  <!-- qw - Quick Where -->
  <Alias name="qw" isActive="yes">
    <regex>^qw(?: (.+))?$</regex>
    <script><![CDATA[
      aard.snd:quickWhere(matches[2])
    ]]></script>
  </Alias>

  <!-- go - Navigate to result index -->
  <Alias name="snd_go" isActive="yes">
    <regex>^go (\d+)$</regex>
    <script><![CDATA[
      aard.snd:goToResult(matches[2])
    ]]></script>
  </Alias>

  <!-- nx - Next result -->
  <Alias name="nx" isActive="yes">
    <regex>^nx$</regex>
    <script><![CDATA[
      aard.snd:nextResult()
    ]]></script>
  </Alias>

  <!-- xcp - Campaign display -->
  <Alias name="xcp" isActive="yes">
    <regex>^xcp$</regex>
    <script><![CDATA[
      if aard.snd.campaign then
          aard.snd:displayCampaign()
      else
          cecho("\n<cyan>[SnD]<reset> Fetching campaign data...\n")
          send("cp check")
      end
    ]]></script>
  </Alias>

  <!-- xset - SnD configuration -->
  <Alias name="xset" isActive="yes">
    <regex>^xset(?: (\w+)(?: (.+))?)?$</regex>
    <script><![CDATA[
      local setting = matches[2]
      local value = matches[3]

      if not setting then
          cecho("\n<cyan>[SnD] Settings:<reset>\n")
          cecho("  xset mark   — Set area start room (current room)\n")
          cecho("  xset speed  — Toggle walk/run mode\n")
          return
      end

      if setting == "mark" then
          local room = aard.map.current_room
          local area = aard.map.current_zone or "unknown"
          if room then
              aard.config = aard.config or {}
              aard.config.snd_marks = aard.config.snd_marks or {}
              aard.config.snd_marks[area] = room
              cecho(string.format("\n<green>[SnD]<reset> Marked room %s as start for %s\n",
                  tostring(room), area))
          else
              cecho("\n<yellow>[SnD]<reset> No current room detected.\n")
          end

      elseif setting == "speed" then
          aard.config = aard.config or {}
          if aard.config.snd_speed == "run" then
              aard.config.snd_speed = "walk"
          else
              aard.config.snd_speed = "run"
          end
          cecho(string.format("\n<cyan>[SnD]<reset> Speed mode: %s\n", aard.config.snd_speed))

      else
          cecho(string.format("\n<yellow>[SnD]<reset> Unknown setting: %s\n", setting))
      end
    ]]></script>
  </Alias>

  <!-- xhelp - Help system -->
  <Alias name="xhelp" isActive="yes">
    <regex>^xhelp(?: (.+))?$</regex>
    <script><![CDATA[
      aard.snd:help(matches[2])
    ]]></script>
  </Alias>

</AliasGroup>
```

### 1.3 Trigger Group — Hunt & Campaign Response Parsing

**Insert after**: Line ~3600 (after existing trigger groups like `Epics`, `wheretarget`)

```xml
<TriggerGroup name="snd" isActive="yes">

  <!-- Hunt: Direction found (confident) -->
  <Trigger name="snd_hunt_direction" isActive="yes">
    <regex>^You are confident .+ is (\w+) from here\.$</regex>
    <script><![CDATA[
      local dir = matches[2]:lower()
      aard.snd.huntDir = dir
      aard.snd.huntStatus = "hunting"
      cecho(string.format("\n<green>[SnD]<reset> Hunt direction: <white>%s<reset>. Type 'ah' to follow.\n", dir))
    ]]></script>
  </Trigger>

  <!-- Hunt: Direction found (less confident) -->
  <Trigger name="snd_hunt_direction_uncertain" isActive="yes">
    <regex>^You are almost certain .+ is (\w+) from here\.$</regex>
    <script><![CDATA[
      local dir = matches[2]:lower()
      aard.snd.huntDir = dir
      aard.snd.huntStatus = "hunting"
      cecho(string.format("\n<yellow>[SnD]<reset> Hunt direction (uncertain): <white>%s<reset>. Type 'ah' to follow.\n", dir))
    ]]></script>
  </Trigger>

  <!-- Hunt: Mob right here -->
  <Trigger name="snd_hunt_found" isActive="yes">
    <regex>^Right here!$</regex>
    <script><![CDATA[
      aard.snd.huntDir = nil
      aard.snd.huntStatus = "found"
      cecho("\n<green>[SnD]<reset> Mob is <white>RIGHT HERE<reset>! Type 'ak' to attack.\n")
      if aard.audioAlert then aard.audioAlert() end
    ]]></script>
  </Trigger>

  <!-- Hunt: Not found in area -->
  <Trigger name="snd_hunt_notfound" isActive="yes">
    <regex>^No one in this area by that name\.$</regex>
    <script><![CDATA[
      aard.snd.huntDir = nil
      aard.snd.huntStatus = "lost"
      cecho("\n<red>[SnD]<reset> Mob not found in this area.\n")
    ]]></script>
  </Trigger>

  <!-- Hunt: Can't find anywhere -->
  <Trigger name="snd_hunt_nowhere" isActive="yes">
    <regex>^You couldn't find .+ anywhere\.$</regex>
    <script><![CDATA[
      aard.snd.huntDir = nil
      aard.snd.huntStatus = "lost"
      cecho("\n<red>[SnD]<reset> Mob cannot be found anywhere.\n")
    ]]></script>
  </Trigger>

  <!-- Hunt: Unable to hunt -->
  <Trigger name="snd_hunt_unable" isActive="yes">
    <regex>^You seem unable to hunt anyone\.$</regex>
    <script><![CDATA[
      aard.snd.huntDir = nil
      aard.snd.huntStatus = "idle"
      cecho("\n<yellow>[SnD]<reset> Hunt skill unavailable.\n")
    ]]></script>
  </Trigger>

  <!-- Campaign: Target killed -->
  <Trigger name="snd_cp_kill" isActive="yes">
    <regex>^Congratulations, that was one of your campaign targets!$</regex>
    <script><![CDATA[
      if aard.snd.lastMob and aard.snd.campaign then
          aard.snd:markMobKilled(aard.snd.lastMob)
      end
    ]]></script>
  </Trigger>

  <!-- Campaign: Complete -->
  <Trigger name="snd_cp_complete" isActive="yes">
    <regex>^You have completed your campaign\.$</regex>
    <script><![CDATA[
      aard.snd.campaign = nil
      cecho("\n<green>[SnD]<reset> Campaign complete!\n")
      if aard.audioAlert then aard.audioAlert() end
    ]]></script>
  </Trigger>

  <!-- Scan highlight (disabled by default, enabled by qs) -->
  <Trigger name="snd_scan_highlight" isActive="no">
    <regex>.</regex>
    <type>substring</type>
    <script><![CDATA[
      if aard.snd.lastMob and line:lower():find(aard.snd.lastMob:lower()) then
          selectString(line, 1)
          fg("yellow")
          bg("black")
          resetFormat()
      end
    ]]></script>
  </Trigger>

</TriggerGroup>
```

---

## 2. Integration with Existing Code

### 2.1 Enhancing `aard.roomFind()` for Result Indexing

The existing `aard.roomFind()` and `aard.roomFindArea()` functions (lines ~6650-6750) display results with clickable links. To add numbered indexing:

**Modification approach**: Wrap or extend the existing functions to populate `aard.snd.results` while preserving backward compatibility.

```lua
-- Store original function reference
local _original_roomFind = aard.roomFind

-- Enhanced version
function aard.roomFind(query)
    -- Call original for display
    _original_roomFind(query)

    -- Also populate aard.snd.results
    local rooms = aard.searchRoom(query) or {}
    aard.snd.results = {}
    for vnum, name in pairs(rooms) do
        local areaId = getRoomArea(vnum)
        local areaName = getRoomAreaName(areaId) or "?"
        table.insert(aard.snd.results, {
            vnum = vnum,
            roomName = name,
            areaName = areaName,
            areaId = areaId
        })
    end
    aard.snd.currentIndex = 0
end
```

**Note**: The exact modification depends on how `aard.roomFind()` iterates results. The wrapper pattern preserves existing behavior while adding indexing.

### 2.2 Enhancing the `wheretarget` Trigger

The existing `wheretarget` trigger (line ~3227) captures `where` command output. Enhance it to populate `aard.snd.results`:

```lua
-- Inside wheretarget trigger handler, after existing logic:
if aard.snd.lastMob then
    -- Parse where response lines for room/area info
    -- Each "where" result line typically shows: "mob_name is in Room Name (Area)"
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
                break  -- Take first match
            end
        end
    end
end
```

### 2.3 Adding SnD Config Keys to `vconfig`

**Location**: Line ~4452 (inside `aard.configDefault` table)

Add these keys:

```lua
-- Add to aard.configDefault table:
snd_cpnoexp = "on",       -- Auto-noexp on last campaign mob
snd_speed = "run",        -- walk|run mode
snd_huntmode = "single",  -- single|auto hunt step mode
```

The `snd_marks` table (per-area start rooms) should be saved separately since it's a nested table, not a simple string value. Save it alongside the existing `config-{charname}.lua` file.

### 2.4 Combat State Abort

The existing `aard.state` (from GMCP `onStatus` handler, line ~7676) tracks character state. Wire it to abort hunt operations:

```lua
-- In the onStatus handler, add:
if aard.state == 8 then  -- Combat
    if aard.snd.huntStatus == "hunting" then
        aard.snd.huntDir = nil
        aard.snd.huntStatus = "idle"
        cecho("\n<red>[SnD]<reset> Entered combat — hunt aborted.\n")
    end
end
```

---

## 3. Campaign Check Parsing Strategy

Campaign parsing is the most complex trigger logic. The `cp check` output varies by campaign type:

### 3.1 Area Campaign Format
```
You still have to kill 5 mobs in Aardwolf Academy.
  a kobold guard
  a mean-looking gnome
  a small rat
  a training dummy
  an academy student
```

### 3.2 Room Campaign Format
```
You still have to kill:
  a kobold guard             (Guard Room)
  a mean-looking gnome       (Gnome Workshop)
  a small rat                (Cellar)
```

### 3.3 Parsing Implementation

Use a multi-line trigger approach:
1. **Start trigger**: Match "You still have to kill" header line → set `aard.snd.cpParsing = true`
2. **Line trigger**: While `cpParsing`, capture each indented mob line → call `parseCampaignMob()`
3. **End trigger**: Blank line or next prompt → set `cpParsing = false`, call `parseCampaignEnd()`

Alternatively, use a single trigger with `multiline` matching if Mudlet supports it for this pattern.

---

## 4. GUI Panel Implementation

### 4.1 Campaign Panel

Use GUIframe to add a campaign display panel:

```lua
-- In guiLoad() or via a lazy-init pattern:
function aard.snd:createGUI()
    if self.gui then return end  -- Already created

    self.gui = {}
    -- Create a MiniConsole for campaign display
    self.gui.cpWindow = Geyser.MiniConsole:new({
        name = "sndCampaign",
        x = 0, y = 0,
        width = "100%", height = "100%",
        autoWrap = true,
        fontSize = 9,
    })

    -- Add to GUIframe container
    -- Option A: Add to bottomleft
    -- Option B: Create a new tabbed section
    -- The exact container depends on GUIframe's current layout
end
```

**Note**: The GUI panel is Phase 3. The exact layout should be determined during implementation based on GUIframe's available container space. The existing `bottomright` hosts chat tabs; `bottomleft` or a new tabbed section would be appropriate.

---

## 5. File Organization

Since AardwolfMudlet is a monolithic XML, all code lives in `aardwolf.xml`. For development workflow:

### 5.1 Development Branch Strategy
```
master (upstream)
  └── snd/phase-1 (hunt trick + triggers)
      └── snd/phase-2 (result indexing)
          └── snd/phase-3 (campaign management)
              └── snd/phase-4 (config + polish)
```

### 5.2 Insertion Order in XML
```
aardwolf.xml structure:
├── TriggerGroup "aard"
│   ├── ... existing triggers ...
│   └── TriggerGroup "snd"          ← NEW (Phase 1)
│       ├── snd_hunt_direction
│       ├── snd_hunt_found
│       ├── snd_hunt_notfound
│       ├── snd_cp_kill              ← Phase 3
│       └── snd_scan_highlight
├── AliasGroup "aard"
│   ├── ... existing aliases ...
│   └── AliasGroup "snd"            ← NEW (Phase 1)
│       ├── ht
│       ├── ah, ak, qs, qw
│       ├── snd_go, nx               ← Phase 2
│       ├── xcp                      ← Phase 3
│       └── xset, xhelp              ← Phase 4
├── ScriptGroup "aard"
│   ├── ... existing scripts ...
│   └── ScriptGroup "snd"           ← NEW (Phase 1)
│       └── snd_core (all aard.snd logic)
└── ... existing GMCP handlers, key bindings ...
```

---

## 6. Testing Strategy

### 6.1 Manual Testing Checklist

**Phase 1:**
- [ ] `ht goblin` → sends "hunt 1.goblin", stores lastMob
- [ ] `ht` (no arg) → sends "hunt 2.goblin" (increments)
- [ ] `ht rat` → sends "hunt 1.rat" (resets counter)
- [ ] Hunt direction trigger fires on game response
- [ ] `ah` follows direction, then re-hunts
- [ ] `ah` aborts when in combat (aard.state == 8)
- [ ] `ak` sends configured attack command
- [ ] `qs` sends scan, highlights mob name
- [ ] `qw goblin` sends "where goblin", stores lastMob
- [ ] No existing aliases/triggers broken

**Phase 2:**
- [ ] `rf academy` shows numbered results
- [ ] `go 3` navigates to third result
- [ ] `nx` advances to next result
- [ ] `rfa` also populates results
- [ ] Results persist between commands until new search

**Phase 3:**
- [ ] `cp check` output parsed correctly (area campaign)
- [ ] `cp check` output parsed correctly (room campaign)
- [ ] `xcp` displays mob list with status
- [ ] Campaign kill trigger marks mob as killed
- [ ] `go <n>` works on campaign mob list
- [ ] Noexp toggled on last mob (when configured)

### 6.2 Regression Testing
- [ ] All existing numpad bindings still work
- [ ] `runto` and `rt` still work
- [ ] `where` command still works (wheretarget trigger)
- [ ] `rf` and `rfa` still produce clickable links
- [ ] `vconfig` still loads/saves correctly
- [ ] GUI layout unchanged
- [ ] GMCP handlers still fire correctly

---

## 7. Naming Collision Prevention

### 7.1 Alias Names
The `go` command is risky — it could conflict with the game's `go` command or user habits. Mitigation:
- Use regex `^go (\d+)$` — only matches `go` followed by a number
- The Mudlet game command `go` without a number will pass through
- Alternative: Use `sgo` or `xgo` prefix if collision is a problem

### 7.2 Trigger Names
All trigger names prefixed with `snd_` to avoid collision with existing triggers.

### 7.3 Namespace
All state under `aard.snd.*` — no pollution of the top-level `aard` namespace beyond this single sub-table.

---

## 8. Known Limitations & Future Work

1. **Campaign parsing is fragile** — Depends on exact game output format. If Aardwolf changes `cp check` output, triggers need updating.
2. **Where response parsing** — The `where` command output format may vary. Initial implementation handles the common case; edge cases may need additional patterns.
3. **Auto-hunt policy gray area** — The `ah` command with timer-based sequential movement approaches policy boundaries. Default to single-step mode; continuous mode should be opt-in and clearly documented.
4. **Monolithic XML workflow** — All changes in one file means merge conflicts are likely. Keep commits atomic and well-documented.
5. **No formal test framework** — Testing is manual. Consider adding a `aard.snd:selfTest()` function that validates state management without game connection.

---

## Appendix: Quick Reference

### State Variables
| Variable | Type | Purpose |
|----------|------|---------|
| `aard.snd.lastMob` | string\|nil | Current mob keyword |
| `aard.snd.huntCount` | int | Hunt trick counter |
| `aard.snd.huntDir` | string\|nil | Last hunt direction |
| `aard.snd.huntStatus` | string | idle\|hunting\|found\|lost |
| `aard.snd.results` | table | Indexed search results |
| `aard.snd.currentIndex` | int | Current result index |
| `aard.snd.campaign` | table\|nil | Active campaign data |
| `aard.snd.cpParsing` | bool | Currently parsing cp check |

### Config Keys (vconfig)
| Key | Default | Purpose |
|-----|---------|---------|
| `snd_cpnoexp` | "on" | Auto-noexp on last cp mob |
| `snd_speed` | "run" | walk\|run mode |
| `snd_huntmode` | "single" | single\|auto hunt stepping |
| `snd_marks` | {} | Per-area start rooms |
