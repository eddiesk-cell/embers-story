# Ember's Story — Chapter 1 Architecture

The game is a Three.js browser app: `src/main.js` owns the renderer and scene loader, and every scene is a
module exporting `create(ctx)` that returns `{ scene, camera, update(dt), dispose() }`. Scenes swap via
`ctx.goto(name)`; tests and tooling drive everything through `window.__ember`. Chapter 1 ships five jobs,
CT-based grid battles on maps B1–B5, seven story scenes, and a procedural paper-doll art style built only
from the master palette. All audio is synthesised in WebAudio; there are no binary assets.

## File map

### Root

| path | purpose | exports | imports |
|---|---|---|---|
| `index.html` | Page shell; mounts `<canvas id="c">`, loads `src/main.js` | — | `src/main.js` |
| `src/main.js` | Renderer + scene loader + RAF loop; owns `ctx` and `window.__ember` | — (entry point) | `three`, `src/scenes/title.js`, `src/scenes/sandbox.js`, `src/scenes/story.js`, `src/scenes/worldmap.js`, `src/scenes/town.js`, `src/scenes/battle.js` |
| `src/scenes/sandbox.js` | Dev sandbox: 8×8 block grid, sprite card, camera orbit (contract reference) | `create(ctx) -> {scene, camera, update(dt), dispose()}` | `three` |
| `tools/smoke.mjs` | Serves repo, loads a scene in headless Chromium, screenshots to `shots/`, exits non-zero on console errors | — (CLI: `[scene] [extra-params]`, `--serve`) | `node:http`, `node:fs`, `node:path`, `playwright` |
| `tools/autoplay.mjs` | Plays a scene hands-free (key/mouse injection) and screenshots each beat; exits non-zero on any console error | — (CLI: `scene [script.json]`) | `node:http`, `node:fs`, `node:path`, `playwright` |
| `tests/smoke-contract.test.js` | Asserts `tools/smoke.mjs` exit codes on real and missing scenes | — (node:test) | `tools/smoke.mjs` |

### `src/core/`

| path | purpose | exports | imports |
|---|---|---|---|
| `src/core/state.js` | Global game state: party, inventory, flags, chapter progress | `newState() -> GameState`, `getState() -> GameState`, `resetState()` | — |
| `src/core/events.js` | Pub/sub bus for scene and game events (`unit:damaged`, `ability:cast`, …) | `on(name, fn) -> off()`, `emit(name, payload)`, `clear()` | — |
| `src/core/save.js` | Save/load to `localStorage` with versioned schema | `save(state) -> ok`, `load() -> GameState|null`, `hasSave() -> bool` | `src/core/state.js` |
| `src/core/rng.js` | Seeded RNG (battle determinism, terrain noise) | `makeRng(seed) -> {next(), int(n), pick(arr), chance(p)}` | — |
| `src/core/progression.js` | EXP and level-ups, JP per job, learning abilities, free job switch (GDD §9) | `gainExp(unit, exp) -> LevelUp[]`, `gainJp(unit, jp)`, `learn(unit, abilityId) -> ok`, `switchJob(unit, jobId) -> ok` | `src/core/state.js`, `src/data/jobs.js`, `src/data/abilities.js` |

### `src/data/`

| path | purpose | exports | imports |
|---|---|---|---|
| `src/data/jobs.js` | The 5 jobs: base stats, growths, move/jump, equipment slots (GDD §4) | `JOBS -> {Ashblade, Longshot, Hearthkeeper, Emberwright, Silkcut}` | — |
| `src/data/abilities.js` | Ability table: JP/MP/charge/range/power/element/status (GDD §5) | `ABILITIES`, `byJob(job) -> Ability[]` | `src/data/jobs.js` |
| `src/data/items.js` | Weapons, armor, helmets, accessories, consumables (GDD §7) | `ITEMS`, `byKind(kind) -> Item[]` | — |
| `src/data/enemies.js` | B1–B5 enemy rosters incl. the Hollow Warden's 3 phases (GDD §8) | `ENEMIES`, `wave(battleId) -> EnemyDef[]` | — |
| `src/data/shop.js` | Shop stock stages after each battle (GDD §10) | `STOCK`, `stockFor(stage) -> Item[]`, `price(item, rep) -> gold` | `src/data/items.js` |
| `src/data/recruits.js` | Tavern recruit name pools and join costs (STORY name pools) | `POOLS`, `recruit(name) -> {cost, job}` | `src/data/jobs.js` |
| `src/data/maps/index.js` | Map registry and lookup for B1–B5 | `MAPS -> {b1..b5}`, `get(id) -> MapDef` | `src/data/maps/b1.js`, `src/data/maps/b2.js`, `src/data/maps/b3.js`, `src/data/maps/b4.js`, `src/data/maps/b5.js` |
| `src/data/maps/b1.js` | B1 tutorial skirmish: village outskirts, heights, props, spawns, palette (GDD §12) | `B1 -> MapDef` | `src/core/rng.js`, `src/art/palette.js` |
| `src/data/maps/b2.js` | B2 forest ravine map definition | `B2 -> MapDef` | `src/core/rng.js`, `src/art/palette.js` |
| `src/data/maps/b3.js` | B3 river crossing map definition (protect the guest) | `B3 -> MapDef` | `src/core/rng.js`, `src/art/palette.js` |
| `src/data/maps/b4.js` | B4 ruined chapel map definition | `B4 -> MapDef` | `src/core/rng.js`, `src/art/palette.js` |
| `src/data/maps/b5.js` | B5 Ember gate map definition (Hollow Warden arena) | `B5 -> MapDef` | `src/core/rng.js`, `src/art/palette.js` |
| `src/data/story/index.js` | Story registry: scene order, battle dialogue lookup | `STORY`, `scene(id) -> Node[]`, `battleDialogue(id) -> Node[]` | `src/data/story/s1.js`, `src/data/story/s2.js`, `src/data/story/s3.js`, `src/data/story/s4.js`, `src/data/story/s5.js`, `src/data/story/s6.js`, `src/data/story/s7.js`, `src/data/story/tutorial.js`, `src/data/story/battles.js` |
| `src/data/story/s1.js` | S1 "The Ember Taken" script | `S1 -> Node[]` | — |
| `src/data/story/s2.js` | S2 "Redwells, and the Road to the Ravine" script | `S2 -> Node[]` | — |
| `src/data/story/s3.js` | S3 "The Courier's Plea" script | `S3 -> Node[]` | — |
| `src/data/story/s4.js` | S4 "The Deserter" script | `S4 -> Node[]` | — |
| `src/data/story/s5.js` | S5 "The Burned Letter" script | `S5 -> Node[]` | — |
| `src/data/story/s6.js` | S6 "What the Gate Kept" script | `S6 -> Node[]` | — |
| `src/data/story/s7.js` | S7 "The Road Back" ending script | `S7 -> Node[]` | — |
| `src/data/story/tutorial.js` | Tutorial steps T1–T9 with triggers and complete conditions (GDD §11) | `TUTORIAL -> Step[]` | — |
| `src/data/story/battles.js` | Pre/post battle dialogue lines for B1–B5 (STORY battle dialogue) | `LINES -> {b1..b5}` | — |

### `src/battle/`

| path | purpose | exports | imports |
|---|---|---|---|
| `src/battle/grid.js` | Battle grid: heights, line of sight, jump, pathfinding (GDD §2) | `makeGrid(map) -> Grid`, `moveRange(grid, unit) -> Tile[]`, `reachable(grid, unit, tgt) -> Path|null`, `los(grid, a, b) -> bool`, `facingBonus(att, def) -> number` | `src/core/rng.js` |
| `src/battle/ct.js` | CT turn order; charge-time abilities (GDD §1) | `tick(units) -> Turn[]`, `nextTurns(units, n) -> Turn[]`, `advance(unit, ticks)` | — |
| `src/battle/formulas.js` | Damage, hit chance, crit, heal math (GDD §3) | `physicalDamage(att, def) -> int`, `magicalDamage(att, def) -> int`, `hitChance(att, def) -> number`, `applyDamage(unit, dmg) -> int` | `src/data/jobs.js` |
| `src/battle/status.js` | Status effects: durations, ticks, KO/Down (GDD §6) | `applyStatus(unit, id, turns)`, `tickStatuses(unit) -> expired[]`, `isKO(unit) -> bool` | — |
| `src/battle/actions.js` | Resolves move / attack / ability / item / wait into state changes (engine calls this; engine keeps only the turn state machine) | `resolve(b, unit, action) -> Result[]`, `canMove(b, unit, tile) -> bool`, `canAct(b, unit, target) -> bool` | `src/battle/grid.js`, `src/battle/formulas.js`, `src/battle/status.js`, `src/battle/ct.js` |
| `src/battle/ai.js` | Enemy AI: aggro, target scoring, movement, ability choice | `chooseAction(state, enemy) -> Action` | `src/battle/grid.js`, `src/battle/formulas.js`, `src/battle/actions.js` |
| `src/battle/engine.js` | Battle state machine: setup, turn loop, victory/defeat, tutorial hooks | `startBattle(mapId, party) -> Battle`, `battleUpdate(b, dt)`, `serialize(b) -> object` | `src/battle/grid.js`, `src/battle/ct.js`, `src/battle/ai.js`, `src/battle/actions.js`, `src/battle/status.js` |

### `src/art/`

| path | purpose | exports | imports |
|---|---|---|---|
| `src/art/palette.js` | Master palette and per-map grades (ART §1) | `PALETTE`, `grade(mapId) -> {tint, exposure, fog}` | — |
| `src/art/textures.js` | Procedural terrain textures: layered recipes, variation (ART §2) | `terrainTexture(kind, mapId) -> CanvasTexture`, `propTexture(kind) -> CanvasTexture` | `src/art/palette.js` |
| `src/art/sprites/index.js` | Paper-doll assembly: 4-direction frames, palette swaps for teams (ART §3–4) | `unitSprite(job, equip) -> SpriteSheet`, `frameCount(dir) -> number`, `swapPalette(sheet, team) -> SpriteSheet` | `src/art/sprites/body.js`, `src/art/sprites/clothes.js`, `src/art/sprites/weapons.js`, `src/art/sprites/enemies.js` |
| `src/art/sprites/body.js` | Body, head and face parts at 32×48 per direction (ART §3) | `bodyPart(job, dir, frame) -> ImageData` | `src/art/palette.js` |
| `src/art/sprites/clothes.js` | Armor, helmets, light/heavy cloth layers (ART §3, GDD §7) | `clothesPart(slot, job, dir, frame) -> ImageData` | `src/art/palette.js` |
| `src/art/sprites/weapons.js` | Sword, axe, knife, bow, crossbow, staff, rod, shield overlays | `weaponPart(kind, dir, frame) -> ImageData` | `src/art/palette.js` |
| `src/art/sprites/enemies.js` | Enemy and creature sprites incl. the Hollow Warden phases (ART §3) | `enemySprite(id, dir, frame) -> SpriteSheet` | `src/art/palette.js` |
| `src/art/portraits.js` | Face portraits from expressions, per STORY.md (ART §5) | `portrait(charId, expression) -> CanvasTexture` | `src/art/palette.js` |
| `src/art/props.js` | Props and set dressing: trees, ruins, torches, gates (ART §2) | `prop(kind, mapId) -> THREE.Group` | `src/art/palette.js`, `src/art/textures.js` |
| `src/art/font.js` | Bitmap font renderer for all in-game text (ART §10) | `drawText(g, str, x, y, opts)`, `measure(str) -> {w, h}` | `src/art/palette.js` |
| `src/art/effects.js` | Effect textures: sparks, fire, smoke, embers (ART §8) | `effectTexture(kind) -> CanvasTexture` | `src/art/palette.js` |

### `src/render/`

| path | purpose | exports | imports |
|---|---|---|---|
| `src/render/renderer.js` | WebGL renderer setup, resize, shadow config | `createRenderer(canvas) -> THREE.WebGLRenderer`, `resize(renderer, camera)` | `three` |
| `src/render/postfx.js` | EffectComposer chain: bloom, tilt-shift, fog, vignette, grain (ART §7) | `createPostfx(renderer, scene, camera) -> {setMap(mapId), setSize(w, h), render(dt)}` | `three`, `src/art/palette.js` |
| `src/render/camera.js` | Scene cameras: battle orbit, town follow, story framing | `battleCamera(scene) -> CameraRig`, `townCamera(scene) -> CameraRig` | `three` |
| `src/render/lights.js` | Per-map light rigs from ART §6 | `lightRig(scene, mapId) -> {update(dt), dispose()}` | `three`, `src/art/palette.js` |
| `src/render/terrain.js` | Builds the block map mesh from a MapDef (heights, tile kinds, textures) | `buildTerrain(map, scene) -> {update(), dispose()}` | `three`, `src/art/textures.js` |
| `src/render/units.js` | Places unit sprites as billboards on tiles, facing, move animation | `unitView(unit, scene) -> {sync(b), dispose()}` | `three`, `src/art/sprites/index.js`, `src/battle/grid.js` |
| `src/render/vfx.js` | Spawns effects and damage numbers on events (`unit:damaged`, `ability:cast`) | `attachVfx(scene) -> {dispose()}` | `three`, `src/art/effects.js`, `src/core/events.js` |

### `src/audio/`

| path | purpose | exports | imports |
|---|---|---|---|
| `src/audio/synth.js` | WebAudio engine: voices, filters, reverb bus (AUDIO) | `createSynth() -> Synth` | — |
| `src/audio/instruments.js` | Instrument definitions feeding the synth | `INSTRUMENTS`, `get(name) -> Instrument` | `src/audio/synth.js` |
| `src/audio/sequencer.js` | Step sequencer driving instruments on a clock | `createSequencer(synth) -> {play(pattern), stop()}` | `src/audio/instruments.js` |
| `src/audio/tracks/index.js` | Track registry and playback API | `TRACKS`, `playTrack(id)`, `stopTrack()` | `src/audio/sequencer.js`, `src/audio/tracks/title.js`, `src/audio/tracks/story.js`, `src/audio/tracks/town.js`, `src/audio/tracks/worldmap.js`, `src/audio/tracks/battle.js`, `src/audio/tracks/boss.js`, `src/audio/tracks/victory.js`, `src/audio/tracks/defeat.js` |
| `src/audio/tracks/title.js` | T1 — Title theme | `TITLE -> Track` | `src/audio/sequencer.js` |
| `src/audio/tracks/story.js` | T2 — Story scene underscore theme | `STORY -> Track` | `src/audio/sequencer.js` |
| `src/audio/tracks/town.js` | T3 — Redwells town theme | `TOWN -> Track` | `src/audio/sequencer.js` |
| `src/audio/tracks/worldmap.js` | T4 — World map travel theme | `WORLDMAP -> Track` | `src/audio/sequencer.js` |
| `src/audio/tracks/battle.js` | T5 — Standard battle theme | `BATTLE -> Track` | `src/audio/sequencer.js` |
| `src/audio/tracks/boss.js` | T6 — Hollow Warden boss theme | `BOSS -> Track` | `src/audio/sequencer.js` |
| `src/audio/tracks/victory.js` | T7 — Victory jingle | `VICTORY -> Track` | `src/audio/sequencer.js` |
| `src/audio/tracks/defeat.js` | T8 — Defeat jingle | `DEFEAT -> Track` | `src/audio/sequencer.js` |
| `src/audio/sfx.js` | One-shot sound effects: hits, UI, footsteps | `sfx(name)`, `names() -> string[]` | `src/audio/synth.js` |

### `src/ui/`

| path | purpose | exports | imports |
|---|---|---|---|
| `src/ui/input.js` | Keyboard and mouse; tile picking and battle cursor | `bindInput(canvas) -> Input`, `tileAt(x, y) -> Tile|null` | `three` |
| `src/ui/frames.js` | Window-frame widget shared by every menu (ART §9) | `frame(g, x, y, w, h, title)` | `src/art/palette.js`, `src/art/font.js` |
| `src/ui/menus/index.js` | Menu router and shared list navigation | `openMenu(kind, ctx) -> MenuHandle` | `src/ui/menus/party.js`, `src/ui/menus/jobs.js`, `src/ui/menus/equipment.js`, `src/ui/menus/items.js`, `src/ui/menus/shop.js` |
| `src/ui/menus/party.js` | Party order and stats menu | `open(ctx) -> MenuHandle` | `src/ui/frames.js`, `src/core/state.js` |
| `src/ui/menus/jobs.js` | Free job switch outside battle (GDD §4/§9) | `open(ctx) -> MenuHandle` | `src/ui/frames.js`, `src/data/jobs.js`, `src/core/progression.js` |
| `src/ui/menus/equipment.js` | Equip/unequip by slot (GDD §7) | `open(ctx) -> MenuHandle` | `src/ui/frames.js`, `src/data/items.js`, `src/core/state.js` |
| `src/ui/menus/items.js` | Consumable use menu | `open(ctx) -> MenuHandle` | `src/ui/frames.js`, `src/data/items.js`, `src/core/state.js` |
| `src/ui/menus/shop.js` | Buy/sell with stock stages (GDD §10) | `open(ctx) -> MenuHandle` | `src/ui/frames.js`, `src/data/shop.js`, `src/core/state.js` |
| `src/ui/hud.js` | In-battle HUD: unit stats panel, minimap | `createHud(layer) -> {update(b), dispose()}` | `src/ui/frames.js`, `src/art/font.js` |
| `src/ui/battlemenu.js` | Move / Act / Wait / Status menu and target picking (GDD §11) | `createBattleMenu(layer) -> {show(b, unit), dispose()}` | `src/ui/frames.js`, `src/ui/input.js`, `src/data/abilities.js`, `src/data/items.js` |
| `src/ui/turnbar.js` | CT turn-order strip (GDD §1, tutorial T6) | `createTurnBar(layer) -> {update(units), dispose()}` | `src/art/font.js` |
| `src/ui/dialogbox.js` | Story dialogue box: typewriter, expressions, choices | `playDialogue(scene, layer, onEnd)` | `src/ui/frames.js`, `src/art/portraits.js`, `src/art/font.js` |
| `src/ui/tutorial.js` | Tutorial overlay: dim-out, instruction box, step tracking (GDD §11) | `createTutorial(layer) -> {run(steps), check(stepId)}` | `src/ui/frames.js`, `src/data/story/tutorial.js` |
| `src/ui/results.js` | Victory and defeat screens with EXP, JP and loot | `showResults(b, layer) -> Promise<void>` | `src/ui/frames.js`, `src/core/progression.js` |
| `src/ui/options.js` | Volume sliders and text speed (AUDIO) | `openOptions(layer) -> Promise<Settings>` | `src/ui/frames.js` |

### `src/scenes/`

| path | purpose | exports | imports |
|---|---|---|---|
| `src/scenes/title.js` | Title screen; continue/new game | `create(ctx) -> {scene, camera, update(dt), dispose()}` | `src/core/save.js`, `src/ui/frames.js`, `src/audio/tracks/index.js` |
| `src/scenes/story.js` | S1–S7 dialogue scenes over world backdrops | `create(ctx) -> {scene, camera, update(dt), dispose()}` | `src/data/story/index.js`, `src/ui/dialogbox.js`, `src/render/terrain.js`, `src/render/lights.js`, `src/render/postfx.js` |
| `src/scenes/worldmap.js` | Node map between battles; travel and town entry | `create(ctx) -> {scene, camera, update(dt), dispose()}` | `src/data/maps/index.js`, `src/core/state.js`, `src/ui/input.js` |
| `src/scenes/town.js` | Redwells town: walking, party menu, shop | `create(ctx) -> {scene, camera, update(dt), dispose()}` | `src/core/state.js`, `src/ui/menus/index.js`, `src/art/textures.js`, `src/audio/tracks/index.js`, `src/ui/input.js` |
| `src/scenes/battle.js` | Battle scene wiring engine, HUD, tutorial, postfx | `create(ctx) -> {scene, camera, update(dt), dispose()}` | `src/battle/engine.js`, `src/ui/hud.js`, `src/ui/battlemenu.js`, `src/ui/turnbar.js`, `src/ui/tutorial.js`, `src/ui/results.js`, `src/render/terrain.js`, `src/render/units.js`, `src/render/vfx.js`, `src/render/postfx.js`, `src/art/sprites/index.js` |

### `tests/`

| path | purpose | exports | imports |
|---|---|---|---|
| `tests/state.test.js` | State creation, reset, flags | — (node:test) | `src/core/state.js` |
| `tests/events.test.js` | Bus subscribe/emit/clear semantics | — (node:test) | `src/core/events.js` |
| `tests/save.test.js` | Round-trip save/load, bad version | — (node:test) | `src/core/save.js` |
| `tests/rng.test.js` | Seed determinism and distribution | — (node:test) | `src/core/rng.js` |
| `tests/progression.test.js` | EXP curves, level-ups, JP spend, job switch reset (GDD §9) | — (node:test) | `src/core/progression.js` |
| `tests/grid.test.js` | moveRange, pathfinding, LOS, jump, facing | — (node:test) | `src/battle/grid.js` |
| `tests/ct.test.js` | CT ordering, charge-time resolution | — (node:test) | `src/battle/ct.js` |
| `tests/formulas.test.js` | Damage/hit math against GDD §3 examples | — (node:test) | `src/battle/formulas.js` |
| `tests/status.test.js` | Status application, tick-down, KO/Down | — (node:test) | `src/battle/status.js` |
| `tests/actions.test.js` | Move/attack/ability/item/wait resolution and edge cases | — (node:test) | `src/battle/actions.js` |
| `tests/ai.test.js` | Enemy action selection on scripted boards | — (node:test) | `src/battle/ai.js` |
| `tests/engine.test.js` | Full B1 battle to victory, defeat path | — (node:test) | `src/battle/engine.js` |
| `tests/jobs.test.js` | Job stats and growths against the GDD §4 table | — (node:test) | `src/data/jobs.js` |
| `tests/abilities.test.js` | Ability costs, ranges, powers against GDD §5 table | — (node:test) | `src/data/abilities.js` |
| `tests/items.test.js` | Item stats and prices against GDD §7 table | — (node:test) | `src/data/items.js` |
| `tests/enemies.test.js` | Enemy stats and phases against GDD §8 table | — (node:test) | `src/data/enemies.js` |
| `tests/shop.test.js` | Stock stages against GDD §10 | — (node:test) | `src/data/shop.js` |
| `tests/recruits.test.js` | Recruit pools and costs | — (node:test) | `src/data/recruits.js` |
| `tests/maps.test.js` | Every map loads; heights and spawns valid | — (node:test) | `src/data/maps/index.js` |
| `tests/story.test.js` | Scripts reference real characters; tutorial steps complete | — (node:test) | `src/data/story/index.js`, `src/data/story/tutorial.js` |
| `tests/synth.test.js` | Voice creation, node graph, dispose | — (node:test) | `src/audio/synth.js` |
| `tests/instruments.test.js` | Every instrument builds voices on a stub audio context | — (node:test) | `src/audio/instruments.js` |
| `tests/sequencer.test.js` | Step timing, play/stop, pattern scheduling | — (node:test) | `src/audio/sequencer.js` |
| `tests/tracks.test.js` | All 8 tracks load; every bar adds up to its meter | — (node:test) | `src/audio/tracks/index.js` |
| `tests/sfx.test.js` | Every named sfx fires without error | — (node:test) | `src/audio/sfx.js` |
| `tests/palette.test.js` | All colours resolve inside the master palette | — (node:test) | `src/art/palette.js` |
| `tests/camera.test.js` | Camera rigs frame targets, respect resize | — (node:test) | `src/render/camera.js` |
| `tests/terrain.test.js` | Terrain mesh matches MapDef heights and kinds | — (node:test) | `src/render/terrain.js` |
| `tests/turnbar.test.js` | Turn strip reflects CT order after tick | — (node:test) | `src/ui/turnbar.js` |

Rules: no file over ~400 lines (split rather than grow); imports point downward only — `data` and `core`
import nothing upward, scenes import everything, no cycles. Every logic file ships as its own
`tests/<name>.test.js` row above and runs under `node --test`.

## Scenes

Chapter order (all scenes are modules exporting `create(ctx) -> {scene, camera, update(dt), dispose()}`; scenes swap via `ctx.goto(name)`):

| # | Scene module | Shows | Leads to it from |
|---|---|---|---|
| 0 | title | Title screen with Continue (only if a save exists) and New Game | — (app start) |
| S1 | story | The Ember Taken — village outskirts at dawn; the shrine is emptied. Mother Heslop's beat before the tutorial | title (New Game / Continue) |
| B1 | battle | Tutorial skirmish, guided (steps T1–T9); Seryn, Tomas, Mother Heslop vs Compact soldiers | S1 (story beat ends) |
| S2 | story | Redwells, and the Road to the Ravine — smithy yard, morning. Kestrel joins here, having talked past the Compact cordon; town hub (party menu, shop, tavern) opens from this point | B1 (victory → results → next story scene → worldmap) |
| B2 | battle | Forest ravine at noon | S2 (travel via worldmap) |
| S3 | story | The Courier's Plea — world map, river road; travel beat. Marrow joins after B2 at the ravine clinic | B2 (victory → results → next story scene → worldmap) |
| B3 | battle | River crossing at dusk; protect the guest Wren | S3 (travel beat ends) |
| S4 | story | The Deserter — roadside camp; Vess arrives from the treeline, before the chapel battle B4 | B3 (victory → results → next story scene → worldmap) |
| B4 | battle | Ruined chapel at night; defeat the leader (Vess knows her route and keys) | S4 (travel beat ends) |
| S5 | story | The Burned Letter — ruined chapel at night; Sister Ilyra is captured and speaks | B4 (victory → results → next story scene → worldmap) |
| S6 | story | What the Gate Kept — approach to the burning gate, firelight; the Hollow Warden is still ahead, not yet fought. Draven speaks in B5's opening lines, then leaves | S5 (story beat ends) |
| B5 | battle | Ember gate; defeat the 3-phase Hollow Warden (final battle); Ash joins after B3 | S6 (story beat ends) |
| S7 | story | The Road Back — hearth-shrine at night; chapter-end scene, then back to title | B5 (victory → results) |
| 0 | title | Title screen | S7 (chapter end) |

Loop after each battle (from S2 on): **results → next story scene → worldmap**, where the player may enter
Redwells (town: party menu, shop, tavern) or travel to the next battle node.

Party canon (GDD §4 / STORY.md Cast): Seryn (Ashblade) from the start; Tomas (Ashblade) and Mother
Heslop (Emberwright) fight in B1 only, Tomas stays in town; Kestrel (Longshot) joins after **B1** in
Redwells; Marrow (Hearthkeeper) after **B2** at the ravine clinic; Ash (Emberwright) after **B3**; Vess
(Silkcut) **in S4**, before B4; Wren is the protected guest in B3.

Rules: every story scene sets one story flag on completion and is replayable from the title only via
Continue at the last saved progress. The worldmap node map is the only travel surface; town is entered from
a worldmap node. B1 is the only scripted-tutorial battle.
## Game state

One object, created by `src/core/state.js#newState()`, held by `getState()`. Exact shape:

```js
{ state: { v: 1, chapter: 1, flags: {}, party: [unit], marks: 500,
  inventory: { items: { itemId: count } },
  shopStock: { [stage]: [itemId] },
  tavern: { battle: n, offers: [recruitId, recruitId, recruitId] },
  progress: { battle: 0, stage: 0 },
  settings: { volume: 0.8, sfxVolume: 0.8, speed: 1 }
} }
```

Each unit (`party[i]`):

```js
{ id: "seryn", name: "Seryn", job: "ashblade",
  level: 1, exp: 0,
  jp: { ashblade: 0, longshot: 0, hearthkeeper: 0, emberwright: 0, silkcut: 0 },
  secondaryJob: null,
  abilities: { learned: [], equipped: { actives: [], reaction: null, support: null } },
  equipment: { weapon: null, armor: null, helm: null, accessory: null },
  hp: 62, mp: 12, lost: false, recruit: false
}
```

Notes:
- `marks` is the shared party wallet, starting at 500 (GDD §10). `flags` are story flags keyed by scene id
  (`s1`…`s7`, `b1`…`b5`, `tut`, `tutorialDone`, etc.); `progress.battle` = last battle completed
  (0 before B1); `progress.stage` = shop stage unlocked (GDD §10 table); `chapter` stays 1.
- `recruit: true` marks tavern-bought units — only they can be lost for good (GDD §10: removed from the
  party permanently, gear drops); `lost: true` once lost. Story recruits keep `recruit: false`.
- `jp` is per job, earned into the current job; learned abilities are permanent and survive job switch;
  `secondaryJob` is the one extra job whose learned actives can be equipped (GDD §9).
- `inventory.items` maps item id to stack count; consumables have no MP cost. Tavern offers are
  deterministic from `battleNumber * 1000 + recruitIndex` (GDD §10).

## Events

Pub/sub bus in `src/core/events.js`: `on(name, fn) -> off()`, `emit(name, payload)`, `clear()`.
UI, audio and effects never import each other — they subscribe to the bus. The battle engine emits;
the HUD reads; the town scene emits progress events; the audio layer listens only.

| Event | Payload | Emitted by |
|---|---|---|
| `scene:enter` | `{ name }` | main.js on ctx.goto |
| `scene:exit` | `{ name }` | main.js on ctx.goto |
| `turn:start` | `{ turn, ct }` | battle engine |
| `turn:unit` | `{ unitId }` | battle engine (active unit's turn) |
| `unit:moved` | `{ unitId, from: {x,y}, to: {x,y} }` | battle engine |
| `unit:damaged` | `{ unitId, amount, source, killed }` | battle engine |
| `unit:healed` | `{ unitId, amount }` | battle engine |
| `unit:status` | `{ unitId, statusId, on }` | battle engine |
| `unit:ko` | `{ unitId }` | battle engine |
| `ability:cast` | `{ unitId, abilityId, targetId }` | battle engine |
| `ability:miss` | `{ unitId, abilityId }` | battle engine |
| `battle:start` | `{ mapId }` | battle scene |
| `battle:end` | `{ result: "win"|"lose", rewards: { marks, exp, jp } }` | battle scene |
| `level:up` | `{ unitId, level }` | progression |
| `job:switch` | `{ unitId, job }` | progression |
| `story:flag` | `{ flag }` | story scene |
| `tutorial:step` | `{ step }` | tutorial overlay |
| `dialogue:line` | `{ speaker, expression }` | story scene / dialogbox |
| `money:change` | `{ delta, total }` | state |
| `audio:track` | `{ track }` | audio layer (consumed only) |

## Save

`src/core/save.js`: `save(state) -> ok`, `load() -> GameState|null`, `hasSave() -> bool`.

- **Key:** `ember-story-ch1-save` in `localStorage`.
- **Format:** JSON of the state object (see Game state), wrapped as `{ v: 1, state }`.
- **Version:** `v: 1` — bumped on any breaking shape change.
- **Version mismatch:** `load()` returns `null` on mismatch (never partially merges); the title screen
  shows Continue greyed with "save from an older version", and New Game starts fresh.
