# Ember's Story — Chapter 1 masterplan

Owner: Eddie. Orchestrator and reviewer: Claude (writes no game code). Builders: Qwen4 35B-A3B 3.25-bit
(local, free), 6 agents — 3 on the desk server, 3 on the Studio server. **Every line of game code, art and
sound comes from Qwen.**

## The goal, as a check

Chapter 1 of an original tactics RPG, in the genre of isometric job-system tactics games, playable start to
finish in a desktop browser, about one hour long:

1. `npm test` passes (Qwen's logic tests).
2. `node tools/smoke.mjs <scene>` passes for title, story, worldmap, town and battle1..battle5: loads, no
   console errors, screenshot saved to `shots/<scene>.png`.
3. `node tools/autoplay.mjs` plays battles 1–5 with the AI on both sides and every battle reaches a result.
4. Claude plays the tutorial and battle 2 by hand and reviews every screen against `docs/ART.md`.
5. Two test rounds in a row find nothing new.

## Fixed decisions (Eddie, 2026-12-09)

- **All assets from Qwen's code**: pixel art drawn by code at runtime (canvas), all music and sound
  synthesized by code (WebAudio). No image, audio or font files; no downloads except npm `three` and
  `playwright@1.64.1`.
- **HD-2D look**: pixel-art characters standing in a lit 3D height-map; pixel-textured blocks; real-time
  sun and point lights with shadows; bloom, tilt-shift depth of field, fog, ambient particles; smooth camera
  rotation and zoom.
- **Chapter size**: tutorial battle + 4 story battles, a town (shop, tavern recruiting, party/jobs), a world
  map, 5 jobs, 4 story recruits (one per job) plus tavern recruits.
- **The 5 jobs, by role**: sword fighter, archer, healer (white/holy magic), ember caster (fire and element
  magic), rogue. Their names and numbers come from `docs/GDD.md`; every other doc uses these roles.
- **Original**: no names, characters, places, story, music or art from Final Fantasy Tactics or any other
  game. The genre's mechanics are fair game: height grid, speed-based turn order, jobs and abilities,
  charge-time spells, facing, recruits.

- **GitHub (Eddie, 2026-12-10):** github.com/eddiesk-cell/embers-story, public. Every accepted row pushes `main`.
  The team play-test link is published only by phase P7, from committed `main`.

## Story canon (set 2026-12-09 from the first GDD and STORY drafts; both docs follow this)

| Who | Job (role) | In the party |
|---|---|---|
| **Seryn** (hero) | sword fighter | from the start |
| **Tomas** (her brother) and **Mother Heslop** | Tomas: sword fighter; Heslop: ember caster with one charged spell | **B1 only**, player-controlled. Heslop casts the tutorial's charged spell (step T7). Tomas is wounded in B1 and stays in Redwells, **alive** (he greets them in the ending) |
| **Kestrel** | archer | joins after B1, fights B2 onward |
| **Marrow** | healer | joins after B2, fights B3 onward |
| **Ash** | ember caster | joins after B3, fights B4 onward |
| **Vess** | rogue | joins in the scene between B3 and B4, fights B4 onward |
| **Wren** | guest, cannot fight | B3 only (protect her) |
| **Sister Ilyra** | B4 leader (war-priest: heals, fire) | captured when defeated |
| **The Hollow Warden** | B5 boss, 3 phases | Commander Draven appears before B5, wakes it, and retreats (the hook for chapter 2) |

- **Healer job name is not "Warden"** — the order, the boss and the job would all share it. GDD picks
  another name.
- **Money is "marks"**, never "gil". No item named after another game's item ("Phoenix ..." included).
- **Scenes**: S1 opening (before B1) · S2 Redwells (after B1) · S3 river road (after B2) · S4 the deserter,
  Vess joins (after B3) · S5 the chapel (after B4) · S6 the gate (after B5) · S7 ending.

## Chapter skeleton (every doc and file follows this)

| # | Battle | Biome / light | Objective |
|---|---|---|---|
| B1 | Tutorial skirmish | village outskirts, dawn | defeat all (guided) |
| B2 | Forest ravine | mossy ravine, noon, god-rays | defeat all |
| B3 | River crossing | river ford + bridge, dusk | protect a guest |
| B4 | Ruined chapel | ruins at night, torches, fireflies | defeat the leader |
| B5 | Ember gate (boss) | burning fortress gate, firelight | defeat the boss |

Between battles: story scenes, the world map, and the town hub (after B1).

## Phases — every trigger armed before the first agent starts

| Phase | Trigger | Rows | Check |
|---|---|---|---|
| P0 design | start | GDD, STORY, ART, AUDIO docs + code scaffold (parallel) | each doc has its required sections, committed; scaffold smoke passes AND fails on a bad scene |
| P1 architecture | P0 accepted | `docs/ARCHITECTURE.md`: every file, owner, API, tests | Claude review |
| P2 tests | P1 accepted | one test row per logic file: a Qwen session writes `tests/<file>.test.js` from GDD.md + ARCHITECTURE.md, before the code exists | tests run and fail (no code yet), Claude reviews that they encode the GDD rules |
| P2 modules | its test row accepted | one row per file in the architecture map, sliced by directory, written by a DIFFERENT Qwen session | `node --check`, its locked tests pass, the test file unchanged since the test row; visual files: sandbox smoke + screenshot Qwen looks at, then Claude |
| P3 integration | P2 modules of a system accepted | battle loop → tutorial → town/world/menus → story flow | smoke + autoplay |
| P4 content | P3 accepted | 5 maps, enemies, dialogue, recruits | smoke per battle + autoplay |
| P5 polish | P4 accepted | lighting, effects, music, juice passes | Claude visual + audio review |
| P6 test loop | P5 accepted | bugs found → fix rows → re-run | 2 clean rounds |
| P7 play-test link (Eddie 2026-12-10) | first time goal checks 2–4 pass: every scene loads, autoplay finishes battles 1–5, Claude's hand play of the tutorial and battle 2 is clean | none: Claude runs `../embers-story-orchestra/deploy_pages.py` | https://eddiesk-cell.github.io/embers-story/ loads to the title screen in a real browser; Eddie gets the link for his team. Re-published after every clean P6 round, never from unreviewed work. |

Rows for P2–P6 are generated by Claude from the accepted architecture and from what the tests find.

## How a row runs

pull from one shared pool → Qwen works and commits → the row's CHECK runs (on failure the same Qwen
session gets the output, up to 2 more tries) → Claude reviews and grades the pass (Good / OK / Bad) →
accept, or findings go back to the **same** Qwen session. After 3 failed reviews Claude cannot take over
(no code from Claude), so the row is split smaller with a sharper brief and restarted.

## Meter

Rows accepted (running total), Qwen commits, and a scorecard of every pass with its grade:
`embers-story-orchestra/SCORECARD.md`.
