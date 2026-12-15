-- ================================================================
-- AardwolfMudlet Research Verification Script
-- Run this in Mudlet's command line after connecting to Aardwolf.
-- It sends in-game commands and captures output for each research task.
--
-- USAGE: Copy-paste each section into Mudlet's command line one at a time.
-- Wait for output, then copy the MUD's response.
-- ================================================================

-- ============================================================
-- R2: Confirm tick interval (~45s?)
-- METHOD: Log timestamps on 3 consecutive ticks and compare.
-- After running, wait for 3 ticks (~2-3 min), then check output.
-- ============================================================
-- Paste this block:
cecho("\n<cyan>[R2] Tick Timer Test — logging next 3 ticks...</cyan>\n"); local r2_ticks = {}; local r2_id = tempTrigger(
"^--> TICK <--$",
    function()
        table.insert(r2_ticks, os.clock())
        cecho(string.format("\n<green>[R2] TICK #%d at %.2f</green>\n", #r2_ticks, r2_ticks[#r2_ticks]))
        if #r2_ticks >= 3 then
            killTrigger(r2_id)
            for i = 2, #r2_ticks do cecho(string.format("\n<white>[R2] Interval %d→%d: %.1f seconds</white>\n", i - 1, i,
                    r2_ticks[i] - r2_ticks[i - 1])) end;
        end;
    end);

-- ============================================================
-- R4: Double XP announcement format
-- METHOD: This is event-driven — can't trigger on demand.
-- Instead, check the channel format by looking at recent tells/channels.
-- ============================================================
-- Paste this block to check channel format:
send("help double")

-- ============================================================
-- R5: Warrior abilities - Hammerswing, Berserk
-- ============================================================
-- Paste these one at a time:
send("slist warrior")
-- Wait for output, then:
send("help hammerswing")
-- Wait for output, then:
send("help berserk")
-- Wait for output, then:
send("help death blow")

-- ============================================================
-- R6: Mage abilities - Disintegrate, Meteor Swarm, spell names
-- ============================================================
send("slist mage")
-- Wait, then:
send("help disintegrate")
-- Wait, then:
send("help meteor swarm")
-- Wait, then:
send("help acid blast")

-- ============================================================
-- R7: Cleric abilities - Rally, Pure Faith, Party Sanctuary, Voice of God
-- ============================================================
send("slist cleric")
-- Wait, then:
send("help rally")
-- Wait, then:
send("help pure faith")
-- Wait, then:
send("help party sanctuary")
-- Wait, then:
send("help voice of god")

-- ============================================================
-- R8: Thief abilities - Backstab count, Spiral, Circle
-- ============================================================
send("slist thief")
-- Wait, then:
send("help backstab")
-- Wait, then:
send("help spiral")
-- Wait, then:
send("help circle")

-- ============================================================
-- R9: Ranger abilities - Gaia's Revenge, Skin, Call Lightning
-- ============================================================
send("slist ranger")
-- Wait, then:
send("help gaias revenge")
-- Wait, then:
send("help skin")
-- Wait, then:
send("help call lightning")

-- ============================================================
-- R10: Paladin abilities - Terminate threshold, Apocalypse
-- ============================================================
send("slist paladin")
-- Wait, then:
send("help terminate")
-- Wait, then:
send("help apocalypse")

-- ============================================================
-- R11: Psionicist Navigator beacon commands
-- ============================================================
send("slist psionicist")
-- Wait, then:
send("help beacon")
-- Wait, then:
send("help navigate")

-- ============================================================
-- R12: Identify output format (verify stat parsing)
-- METHOD: Identify an item you're wearing.
-- ============================================================
-- Paste this — it identifies your first worn item:
send("id 1.worn")

-- ============================================================
-- R13: Equipment list format
-- METHOD: Just run eq command.
-- ============================================================
send("eq")

-- ============================================================
-- R14: Auction channel message format
-- METHOD: Can't trigger on demand. Set up a capture trigger.
-- ============================================================
cecho("\n<cyan>[R14] Auction format capture — waiting for next auction...</cyan>\n")
local r14_id = tempTrigger("auction", function()
    cecho(string.format("\n<green>[R14] AUCTION LINE: %s</green>\n", line))
    killTrigger(r14_id)
end)

-- ============================================================
-- R16: Psionicist buff wear-off patterns
-- METHOD: Cast each buff then let it wear off, or use "affect" to check.
-- The fastest way is to check affect list and cast a quick test spell.
-- ============================================================
-- Check current affects to see buff names:
send("affect")
-- Check spellup tags are on:
send("tags")
-- Try casting a cheap psionicist buff (if you're a psionicist):
-- send("cast heighten senses")
-- Then wait for it to wear off and note the exact message text.

-- ============================================================
-- QUICK ALL-IN-ONE SEQUENCE
-- Run this to send all slist + help commands with delays.
-- Copy-paste into Mudlet command line.
-- ============================================================
--[[
  To run everything sequentially with delays, paste this:

  local cmds = {
    "slist warrior", "help hammerswing", "help berserk", "help death blow",
    "slist mage", "help disintegrate", "help meteor swarm", "help acid blast",
    "slist cleric", "help rally", "help pure faith", "help party sanctuary", "help voice of god",
    "slist thief", "help backstab", "help spiral", "help circle",
    "slist ranger", "help gaias revenge", "help skin", "help call lightning",
    "slist paladin", "help terminate", "help apocalypse",
    "slist psionicist", "help beacon", "help navigate",
    "id 1.worn", "eq", "tags", "affect",
  }
  for i, cmd in ipairs(cmds) do
    tempTimer((i-1) * 2.0, function()
      cecho(string.format("\n<cyan>--- [CMD %d/%d] %s ---</cyan>\n", i, #cmds, cmd))
      send(cmd)
    end)
  end
  cecho(string.format("\n<yellow>Queued %d commands (2s apart). Total time: ~%ds</yellow>\n", #cmds, #cmds * 2))
--]]
