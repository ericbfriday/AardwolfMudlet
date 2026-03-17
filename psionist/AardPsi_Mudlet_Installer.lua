-- AardPsi Mudlet Installer
-- Drop this into a single Mudlet script, save it, and it will install/update
-- a psionicist helper package for Aardwolf using GMCP vitals/status data.

AardPsi = AardPsi or {}

AardPsi.meta = {
  name = "AardPsi",
  version = "0.1.0",
  author = "OpenAI",
  mud = "Aardwolf",
}

AardPsi.root = "AardPsi"
AardPsi.groupNames = {
  aliases = "AardPsi/Aliases",
  triggers = "AardPsi/Triggers",
  timers = "AardPsi/Timers",
  scripts = "AardPsi/Scripts",
}

AardPsi.state = AardPsi.state or {
  target = "",
  inCombat = false,
  autoBuff = true,
  autoMana = true,
  useBigBuffs = false,
  mode = "standard",
  hp = 0,
  maxhp = 1,
  mana = 0,
  maxmana = 1,
  moves = 0,
  maxmoves = 1,
  enemy = "",
  enemyPct = 0,
  charState = 0,
  pos = "",
  lastActionAt = 0,
  lastAction = "",
  installed = false,
}

AardPsi.modes = {
  conserve = {
    manaMeditate = 45,
    manaCannibalize = 60,
    manaChannel = 75,
    reserveFloor = 500,
    bigBuffMin = 85,
  },
  standard = {
    manaMeditate = 35,
    manaCannibalize = 55,
    manaChannel = 70,
    reserveFloor = 350,
    bigBuffMin = 80,
  },
  aggressive = {
    manaMeditate = 25,
    manaCannibalize = 45,
    manaChannel = 65,
    reserveFloor = 250,
    bigBuffMin = 75,
  },
}

AardPsi.buffState = AardPsi.buffState or {
  ["flesh armor"] = false,
  ["inertial barrier"] = false,
  ["energy shield"] = false,
  ["thought shield"] = false,
  ["intellect fortress"] = false,
  ["displacement"] = false,
  ["combat mind"] = false,
  ["accelerate"] = false,
  ["heighten senses"] = false,
  ["globe of invulnerability"] = false,
  ["holy mirror"] = false,
  ["ectoplasmic form"] = false,
  ["lightspeed"] = false,
}

AardPsi.buffCosts = {
  ["flesh armor"] = 50,
  ["inertial barrier"] = 20,
  ["energy shield"] = 120,
  ["thought shield"] = 25,
  ["intellect fortress"] = 45,
  ["displacement"] = 35,
  ["combat mind"] = 50,
  ["accelerate"] = 30,
  ["heighten senses"] = 10,
  ["globe of invulnerability"] = 200,
  ["holy mirror"] = 120,
  ["ectoplasmic form"] = 40,
  ["lightspeed"] = 50,
  ["channel energy"] = 80,
  ["psychic healing"] = 15,
  ["cell adjustment"] = 15,
}

AardPsi.coreBuffs = {
  "flesh armor",
  "inertial barrier",
  "energy shield",
  "thought shield",
  "intellect fortress",
  "displacement",
  "combat mind",
  "accelerate",
  "heighten senses",
}

AardPsi.bigBuffs = {
  "globe of invulnerability",
  "holy mirror",
  "ectoplasmic form",
  "lightspeed",
}

AardPsi.buffWearoffPatterns = {
  ["flesh armor"] = {"flesh armor wears off"},
  ["inertial barrier"] = {"inertial barrier fades"},
  ["energy shield"] = {"energy shield flickers and dies", "energy shield fades"},
  ["thought shield"] = {"thought shield fades"},
  ["intellect fortress"] = {"intellect fortress fades"},
  ["displacement"] = {"displacement fades", "no longer displaced"},
  ["combat mind"] = {"combat mind fades"},
  ["accelerate"] = {"no longer feel accelerated", "accelerate wears off"},
  ["heighten senses"] = {"heightened senses fade", "heighten senses fades"},
  ["globe of invulnerability"] = {"globe of invulnerability fades", "globe fades"},
  ["holy mirror"] = {"holy mirror shatters", "holy mirror fades"},
  ["ectoplasmic form"] = {"ectoplasmic form fades", "no longer ectoplasmic"},
  ["lightspeed"] = {"lightspeed fades", "no longer moving at lightspeed"},
}

local function apNow()
  return os.clock()
end

function AardPsi.echo(msg, color)
  color = color or "DeepSkyBlue"
  cecho(string.format("\n<%s>[AardPsi]<white> %s\n", color, msg))
end

function AardPsi.trim(s)
  return (s:gsub("^%s+", ""):gsub("%s+$", ""))
end

function AardPsi.currentMode()
  return AardPsi.modes[AardPsi.state.mode] or AardPsi.modes.standard
end

function AardPsi.hpPct()
  return math.floor((AardPsi.state.hp / math.max(1, AardPsi.state.maxhp)) * 100)
end

function AardPsi.manaPct()
  return math.floor((AardPsi.state.mana / math.max(1, AardPsi.state.maxmana)) * 100)
end

function AardPsi.isActiveState()
  local s = tonumber(AardPsi.state.charState or 0) or 0
  return s == 3 or s == 8 or s == 11 or s == 12
end

function AardPsi.readyToAct(minDelay)
  minDelay = minDelay or 1.2
  return (apNow() - (AardPsi.state.lastActionAt or 0)) >= minDelay
end

function AardPsi.recordAction(label)
  AardPsi.state.lastActionAt = apNow()
  AardPsi.state.lastAction = label or ""
end

function AardPsi.safeSend(cmd, label)
  if not AardPsi.isActiveState() then return false end
  if not AardPsi.readyToAct() then return false end
  send(cmd)
  AardPsi.recordAction(label or cmd)
  return true
end

function AardPsi.canAfford(spell, reserve)
  local cost = AardPsi.buffCosts[spell] or 0
  reserve = reserve or 0
  return AardPsi.state.mana >= (cost + reserve)
end

function AardPsi.setTarget(target)
  target = AardPsi.trim(target or "")
  AardPsi.state.target = target
  if target ~= "" then
    AardPsi.echo("Target set to: " .. target, "PaleGreen")
  else
    AardPsi.echo("Target cleared.", "Orange")
  end
end

function AardPsi.cast(spell, target)
  local cmd = "cast " .. spell
  if target and target ~= "" then
    cmd = cmd .. " " .. target
  end
  return AardPsi.safeSend(cmd, "cast:" .. spell)
end

function AardPsi.markBuff(spell, active)
  if AardPsi.buffState[spell] ~= nil then
    AardPsi.buffState[spell] = active and true or false
  end
end

function AardPsi.requestGMCPRefresh()
  send("protocols gmcp sendchar")
  send("protocols gmcp sendmax")
  send("protocols gmcp sendstatus")
  send("protocols gmcp sendvitals")
  AardPsi.echo("Requested GMCP refresh from Aardwolf.", "PaleGreen")
end

function AardPsi.resetBuffs(value)
  for spell, _ in pairs(AardPsi.buffState) do
    AardPsi.buffState[spell] = value and true or false
  end
end

function AardPsi.statusLine()
  return string.format(
    "Mode=%s | AutoBuff=%s | AutoMana=%s | BigBuffs=%s | HP=%d/%d (%d%%) | Mana=%d/%d (%d%%) | Combat=%s | Enemy=%s | Target=%s",
    AardPsi.state.mode,
    tostring(AardPsi.state.autoBuff),
    tostring(AardPsi.state.autoMana),
    tostring(AardPsi.state.useBigBuffs),
    AardPsi.state.hp, AardPsi.state.maxhp, AardPsi.hpPct(),
    AardPsi.state.mana, AardPsi.state.maxmana, AardPsi.manaPct(),
    tostring(AardPsi.state.inCombat),
    AardPsi.state.enemy ~= "" and AardPsi.state.enemy or "-",
    AardPsi.state.target ~= "" and AardPsi.state.target or "-"
  )
end

function AardPsi.showStatus()
  AardPsi.echo(AardPsi.statusLine(), "LightSkyBlue")
end

function AardPsi.setMode(mode)
  mode = tostring(mode or ""):lower()
  if not AardPsi.modes[mode] then
    AardPsi.echo("Unknown mode. Use conserve, standard, or aggressive.", "OrangeRed")
    return
  end
  AardPsi.state.mode = mode
  AardPsi.echo("Mode set to " .. mode .. ".", "PaleGreen")
end

function AardPsi.toggle(flag)
  if flag == "autobuff" then
    AardPsi.state.autoBuff = not AardPsi.state.autoBuff
    AardPsi.echo("AutoBuff = " .. tostring(AardPsi.state.autoBuff), "PaleGreen")
  elseif flag == "automana" then
    AardPsi.state.autoMana = not AardPsi.state.autoMana
    AardPsi.echo("AutoMana = " .. tostring(AardPsi.state.autoMana), "PaleGreen")
  elseif flag == "bigbuffs" then
    AardPsi.state.useBigBuffs = not AardPsi.state.useBigBuffs
    AardPsi.echo("Big buffs = " .. tostring(AardPsi.state.useBigBuffs), "PaleGreen")
  end
end

function AardPsi.nextMissing(buffList)
  for _, spell in ipairs(buffList) do
    if AardPsi.buffState[spell] == false then
      return spell
    end
  end
  return nil
end

function AardPsi.rebuffCore(force)
  if not force and not AardPsi.state.autoBuff then return false end
  if AardPsi.state.inCombat then return false end
  local reserve = AardPsi.currentMode().reserveFloor
  local spell = AardPsi.nextMissing(AardPsi.coreBuffs)
  if not spell then return false end
  if not AardPsi.canAfford(spell, reserve) then return false end
  local ok = AardPsi.cast(spell)
  if ok then
    AardPsi.markBuff(spell, true)
    AardPsi.echo("Rebuffing: " .. spell)
  end
  return ok
end

function AardPsi.rebuffBig(force)
  if not AardPsi.state.useBigBuffs then return false end
  if not force and not AardPsi.state.autoBuff then return false end
  if AardPsi.state.inCombat then return false end
  local mode = AardPsi.currentMode()
  if AardPsi.manaPct() < mode.bigBuffMin then return false end
  local spell = AardPsi.nextMissing(AardPsi.bigBuffs)
  if not spell then return false end
  if not AardPsi.canAfford(spell, mode.reserveFloor) then return false end
  local ok = AardPsi.cast(spell)
  if ok then
    AardPsi.markBuff(spell, true)
    AardPsi.echo("Rebuffing big buff: " .. spell)
  end
  return ok
end

function AardPsi.emergencyHeal()
  local hpPct = AardPsi.hpPct()
  local manaPct = AardPsi.manaPct()

  if hpPct <= 35 and AardPsi.canAfford("psychic healing", 0) then
    return AardPsi.safeSend("cast psychic healing", "psychic healing")
  end

  if hpPct <= 55 and AardPsi.canAfford("cell adjustment", 0) then
    return AardPsi.safeSend("cast cell adjustment", "cell adjustment")
  end

  if manaPct <= 20 and hpPct >= 65 then
    return AardPsi.safeSend("cannibalize", "cannibalize")
  end

  return false
end

function AardPsi.manaRecover()
  if not AardPsi.state.autoMana then return false end
  if AardPsi.state.inCombat then return false end
  local mode = AardPsi.currentMode()
  local hpPct = AardPsi.hpPct()
  local manaPct = AardPsi.manaPct()

  if manaPct <= mode.manaMeditate then
    return AardPsi.safeSend("meditate", "meditate")
  end

  if manaPct <= mode.manaCannibalize and hpPct >= 70 then
    return AardPsi.safeSend("cannibalize", "cannibalize")
  end

  if manaPct <= mode.manaChannel and AardPsi.canAfford("channel energy", 0) then
    return AardPsi.safeSend("cast channel energy", "channel energy")
  end

  return false
end

function AardPsi.combatSafety()
  if not AardPsi.state.inCombat then return false end
  if AardPsi.emergencyHeal() then return true end

  local reserve = AardPsi.currentMode().reserveFloor
  if AardPsi.buffState["energy shield"] == false and AardPsi.canAfford("energy shield", reserve) then
    if AardPsi.cast("energy shield") then
      AardPsi.markBuff("energy shield", true)
      return true
    end
  end

  if AardPsi.buffState["displacement"] == false and AardPsi.canAfford("displacement", reserve) then
    if AardPsi.cast("displacement") then
      AardPsi.markBuff("displacement", true)
      return true
    end
  end

  return false
end

function AardPsi.tick()
  if not AardPsi.state.installed then return end
  if not AardPsi.isActiveState() then return end
  if AardPsi.combatSafety() then return end
  if AardPsi.manaRecover() then return end
  if AardPsi.rebuffCore(false) then return end
  if AardPsi.rebuffBig(false) then return end
end

function AardPsi.handleVitals()
  local g = gmcp and gmcp.char and gmcp.char.vitals or gmcp and gmcp.Char and gmcp.Char.Vitals
  if not g then return end
  AardPsi.state.hp = tonumber(g.hp or AardPsi.state.hp) or AardPsi.state.hp
  AardPsi.state.mana = tonumber(g.mana or AardPsi.state.mana) or AardPsi.state.mana
  AardPsi.state.moves = tonumber(g.moves or AardPsi.state.moves) or AardPsi.state.moves
end

function AardPsi.handleMaxstats()
  local g = gmcp and gmcp.char and gmcp.char.maxstats or gmcp and gmcp.Char and gmcp.Char.Maxstats
  if not g then return end
  AardPsi.state.maxhp = tonumber(g.maxhp or AardPsi.state.maxhp) or AardPsi.state.maxhp
  AardPsi.state.maxmana = tonumber(g.maxmana or AardPsi.state.maxmana) or AardPsi.state.maxmana
  AardPsi.state.maxmoves = tonumber(g.maxmoves or AardPsi.state.maxmoves) or AardPsi.state.maxmoves
end

function AardPsi.handleStatus()
  local g = gmcp and gmcp.char and gmcp.char.status or gmcp and gmcp.Char and gmcp.Char.Status
  if not g then return end
  AardPsi.state.charState = tonumber(g.state or AardPsi.state.charState) or AardPsi.state.charState
  AardPsi.state.pos = tostring(g.pos or AardPsi.state.pos or "")
  AardPsi.state.enemy = tostring(g.enemy or "")
  AardPsi.state.enemyPct = tonumber(g.enemypct or AardPsi.state.enemyPct) or AardPsi.state.enemyPct
  AardPsi.state.inCombat = (AardPsi.state.charState == 8) or (AardPsi.state.enemy ~= "")
end

function AardPsi.handleConnect()
  tempTimer(1.0, function()
    AardPsi.requestGMCPRefresh()
  end)
end

function AardPsi.markBuffLost(spell)
  AardPsi.markBuff(spell, false)
  AardPsi.echo("Lost buff: " .. spell, "Orange")
end

function AardPsi.ensureGroup(name, itemtype, parent)
  if exists(name, itemtype) == 0 then
    permGroup(name, itemtype, parent or "")
  end
end

function AardPsi.ensureAlias(name, parent, pattern, script)
  if exists(name, "alias") == 0 then
    permAlias(name, parent, pattern, script)
  end
end

function AardPsi.ensureTrigger(name, parent, patterns, script)
  if exists(name, "trigger") == 0 then
    permRegexTrigger(name, parent, patterns, script)
  end
end

function AardPsi.ensureTimer(name, parent, seconds, script)
  if exists(name, "timer") == 0 then
    permTimer(name, parent, seconds, script)
    enableTimer(name)
  end
end

function AardPsi.createGroups()
  AardPsi.ensureGroup(AardPsi.root, "script", "")
  AardPsi.ensureGroup(AardPsi.groupNames.aliases, "alias", "")
  AardPsi.ensureGroup(AardPsi.groupNames.triggers, "trigger", "")
  AardPsi.ensureGroup(AardPsi.groupNames.timers, "timer", "")
  AardPsi.ensureGroup(AardPsi.groupNames.scripts, "script", "")
end

function AardPsi.createAliases()
  local p = AardPsi.groupNames.aliases

  AardPsi.ensureAlias("AardPsi Target", p, "^pt (.+)$", [[AardPsi.setTarget(matches[2])]])
  AardPsi.ensureAlias("AardPsi Clear Target", p, "^pt$", [[AardPsi.setTarget("")]])
  AardPsi.ensureAlias("AardPsi AutoBuff", p, "^autobuff$", [[AardPsi.toggle("autobuff")]])
  AardPsi.ensureAlias("AardPsi AutoMana", p, "^automana$", [[AardPsi.toggle("automana")]])
  AardPsi.ensureAlias("AardPsi Big Buffs", p, "^bigbuffs$", [[AardPsi.toggle("bigbuffs")]])
  AardPsi.ensureAlias("AardPsi Status", p, "^psistate$", [[AardPsi.showStatus()]])
  AardPsi.ensureAlias("AardPsi Mode", p, "^psimode (conserve|standard|aggressive)$", [[AardPsi.setMode(matches[2])]])
  AardPsi.ensureAlias("AardPsi Rebuff", p, "^psirebuff$", [[AardPsi.rebuffCore(true); AardPsi.rebuffBig(true)]])
  AardPsi.ensureAlias("AardPsi Refresh", p, "^psirequest$", [[AardPsi.requestGMCPRefresh()]])
  AardPsi.ensureAlias("AardPsi Buffscan All On", p, "^psibuffs on$", [[AardPsi.resetBuffs(true); AardPsi.echo("Marked all tracked buffs as ON.", "PaleGreen")]])
  AardPsi.ensureAlias("AardPsi Buffscan All Off", p, "^psibuffs off$", [[AardPsi.resetBuffs(false); AardPsi.echo("Marked all tracked buffs as OFF.", "Orange")]])

  AardPsi.ensureAlias("AardPsi Prep", p, "^prep$", [[
AardPsi.safeSend("cast flesh armor", "prep")
send("cast inertial barrier")
send("cast energy shield")
send("cast intellect fortress")
send("cast thought shield")
send("cast displacement")
send("cast combat mind")
send("cast accelerate")
send("cast heighten senses")
AardPsi.resetBuffs(false)
]])

  AardPsi.ensureAlias("AardPsi PrepBig", p, "^prepbig$", [[
send("cast globe of invulnerability")
send("cast holy mirror")
send("cast ectoplasmic form")
send("cast lightspeed")
]])

  AardPsi.ensureAlias("AardPsi Lock", p, "^lock$", [[
local t = AardPsi.state.target
if t == "" then AardPsi.echo("No target set. Use: pt <target>", "OrangeRed") return end
send("cast mind freeze " .. t)
send("cast psychosis " .. t)
send("cast panic " .. t)
send("cast spasm " .. t)
]])

  AardPsi.ensureAlias("AardPsi Psi", p, "^psi$", [[
local t = AardPsi.state.target
if t == "" then AardPsi.echo("No target set. Use: pt <target>", "OrangeRed") return end
send("cast neural overload " .. t)
send("cast megablast " .. t)
send("cast psionic blast " .. t)
send("cast ultrablast " .. t)
]])

  AardPsi.ensureAlias("AardPsi Burst", p, "^burst$", [[
local t = AardPsi.state.target
if t == "" then AardPsi.echo("No target set. Use: pt <target>", "OrangeRed") return end
send("cast neural overload " .. t)
send("cast megablast " .. t)
send("cast ultrablast " .. t)
send("cast detonate " .. t)
]])

  AardPsi.ensureAlias("AardPsi Fin", p, "^fin$", [[
local t = AardPsi.state.target
if t == "" then AardPsi.echo("No target set. Use: pt <target>", "OrangeRed") return end
send("cast disintegrate " .. t)
send("cast desolation")
]])

  AardPsi.ensureAlias("AardPsi AOE", p, "^aoe$", [[
local t = AardPsi.state.target
send("cast death field")
if t ~= "" then send("cast detonate " .. t) end
send("cast desolation")
]])

  AardPsi.ensureAlias("AardPsi Heal", p, "^heal$", [[
send("cast psychic healing")
send("cast cell adjustment")
send("cast biofeedback")
]])

  AardPsi.ensureAlias("AardPsi Mana", p, "^mana$", [[
send("meditate")
send("cannibalize")
send("cast channel energy")
]])

  AardPsi.ensureAlias("AardPsi Panic Escape", p, "^panic$", [[
local t = AardPsi.state.target
send("cast ectoplasmic form")
if t ~= "" then send("cast panic " .. t) end
send("recall")
]])
end

function AardPsi.createTriggers()
  local p = AardPsi.groupNames.triggers
  local idx = 0
  for spell, pats in pairs(AardPsi.buffWearoffPatterns) do
    idx = idx + 1
    local code = string.format([[AardPsi.markBuffLost(%q)]], spell)
    AardPsi.ensureTrigger("AardPsi Buff Wearoff " .. idx, p, pats, code)
  end
end

function AardPsi.createTimers()
  local p = AardPsi.groupNames.timers
  AardPsi.ensureTimer("AardPsi Tick", p, 2.5, [[AardPsi.tick()]])
end

function AardPsi.registerEvents()
  registerNamedEventHandler("AardPsi", "Vitals", "gmcp.Char.Vitals", AardPsi.handleVitals)
  registerNamedEventHandler("AardPsi", "Maxstats", "gmcp.Char.Maxstats", AardPsi.handleMaxstats)
  registerNamedEventHandler("AardPsi", "Status", "gmcp.Char.Status", AardPsi.handleStatus)
  registerNamedEventHandler("AardPsi", "Connect", "sysConnectionEvent", AardPsi.handleConnect)
end

function AardPsi.install()
  AardPsi.createGroups()
  AardPsi.createAliases()
  AardPsi.createTriggers()
  AardPsi.createTimers()
  AardPsi.registerEvents()
  AardPsi.state.installed = true
  AardPsi.echo("Installed. Use psistate, autobuff, automana, bigbuffs, psimode <mode>, pt <target>.", "PaleGreen")
  tempTimer(0.5, function() AardPsi.requestGMCPRefresh() end)
end

function AardPsi.help()
  AardPsi.echo("Commands: pt <target>, pt, prep, prepbig, lock, psi, burst, fin, aoe, heal, mana, panic, autobuff, automana, bigbuffs, psimode <conserve|standard|aggressive>, psistate, psirebuff, psirequest, psibuffs on/off", "LightSkyBlue")
end

AardPsi.install()
