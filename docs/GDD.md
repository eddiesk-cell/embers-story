# Ember's Story — Chapter 1 Game Design Document

Original tactics RPG. Isometric, height grid, speed-based turn order, jobs and abilities, charge-time
spells, facing. Chapter 1 = tutorial battle + 4 story battles, town hub, world map, 5 starting jobs,
3 story recruits. All numbers below are final — code reads this file directly.

Conventions used throughout: `x,y` = tile coordinates, 0-based, `x` east, `y` south. `H` = tile height in
half-block units. All percentages are of a whole; `round()` = round half up. Damage is clamped at 0.

## 1. Turn order

Every unit carries **CT (charge time)** and a **Speed** stat. Each game tick adds `Speed` CT to every
living unit. A unit may act when `CT >= 100`. After acting its CT resets to `0` and a **turn cost** is
paid, so fast units act more often but never infinitely.

| Action | CT paid |
|---|---|
| Basic attack (melee or ranged, no ability) | −30 |
| Any ability, item, or job skill | −40 |
| Move only (no action) | −20 |
| Wait (end turn in place, set facing) | −50 |
| Cast a delayed spell (see below) | −40 on cast, spell resolves later |

Tick rate: 1 tick = 100 ms of game time. `CT` is an integer; `Speed` is an integer. Resolution ties
break by: higher Speed → lower `y` → lower `x` → player units before enemy units.

**Delayed spells.** A spell with a charge time greater than 0 does NOT resolve on cast. It creates a
`Cast` object with `resolveCT` starting at 0 and its own **Cast Speed**. Each tick the `Cast` gains
Cast Speed; when it reaches 100 it resolves and its area applies. Cast Speed is set by the ability
(`Charge` column below × 20, minimum 20). A delayed spell is cancelled if the caster is KO'd or moved
before resolution; the MP is not refunded.

**The turn-order list the player sees.** The UI computes, for the next `N = 12` actions:

```
sim = clone of every unit's (CT, Speed)
for i in 0..N-1:
    loop: add Speed of all living units to sim
    first unit with CT>=100 -> record it, subtract its turn cost for a WAIT (-50),
                              set its CT to CT-100-(-50) = CT-150, continue
```

This is a simulation, not a prediction of the player's real choice: it assumes every unit eventually
waits. It is recomputed after every action and shown as a scrolling strip of unit portraits. It is a
guide; the actual order is whatever the live CT values produce.

**Sleep / Stop / Regress.** `Sleep` freezes CT growth. `Stop` (rare) sets CT to 0 instantly and ends the
turn. `Regress` rewinds CT by 50% (floor) and re-simulates the list.

## 2. Movement

| Property | Meaning |
|---|---|
| **Move** | Tiles a unit may traverse in one activation. Base 4–6. |
| **Jump** | Height units (half-blocks) a unit may climb or drop in one activation. Base 2–4. |
| Height | Terrain height in half-block units. A "block" = 2 half-blocks. |

**Movement cost.** Each tile entered costs 1 Move unless it is water or a special tile:

| Terrain | Move cost | Notes |
|---|---|---|
| Ground / road / stone / wood | 1 | Normal. |
| Grass | 1 | Normal. |
| Shallow water | 3 | Swimmable only by units with `Swim` (none in Ch.1) or `Jump` >= 4. |
| Deep water | blocked | Impassable without a bridge. |
| Rough rock / rubble | 2 | Costs double. |
| Fire / lava tile | 1 + inflicts `Burn` on entry | Damage 3 per entry. |
| Bridge over water | 1 | Counts as ground. |
| Obstacle (wall, tree, statue) | blocked | Cannot be entered. |

**Height and Jump.** A unit may enter a tile whose `H` is within its remaining Jump budget. Climbing
`+1` costs 1 Jump; dropping `-1` costs 0 Jump but is limited to `Jump` max drop. A unit with Jump 2 can
climb 2 half-blocks (1 block) in one move. Diagonal movement is allowed; moving diagonally through two
blocked orthogonal neighbours is **not** allowed (no corner cutting).

**Facing.** At the end of a turn each unit has a facing: N, E, S or W. Facing is set by the player when
they choose Wait, and by the AI for enemies. Facing determines the hit bonus a defender gets or gives
(see §3). Facing is NOT changed by moving. A unit that is pushed or knocked back has its facing kept.

**Blocking.** A unit occupies exactly 1 tile. Units block: an enemy cannot end its move on a friendly
unit, and cannot pass through a hostile unit (it may pass through friendlies). Ranged attacks pass over
units; the shooter needs line of sight to a tile with the same or lower `H` along the straight line
(8-directional Bresenham).

## 3. Damage and hit chance

**Stats.** Every unit has `PA` (Physical Attack), `MA` (Magic Attack), `PA Def`, `MA Def`, `Speed`,
`HP`, `MP`.

**Physical damage:**

```
base  = PA * weaponPower / 100
mitig = base * (1 - def / (def + 100))     where def = PA Def
dmg   = round(base - mitig)                clamped to 0
```

**Magic damage:** same shape with `MA`, `MA Def`, and no weapon multiplier
(`dmg = round(MA * power / 100 - MA * power / 100 * (1 - mdef/(mdef+100)))`).

**Hit chance:**

```
hit  = Accuracy - Evasion + FacingBonus + HeightBonus + BackBonus
hit  = clamp(hit, 20, 97)                  %
```

| Source | Value |
|---|---|
| Base Accuracy | 90 (attack), 85 (abilities) |
| Target Evasion | `Speed` value |
| Facing — attacker hits defender's **front** | −10 |
| Facing — **side** | 0 |
| Facing — **back** | +20 |
| Attacker `H` higher than target | +5 per half-block of difference, max +15 |
| Attacker `H` lower than target | −5 per half-block, max −15 |
| Critical hit | +0 (crits use their own roll, see below) |

**Worked example 1 — Hero (sword) attacks a bandit from the side, level parity:**
Hero `PA 62`, `weaponPower 100` → `base 62`. Bandit `PA Def 24` →
`mitig = 62 * 24/124 = 12.0`. `dmg = round(62 − 12) = 50`. Hit: `90 − 12 (bandit Speed) + 0 (side) + 0 (same H) = 78%`.

**Worked example 2 — Hero attacks a bandit's back from 1 half-block higher:**
Same damage 50. Hit: `90 − 12 + 20 (back) + 5 (height) = 103` → clamped to **97%**.

**Worked example 3 — Caster's Fire ability (power 120) into a goblin with MA Def 10:**
`MA 44 * 120 / 100 = 52.8`. `mitig = 52.8 * 10/110 = 4.8`. `dmg = round(52.8 − 4.8) = 48`. Fire is
strong vs the goblin (see chart) → `48 * 1.5 = 72`. Hit `85 − 8 + 0 = 77%`.

**Critical hits.** `crit% = 5 + (Speed of attacker − Speed of target) / 2`, clamped 5–40. A crit multiplies
final damage by **1.5** (rounded). Abilities with `Crit` marked in §5 use their own listed multiplier instead.

**Healing.** Healing ignores the target's defences.

```
heal = round(magicPower * (MA + 40) / 100)     capped at 60% of max HP per cast
```

`magicPower` is the ability's Power column. Healing cannot exceed max HP; overflow is wasted.

**Knockback.** Only abilities marked `Knock` in §5 push the target 1 tile directly away from the caster
along the dominant axis, stopping at the first blocked tile. A pushed unit that would land on water deeper
than shallow takes 4 damage and is not pushed further. A pushed unit that lands 2+ half-blocks below keeps
its facing and loses 10 CT.

**Elemental chart.** Multipliers apply to magic damage; `n` = 1.0.

| Attacker ↓ / Target → | Fire | Ice | Bolt | Holy | Dark | Neutral |
|---|---|---|---|---|---|---|
| Fire | 0.5 | 1.5 | 1.0 | 0.5 | 1.0 | 1.0 |
| Ice | 0.5 | 0.5 | 1.0 | 1.0 | 1.0 | 1.0 |
| Bolt | 1.5 | 0.5 | 0.5 | 1.0 | 1.0 | 1.0 |
| Holy | 1.0 | 1.0 | 1.0 | 0.25 | 2.0 | 1.0 |
| Dark | 1.0 | 1.0 | 1.0 | 2.0 | 0.25 | 1.0 |

Absorb: a unit with an element listed as **absorb** heals for the damage instead (never above max HP).
Null: takes 0. Immune: takes 0 and gains no status from it.

## 4. Jobs

Exactly 5 jobs exist in Chapter 1. Any unit may switch to any job it has enough JP for (§9). Switching
resets CT to 0 and clears job-scoped buffs.

| Job | Role | Base stats (Lv1) | Growth per level (PA/MA/PAD/MAD/HP/MP/Spd) | Move | Jump | Equipment |
|---|---|---|---|---|---|---|
| **Ashblade** | Sword fighter, front line | PA 60 · MA 22 · PAD 55 · MAD 30 · HP 62 · MP 12 · Spd 12 | +4 / +1 / +4 / +2 / +9 / +2 / +1 | 5 | 3 | Sword, Axe, Knife, Shield, Heavy armor, Helm, Acc |
| **Longshot** | Archer, ranged striker | PA 52 · MA 20 · PAD 44 · MAD 28 · HP 52 · MP 12 · Spd 16 | +3 / +1 / +3 / +2 / +7 / +2 / +2 | 5 | 3 | Bow, Knife, Crossbow, Light armor, Helm, Acc |
| **Warden** | Healer / support | PA 34 · MA 58 · PAD 40 · MAD 52 · HP 46 · MP 40 · Spd 13 | +1 / +4 / +2 / +4 / +6 / +7 / +1 | 4 | 2 | Knife, Staff, Rod, Light armor, Helm, Acc |
| **Emberwright** | Fire/element caster (the "ember" theme) | PA 36 · MA 62 · PAD 38 · MAD 48 · HP 44 · MP 44 · Spd 14 | +1 / +4 / +2 / +3 / +5 / +8 / +1 | 4 | 2 | Rod, Knife, Staff, Light armor, Helm, Acc |
| **Silkcut** | Rogue / thief, flanker | PA 55 · MA 24 · PAD 46 · MAD 32 · HP 50 · MP 16 · Spd 20 | +4 / +1 / +3 / +2 / +7 / +3 / +3 | 6 | 4 | Knife, Sword, Bow, Light armor, Helm, Acc |

Stat ceilings at level 10 (base + 9 × growth):

| Job | PA | MA | PAD | MAD | HP | MP | Spd |
|---|---|---|---|---|---|---|---|
| Ashblade | 96 | 31 | 91 | 48 | 143 | 30 | 21 |
| Longshot | 79 | 29 | 71 | 46 | 115 | 30 | 34 |
| Warden | 43 | 94 | 58 | 88 | 100 | 103 | 22 |
| Emberwright | 45 | 98 | 56 | 75 | 89 | 116 | 23 |
| Silkcut | 91 | 33 | 73 | 50 | 113 | 43 | 47 |

Starting party: **Hero** = Ashblade. **Recruit 1**, **Recruit 2**, **Recruit 3** join after B1, B3 and B5
respectively with the job assigned in STORY.md; if unspecified, use Warden, Emberwright, Silkcut.