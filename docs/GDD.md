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
## 5. Abilities

Columns: **JP** = JP cost to learn · **MP** = MP cost per use · **Charge** = charge time in ticks
(`0` = instant, resolves at end of the acting unit's activation; `>0` = delayed spell, see §1) ·
**Rng** = tile range, min-max · **Rad** = area radius in tiles (0 = single target) · **VT** = vertical
tolerance in half-blocks (target may differ from caster by ±VT) · **Power** = damage/heal power ·
**El** = element · **St** = status inflicted on hit · **Kn** = knockback tiles · **Cr** = crit multiplier.

Reaction abilities (1 per job) trigger automatically on the trigger condition, once per enemy turn.
Support abilities (1 per job) are passive while equipped, no MP, no activation.

### Ashblade

| Name | Kind | JP | MP | Charge | Rng | Rad | VT | Power | El | St | Kn | Cr | Description |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Cleave | Active | 100 | 6 | 0 | 1 | 1 | 1 | 130 | Neutral | — | 0 | — | Hits the target and one adjacent tile. |
| Guard Break | Active | 150 | 8 | 0 | 1 | 0 | 1 | 100 | Neutral | Slow 3 | 0 | — | Low damage, cuts target PAD 25% for 3 turns. |
| Ember Cleave | Active | 250 | 12 | 0 | 1 | 1 | 1 | 150 | Fire | — | 0 | — | Cleave that deals Fire damage and may Burn. |
| Bulwark Slam | Active | 300 | 14 | 0 | 1–2 | 1 | 1 | 120 | Neutral | — | 1 | — | Jumps to a tile 2 away, hits its area, knocks back 1. |
| Second Wind | Active | 200 | 10 | 0 | 0 | 0 | 0 | 30% max HP | Neutral | Haste 2 | 0 | — | Self-heal and gain Haste for 2 turns. |
| Blade Rush | Active | 400 | 18 | 0 | 1–3 | 0 | 1 | 170 | Neutral | — | 1 | 2.0 | Charge a straight line up to 3 tiles, strike, knock back. |
| Riposte | Reaction | 200 | 0 | 0 | 1 | 0 | 1 | 90 | Neutral | — | 0 | — | On being hit in melee, immediately counter-attack for 90 power. Once per turn. |
| Iron Skin | Support | 250 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 | — | While equipped: +10 PAD, and the first hit each battle deals 5 less. |

### Longshot

| Name | Kind | JP | MP | Charge | Rng | Rad | VT | Power | El | St | Kn | Cr | Description |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Pinning Shot | Active | 100 | 5 | 0 | 2–5 | 0 | 2 | 110 | Neutral | Slow 2 | 0 | — | Long shot that slows the target 2 turns. |
| Twin Arrow | Active | 200 | 9 | 0 | 2–5 | 0 | 2 | 80 ×2 | Neutral | — | 0 | — | Fires two arrows at the same target; two independent rolls. |
| Flare Arrow | Active | 250 | 12 | 0 | 2–5 | 1 | 2 | 120 | Fire | Burn 2 | 0 | — | Explodes on impact, area radius 1, may Burn. |
| Frost Arrow | Active | 250 | 12 | 0 | 2–5 | 1 | 2 | 120 | Ice | Slow 2 | 0 | — | Explodes on impact, area radius 1, may Slow. |
| Skyfall | Active | 400 | 20 | 0 | 3–7 | 2 | 4 | 160 | Bolt | — | 0 | — | Strikes a chosen tile from above; ignores height and cover. |
| Vanish Step | Active | 300 | 8 | 0 | 0 | 0 | 0 | 0 | Neutral | Haste 3 | 0 | — | Teleport up to 4 tiles to any visible empty tile and gain Haste 3. |
| Cover Fire | Reaction | 200 | 0 | 0 | 2–6 | 0 | 2 | 70 | Neutral | — | 0 | — | When an ally within 6 tiles is hit, shoot the attacker for 70 power. Once per turn. |
| Hawk Eye | Support | 250 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 | — | While equipped: +15 to this unit's hit chance with bows, and ignores 5 of the target's evasion. |

### Warden

| Name | Kind | JP | MP | Charge | Rng | Rad | VT | Power | El | St | Kn | Cr | Description |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Mend | Active | 80 | 6 | 0 | 1–5 | 0 | 3 | 110 | Holy | — | 0 | — | Heal one ally. |
| Cleanse | Active | 120 | 6 | 0 | 1–5 | 0 | 3 | 90 | Holy | — | 0 | — | Heal one ally and remove all bad statuses. |
| Ward | Active | 150 | 8 | 0 | 1–5 | 1 | 3 | 0 | Holy | Protect 3 | 0 | — | Area: grants Protect to all allies in radius 1. |
| Smite | Active | 250 | 12 | 0 | 1–5 | 0 | 3 | 130 | Holy | — | 1 | — | Holy damage, knocks back 1. Double damage vs Dark. |
| Renewal | Active | 350 | 16 | 40 | 0–6 | 2 | 4 | 100 | Holy | Regen 3 | 0 | — | Delayed area heal-over-time: heals 100 power on entry and 40 per turn for 3 turns. |
| Last Rite | Active | 400 | 22 | 0 | 1–5 | 0 | 3 | 0 | Holy | Revive | 0 | — | Revive a KO'd ally at 50% HP; costs MP even on failure. |
| Aegis Call | Reaction | 250 | 0 | 0 | 1–4 | 0 | 3 | 0 | Holy | Protect 2 | 0 | — | When an ally within 4 is KO'd, grant that ally Protect 2 before the KO check. Once per battle. |
| Quiet Hands | Support | 200 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 | — | While equipped: all heals on this unit's team are 10% stronger, and items cost no MP. |

### Emberwright

| Name | Kind | JP | MP | Charge | Rng | Rad | VT | Power | El | St | Kn | Cr | Description |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Ember Bolt | Active | 80 | 5 | 0 | 1–5 | 0 | 2 | 100 | Fire | — | 0 | — | Single-target Fire damage. |
| Emberflare | Active | 200 | 11 | 0 | 1–5 | 1 | 2 | 120 | Fire | Burn 3 | 0 | — | Area Fire burst, may Burn. |
| Cinder Wall | Active | 250 | 13 | 30 | 1–6 | 2 | 3 | 60 | Fire | — | 0 | — | Delayed: leaves a 2-tile-radius wall of fire for 3 turns; units entering take 60 Fire damage and Burn. |
| Frost Lance | Active | 250 | 12 | 0 | 1–5 | 0 | 2 | 130 | Ice | Slow 2 | 0 | — | Ice damage that Slows. |
| Gale Thrust | Active | 300 | 14 | 0 | 1–4 | 1 | 2 | 110 | Bolt | — | 2 | — | Bolt burst that knocks the target back 2 tiles. |
| Emberfall | Active | 450 | 26 | 60 | 0–7 | 3 | 4 | 190 | Fire | Burn 4 | 0 | 1.5 | Delayed heavy strike: after 60 ticks, 190 Fire damage in radius 3, high Burn chance. |
| Heat Shell | Reaction | 250 | 0 | 0 | 0 | 1 | 0 | 70 | Fire | — | 0 | — | When hit in melee, the attacker takes 70 Fire damage. Once per turn. |
| Kindled Blood | Support | 300 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 | — | While equipped: this unit's Fire abilities cost 3 less MP and have +10 power; the team takes 5 less damage from Burn ticks. |

### Silkcut

| Name | Kind | JP | MP | Charge | Rng | Rad | VT | Power | El | St | Kn | Cr | Description |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Back Cut | Active | 80 | 5 | 0 | 1 | 0 | 1 | 120 | Neutral | — | 0 | 2.0 | Strike that always crits if the target's back is faced. |
| Poison Edge | Active | 150 | 7 | 0 | 1 | 0 | 1 | 100 | Neutral | Poison 4 | 0 | — | Strike that inflicts Poison for 4 turns. |
| Shadow Step | Active | 200 | 8 | 0 | 1–4 | 0 | 2 | 0 | Neutral | Haste 2 | 0 | — | Teleport to an empty tile within 4 and gain Haste 2. |
| Fan of Knives | Active | 300 | 13 | 0 | 1–2 | 2 | 1 | 90 | Neutral | — | 0 | — | Hits every target in radius 2 around Silkcut. |
| Shadowbind | Active | 350 | 15 | 0 | 1–5 | 0 | 2 | 80 | Dark | Stop 1 | 0 | — | Dark damage; target's CT resets to 0. |
| Assassin's Hour | Active | 450 | 24 | 0 | 1 | 0 | 1 | 200 | Dark | — | 0 | 2.5 | Single strike with a 2.5× crit multiplier; +30 hit if the target is below 50% HP. |
| Cut the Line | Reaction | 250 | 0 | 0 | 1 | 0 | 1 | 100 | Neutral | Slow 2 | 0 | — | When an enemy within 1 casts, interrupt it and Slower the caster 2 turns. Once per turn. |
| Pickpocket | Support | 200 | 0 | 0 | 0 | 0 | 0 | — | — | — | 0 | — | While equipped: this unit gains 25% more EXP and JP, and enemies it hits drop 1 extra gil (once per battle). |

**Ability learn rules.** An ability is learned once its JP cost is paid; it is then permanently owned by
that unit and usable in ANY job that lists the ability's job tag as allowed. Job tags: Ashblade abilities
are usable by Ashblade and Silkcut; Longshot by Longshot and Silkcut; Warden by Warden; Emberwright by
Emberwright and Warden; Silkcut by Silkcut and Ashblade. A unit may have 8 equipped at once (6 active +
1 reaction + 1 support); unequipped learned abilities stay learnable and re-equippable free.

## 6. Status effects

| Status | Duration (turns) | Effect | Cure |
|---|---|---|---|
| **Poison** | 4 | −10% HP per turn (rounded down, min 1); −5 Speed | Cleanse, Poison Ward item, Mend on a poisoned ally removes it |
| **Burn** | 3 | −8% HP per turn; −15% physical damage dealt; cannot charge delayed spells | Cleanse, Cool Balm item |
| **Slow** | 3 | Speed × 0.5 (floor); CT gains halved | Cleanse, Haste, item Haste Root |
| **Haste** | 3 | Speed × 1.5; +10 CT per tick instead of Speed | Expires; overwritten by Slow |
| **Sleep** | until damaged | CT frozen at current value; hit chance taken from attacker as +20; wakes on any damage or heal | Any damage, Cleanse |
| **Protect** | 3 | Physical and magic damage taken × 0.5 | Expires; overwritten by Shell Break |
| **Regen** | 3 | +6% HP per turn (rounded down, min 1) | Expires |
| **Stop** | 1 | CT set to 0, turn ends immediately | Expires |
| **KO (Down)** | countdown | See below | Revive item, Last Rite, Phoenix Down equivalent |

**KO countdown.** A unit reduced to 0 HP is **Down**, not dead. It has a 3-turn countdown shown on its
portrait. Each of the owner's team's turns decrements it by 1 (the turn it falls does not count). If it
reaches 0, the unit is **lost for good**: removed from the party permanently, its gear drops on the tile,
and it cannot be recovered in Chapter 1 — except by a Revive item or `Last Rite` used within the
countdown, which restores it at 50% max HP and clears the countdown. A Down unit cannot act, move, or be
healed by normal heals; it can be targeted by `Last Rite` and Revive items only.

**Stacking.** The same status re-applied refreshes duration to its full value; it does not stack in
magnitude. Protect + a second Protect = still ×0.5. Haste and Slow cancel: applying Slow to a Hasted unit
removes Haste and applies Slow.

## 7. Equipment

Prices in gil. `Rng` in tiles, `Pow` = weapon power (multiplies PA for physical, or is ignored for magic
weapons which use MA). All units may equip any weapon whose job row allows it (§4).

### Weapons

| Name | Slot | Job | Rng | Pow | El | Notes | Price |
|---|---|---|---|---|---|---|---|
| Iron Sword | Sword | Ashblade, Silkcut | 1 | 100 | Neutral | — | 240 |
| Ember Sword | Sword | Ashblade, Silkcut | 1 | 130 | Fire | +10 power vs Ice targets | 1,400 |
| Ash Bow | Bow | Longshot, Silkcut | 2–5 | 100 | Neutral | — | 260 |
| Longstrike Bow | Bow | Longshot, Silkcut | 3–6 | 125 | Neutral | min range 3 | 1,500 |
| Warden Staff | Staff | Warden | 1–4 | 80 | Holy | +15% heal power when worn by Warden | 300 |
| Ember Rod | Rod | Emberwright, Warden | 1–5 | 90 | Fire | Ember abilities cost 2 less MP | 1,200 |
| Frost Rod | Rod | Emberwright, Warden | 1–5 | 90 | Ice | Ice abilities cost 2 less MP | 1,200 |
| Knife | Knife | all | 1 | 70 | Neutral | +2 Speed when equipped | 120 |
| Steel Axe | Axe | Ashblade | 1 | 145 | Neutral | −3 Speed | 900 |

### Armor

| Name | Slot | Job | PAD | MAD | Notes | Price |
|---|---|---|---|---|---|---|
| Cloth Robe | Armor | Warden, Emberwright | 4 | 14 | — | 180 |
| Leather Jerkin | Armor | Ashblade, Longshot, Silkcut | 14 | 6 | — | 220 |
| Ember Mail | Armor | all | 18 | 10 | Immune to Burn | 1,600 |
| Warden Plate | Armor | Ashblade, Warden | 26 | 12 | −1 Move | 1,800 |

### Helmets

| Name | Slot | Job | PAD | MAD | Notes | Price |
|---|---|---|---|---|---|---|
| Leather Cap | Helm | all | 3 | 3 | — | 90 |
| Iron Helm | Helm | Ashblade, Warden | 7 | 5 | — | 350 |
| Cowl of Cinders | Helm | Emberwright, Warden | 4 | 12 | +1 Jump | 1,100 |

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
| Phoenix Feather | Revive a Down ally at 50% HP (ends the countdown) | 500 |
| Cool Balm | Remove Burn from one ally | 70 |
| Haste Root | Apply Haste 3 to one ally | 150 |
| Poison Ward | Remove Poison from one ally | 80 |

Items are used as the unit's action for the turn: the unit's CT pays −40 and the item resolves instantly
at range 1–6, vertical tolerance 4, ignoring height and cover.
