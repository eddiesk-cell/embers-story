# Ember's Story — Art Bible (ART.md)

HD-2D tactics RPG: pixel-art characters standing in a lit 3D height-map. **Every pixel is drawn by code at
runtime** (canvas 2D → Three.js `CanvasTexture`, `NearestFilter`); no image files exist. This document is a set
of recipes precise enough that another agent can write the drawing code from it alone. The owner asked for
pixel art RICHER than classic tactics games: extra texture layers, shading, shadows and light.

All hex values below are sRGB `#rrggbb`. All canvas drawing uses `ctx.imageSmoothingEnabled = false`;
all textures set `tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter;`
(no mipmaps — mipmaps blur the pixel grid).

## 1. Palettes

### Master palette (the only colours the whole game may use)

| Slot | Hex | Slot | Hex | Slot | Hex |
|---|---|---|---|---|---|
| black (outline) | `#16101c` | ink | `#241c2c` | slate | `#3a3444` |
| stone-mid | `#5c5670` | stone-light | `#8a84a0` | paper | `#efe6d8` |
| wood-dark | `#4a2e1e` | wood-mid | `#6e4a2f` | wood-light | `#a5744a` |
| grass-dark | `#2e4a2a` | grass-mid | `#4a7a3a` | grass-light | `#7aa85c` |
| moss-dark | `#2a4430` | moss-mid | `#41634a` | moss-light | `#6a8a62` |
| dirt-dark | `#4a3428` | dirt-mid | `#6a5038` | dirt-light | `#9a7a52` |
| sand-dark | `#8a6a44` | sand-mid | `#b8985c` | sand-light | `#e8cc8a` |
| water-dark | `#1e3a52` | water-mid | `#2e6a8a` | water-light | `#6ab4d0` |
| water-foam | `#d8f0f4` | lava-dark | `#5a1408` | lava-mid | `#c23c14` |
| lava-light | `#ffa02e` | ember-glow | `#ffd766` | red | `#b03030` |
| red-light | `#e06050` | blue | `#2e4a9a` | blue-light | `#5c82d0` |
| teal | `#2e7a6a` | teal-light | `#5cb49a` | gold | `#d0a030` |
| gold-light | `#f0d070` | purple | `#5c2e6e` | purple-light | `#8a5aa0` |
| bone | `#d8ccb4` | bone-dark | `#a09478` | skin-l1 (light) | `#f6d8bc` |
| skin-l2 | `#e8b890` | skin-l3 | `#c89060` | skin-l4 (dark) | `#9a6440` |
| white | `#ffffff` | pale-gold | `#fff0c0` | holy | `#fff6d8` |

Palette-swap rule: a unit's team tint is applied by remapping 3 slots at draw time — cloth-dark, cloth-mid,
cloth-light — see §3. No other slot changes.

### Per-map palettes and colour grades

A colour grade is applied as a fullscreen multiply+tint pass in post (§7) **and** as the light colours (§6).
Every map uses only master-palette hexes; the grade values below are the tint multipliers.

| Map | Biome / time | Dominant terrain | Palette bias | Grade (tint, exposure) |
|---|---|---|---|---|
| B1 dawn | village outskirts, morning | grass, dirt road | warm; raise `ember-glow` share | `#ffdcb0`, exp 1.15 |
| B2 noon | mossy ravine, god-rays | moss, stone, water | cool-green; raise `moss-*` | `#cfe8d8`, exp 1.0 |
| B3 dusk | river ford + bridge | water, sand, wood | orange-magenta | `#ffb090`, exp 0.95 |
| B4 night | ruined chapel, torches | stone, moss, wood | deep blue; torch-lit pools | `#7080c0`, exp 0.8 |
| B5 firelit gate | burning fortress | stone, lava/embers | red-orange; lava-lit | `#ff9060`, exp 1.0 |
| Town | hub | wood, dirt, roof tiles | neutral warm | `#ffe8c8`, exp 1.05 |
| World map | parchment map | stylised land | sepia | `#e8d8b0`, exp 1.0 |
| Title / story | menu + dialogue | n/a | warm dark vignette | `#ffd8a8`, exp 1.0 |

## 2. Terrain

### Grid

- Tile footprint: **1.0 × 1.0 world units** per tile; grid up to 32×32.
- Height step: **0.5 world units** (half-block). Heights are integer multiples of 0.5.
- Each tile face is a **32×32 px canvas texture**; top face and 4 side faces are separate textures
  (sides are 32×16 px, drawn darker). Textures are cached per (material, variant) — see variation.
- Blocks are drawn as `THREE.Mesh` boxes with per-face materials; height 0.5–4.0 world units.
  A tile's side faces are hidden when the neighbour is ≥ that height (occlusion cull).

### Layered recipes (draw order, each layer a canvas op)

Shared helpers every recipe uses:
- `valueNoise(w,h,seed,scale)` — hash-based value noise, bilinear upsample, returns 0..1 Float32Array.
- `orderedDither(x,y,lvl,levels)` — 4×4 Bayer matrix; threshold `b[(x%4)+(y%4)*4]/16` compared to `lvl`.
- `edgeHighlightTop(ctx, col)` — 1 px line on the top edge of the top face, `col` at alpha 0.5.
- `sideDarken(ctx, k)` — multiply sides by `k` (0.72) and desaturate 15%.
- `bakeAO(ctx)` — radial darkening: 4 corner gradients alpha 0.25→0, plus a 1 px inner border alpha 0.15.

**Grass** (32×32): base fill `grass-mid`; value noise scale 8/255 amplitude ±14% mixed toward `grass-dark`
where noise<0.4 and toward `grass-light` where noise>0.6 (Bayer-dithered between the two); 3–6 blade strokes
per tile: 1×3 px vertical lines of `grass-light` (top third only), alpha 0.8; 1–2 pebbles of `stone-mid`;
ordered dither on every colour transition; edge highlight `grass-light` on top faces; sides `grass-dark`
darkened 0.6, with a 2 px dirt fringe at the very top of the side (dirt showing under turf).

**Dirt**: base `dirt-mid`; noise scale 6/255 ±10% toward `dirt-dark`/`dirt-light`; 2–4 pebble clusters
(2–3 px, `stone-mid` with 1 px `stone-light` glint); sparse cracks: 3–5 px dark `dirt-dark` polylines,
alpha 0.6, dithered; edge highlight `sand-light` alpha 0.25; sides darker.

**Stone**: base `stone-mid`; noise scale 5/255 ±12%; 3–5 crack polylines (`ink`, alpha 0.7, 4–8 px,
jagged, dithered); 2–4 chip clusters (`stone-light` 2 px + `ink` 1 px shadow); edge highlight `stone-light`
alpha 0.4; sides `stone-mid`×0.75 with visible mortar lines (1 px `slate` every 8 px) on wall faces.

**Moss**: grass base, then overlay 40% coverage of `moss-mid` blobs (noise>0.55), dithered edges;
`moss-light` 1 px speckles inside blobs; otherwise identical to grass.

**Sand**: base `sand-mid`; noise scale 10/255 ±8%; 4–8 ripple arcs: 1 px `sand-dark` curves 5–9 px wide,
alpha 0.5, spaced 6–8 px; 1–2 shell dots (`paper`); edge highlight `sand-light`; sides `sand-dark`×0.8.

**Wood planks**: 4 horizontal planks of 8 px, gaps 1 px (`wood-dark`); per plank base `wood-mid` with
noise ±8%; grain: 2–3 wavy 1 px lines per plank (`wood-dark`, alpha 0.5); 1 nail dot (`slate`) per plank
end; edge highlight `wood-light`; sides `wood-dark`.

**Water** (animated): base `water-mid`; noise scale 6, **offset by time** (scroll x by `t*2 px`, wrap);
2 caustic lines: 1 px `water-light` sine waves, alpha 0.6, offset by `t*4`; foam edge: 2 px `water-foam`
on the 4 edges where the neighbour is land (alpha 0.8, dithered); depth tint: mix toward `water-dark`
where noise>0.7. Redrawn at 10 fps, max 8 water tiles animated per frame.

**Lava / embers** (B5): base `lava-mid`; noise scale 7 offset by `t*1.5`; crust: noise>0.65 → `lava-dark`
blobs with dithered edges; hot cracks: noise<0.3 → 1 px `lava-light` + `ember-glow` lines, alpha 0.9;
2–3 rising ember dots per tile (1 px `ember-glow`, animated y offset, wrap). Emissive: lava faces get
`emissiveIntensity 0.8` and cast a flickering point light (§6).

**Roof tiles** (town): 4 rows of 8 px scallops; per row base `blue` (or `red`), scallop outline 1 px
`ink`, highlight 1 px `blue-light` on the top arc; row seams `ink`; edge highlight `blue-light`.

### Variation (no visible repeat)

- 4 texture variants per material, generated with `seed = variant` (0..3). Pick variant = `hash(tx,ty,seed) & 3`.
- 2 extra rotations (90°, 180°) applied via UV rotation for grass/dirt/stone/sand → 8 combinations.
- Per-tile brightness jitter: material colour multiplied by `0.92 + hash(tx,ty)*0.16` (±8%) before drawing.
- A tile never shares a variant+rotation with its 4 neighbours (checked at map load, re-roll if equal).

### Props

All props are **pixel billboards** (a canvas sprite on a `THREE.Sprite`, or two crossed quads for larger ones)
or **small block models** (stacked boxes, ≤ 4 blocks). Billboards: 1 px outline `#16101c`, 4-tone shading,
rim-light per §6. Every prop gets a 1 px contact shadow drawn under it (ellipse, alpha 0.35).

- **Tree** (billboard 32×48): trunk 6 px wide `wood-dark` with `wood-mid` grain; canopy = 3 overlapping
  circles r=8..12 of `grass-dark` base, `grass-mid` mid, `grass-light` top-left rim (light direction fixed
  to sun); 4–6 `ink` gaps for depth; fallen-leaf dots `grass-light` at base. Town trees: rounder, add
  2 px `red` fruit dots. Dead tree (B2/B4): trunk + 5 branch polylines `wood-dark`, no canopy.
- **Rock** (block model or 24×16 billboard): base `stone-mid`, top face `stone-light` with noise, 2 cracks,
  moss patch `moss-mid` on one side (B2/B4 only).
- **Crate** (block model 0.75³): `wood-mid` faces, `wood-dark` 2 px border frame, diagonal cross brace,
  4 nail dots `slate`, AO on bottom edges.
- **Fence** (billboard 32×16, tiled): 2 horizontal rails + 3 posts, `wood-mid` with `wood-dark` outline,
  grain lines; posts every 8 px.
- **Ruined pillar** (block stack, B4): `stone-mid` column 2×2 blocks, broken top = 1 random block removed,
  cracks per stone recipe, moss on the shaded side, rubble at base (3–5 small `stone-mid` blocks 0.25).
- **Torch** (billboard 8×24 + light): pole `wood-dark` 2 px, bracket `slate`, flame = 3 px `ember-glow`
  core + `lava-mid` mid + `lava-dark` outer, animated flicker (§8); casts a point light (§6).
- **House** (block model, town): 2–3 block walls `paper` with `wood-dark` timber frame lines, 1 px `ink`
  outline, roof = roof-tile texture in `red` or `blue` (deterministic per house), door 6×10 px `wood-dark`
  with `gold` knob dot, window 6×6 px `#1e3a52` with `gold-light` cross frame, AO under eaves.

## 3. Sprites

- **Frame size: 32×48 px** per character frame; canvas 32×48, transparent background; drawn at pixel
  scale 1 on a quad sized 1.0×1.5 world units (so 1 sprite px ≈ 3 cm world).
- **Paper-doll layer order (bottom → top):** (0) ground shadow (separate decal, not in sprite),
  (1) back hair, (2) body/skin, (3) outfit, (4) front hair, (5) held weapon/tool, (6) rim-light overlay.
  Each layer is its own canvas; layers are composited into one frame canvas per animation frame.
- **Shading: 4 tones per material** — outline `#16101c` (1 px, always), then light/mid/dark of the
  material palette. Light comes from the top-left by default; the rim-light colour (§6) is applied as a
  1 px overlay on the sun-facing edge (top or top-left) of every opaque pixel.
- **Silhouette rule:** every job must be readable at 16 px tall — the silhouette carries the job.
  Head: 10×10 px max. Body: 12×14 px. Legs: 2 px wide each. Weapon extends the silhouette.

### The 5 starting jobs

| Job | Silhouette | Outfit colours (cloth slots) | Weapon | Rim-light bias |
|---|---|---|---|---|
| Knight | broad shoulders, helmet with 1 px visor slit, cape 2 px | `blue`/`blue-light`/`#1e2c5a`, steel `stone-light` | 14 px sword, `stone-light` blade, `gold` crossguard | neutral |
| Archer | slim, hood, quiver box on back (6×8 px, 3 arrow fletchings) | `teal`/`teal-light`/`#1e4a40`, leather `wood-mid` | 10 px bow, `wood-mid`, `paper` string | warm |
| Mage | pointed hat (triangle 8×10 px), staff held vertical | `purple`/`purple-light`/`#301a44`, trim `gold` | 16 px staff, `wood-dark`, `purple-light` gem 2 px | cool |
| Monk | bare arms (skin visible), headband 2 px `red` | `sand-mid`/`sand-light`/`#8a6a44`, sash `red` | none (fists) | warm |
| Rogue | hood low over face (2 px eye slit `gold-light`), short cape | `slate`/`stone-mid`/`#241c2c`, scarf `red` | 8 px dagger, `stone-light` | neutral |

### Enemies and creatures

- Human enemies (bandits, chapel knights): same paper-doll, palette-swapped — cloth slots become
  `slate`/`stone-mid`/`ink`; hostile teams add a 1 px `red` shoulder marker on the left shoulder.
- Creatures (wolves, ravine crawlers, ember shades): drawn as 32×32 or 48×32 frames, no paper-doll —
  single canvas, 4-tone shading, `ink` outline, 2 px glowing eye dots (eyes are the only non-material
  colour allowed: `ember-glow`, `red`, `water-light`). Creature silhouettes are wider and lower than
  human ones. Bosses: 48×64 frames, plus a 2 px crown/horn accent in `gold` or `ember-glow`.

### Palette swaps for teams

Player units keep their job palette. Enemy variants are built by remapping the cloth trio only:
`bandit = {cloth-dark:'#241c2c', cloth-mid:'#3a3444', cloth-light:'#5c5670'}` + `red` marker.
Boss variants remap cloth to `{#5a1408,'#c23c14','#ffa02e'}` (ember family) or `{#1e3a52,'#2e6a8a','#6ab4d0'}`
(water family). All swapped colours come from the master palette.