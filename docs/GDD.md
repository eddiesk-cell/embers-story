# Ember's Story — Chapter 1 Game Design Document

Original tactics RPG. Isometric, height grid, speed-based turn order, jobs and abilities, charge-time
spells, facing. Chapter 1 = tutorial battle + 4 story battles, town hub, world map, 5 starting jobs,
3 story recruits. All numbers below are final — code reads this file directly.

Conventions used throughout: `x,y` = tile coordinates, 0-based, `x` east, `y` south. `H` = tile height in
half-block units. All percentages are of a whole; `round()` = round half up. Damage is clamped at 0.

## 1. Turn order

Every unit carries **CT (charge time)** and a **Speed** stat. Every tick, each living unit gains `Speed`
CT. A unit acts when `CT >= 100`. Resolution ties break by: higher Speed → lower `y` → lower `x` →
player units before enemy units.

After its turn: `CT = CT - 100`, then **+20 if it did not move**, **+20 if it did not act**. So a plain
Wait keeps 40. Fast units act more often, but the bonuses keep them from acting infinitely.

Tick rate: 1 tick = 100 ms of game time. `CT` is an integer; `Speed` is an integer.

**Delayed spells.** A spell with a charge time greater than 0 does NOT resolve on cast. Casting creates
a `Cast` object with its own CT starting at 0 that gains **10 CT per tick**; it resolves when its CT
reaches the ability's **Charge** value (Charge 30 → 3 ticks, Charge 80 → 8 ticks; a Speed-14 unit acts
about every 7 ticks). Charge 0 = instant. A delayed spell is cancelled if the caster is KO'd or moved
before resolution; the MP is not refunded.

**The turn-order list the player sees.** The UI computes the next 12 turns by simulating rule 2, assuming
every unit moves and acts.

This is a simulation, not a prediction of the player's real choice. It is recomputed after every action
and shown as a scrolling strip of unit portraits. It is a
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
dmg = round(PA * weaponPower / 100 * 100 / (def + 100))     def = PA Def
```

**Magic damage:** same shape with `MA`, ability Power, and `MA Def`.
(`dmg = round(MA * abilityPower / 100 * 100 / (mdef + 100))`).

An ability is physical when its job is Ashblade, Longshot or Silkcut (or, for enemies, its element is
Neutral): it uses PA, PA Def and the ability Power in place of weapon power. All other abilities are
magical. Heals use MA.

**Hit chance:**

```
hit  = Accuracy - Evasion + FacingBonus + HeightBonus + BackBonus
hit  = clamp(hit, 20, 97)                  %
```

| Source | Value |
|---|---|
| Base Accuracy | 90 (attack), 85 (abilities) |
| Target Evasion | `floor(Speed / 2)` |
| Facing — attacker hits defender's **front** | −10 |
| Facing — **side** | 0 |
| Facing — **back** | +20 |
| Attacker `H` higher than target | +5 per half-block of difference, max +15 |
| Attacker `H` lower than target | −5 per half-block, max −15 |
| Critical hit | +0 (crits use their own roll, see below) |

**Worked example 1 — Seryn (Ashblade, sword) attacks a Compact Soldier from the side, level parity:**
Seryn `PA 66`, `weaponPower 100`. Compact Soldier `PA Def 55`, `Speed 13` → evasion `floor(13/2) = 6`.
`dmg = round(66 * 100 / 100 * 100 / (55 + 100)) = 43`. Hit: `90 − 6 (evasion) + 0 (side) + 0 (same H) = 84%`.

**Worked example 2 — Seryn attacks a Compact Soldier's back from 1 half-block higher:**
Same damage 43. Hit: `90 − 6 + 20 (back) + 5 (height) = 109` → clamped to **97%**.

**Worked example 3 — Emberwright's Fire ability (power 120) into a Compact Soldier with MA Def 24, Speed 13:**
`MA 62`, `power 120`, `mdef 24` → `dmg = round(62 * 120 / 100 * 100 / (24 + 100)) = 60`. Fire is resisted
by the Compact Soldier (see chart) → `60 * 0.5 = 30`. Hit `85 − 6 + 0 = 79%`.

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

Per-unit **Resist X** ×0.5 and **Weak ×1.5** to element X; they replace the chart value for that element.

## 4. Jobs

Exactly 5 jobs exist in Chapter 1. Any unit may switch to any job at any time in the town party menu, for
free, outside battle (§9). Switching resets CT to 0 and clears job-scoped buffs.

| Job | Role | Base stats (Lv1) | Growth per level (PA/MA/PAD/MAD/HP/MP/Spd) | Move | Jump | Equipment |
|---|---|---|---|---|---|---|
| **Ashblade** | Sword fighter, front line | PA 66 · MA 22 · PAD 55 · MAD 30 · HP 62 · MP 12 · Spd 12 | +4 / +1 / +4 / +2 / +9 / +2 / +1 | 5 | 3 | Sword, Axe, Knife, Shield, Heavy armor, Helm, Acc |
| **Longshot** | Archer, ranged striker | PA 66 · MA 20 · PAD 44 · MAD 28 · HP 52 · MP 12 · Spd 16 | +3 / +1 / +3 / +2 / +7 / +2 / +2 | 5 | 3 | Bow, Knife, Crossbow, Light armor, Helm, Acc |
| **Hearthkeeper** | Healer / support | PA 34 · MA 58 · PAD 40 · MAD 52 · HP 46 · MP 40 · Spd 13 | +1 / +4 / +2 / +4 / +6 / +7 / +1 | 4 | 2 | Knife, Staff, Rod, Light armor, Helm, Acc |
| **Emberwright** | Fire/element caster (the "ember" theme) | PA 36 · MA 62 · PAD 38 · MAD 48 · HP 44 · MP 44 · Spd 14 | +1 / +4 / +2 / +3 / +5 / +8 / +1 | 4 | 2 | Rod, Knife, Staff, Light armor, Helm, Acc |
| **Silkcut** | Rogue / thief, flanker | PA 66 · MA 24 · PAD 46 · MAD 32 · HP 50 · MP 16 · Spd 20 | +4 / +1 / +3 / +2 / +7 / +3 / +3 | 6 | 4 | Knife, Sword, Bow, Light armor, Helm, Acc |

Stat ceilings at level 10 (base + 9 × growth):

| Job | PA | MA | PAD | MAD | HP | MP | Spd |
|---|---|---|---|---|---|---|---|
| Ashblade | 102 | 31 | 91 | 48 | 143 | 30 | 21 |
| Longshot | 93 | 29 | 71 | 46 | 115 | 30 | 34 |
| Hearthkeeper | 43 | 94 | 58 | 88 | 100 | 103 | 22 |
| Emberwright | 45 | 98 | 56 | 75 | 89 | 116 | 23 |
| Silkcut | 102 | 33 | 73 | 50 | 113 | 43 | 47 |

Starting party: **Seryn** (Ashblade, the hero) from the start. **Tomas** (Ashblade, player-controlled) and
**Mother Heslop** (Emberwright, player-controlled) fight in B1 only; Tomas stays in town afterwards.
**Kestrel** (Longshot) joins after B1. **Marrow** (Hearthkeeper) joins after B2. **Ash** (Emberwright)
joins after B3. **Vess** (Silkcut) joins before B4. Mother Heslop knows one charged spell, `Hearth Flare`:
Charge 30, Rng 1–5, Power 100, Fire — she casts it for tutorial step T7.
## 5. Abilities

Columns: **JP** = JP cost to learn · **MP** = MP cost per use · **Charge** = charge time in ticks
(`0` = instant, resolves at end of the acting unit's activation; `>0` = delayed spell, see §1) ·
**Rng** = tile range, min-max · **Rad** = area radius in tiles (0 = single target) · **VT** = vertical
tolerance in half-blocks (target may differ from caster by ±VT) · **Power** = damage/heal power ·
**El** = element · **St** = status inflicted on hit · **Kn** = knockback tiles · **Cr** = crit multiplier.

Distance for **Rng** and **Rad** is Manhattan (|dx| + |dy|). An area ability (Rad > 0) targets a TILE
within Rng and hits every unit within Rad of that tile (its own side included unless the ability says
allies/enemies only).

Reaction abilities (1 per job) trigger automatically on the trigger condition, once per enemy turn.
Support abilities (1 per job) are passive while equipped, no MP, no activation.

### Ashblade

| Name | Kind | JP | MP | Charge | Rng | Rad | VT | Power | El | St | Kn | Cr | Description |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Cleave | Active | 100 | 6 | 0 | 1 | 1 | 1 | 130 | Neutral | — | 0 | — | Hits the target and one adjacent tile. |
| Guard Break | Active | 150 | 8 | 0 | 1 | 0 | 1 | 100 | Neutral | PAD −25% 3 | 0 | — | Low damage, cuts target PAD 25% for 3 turns. |
| Ember Cleave | Active | 250 | 12 | 0 | 1 | 1 | 1 | 150 | Fire | — | 0 | — | Cleave that deals Fire damage and may Burn. |
| Bulwark Slam | Active | 300 | 14 | 0 | 1–2 | 1 | 1 | 120 | Neutral | — | 1 | — | Jumps to a tile 2 away, hits its area, knocks back 1. |
| Second Wind | Active | 200 | 10 | 0 | 0 | 0 | 0 | 30% max HP | Neutral | Haste 2 | 0 | — | Self-heal and gain Haste for 2 turns. |
| Blade Rush | Active | 400 | 18 | 0 | 1–3 | 0 | 1 | 150 | Neutral | — | 1 | 2.0 | Charge a straight line up to 3 tiles, strike, knock back. |
| Skyfall | Active | 500 | 22 | 0 | 3–7 | 2 | 4 | 230 | Bolt | — | 0 | — | Ashblade ultimate: strikes a chosen tile from above at 230 power; ignores height and cover. |
| Riposte | Reaction | 200 | 0 | 0 | 1 | 0 | 1 | 90 | Neutral | — | 0 | — | On being hit in melee, immediately counter-attack for 90 power. Once per turn. |
| Iron Skin | Support | 250 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 | — | While equipped: +10 PAD, and the first hit each battle deals 5 less. |

### Longshot

| Name | Kind | JP | MP | Charge | Rng | Rad | VT | Power | El | St | Kn | Cr | Description |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Pinning Shot | Active | 100 | 5 | 0 | 2–5 | 0 | 2 | 110 | Neutral | Slow 2 | 0 | — | Long shot that slows the target 2 turns. |
| Twin Arrow | Active | 200 | 9 | 0 | 2–5 | 0 | 2 | 80 ×2 | Neutral | — | 0 | — | Fires two arrows at the same target; two independent rolls. |
| Flare Arrow | Active | 250 | 12 | 0 | 2–5 | 1 | 2 | 120 | Fire | Burn 2 | 0 | — | Explodes on impact, area radius 1, may Burn. |
| Frost Arrow | Active | 250 | 12 | 0 | 2–5 | 1 | 2 | 120 | Ice | Slow 2 | 0 | — | Explodes on impact, area radius 1, may Slow. |
| Aimed Shot | Active | 400 | 20 | 0 | 3–7 | 0 | 2 | 160 | Neutral | — | 2.0 | — | Charged long shot at the weakest point: 160 power, always hits from behind or the side. |
| Skyfall, Full Power | Active | 500 | 26 | 40 | 3–7 | 2 | 4 | 245 | Bolt | — | 0 | — | Longshot ultimate: delayed heavy strike from above at 245 power; ignores height and cover. |
| Vanish Step | Active | 300 | 8 | 0 | 0 | 0 | 0 | 0 | Neutral | Haste 3 | 0 | — | Teleport up to 4 tiles to any visible empty tile and gain Haste 3. |
| Cover Fire | Reaction | 200 | 0 | 0 | 2–6 | 0 | 2 | 70 | Neutral | — | 0 | — | When an ally within 6 tiles is hit, shoot the attacker for 70 power. Once per turn. |
| Hawk Eye | Support | 250 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 | — | While equipped: +15 to this unit's hit chance with bows, and ignores 5 of the target's evasion. |

### Hearthkeeper

| Name | Kind | JP | MP | Charge | Rng | Rad | VT | Power | El | St | Kn | Cr | Description |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Mend | Active | 80 | 6 | 0 | 1–5 | 0 | 3 | 110 | Holy | — | 0 | — | Heal one ally. |
| Cleanse | Active | 120 | 6 | 0 | 1–5 | 0 | 3 | 90 | Holy | — | 0 | — | Heal one ally and remove all bad statuses. |
| Ward | Active | 150 | 8 | 0 | 1–5 | 1 | 3 | 0 | Holy | Protect 3 | 0 | — | Area: grants Protect to all allies in radius 1. |
| Smite | Active | 250 | 12 | 0 | 1–5 | 0 | 3 | 70 | Holy | — | 1 | — | Holy damage, knocks back 1. Double damage vs Dark. |
| Renewal | Active | 350 | 16 | 40 | 0–6 | 2 | 4 | 100 | Holy | Regen 3 | 0 | — | Delayed area heal-over-time: heals 100 power on entry and 40 per turn for 3 turns. |
| Last Rite | Active | 400 | 22 | 0 | 1–5 | 0 | 3 | 0 | Holy | Revive | 0 | — | Revive a KO'd ally at 50% HP; costs MP even on failure. |
| Aegis Call | Reaction | 250 | 0 | 0 | 1–4 | 0 | 3 | 0 | Holy | Protect 2 | 0 | — | When an ally within 4 is KO'd, grant that ally Protect 2 before the KO check. Once per battle. |
| Quiet Hands | Support | 200 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 | — | While equipped: all heals on this unit's team are 10% stronger, and items cost no MP. |

### Emberwright

| Name | Kind | JP | MP | Charge | Rng | Rad | VT | Power | El | St | Kn | Cr | Description |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Ember Bolt | Active | 80 | 5 | 0 | 1–5 | 0 | 2 | 160 | Fire | — | 0 | — | Single-target Fire damage. |
| Emberflare | Active | 200 | 11 | 0 | 1–5 | 1 | 2 | 105 | Fire | Burn 3 | 0 | — | Area Fire burst, may Burn. |
| Cinder Wall | Active | 250 | 13 | 30 | 1–6 | 2 | 3 | 60 | Fire | — | 0 | — | Delayed: leaves a 2-tile-radius wall of fire for 3 turns; units entering take 60 Fire damage and Burn. |
| Frost Lance | Active | 250 | 12 | 0 | 1–5 | 0 | 2 | 100 | Ice | Slow 2 | 0 | — | Ice damage that Slows. |
| Gale Thrust | Active | 300 | 14 | 0 | 1–4 | 1 | 2 | 110 | Bolt | — | 2 | — | Bolt burst that knocks the target back 2 tiles. |
| Emberfall | Active | 450 | 26 | 60 | 0–7 | 3 | 4 | 320 | Fire | Burn 4 | 0 | 1.5 | Delayed heavy strike: after 60 ticks, 320 Fire damage in radius 3, high Burn chance. |
| Heat Shell | Reaction | 250 | 0 | 0 | 0 | 1 | 0 | 70 | Fire | — | 0 | — | When hit in melee, the attacker takes 70 Fire damage. Once per turn. |
| Kindled Blood | Support | 300 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 | — | While equipped: this unit's Fire abilities cost 3 less MP and have +10 power; the team takes 5 less damage from Burn ticks. |

### Silkcut

| Name | Kind | JP | MP | Charge | Rng | Rad | VT | Power | El | St | Kn | Cr | Description |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Back Cut | Active | 80 | 5 | 0 | 1 | 0 | 1 | 120 | Neutral | — | 0 | 2.0 | Strike that always crits if the target's back is faced. |
| Poison Edge | Active | 150 | 7 | 0 | 1 | 0 | 1 | 100 | Neutral | Poison 4 | 0 | — | Strike that inflicts Poison for 4 turns. |
| Shadow Step | Active | 200 | 8 | 0 | 1–4 | 0 | 2 | 0 | Neutral | Haste 2 | 0 | — | Teleport to an empty tile within 4 and gain Haste 2. |
| Fan of Knives | Active | 300 | 13 | 0 | 1–2 | 2 | 1 | 90 | Neutral | — | 0 | — | Hits every target in radius 2 around Silkcut. |
| Shadowbind | Active | 350 | 15 | 0 | 1–5 | 0 | 2 | 80 | Dark | Stop 1 | 0 | — | Dark damage; target's CT resets to 0. |
| Assassin's Hour | Active | 450 | 24 | 0 | 1 | 0 | 1 | 160 | Dark | — | 0 | 2.5 | Single strike with a 2.5× crit multiplier; +30 hit if the target is below 50% HP. |
| Hour of Reckoning | Active | 500 | 26 | 0 | 1 | 0 | 1 | 230 | Dark | — | 0 | 2.5 | Silkcut ultimate: single strike at 230 power; always crits if the target is below 50% HP. |
| Cut the Line | Reaction | 250 | 0 | 0 | 1 | 0 | 1 | 100 | Neutral | Slow 2 | 0 | — | When an enemy within 1 casts, interrupt it and Slow the caster 2 turns. Once per turn. |
| Pickpocket | Support | 200 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 | — | While equipped: this unit gains 25% more EXP and JP, and enemies it hits drop 1 extra mark (once per battle). |

**Ability learn rules.** JP is earned into the unit's **current job**: the job the unit holds when the EXP
is gained. A unit learns a job's abilities with that job's JP — the abilities of its current job are
learned from that job's JP pool. Learning is manual in the party menu, costs the listed JP, and is
permanent; the learned abilities stay with the unit even after it switches jobs.

In battle a unit equips: the learned **actives** of its current job, plus the learned actives of **one
secondary job** (the player chooses it in the party menu), plus **one** learned reaction and **one** learned
support, which may come from any job. Unequipped learned abilities stay learnable and can be re-equipped
free.

## 6. Status effects

| Status | Duration (turns) | Effect | Cure |
|---|---|---|---|
| **Poison** | 4 | −10% HP per turn (rounded down, min 1); −5 Speed | Cleanse, Poison Ward item, Mend on a poisoned ally removes it |
| **Burn** | 3 | −8% HP per turn; −15% physical damage dealt; cannot charge delayed spells | Cleanse, Cool Balm item |
| **Slow** | 3 | Speed × 0.5 (floor); CT gains halved | Cleanse, Haste, item Haste Root |
| **Haste** | 3 | Speed × 1.5 (floor) | Expires; overwritten by Slow |
| **Sleep** | until damaged | CT frozen at current value; hit chance taken from attacker as +20; wakes on any damage or heal | Any damage, Cleanse |
| **Protect** | 3 | Physical and magic damage taken × 0.5 | Expires |
| **Regen** | 3 | +6% HP per turn (rounded down, min 1) | Expires |
| **Stop** | 1 | CT set to 0, turn ends immediately | Expires |
| **KO (Down)** | countdown | See below | Revive item, Last Rite |

**KO countdown.** A unit reduced to 0 HP is **Down**, not dead. It has a 3-turn countdown shown on its
portrait. Each of the owner's team's turns decrements it by 1 (the turn it falls does not count). If it
reaches 0:

- **Story characters** (Seryn, Tomas, Mother Heslop, Kestrel, Marrow, Ash, Vess) are **never lost for good**.
  If **Seryn**'s countdown ends, the **battle is lost**. Any other story character's countdown ending removes
  that character from the battle; they are back at **1 HP** after it.
- **Tavern recruits** (§10) can be **lost for good**: removed from the party permanently, their gear drops on
  the tile, and they cannot be recovered in Chapter 1.

Within the countdown a Down unit can be recovered by a Revive item or `Last Rite`, which restores it at 50%
max HP and clears the countdown. A Down unit cannot act, move, or be healed by normal heals; it can be
targeted by `Last Rite` and Revive items only.

**Stacking.** The same status re-applied refreshes duration to its full value; it does not stack in
magnitude. Protect + a second Protect = still ×0.5. Haste and Slow cancel: applying Slow to a Hasted unit
removes Haste and applies Slow.

## 7. Equipment

Prices in marks. `Rng` in tiles, `Pow` = weapon power (multiplies PA for physical, or is ignored for magic
weapons which use MA). All units may equip any weapon whose job row allows it (§4).

### Weapons

| Name | Slot | Job | Rng | Pow | El | Notes | Price |
|---|---|---|---|---|---|---|---|
| Iron Sword | Sword | Ashblade, Silkcut | 1 | 100 | Neutral | — | 240 |
| Ember Sword | Sword | Ashblade, Silkcut | 1 | 130 | Fire | +10 power vs Ice targets | 1,400 |
| Ash Bow | Bow | Longshot, Silkcut | 2–5 | 100 | Neutral | — | 260 |
| Longstrike Bow | Bow | Longshot, Silkcut | 3–6 | 125 | Neutral | min range 3 | 1,500 |
| Hearthkeeper Staff | Staff | Hearthkeeper | 1–4 | 80 | Holy | +15% heal power when worn by Hearthkeeper | 300 |
| Ember Rod | Rod | Emberwright, Hearthkeeper | 1–5 | 90 | Fire | Ember abilities cost 2 less MP | 1,200 |
| Frost Rod | Rod | Emberwright, Hearthkeeper | 1–5 | 90 | Ice | Ice abilities cost 2 less MP | 1,200 |
| Knife | Knife | all | 1 | 70 | Neutral | +2 Speed when equipped | 120 |
| Steel Axe | Axe | Ashblade | 1 | 145 | Neutral | −3 Speed | 900 |

### Armor

| Name | Slot | Job | PAD | MAD | Notes | Price |
|---|---|---|---|---|---|---|
| Cloth Robe | Armor | Hearthkeeper, Emberwright | 4 | 14 | — | 180 |
| Leather Jerkin | Armor | Ashblade, Longshot, Silkcut | 14 | 6 | — | 220 |
| Ember Mail | Armor | all | 18 | 10 | Immune to Burn | 1,600 |
| Guard Plate | Armor | Ashblade, Hearthkeeper | 26 | 12 | −1 Move | 1,800 |

### Helmets

| Name | Slot | Job | PAD | MAD | Notes | Price |
|---|---|---|---|---|---|---|
| Leather Cap | Helm | all | 3 | 3 | — | 90 |
| Iron Helm | Helm | Ashblade, Hearthkeeper | 7 | 5 | — | 350 |
| Cowl of Cinders | Helm | Emberwright, Hearthkeeper | 4 | 12 | +1 Jump | 1,100 |

### Accessories

| Name | Slot | Job | Effect | Price |
|---|---|---|---|---|
| Haste Band | Acc | all | +3 Speed | 400 |
| Ember Charm | Acc | all | Fire damage +15% | 900 |
| Life Charm | Acc | all | +15% max HP | 850 |

### Items (consumable, bought in town, used in battle, no MP)

| Name | Effect | Price |
|---|---|---|
| Salve | Heal one ally 60 flat HP | 60 |
| Greater Salve | Heal one ally 160 flat HP | 200 |
| Mana Dew | Restore 20 MP to one ally | 120 |
| Cleanse Balm | Remove all bad statuses from one ally | 100 |
| Rekindling Ash | Revive a Down ally at 50% HP (ends the countdown) | 500 |
| Cool Balm | Remove Burn from one ally | 70 |
| Haste Root | Apply Haste 3 to one ally | 150 |
| Poison Ward | Remove Poison from one ally | 80 |

Items are the unit's action for the turn: the §1 turn cost applies (CT − 100 after the turn, +20 if the
unit did not move, +20 if it did not act — using an item counts as acting, so no +20) and the item
resolves instantly at range 1–6, vertical tolerance 4, ignoring height and cover.

## 8. Enemies

Enemy stats are absolute at the listed level (no growth curve — they are placed, not levelled). `AI` is
one behaviour line the AI module reads. All enemies drop marks on death (see §10).

**Scaling.** An enemy fought above its listed level scales by `stat × (1 + 0.08 × (Lv − listed Lv))`,
rounded.

| Enemy | Type | Lv | HP | MP | PA | MA | PAD | MAD | Spd | Move/Jump | Rng | El | AI behaviour |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Compact Soldier | Human | 1–4 | 140 | 0 | 46 | 0 | 55 | 24 | 13 | 5/3 | 1 | Resist Fire | **Aggressive**: closes to the nearest unit and attacks; never retreats. |
| Compact Crossbow | Human | 2–5 | 110 | 0 | 40 | 0 | 40 | 18 | 15 | 5/3 | 2–5 | Resist Fire | **Ranged kiter**: stays 3+ tiles from the nearest unit; steps back if adjacent. |
| Emberwolf | Creature | 3–6 | 62 | 0 | 58 | 0 | 34 | 20 | 18 | 6/4 | 1 | Weak Ice | **Flanker**: pathfinds to the tile behind its target and attacks the back. |
| Moss Toad | Creature | 2–4 | 44 | 12 | 34 | 40 | 22 | 30 | 10 | 3/2 | 1–3 | Weak Fire | **Aggressive**: hops to melee range, uses `Tongue Lash` (knock 1) when it can. |
| Compact War-priest | Human | 4–7 | 46 | 34 | 30 | 56 | 24 | 44 | 14 | 4/2 | 1–5 | Resist Fire | **Cautious healer**: heals the lowest-HP ally within 5 with `Mend` before attacking; flees to 2 tiles if hurt below 40%. |
| Cinder Knight | Human | 6–9 | 160 | 0 | 74 | 0 | 65 | 14 | 12 | 5/3 | 1 | Resist Fire | **Guards the leader**: never leaves its boss within 3 tiles; intercepts any unit that comes within 2. |
| Ash Wraith | Creature | 5–8 | 58 | 26 | 40 | 62 | 26 | 50 | 16 | 5/4 | 1–4 | Weak Holy | **Aggressive**: flies over rough rock and water; `Chill Touch` (Ice) first, melee if adjacent. |
| Bridge Troll | Creature | 7–10 | 140 | 0 | 82 | 0 | 58 | 26 | 8 | 4/2 | 1 | Resist Fire | **Area blocker**: holds a chokepoint; `Ground Slam` (radius 1, knock 1) when 2+ units in radius 1, melee otherwise. |
| Ember Sentinel | Creature | 8–10 | 120 | 40 | 70 | 66 | 60 | 56 | 11 | 4/2 | 1–4 | Resist Fire | **Aggressive**: `Emberflare` on clusters of 2+ allies-enemies, melee otherwise. |

**Enemy abilities** (name · MP · power · element · status · AI use):

| Enemy | Ability | MP | Charge | Rng | Rad | Power | El | St | When used |
|---|---|---|---|---|---|---|---|---|---|
| Moss Toad | Tongue Lash | — | 0 | 1–2 | 0 | 90 | Neutral | — | Adjacent target available |
| Compact War-priest | Mend | 6 | 0 | 1–5 | 0 | 100 | Holy | — | Any ally below 70% HP within 5 |
| Compact War-priest | Ember Bolt | 5 | 0 | 1–5 | 0 | 90 | Fire | — | No ally needs healing |
| Cinder Knight | Shield Bash | — | 0 | 1 | 0 | 110 | Neutral | Slow 2 | Adjacent target |
| Ash Wraith | Chill Touch | — | 0 | 1 | 0 | 100 | Ice | Slow 2 | First action of battle, then melee |
| Bridge Troll | Ground Slam | — | 0 | 1 | 1 | 120 | Neutral | — | 2+ units in radius 1 |
| Ember Sentinel | Emberflare | 11 | 0 | 1–5 | 1 | 130 | Fire | Burn 2 | 2+ enemies clustered in radius 1 |
| Ember Sentinel | Emberfall | 26 | 60 | 0–7 | 3 | 180 | Fire | Burn 4 | Player group within 5 and HP < 60% |

### B5 Boss — the Hollow Warden (3 phases)

| Phase | Trigger | Change | New ability |
|---|---|---|---|
| 1 | Start | Stats below. Uses `Emberflare` and `Cinder Wall`. | — |
| 2 | HP ≤ 60% | Speed +6, gains `Protect` on itself, summon 2 Compact Soldiers at fixed tiles. | `Cinder Wall` every 3rd turn. |
| 3 | HP ≤ 25% | Speed +6, immune to Burn, `Emberfall` every 2nd turn, aura: all units within 3 take 6 Fire damage per turn. | `Emberfall`, `Hearthkeeper's Wrath`. |

| Stat | Value |
|---|---|
| HP 260 · MP 120 · PA 88 · MA 92 · PAD 70 · MAD 62 · Spd 17 | Move 5 · Jump 3 · Rng 1–6 |
| AI | **Boss script**: phase 1 rotates `Emberflare` (target the healer if visible) → melee → `Ember Bolt`. Phase 2 and 3 follow the table above; it never moves more than 2 tiles from its gate. |

`Hearthkeeper's Wrath` · MP 30 · Charge 80 · Rng 0–8 · Rad 3 · Power 220 · Fire · Burn 5 · Boss-only delayed
nuke that also destroys terrain objects in radius 3.

## Balance check

Formula (§3) applied against the two reference enemies — B1 **Compact Soldier** (HP 140, PAD 55, MAD 24)
and B3 **Cinder Knight** (HP 160, PAD 65, MAD 14). Both **Resist Fire** (×0.5). "Basic" = weapon attack
with the job's starting weapon power (fighters 100, Hearthkeeper staff 80, Emberwright rod 90). "First
ability" = Ashblade Blade Rush 150 (Neutral), Longshot Aimed Shot 160 (Neutral), Silkcut Assassin's Hour
160 (Dark — Soldier/Cinder take Dark ×1.0), Hearthkeeper Smite 70 (Holy ×1.0), Emberwright Frost Lance
100 (Ice ×1.0). "Ultimate" = Ashblade Skyfall 230, Longshot Full Power 245, Silkcut Hour of Reckoning
230; Hearthkeeper has no damage ultimate; Emberwright Emberfall 320 Fire → resisted ×0.5. Physical
abilities land on enemy PA Def, magic on enemy MA Def; element multipliers applied after mitigation.

Target bands: fighters' basic = 25–40% of equal-level enemy max HP; first ability = 1.3–1.7× basic;
ultimate = 2.0–2.5× basic. Casters' basic = 10–20% of enemy max HP (weak weapons: staff 80, rod 90);
Emberwright's best spell = 30–45%; Hearthkeeper Smite ≤ 30%; no row exceeds 90% of enemy max HP.
All rows below verified with `python3`.

| Job | Lv | Enemy | Basic | % HP | First ability | % HP | Ratio | Ultimate | % HP | Ratio |
|---|---|---|---|---|---|---|---|---|---|---|
| Ashblade | 1 | Soldier | 43 | 30.7% | 64 | 45.7% | 1.49 | 98 | 70.0% | 2.28 |
| Ashblade | 1 | Cinder | 40 | 25.0% | 60 | 37.5% | 1.5 | 92 | 57.5% | 2.3 |
| Ashblade | 5 | Soldier | 53 | 37.9% | 79 | 56.4% | 1.49 | 122 | 87.1% | 2.3 |
| Ashblade | 5 | Cinder | 50 | 31.2% | 75 | 46.9% | 1.5 | 114 | 71.2% | 2.28 |
| Longshot | 1 | Soldier | 43 | 30.7% | 68 | 48.6% | 1.58 | 104 | 74.3% | 2.42 |
| Longshot | 1 | Cinder | 40 | 25.0% | 64 | 40.0% | 1.6 | 98 | 61.3% | 2.45 |
| Longshot | 5 | Soldier | 50 | 35.7% | 81 | 57.9% | 1.62 | 123 | 87.9% | 2.46 |
| Longshot | 5 | Cinder | 47 | 29.4% | 76 | 47.5% | 1.62 | 116 | 72.5% | 2.47 |
| Silkcut | 1 | Soldier | 43 | 30.7% | 68 | 48.6% | 1.58 | 98 | 70.0% | 2.28 |
| Silkcut | 1 | Cinder | 40 | 25.0% | 64 | 40.0% | 1.6 | 92 | 57.5% | 2.3 |
| Silkcut | 5 | Soldier | 53 | 37.9% | 85 | 60.7% | 1.6 | 122 | 87.1% | 2.3 |
| Silkcut | 5 | Cinder | 50 | 31.2% | 80 | 50.0% | 1.6 | 114 | 71.2% | 2.28 |
| Hearthkeeper | 1 | Soldier | 18 | 12.9% | 33 | 23.6% | — | — | — | — |
| Hearthkeeper | 1 | Cinder | 16 | 10.0% | 36 | 22.5% | — | — | — | — |
| Hearthkeeper | 5 | Soldier | 20 | 14.3% | 42 | 30.0% | — | — | — | — |
| Hearthkeeper | 5 | Cinder | 18 | 11.2% | 45 | 28.1% | — | — | — | — |
| Emberwright | 1 | Soldier | 21 | 15.0% | 50 | 35.7% | — | 80 | 57.1% | — |
| Emberwright | 1 | Cinder | 20 | 12.5% | 54 | 33.8% | — | 87 | 54.4% | — |
| Emberwright | 5 | Soldier | 23 | 16.4% | 63 | 45.0% | — | 100 | 71.4% | — |
| Emberwright | 5 | Cinder | 22 | 13.8% | 68 | 42.5% | — | 110 | 68.8% | — |

All rows within band. Fighters use PA against enemy PA Def; casters' basic weapon attacks use PA against
enemy PA Def (staff 80, rod 90), and their spells use MA against enemy MA Def with element multipliers
applied — Emberfall (Fire) is resisted ×0.5 by both reference enemies, Frost Lance (Ice) lands ×1.0.
Fighter PA bases (66) place basics at 25–40% of equal-level HP; casters' spell bands come from MA and the
resistance multipliers above.

## 9. Progression

**EXP per action** (awarded to the acting unit immediately):

| Action | EXP |
|---|---|
| Damage a unit | `damage dealt / 10`, rounded |
| KO a unit | +25 (flat, on top of the damage EXP) |
| Heal or buff an ally | `amount healed / 8`, rounded, cap 15 per action |
| Take damage | `damage taken / 20`, rounded |
| Battle victory | the battle's EXP reward, split equally among living party members |

**Level curve (levels 1–10).** Total EXP needed to REACH level N:

| Lv | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|
| Total EXP to reach | 40 | 140 | 330 | 650 | 1,150 | 1,890 | 2,940 | 4,390 | 6,390 |

Level 1 starts at 0 EXP. A unit that gains EXP past level 10's threshold keeps the EXP but gains no more
levels. Stats are recomputed from `base + (level − 1) × growth` (§4) whenever a level is gained; HP and MP
increase by the delta and the current HP/MP rise by the same amount.

**Expected party level per battle.** The party's level when it enters each battle should be: **B1 1, B2 2,
B3 3–4, B4 5, B5 6**. Enemy levels in §12 are set to match these ±1.

**Entry-level table.** Victory rewards and kill EXP are tuned (not the curve) so each battle's entry level
equals its expected level. EXP per unit at entry = cumulative EXP divided equally among living party members;
kill EXP estimates are pre-split (victory + kills) per battle.

| Battle | Party size | EXP per unit at entry | Level at entry | Expected |
|---|---|---|---|---|
| B1 | 3 | 0 | 1 | 1 |
| B2 | 2 | 82 | 2 | 2 |
| B3 | 3 | 327 | 3 | 3–4 |
| B4 | 5 | 722 | 5 | 5 |
| B5 | 5 | 1,238 | 6 | 6 |

Tuned victory EXP rewards: B1 120, B2 300, B3 900, B4 2,300 (B5 1,600 unchanged — final battle).
Kill+damage EXP estimates per battle: B1 ~127, B2 ~190, B3 ~283, B4 ~283 (pre-split, all party members).
See §12 for the matching reward lines.

**JP per action** (job points, spent to learn abilities):

| Action | JP |
|---|---|
| Damage a unit | `damage dealt / 20`, rounded |
| KO a unit | +10 |
| Heal/buff an ally | `amount / 12`, rounded, cap 12 |
| Take damage | `damage taken / 30`, rounded |
| Battle victory | battle's JP reward, split equally |

**How abilities are learned.** JP is earned into the unit's **current job** — the job the unit holds at the
moment the action is resolved. A unit learns its **current job's** abilities with that job's JP: learning is
manual in the party menu, costs the listed JP, and is permanent, and the learned ability stays with the unit
after it switches jobs. Switching jobs does not refund or erase learned abilities; it changes which job's
JP pool you are earning into.

**In battle.** A unit equips the learned **actives** of its current job, plus the learned actives of **one
secondary job** (chosen in the party menu), plus **one** learned reaction and **one** learned support, which
may come from any job.

**Job change.** Any unit may switch between the 5 jobs at any time in the town party menu, for free,
outside battle. Switching: resets CT to 0, keeps level and EXP, keeps learned abilities, recalculates
stats from the new job's base + growth at the unit's current level, and clears job-scoped statuses.
A unit's level is job-independent. Enemies do not change jobs.

## 10. Economy

**Starting money: 500 marks.** Money is shared across the party (one wallet).

**Battle rewards** (paid on victory, before any EXP split):

| Battle | Marks | EXP | JP |
|---|---|---|---|
| B1 Tutorial skirmish | 300 | 120 | 60 |
| B2 Forest ravine | 700 | 300 | 150 |
| B3 River crossing | 1,100 | 900 | 260 |
| B4 Ruined chapel | 1,800 | 2,300 | 450 |
| B5 Ember gate | 3,000 | 1,600 | 800 | (+ boss drop 600 marks)

**Enemy drops** (marks on death, independent of the battle reward): Bandit 25 · Compact Crossbow 30 ·
Emberwolf 45 · Moss Toad 20 · Compact War-priest 55 · Cinder Knight 80 · Ash Wraith 70 · Bridge Troll 110 ·
Ember Sentinel 130 · Boss 600. `Pickpocket` (§5) adds 1 extra mark per hit from its holder, once per battle.

**Shop stock per stage** (town shop, priced per §7; only these items are purchasable at that stage):

| Stage (after battle) | Weapons | Armor / Helmets | Accessories | Items |
|---|---|---|---|---|
| After B1 | Iron Sword, Ash Bow, Knife, Hearthkeeper Staff | Leather Jerkin, Cloth Robe, Leather Cap | Haste Band | Salve, Mana Dew, Cleanse Balm, Cool Balm |
| After B2 | Ember Sword, Longstrike Bow, Steel Axe, Ember Rod | Ember Mail, Iron Helm | Ember Charm, Life Charm | Salve, Greater Salve, Mana Dew, Cleanse Balm, Rekindling Ash |
| After B3 | Frost Rod, Hearthkeeper Staff | Guard Plate, Cowl of Cinders | Haste Band, Ember Charm | Greater Salve, Mana Dew, Cleanse Balm, Haste Root, Rekindling Ash, Poison Ward |
| After B4 | Ember Sword, Longstrike Bow, Ember Rod, Frost Rod | Ember Mail, Guard Plate, Iron Helm, Cowl of Cinders | Ember Charm, Life Charm, Haste Band | Salve, Greater Salve, Mana Dew, Cleanse Balm, Rekindling Ash |

Shop stock is cumulative and never removes an item once unlocked. Selling: any owned item sells for 50% of
its price, rounded down.

**Tavern recruits.** The tavern offers **3 generic recruits**, refreshed after every battle for a fee.
Price: `120 + (recruit level × 60)` marks. Recruit levels: B1→2, B2→3, B3→4, B4→5, B5→6. Buying replaces one
of the 3 offers; the other two persist until the next refresh.

Generic recruit generation (deterministic from a seed, so tests can reproduce it):

```
seed   = battleNumber * 1000 + recruitIndex
job    = JOBS[(seed >> 3) % 5]
level  = tavernLevelTable[battleNumber]
stats  = jobBase + (level - 1) * jobGrowth        // same formula as party units
name   = generated from seed, from STORY.md's name pools
gear   = job's cheapest weapon + cheapest allowed armor, already equipped
status = fresh: 0 EXP, 0 JP, level = tavernLevelTable value, full HP/MP
```

Buying a recruit adds them to the party roster (max 6 in a battle, unlimited in the roster). Story recruits
(Kestrel, Marrow, Ash and Vess) are NOT bought — they join by script and cost no marks.

## 11. Tutorial (battle B1, guided)

B1 is a scripted tutorial. Each step has a **trigger** (what the player must do) and a **complete
condition** (the check that advances the tutorial). Steps run in order; a step cannot be skipped.

| # | Step | Player instruction | Trigger | Complete condition |
|---|---|---|---|---|
| T1 | Select a unit | "Select Seryn." | Any click/tap on a friendly unit | That unit is selected (its move range is drawn) |
| T2 | Move | "Move onto the highlighted tile." | Unit selected | Unit's position equals the highlighted tile, OR the unit has used its move |
| T3 | Height and jump | "Climb the ledge to reach higher ground." | Unit is adjacent to a tile with `H` higher than its own | Unit's `H` is ≥ the ledge tile's `H`, and it is standing on it |
| T4 | Attack | "Attack the Compact Soldier." | Enemy within the unit's weapon range and line of sight | An attack was declared on any enemy (resolution is automatic) |
| T5 | Facing and back attack | "Circle behind the Compact Soldier and strike its back." | Unit is in a tile orthogonally opposite the enemy's facing | A hit landed while the defender's facing gave +20 (back) |
| T6 | Turn order | "Watch the turn-order strip." | T5 completed | The strip has been visible for 3 seconds, OR the player has advanced the turn once |
| T7 | Ability with charge time | "Cast Hearth Flare on the Compact Soldier." | Mother Heslop is in the party and within range | `Hearth Flare` has resolved (Charge 30, Rng 1–5, Power 100, Fire) |
| T8 | Wait and set facing | "End your turn with Wait and choose a facing." | Any unit's turn | A Wait was chosen AND a facing was picked; the unit's facing changed |
| T9 | Finish | "Defeat the remaining Compact Soldiers." | T1–T8 complete | All enemies in B1 are KO'd or Down |

Tutorial rules: the UI dims everything outside the highlighted tile(s); the instruction box is not
dismissable; the player cannot lose B1 during T1–T8 (any KO'd tutorial unit is auto-revived at 30% HP at
the start of the next party turn, once). After T9 the tutorial flag is set and never shown again.

## 12. Battles

All maps are square, `x,y` from 0. Heights are in half-block units. "Party" = up to 6 units. Enemy
spawns are fixed tiles (scripted), so autoplay is reproducible.

### B1 — Tutorial skirmish (village outskirts, dawn)

| | |
|---|---|
| Map | **12×12** |
| Terrain | Flat village road (H 0) with one 2-half-block stone ledge at `4,5`–`6,5`; 3 haystacks as obstacles at `2,8`, `8,3`, `9,9`; shallow water 1 tile at `10,6`. |
| Party start | Seryn `1,6`; Tomas `1,7`; Mother Heslop `0,6`. |
| Enemies | 3× Compact Soldier Lv1 at `8,4`, `9,6`, `7,9`. |
| Objective | Defeat all (guided, §11). |
| Reward | 300 marks, 120 EXP, 60 JP. |
| After | **Kestrel joins** (Longshot). Tomas and Mother Heslop leave the party. Town hub unlocks. |

### B2 — Forest ravine (mossy ravine, noon, god-rays)

| | |
|---|---|
| Map | **13×13** |
| Terrain | A ravine trench of depth 3 half-blocks running `y = 6` across `x = 2..10` (walls on both sides, crossable only at `x = 2` and `x = 10` where the slope is 1). Mossy ground H 0–2 elsewhere. 6 tree obstacles. |
| Party start | Seryn `1,2`; Kestrel `0,3`; all remaining party at `0,1`–`1,4`. |
| Enemies | 2× Compact Soldier Lv2 (`4,8`, `8,8`), 2× Compact Crossbow Lv2 (`3,10`, `9,10`), 1× Emberwolf Lv3 (`6,11`), 1× Moss Toad Lv2 (`6,3`). |
| Objective | Defeat all enemies. |
| Reward | 700 marks, 300 EXP, 150 JP. |
| After | Shop stock stage 2. **Marrow joins** (Hearthkeeper). |

### B3 — River crossing (river ford + bridge, dusk)

| | |
|---|---|
| Map | **14×14** |
| Terrain | River runs `x = 6..7` top to bottom: deep water (blocked) except a **bridge** at `y = 4..5` and a **ford** at `y = 10..11` (shallow water, cost 3). West bank H 1, east bank H 2. 4 rock obstacles. |
| Party start | Seryn `1,7`; Kestrel `0,7`; Marrow `0,8`; party spread `0,6`–`1,9`. **Guest: Wren** (non-combatant, Move 5, Jump 2, HP 60, no attacks) at `2,7`. |
| Enemies | 3× Compact Soldier Lv4 (`10,3`, `11,7`, `10,11`), 2× Compact Crossbow Lv4 (`12,4`, `12,10`), 1× Cinder Knight Lv5 (`11,8`), 1× Compact War-priest Lv4 (`12,8`). |
| Objective | **Protect the Guest** — lose if the Guest is KO'd. Defeat all enemies to win. The Guest may move 3 tiles per turn toward the east bank exit at `13,7`; reaching it wins immediately if all enemies are also defeated. |
| Reward | 1,100 marks, 900 EXP, 260 JP. |
| After | **Ash joins** (Emberwright). Shop stock stage 3. |

### B4 — Ruined chapel (ruins at night, torches, fireflies)

| | |
|---|---|
| Map | **15×15** |
| Terrain | Chapel floor H 0 inside walls `x = 3..11`, `y = 2..12` with 3 broken-wall gaps. Rubble (cost 2) at 8 scattered tiles. 4 torch tiles that emit light and take out 1 obstacle each if attacked (HP 20). 2 shallow puddles. Leader's dais at `7,3`–`8,3`, H 2. |
| Party start | Seryn `7,13`; Kestrel `6,14`; Marrow `8,14`; Ash `5,13`; Vess `9,13`. |
| Enemies | **Leader: Sister Ilyra, Compact War-priest Lv6** at `7,3` (HP 90, MP 70, PA 44, MA 74, PAD 38, MAD 62, Spd 15) with `Mend`, `Ember Bolt`, `Ward`. Escort: 2× Cinder Knight Lv5 (`6,4`, `8,4`), 2× Compact Crossbow Lv4 (`4,6`, `10,6`), 2× Moss Toad Lv4 (`5,9`, `9,9`), 1× Ash Wraith Lv5 (`7,10`). |
| Objective | **Defeat the leader** — the battle ends the moment Sister Ilyra is KO'd, regardless of escorts. |
| Reward | 1,800 marks, 2,300 EXP, 450 JP. |
| After | Shop stock stage 4. No join. |

### B5 — Ember gate (burning fortress gate, firelight)

| | |
|---|---|
| Map | **16×16** |
| Terrain | Gate plaza H 0. Lava tiles (enter = Burn) in a band `y = 12..13` at `x = 3..5` and `x = 10..12`. Two raised flanks H 3 at `x = 0..2` and `x = 13..15`, `y = 4..11`, reachable only by 2-step ramps at `0,8` and `15,8`. The gate itself `7,0`–`8,0` is an obstacle wall; the boss stands at `7,2`–`8,2` on an H 2 dais. 6 pillar obstacles. |
| Party start | Seryn `7,15`; Kestrel `6,15`; Marrow `8,15`; Ash `9,15`; Vess `5,15`. |
| Enemies | Boss **the Hollow Warden** (§8) at `7,2`. 2× Cinder Knight Lv7 (`6,4`, `8,4`), 2× Ember Sentinel Lv7 (`5,9`, `9,9`), 2× Ash Wraith Lv7 (`3,11`, `11,11`), 2× Compact Soldier Lv6 (`7,10`, `7,11`). |
| Pre-battle | **Commander Draven** appears in the scene before B5 and then leaves. He does not fight. |
| Objective | Defeat the boss. Escorts may live or die. Losing all party members loses the battle. |
| Reward | 3,000 marks, 1,600 EXP, 800 JP, boss drop 600 marks. |
| After | Chapter 1 ends. No join. |

**Party cap.** 6 units may be deployed per battle. Roster is unlimited. If the roster exceeds 6, the
player chooses the deployment set in the pre-battle screen.
