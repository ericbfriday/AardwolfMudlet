# Search and Destroy — Quickstart Guide

Get hunting in under 2 minutes.

---

## What is SnD?

Search and Destroy adds mob hunting shortcuts, campaign tracking, and indexed navigation to AardwolfMudlet. It is fully policy-compliant — you always initiate combat manually.

## The Basic Loop

```
ht goblin       hunt for "goblin" (sends: hunt 1.goblin)
ah              follow the hunt direction, then hunt again
ah              keep following...
                [SnD] Mob is RIGHT HERE! Type 'ak' to attack.
ak              attack with your configured weapon
```

That's it. Three commands: **ht** to find, **ah** to follow, **ak** to attack.

---

## Campaign Workflow

```
cp check        (game command — SnD automatically parses the response)
xcp             show your campaign mob list with status
go 1            navigate to the first mob
ht              hunt for it
ah              follow the trail
ak              attack when found
                (SnD auto-marks killed mobs and sends noexp on the last one)
nx              navigate to the next campaign mob
```

---

## Searching for Rooms

The existing `rf` and `rfa` commands now support numbered navigation:

```
rf temple       search all rooms matching "temple"
go 3            navigate to the 3rd result
nx              go to the 4th result
```

The `qw` (quick where) command works the same way:

```
qw goblin       sends "where goblin" with indexed results
go 1            navigate to the first match
```

---

## All Commands at a Glance

| Command | What it does |
|---------|-------------|
| `ht [mob]` | Hunt trick — sequential mob hunting |
| `ah` | Follow hunt direction, then hunt again |
| `ak` | Attack last mob with configured weapon |
| `qs` | Scan and highlight last mob |
| `qw [mob]` | Enhanced `where` with indexed results |
| `go <n>` | Navigate to numbered result |
| `nx` | Navigate to next result |
| `xcp` | Show campaign mob list |
| `xq` | Show quest status and target |
| `xrt <area>` | Portal/mark-aware `runto` |
| `xset mark` | Save current room as area start point |
| `xset speed` | Toggle run/walk mode |
| `xhelp [cmd]` | In-game help |
| `roomnote [text]` | Set or view room notes |

---

## Configuration

SnD uses the existing `vconfig` system. Relevant settings:

```
vconfig attack1 hammer     set your attack command (used by 'ak')
vconfig snd_cpnoexp on     auto-noexp on last campaign mob (default: on)
vconfig snd_speed run      movement mode: run or walk (default: run)
```

---

## Tips

- **ht remembers your mob**: Once you type `ht goblin`, all other commands (`ah`, `ak`, `qs`, `qw`) use "goblin" until you specify a new keyword.

- **ht increments automatically**: Each `ht` without an argument sends `hunt 2.goblin`, `hunt 3.goblin`, etc. This cycles through multiple copies of the same mob.

- **Combat safety**: If you enter combat while hunting, SnD automatically cancels the hunt trail. No accidental movements mid-fight.

- **Campaign auto-noexp**: When only 1 campaign mob remains, SnD sends `noexp` automatically to prevent leveling past your campaign. Disable with `vconfig snd_cpnoexp off`.

- **Results persist**: Search results from `rf`, `rfa`, `qw`, or `xcp` stay active until you run a new search. You can keep using `go` and `nx` on the same result set.

- **Campaign GUI panel**: Check the "Campaign" tab in the bottom-left GUI panel for a visual overview of campaign progress.

---

## Full Reference

See [SND.md](SND.md) for complete command documentation, trigger reference, and state variable details.
