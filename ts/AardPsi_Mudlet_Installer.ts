/** @noSelfInFile */

declare namespace os {
    function clock(): number;
}

export namespace AardPsi {
    export const meta = {
        name: "AardPsi",
        version: "0.1.0",
        author: "OpenAI",
        mud: "Aardwolf",
    };

    export const root = "AardPsi" as string;
    export const groupNames = {
        aliases: "AardPsi/Aliases",
        triggers: "AardPsi/Triggers",
        timers: "AardPsi/Timers",
        scripts: "AardPsi/Scripts",
    };

    export const state = {
        target: "",
        inCombat: false,
        autoBuff: true,
        autoMana: true,
        useBigBuffs: false,
        mode: "standard" as "conserve" | "standard" | "aggressive",
        hp: 0,
        maxhp: 1,
        mana: 0,
        maxmana: 1,
        moves: 0,
        maxmoves: 1,
        enemy: "",
        enemyPct: 0,
        charState: 0,
        pos: "",
        lastActionAt: 0,
        lastAction: "",
        installed: false,
    };

    export const modes: Record<string, { manaMeditate: number, manaCannibalize: number, manaChannel: number, reserveFloor: number, bigBuffMin: number }> = {
        conserve: {
            manaMeditate: 45,
            manaCannibalize: 60,
            manaChannel: 75,
            reserveFloor: 500,
            bigBuffMin: 85,
        },
        standard: {
            manaMeditate: 35,
            manaCannibalize: 55,
            manaChannel: 70,
            reserveFloor: 350,
            bigBuffMin: 80,
        },
        aggressive: {
            manaMeditate: 25,
            manaCannibalize: 45,
            manaChannel: 65,
            reserveFloor: 250,
            bigBuffMin: 75,
        },
    };

    export const buffState: Record<string, boolean> = {
        "flesh armor": false,
        "inertial barrier": false,
        "energy shield": false,
        "thought shield": false,
        "intellect fortress": false,
        "displacement": false,
        "combat mind": false,
        "accelerate": false,
        "heighten senses": false,
        "globe of invulnerability": false,
        "holy mirror": false,
        "ectoplasmic form": false,
        "lightspeed": false,
    };

    export const buffCosts: Record<string, number> = {
        "flesh armor": 50,
        "inertial barrier": 20,
        "energy shield": 120,
        "thought shield": 25,
        "intellect fortress": 45,
        "displacement": 35,
        "combat mind": 50,
        "accelerate": 30,
        "heighten senses": 10,
        "globe of invulnerability": 200,
        "holy mirror": 120,
        "ectoplasmic form": 40,
        "lightspeed": 50,
        "channel energy": 80,
        "psychic healing": 15,
        "cell adjustment": 15,
    };

    export const coreBuffs = [
        "flesh armor",
        "inertial barrier",
        "energy shield",
        "thought shield",
        "intellect fortress",
        "displacement",
        "combat mind",
        "accelerate",
        "heighten senses",
    ];

    export const bigBuffs = [
        "globe of invulnerability",
        "holy mirror",
        "ectoplasmic form",
        "lightspeed",
    ];

    export const buffWearoffPatterns: Record<string, string[]> = {
        "flesh armor": ["flesh armor wears off"],
        "inertial barrier": ["inertial barrier fades"],
        "energy shield": ["energy shield flickers and dies", "energy shield fades"],
        "thought shield": ["thought shield fades"],
        "intellect fortress": ["intellect fortress fades"],
        "displacement": ["displacement fades", "no longer displaced"],
        "combat mind": ["combat mind fades"],
        "accelerate": ["no longer feel accelerated", "accelerate wears off"],
        "heighten senses": ["heightened senses fade", "heighten senses fades"],
        "globe of invulnerability": ["globe of invulnerability fades", "globe fades"],
        "holy mirror": ["holy mirror shatters", "holy mirror fades"],
        "ectoplasmic form": ["ectoplasmic form fades", "no longer ectoplasmic"],
        "lightspeed": ["lightspeed fades", "no longer moving at lightspeed"],
    };

    function apNow(): number {
        return os.clock();
    }

    export function echo(msg: string, color: string = "DeepSkyBlue"): void {
        cecho(`\n<${color}>[AardPsi]<white> ${msg}\n`);
    }

    export function trim(s: string): string {
        return s.trim();
    }

    export function currentMode() {
        return modes[state.mode] || modes.standard;
    }

    export function hpPct(): number {
        return Math.floor((state.hp / Math.max(1, state.maxhp)) * 100);
    }

    export function manaPct(): number {
        return Math.floor((state.mana / Math.max(1, state.maxmana)) * 100);
    }

    export function isActiveState(): boolean {
        const s = Number(state.charState || 0) || 0;
        return s === 3 || s === 8 || s === 11 || s === 12;
    }

    export function readyToAct(minDelay: number = 1.2): boolean {
        return (apNow() - (state.lastActionAt || 0)) >= minDelay;
    }

    export function recordAction(label?: string): void {
        state.lastActionAt = apNow();
        state.lastAction = label || "";
    }

    export function safeSend(cmd: string, label?: string): boolean {
        if (!isActiveState()) return false;
        if (!readyToAct()) return false;
        send(cmd);
        recordAction(label || cmd);
        return true;
    }

    export function canAfford(spell: string, reserve: number = 0): boolean {
        const cost = buffCosts[spell] || 0;
        return state.mana >= (cost + reserve);
    }

    export function setTarget(target?: string): void {
        const trimmed = trim(target || "");
        state.target = trimmed;
        if (trimmed !== "") {
            echo(`Target set to: ${trimmed}`, "PaleGreen");
        } else {
            echo("Target cleared.", "Orange");
        }
    }

    export function cast(spell: string, target?: string): boolean {
        let cmd = `cast ${spell}`;
        if (target && target !== "") {
            cmd = `${cmd} ${target}`;
        }
        return safeSend(cmd, `cast:${spell}`);
    }

    export function markBuff(spell: string, active: boolean): void {
        if (buffState[spell] !== undefined) {
            buffState[spell] = active;
        }
    }

    export function requestGMCPRefresh(): void {
        send("protocols gmcp sendchar");
        send("protocols gmcp sendmax");
        send("protocols gmcp sendstatus");
        send("protocols gmcp sendvitals");
        echo("Requested GMCP refresh from Aardwolf.", "PaleGreen");
    }

    export function resetBuffs(value: boolean): void {
        for (const spell in buffState) {
            buffState[spell] = value;
        }
    }

    export function statusLine(): string {
        return `Mode=${state.mode} | AutoBuff=${String(state.autoBuff)} | AutoMana=${String(state.autoMana)} | BigBuffs=${String(state.useBigBuffs)} | HP=${state.hp}/${state.maxhp} (${hpPct()}%) | Mana=${state.mana}/${state.maxmana} (${manaPct()}%) | Combat=${String(state.inCombat)} | Enemy=${state.enemy !== "" ? state.enemy : "-"} | Target=${state.target !== "" ? state.target : "-"}`;
    }

    export function showStatus(): void {
        echo(statusLine(), "LightSkyBlue");
    }

    export function setMode(mode: string): void {
        const lowerMode = mode.toLowerCase();
        if (lowerMode !== "conserve" && lowerMode !== "standard" && lowerMode !== "aggressive") {
            echo("Unknown mode. Use conserve, standard, or aggressive.", "OrangeRed");
            return;
        }
        state.mode = lowerMode as "conserve" | "standard" | "aggressive";
        echo(`Mode set to ${lowerMode}.`, "PaleGreen");
    }

    export function toggle(flag: string): void {
        if (flag === "autobuff") {
            state.autoBuff = !state.autoBuff;
            echo(`AutoBuff = ${String(state.autoBuff)}`, "PaleGreen");
        } else if (flag === "automana") {
            state.autoMana = !state.autoMana;
            echo(`AutoMana = ${String(state.autoMana)}`, "PaleGreen");
        } else if (flag === "bigbuffs") {
            state.useBigBuffs = !state.useBigBuffs;
            echo(`Big buffs = ${String(state.useBigBuffs)}`, "PaleGreen");
        }
    }

    export function nextMissing(buffList: string[]): string | null {
        for (const spell of buffList) {
            if (buffState[spell] === false) {
                return spell;
            }
        }
        return null;
    }

    export function rebuffCore(force: boolean): boolean {
        if (!force && !state.autoBuff) return false;
        if (state.inCombat) return false;
        const reserve = currentMode().reserveFloor;
        const spell = nextMissing(coreBuffs);
        if (!spell) return false;
        if (!canAfford(spell, reserve)) return false;
        const ok = cast(spell);
        if (ok) {
            markBuff(spell, true);
            echo(`Rebuffing: ${spell}`);
        }
        return ok;
    }

    export function rebuffBig(force: boolean): boolean {
        if (!state.useBigBuffs) return false;
        if (!force && !state.autoBuff) return false;
        if (state.inCombat) return false;
        const mode = currentMode();
        if (manaPct() < mode.bigBuffMin) return false;
        const spell = nextMissing(bigBuffs);
        if (!spell) return false;
        if (!canAfford(spell, mode.reserveFloor)) return false;
        const ok = cast(spell);
        if (ok) {
            markBuff(spell, true);
            echo(`Rebuffing big buff: ${spell}`);
        }
        return ok;
    }

    export function emergencyHeal(): boolean {
        const hpP = hpPct();
        const manaP = manaPct();

        if (hpP <= 35 && canAfford("psychic healing", 0)) {
            return safeSend("cast psychic healing", "psychic healing");
        }

        if (hpP <= 55 && canAfford("cell adjustment", 0)) {
            return safeSend("cast cell adjustment", "cell adjustment");
        }

        if (manaP <= 20 && hpP >= 65) {
            return safeSend("cannibalize", "cannibalize");
        }

        return false;
    }

    export function manaRecover(): boolean {
        if (!state.autoMana) return false;
        if (state.inCombat) return false;
        const mode = currentMode();
        const hpP = hpPct();
        const manaP = manaPct();

        if (manaP <= mode.manaMeditate) {
            return safeSend("meditate", "meditate");
        }

        if (manaP <= mode.manaCannibalize && hpP >= 70) {
            return safeSend("cannibalize", "cannibalize");
        }

        if (manaP <= mode.manaChannel && canAfford("channel energy", 0)) {
            return safeSend("cast channel energy", "channel energy");
        }

        return false;
    }

    export function combatSafety(): boolean {
        if (!state.inCombat) return false;
        if (emergencyHeal()) return true;

        const reserve = currentMode().reserveFloor;
        if (buffState["energy shield"] === false && canAfford("energy shield", reserve)) {
            if (cast("energy shield")) {
                markBuff("energy shield", true);
                return true;
            }
        }

        if (buffState["displacement"] === false && canAfford("displacement", reserve)) {
            if (cast("displacement")) {
                markBuff("displacement", true);
                return true;
            }
        }

        return false;
    }

    export function tick(): void {
        if (!state.installed) return;
        if (!isActiveState()) return;
        if (combatSafety()) return;
        if (manaRecover()) return;
        if (rebuffCore(false)) return;
        if (rebuffBig(false)) return;
    }

    export function handleVitals(): void {
        const char = gmcp?.char || gmcp?.Char;
        const g = char?.vitals || char?.Vitals;
        if (!g) return;
        state.hp = Number(g.hp || state.hp) || state.hp;
        state.mana = Number(g.mana || state.mana) || state.mana;
        state.moves = Number(g.moves || state.moves) || state.moves;
    }

    export function handleMaxstats(): void {
        const char = gmcp?.char || gmcp?.Char;
        const g = char?.maxstats || char?.Maxstats;
        if (!g) return;
        state.maxhp = Number(g.maxhp || state.maxhp) || state.maxhp;
        state.maxmana = Number(g.maxmana || state.maxmana) || state.maxmana;
        state.maxmoves = Number(g.maxmoves || state.maxmoves) || state.maxmoves;
    }

    export function handleStatus(): void {
        const char = gmcp?.char || gmcp?.Char;
        const g = char?.status || char?.Status;
        if (!g) return;
        state.charState = Number(g.state || state.charState) || state.charState;
        state.pos = String(g.pos || state.pos || "");
        state.enemy = String(g.enemy || "");
        state.enemyPct = Number(g.enemypct || state.enemyPct) || state.enemyPct;
        state.inCombat = (state.charState === 8) || (state.enemy !== "");
    }

    export function handleConnect(): void {
        tempTimer(1.0, () => {
            requestGMCPRefresh();
        });
    }

    export function markBuffLost(spell: string): void {
        markBuff(spell, false);
        echo(`Lost buff: ${spell}`, "Orange");
    }

    export function ensureGroup(name: string, itemtype: string, parent?: string): void {
        if (exists(name, itemtype) === 0) {
            permGroup(name, itemtype, parent || "");
        }
    }

    export function ensureAlias(name: string, parent: string, pattern: string, script: string): void {
        if (exists(name, "alias") === 0) {
            permAlias(name, parent, pattern, script);
        }
    }

    export function ensureTrigger(name: string, parent: string, patterns: string[], script: string): void {
        if (exists(name, "trigger") === 0) {
            permRegexTrigger(name, parent, patterns, script);
        }
    }

    export function ensureTimer(name: string, parent: string, seconds: number, script: string): void {
        if (exists(name, "timer") === 0) {
            permTimer(name, parent, seconds, script);
            enableTimer(name);
        }
    }

    export function createGroups(): void {
        ensureGroup(root, "script", "");
        ensureGroup(groupNames.aliases, "alias", "");
        ensureGroup(groupNames.triggers, "trigger", "");
        ensureGroup(groupNames.timers, "timer", "");
        ensureGroup(groupNames.scripts, "script", "");
    }

    export function createAliases(): void {
        const p = groupNames.aliases;

        ensureAlias("AardPsi Target", p, "^pt (.+)$", `AardPsi.setTarget(matches[2])`);
        ensureAlias("AardPsi Clear Target", p, "^pt$", `AardPsi.setTarget("")`);
        ensureAlias("AardPsi AutoBuff", p, "^autobuff$", `AardPsi.toggle("autobuff")`);
        ensureAlias("AardPsi AutoMana", p, "^automana$", `AardPsi.toggle("automana")`);
        ensureAlias("AardPsi Big Buffs", p, "^bigbuffs$", `AardPsi.toggle("bigbuffs")`);
        ensureAlias("AardPsi Status", p, "^psistate$", `AardPsi.showStatus()`);
        ensureAlias("AardPsi Mode", p, "^psimode (conserve|standard|aggressive)$", `AardPsi.setMode(matches[2])`);
        ensureAlias("AardPsi Rebuff", p, "^psirebuff$", `AardPsi.rebuffCore(true); AardPsi.rebuffBig(true)`);
        ensureAlias("AardPsi Refresh", p, "^psirequest$", `AardPsi.requestGMCPRefresh()`);
        ensureAlias("AardPsi Buffscan All On", p, "^psibuffs on$", `AardPsi.resetBuffs(true); AardPsi.echo("Marked all tracked buffs as ON.", "PaleGreen")`);
        ensureAlias("AardPsi Buffscan All Off", p, "^psibuffs off$", `AardPsi.resetBuffs(false); AardPsi.echo("Marked all tracked buffs as OFF.", "Orange")`);

        ensureAlias("AardPsi Prep", p, "^prep$", `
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
`);

        ensureAlias("AardPsi PrepBig", p, "^prepbig$", `
send("cast globe of invulnerability")
send("cast holy mirror")
send("cast ectoplasmic form")
send("cast lightspeed")
`);

        ensureAlias("AardPsi Lock", p, "^lock$", `
local t = AardPsi.state.target
if t == "" then AardPsi.echo("No target set. Use: pt <target>", "OrangeRed") return end
send("cast mind freeze " .. t)
send("cast psychosis " .. t)
send("cast panic " .. t)
send("cast spasm " .. t)
`);

        ensureAlias("AardPsi Psi", p, "^psi$", `
local t = AardPsi.state.target
if t == "" then AardPsi.echo("No target set. Use: pt <target>", "OrangeRed") return end
send("cast neural overload " .. t)
send("cast megablast " .. t)
send("cast psionic blast " .. t)
send("cast ultrablast " .. t)
`);

        ensureAlias("AardPsi Burst", p, "^burst$", `
local t = AardPsi.state.target
if t == "" then AardPsi.echo("No target set. Use: pt <target>", "OrangeRed") return end
send("cast neural overload " .. t)
send("cast megablast " .. t)
send("cast ultrablast " .. t)
send("cast detonate " .. t)
`);

        ensureAlias("AardPsi Fin", p, "^fin$", `
local t = AardPsi.state.target
if t == "" then AardPsi.echo("No target set. Use: pt <target>", "OrangeRed") return end
send("cast disintegrate " .. t)
send("cast desolation")
`);

        ensureAlias("AardPsi AOE", p, "^aoe$", `
local t = AardPsi.state.target
send("cast death field")
if t ~= "" then send("cast detonate " .. t) end
send("cast desolation")
`);

        ensureAlias("AardPsi Heal", p, "^heal$", `
send("cast psychic healing")
send("cast cell adjustment")
send("cast biofeedback")
`);

        ensureAlias("AardPsi Mana", p, "^mana$", `
send("meditate")
send("cannibalize")
send("cast channel energy")
`);

        ensureAlias("AardPsi Panic Escape", p, "^panic$", `
local t = AardPsi.state.target
send("cast ectoplasmic form")
if t ~= "" then send("cast panic " .. t) end
send("recall")
`);
    }

    export function createTriggers(): void {
        const p = groupNames.triggers;
        let idx = 0;
        for (const spell in buffWearoffPatterns) {
            idx++;
            const pats = buffWearoffPatterns[spell];
            const code = `AardPsi.markBuffLost("${spell}")`;
            ensureTrigger(`AardPsi Buff Wearoff ${idx}`, p, pats, code);
        }
    }

    export function createTimers(): void {
        const p = groupNames.timers;
        ensureTimer("AardPsi Tick", p, 2.5, `AardPsi.tick()`);
    }

    export function registerEvents(): void {
        registerNamedEventHandler("AardPsi", "Vitals", "gmcp.Char.Vitals", handleVitals);
        registerNamedEventHandler("AardPsi", "Maxstats", "gmcp.Char.Maxstats", handleMaxstats);
        registerNamedEventHandler("AardPsi", "Status", "gmcp.Char.Status", handleStatus);
        registerNamedEventHandler("AardPsi", "Connect", "sysConnectionEvent", handleConnect);
    }

    export function install(): void {
        createGroups();
        createAliases();
        createTriggers();
        createTimers();
        registerEvents();
        state.installed = true;
        echo("Installed. Use psistate, autobuff, automana, bigbuffs, psimode <mode>, pt <target>.", "PaleGreen");
        tempTimer(0.5, () => {
            requestGMCPRefresh();
        });
    }

    export function help(): void {
        echo("Commands: pt <target>, pt, prep, prepbig, lock, psi, burst, fin, aoe, heal, mana, panic, autobuff, automana, bigbuffs, psimode <conserve|standard|aggressive>, psistate, psirebuff, psirequest, psibuffs on/off", "LightSkyBlue");
    }
}

// Call install by default at the end
AardPsi.install();
