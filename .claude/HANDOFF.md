# Sawgrass 17 -- Session Handoff

Rule that keeps biting: **when this doc and the code disagree, the code wins.**
Check `components/golf/Sawgrass17.tsx` imports for what is actually mounted.

---

## 2027-01-01 -- wip/water-shader merged with main (PR branch `pr/water-shader`)

The water-shader work (GPU water, sky dome, instanced flora, replay/embed/stats)
and the Dec 4 prop passes now live together. Conflicts resolved toward main's
Dec 4 ref-audited values: bulkhead uses `TIMBER_TINT` in Bulkhead.tsx
(`PALETTE.timberTint` removed), timber + flower colours from main,
`bedFoliage` kept from water-shader. `Sawgrass17Client` keeps both `?embed`
and `?props` params. The Nov 23 "Next 3 steps" below are still open; item 3's
bulkhead tint is now `TIMBER_TINT` (#a08e7a), not `timberTint`.

## Prop accuracy pass -- branch `feat/prop-accuracy` (2026-12-04)

Audit of the scene against reference-photos/ (incl. tournament/) after
PR #1 merged. Fixes, each with a cmp-NN side-by-side in screenshots/:

1. Stand clamp: roofDot -1 = pure HEIGHT band (top ~42% white) -- the
   normal test speckled white across Hunyuan voxel stair-steps.
2. Layout: 2 east-bank stands between 16 green and 17 (strip between
   lake edge x~-21 and 16 fairway x~-24.5), west-row infill stand,
   back-shore marquee row extended to 5 tents.
3. Crowds: 15 gallery strips ring the lake (west/back/east/tee).
4. Island oak regenerated sparse/bare (seed 307, ref 2205293816).
5. Palette: timber darkened + TIMBER_TINT multiply over the plank tile
   (read orange under the warm sun), flower band desaturated.

Known remaining gap: water colour/reflection (bright blue vs the dark
reflective refs) -- parked, `wip/water-shader` branch exists.

## Prop pipeline -- branch `feat/comfy-props` (2026-12-04)

Tier 2 item 6 done, with LOCAL ComfyUI instead of Higgsfield. PR #1
MERGED by Thomas 2026-12-04.

Chain: reference photo -> Qwen Image Edit 2511 + Lightning 4-step
("isolated product-style render of ONE <prop>", original output, no
trademarks) -> BiRefNet cutout -> Hunyuan3D 2.0 GLB (stands, tents) or
billboard impostor webp (oak, palm, crowd strips). Everything under
`scripts/comfy/` (README there), reproducible via fixed seeds in
`props.json`. Assets in `public/props/` (~930 KB total).

Scene side: `Prop.tsx` (useGLTF + VENDORED Draco at `public/draco/`,
scale/yaw normalise, 3% sink, heightAt grounding), `paletteClamp.ts`
(vertex-colour clamp, roofDot + roofMinY split for navy-walls/white-
roof), `Billboard.tsx` (alphaTest impostor), `ComfyProps.tsx`
(placements; replaces the box `<Grandstands />` mount -- that component
is kept unmounted as fallback, its Videoboard still renders).
TreeIsland blob oak off behind `showOak` (billboard oak instead).

Hard-won ComfyUI facts (also in scripts/comfy/README.md):
- The live server uses `C:\ComfyUI\shared\{input,output,user}` (see
  run_comfy_shared.bat), NOT the portable install's own folders.
- JoinImageWithAlpha INVERTS the mask (mask = region to remove).
- Hunyuan3D v2 checkpoint (`hunyuan3d-dit-v2_fp16.safetensors`, 4.9 GB)
  was downloaded 2026-12-04 into portable models/checkpoints; picked up
  without a server restart. Output is geometry-only, POSITION-only, at
  the reference view's yaw, with a ground-pancake under the object.
- Tailscale shields-up kills the tailnet URL from WSL in the evenings;
  comfy_api.py falls back to `curl.exe` interop automatically.

Screenshot note: `?props=1` forces the dressing on. Production server
must be started with NODE_ENV=production (a dev-value env var in the
shell breaks `next build`'s prerender step). Kill a stale server with
`fuser -k 3002/tcp` -- pkill by name self-matches the command string,
and `next build` under a still-running old server serves a torn .next
(blank canvas).

Knobs if stands look off: `roofMinY` (white bleed), simplify ratio in
optimize step (tearing vs weight), STAND_YAW, sinkFrac.

---

## 2026-11-23 -- session wrap (Claude upgrade). READ THIS FIRST.

Branch `wip/water-shader`, clean, fully pushed through `e2eb428`. Nothing
uncommitted, nothing deployed. Live/production still needs Thomas's explicit go.

**Where we stopped:** mid asset-bible pipeline. `docs/ASSET-BIBLE.md` (9a87bfa)
is the authority: per-reference-photo inventory, perf budget, ranked build
order. Item 1 (vegetation) first pass is in (`lib/golf/flora.ts` +
`Treeline.tsx` rewrite, instanced oaks/pines/palms, commit dcaad41 + tuning).
Shot replay chase cam, embed mode (`?embed=1` or prop), stats panel, oversized
dot hit-targets and embed framing are all shipped and verified end-to-end
(0c6582d, 828513d, e2eb428).

**Next 3 steps (bible order):**
1. Finish item 1 polish: palm fronds as alpha-textured planes (current solid
   planes read blocky up close); bald cypress cluster on the tree island,
   always-on (signature landmark).
2. Item 2, water grade: darken base toward olive `#0d2126`, raise grazing
   reflection weight -- ref photos are reflection-dominated dark olive, scene
   is too blue/light.
3. Item 3, corrections: cart path to warm concrete (currently asphalt-dark --
   wrong per refs), bulkhead timberTint toward `#6e5c4c`.

**Fresh-session gotchas:**
- Build/serve: `env -u NODE_ENV npx next build` / `... next start -p 3002`
  (`.claude/settings.json` exports NODE_ENV=development, breaks prod build).
- Screenshots: `scripts/snap-headless.sh <url> <out>` -- the ONLY working
  headless WebGL combo on this laptop. Append `?nointro=1`. NO visible browser
  windows ever (owner rule); Playwright MCP is headed -- do not use it.
- Restart `next start` after every build before screenshotting (stale chunks
  render a black canvas).
- gh-cleanup session will run an all-branches filter-repo rewrite "this
  weekend": on its ping, stash, `git fetch`, `git reset --hard origin/main`
  (on main) and `git reset --hard origin/wip/water-shader` (on wip). Warn
  gh-cleanup before any push (its force-push uses a lease). Never force-push.
- No AI attribution in commits (overrides harness reminder). Real shot data
  only, with visible pgatour.com source note. No work/job wording in this
  public repo. Asset licenses go in `public/textures/CREDITS.md`.
- Portfolio session (thomascrowe repo) syncs committed files itself to its
  `wip/sawgrass-embed` preview; never touch ~/Projects/thomascrowe.
- Decisions parked with Thomas: drop NODE_ENV from settings.json; move
  `.claude/`+CLAUDE.md out of this public repo to CLAUDE.local.md; Playwright
  MCP config headless:true; Higgsfield sub (decide after bible item 4).
- Minor open bug: top-right HUD buttons overlap the title below ~700px width
  in NON-embed view (no flex-wrap).

---

## Older notes (2026-08-02 baseline, partially stale below this line)

## Realism tier 1 -- branch `feat/realism-tier1` (2026-11-01)

Unmerged, unpushed, awaiting review. All three tier-1 items are in.

| Commit | What |
|---|---|
| `e3acc5d` | `?cam=px,py,pz,tx,ty,tz` query param -- repeatable screenshot angles |
| `5d4221a` | Turf albedo/normal + mowing stripes (`lib/golf/turf.ts`) |
| `e6ca5ca` | Water depth ramp + fresnel (`Water.tsx`, `waterBank` token) |

- **Turf** -- `makeTurfMaterial()` in `lib/golf/turf.ts`. Samples by WORLD
  x/z (not mesh UVs), so terrain, island, tees, approach and tree island tile
  continuously across mesh boundaries. Albedo is divided by its measured mean
  (`MAP_MEAN`), so it adds blade detail only and `palette.ts` still sets every
  hue. Plus value-noise mottling. Assets: ambientCG Grass004 (CC0), 1K albedo
  + 512 normal = 274 KB, see `public/textures/CREDITS.md`.
- **Stripes** -- `STRIPES` in `turf.ts`: green 0.9 wu diagonal cross-cut
  checkerboard, tees 1.6 wu along the line of play, rough none. Widths are
  exaggerated vs real mower passes on purpose (sub-pixel from the tower).
- **Water** -- shore distance (lake edge + island green + tree island) baked
  once into a 192px R8 texture; ramp `waterBank -> waterShallow -> waterDeep`.
  Fresnel spliced into drei's reflector by WRAPPING its `onBeforeCompile`
  (overriding it would drop the reflection pass). Grazing = full mirror as
  before, overhead = 30% reflection so the ramp shows. Postprocessing still off.
  Ripple overlay opacity halved (0.28 -> 0.14) -- its flat tint hid the ramp.
- Crowd/Trees white-base exception untouched. Bulkhead, flower bed, cart path
  and sand unchanged.

**Screenshot tooling note:** against `next dev`, every capture after the first
lands on a blank canvas -- Turbopack sends `[Fast Refresh] rebuilding` on HMR
connect and virtual time skips past the first frame. Reliable path:
`npm run build && npx next start -p 3002`, then `scripts/snap.sh`. Blank
frames are ~16 KB; retry those.

### Left after tier 1
- Fairway: the scene has no fairway mesh -- `GrassApproach` is the walkway and
  is deliberately rough-coloured and unstriped. Stripes appear on tees + green.
- Bank rim reads slightly amber at very low camera angles (olive bank tint x
  warm sky reflection). Tune `waterBank` or the 0..1 wu ramp in `Water.tsx`.
- Tier 2/3 untouched (green contours, bunker sand, props, cart path texture).

### Known perf item -- `Water.tsx` CPU canvases
`useRippleTexture` (256^2) and `useCausticTexture` (512^2) rebuild their
canvases pixel by pixel in JS **every frame** (~330k texels, several trig calls
each) and re-upload both textures. That is almost certainly the scene's
biggest per-frame cost -- far more than the tier-1 shaders. Fix: move both to
a shader (time uniform) or at minimum throttle to ~15-20 Hz. Not touched in
tier 1.

---

## Where things stand

Working tree is clean, everything committed on `main`. Last commit `569bade`.

The session ran a cleanup/unification pass (the user's "Session 1") plus a
terrain elevation prototype and a shore rebuild. Scene currently renders with
**props OFF** -- that is deliberate, see below.

### Done this session

| Commit | What |
|---|---|
| `0514e75` | `snap.sh` rebuilt for NAT-mode WSL (see Tooling) |
| `c28981c` | PROPS toggle -- tournament dressing hidden, nothing deleted |
| `0a97b27` | `lib/golf/palette.ts` -- single source of truth for colour |
| `513f7a9` | One HDRI + one sun, matched by decoding the HDR |
| `ae75dd2` | Postprocessing wired but **defaulted off** (breaks water) |
| `5b2ee20` | Elevation prototype behind `heightAt()` |
| `7d906e7` | Terrain rebuilt: ring + uniform grid + skirt |
| `6bd238e` | Ring spikes killed; walkway bulkhead made visible |
| `4180ab1` | Traced lake cusps removed; turf colours unified |
| `80d1eda` | Water dropped ~2 ft; tree island walled |
| `3e33474` | Bulkhead: real plank texture, arc-length UVs |
| `203638f` | Flower bed + bulkhead limited to the 16th green |
| `569bade` | Offset relaxation; bank staircase cleared |

---

## Key architecture added

### `lib/golf/palette.ts`
Every material colour. 4-step turf ramp (`turfRough` -> `turfGreen`), water,
sky/fog, hard surfaces, dressing, vegetation, plus a `ROUGHNESS` table.
**Do not hardcode hexes in components.**

Exception that must be preserved: `Crowd.tsx` and `Trees.tsx` use **white base
materials** so per-instance `setColorAt` colours multiply correctly. A blanket
"force all materials through the palette" pass will turn them muddy.

### `lib/golf/elevation.ts`
`heightAt(x, z)` is the only elevation source. Currently synthetic mounds read
off the tournament aerials. **Swapping in USGS 3DEP means replacing the function
body -- no caller changes.**

Known constraint, and it is the expensive part of any real DEM: the cart path
and tee pads are **fixed-height flat meshes**. A mound reaching under one buries
it. Current mounds are placed outboard to dodge this. Real DEM data will need
explicit flatten corridors per playing surface.

### `lib/golf/shore.ts`
What the lake edge is made of, arc by arc, as **fractions of the outline loop**
(survives resampling). Shared by Terrain, Bulkhead and FlowerBed so they cannot
drift. Derived from `reference-photos/sawgrass-17-{overhead,crowd}`:
- spectator side -> flower bed + grass bank (`SHORE_ARCS.flowerbed`)
- around 16 green -> timber bulkhead (`SHORE_ARCS.bulkhead`)
- 16th fairway and the rest -> plain grass bank into the water

**This is the file to edit to move any shore boundary.**

### Terrain is three meshes
`RING` (exact lake outline, earcut-free quad strip) + `GRID` (uniform 0.7wu
lattice, displaced, carries world-space UVs) + `SKIRT` (flat, to +/-100).
The grid's uniform triangles are the whole point -- the earlier version
subdivided earcut output, whose slivers sheared under displacement.

---

## Tooling -- read before screenshotting

`scripts/snap.sh <out.png> [url] [budgetMs]`

Dev server: `PORT=3001 npm run dev` (other agents: 3002). **Port 3000 is deliberately left free** for
the user's other work.

**Mirrored WSL networking was disabled 2026-07-30** (`.wslconfig`: Tailscale +
Modern Standby resume caused `0x8007274c`). So WSL cannot reach Windows
localhost, and the Hyper-V firewall blocks binding CDP to the gateway IP.
snap.sh therefore uses **no socket**: Windows Chrome writes the PNG to
`C:\temp\claude-shots`, WSL reads it back via `/mnt/c`.

Landmines already handled in the script -- keep them if you edit it:
- `--headless=new` silently ignores `--screenshot`; use old `--headless`
- a shared `--user-data-dir` deadlocks; unique profile per run
- `--virtual-time-budget` never elapses against R3F's rAF loop; hard `timeout`
- Turbopack's "Compiling..." splash beats the capture; it pre-warms twice
- `?nointro=1` skips the cinematic sweep (virtual time never advances
  `useFrame` deltas, so the camera would freeze mid-flight)

**Never launch chromium inside WSL against this scene** -- SwiftShader, and the
frame loop pins ~8 cores until killed.

---

## Realism roadmap -- ordered by payoff per unit effort

Everything in the scene is currently **flat untextured colour**. That single
fact is the biggest gap between this and a broadcast frame, and it is why the
list starts where it does.

### Tier 1 -- do these first

1. **[DONE on feat/realism-tier1]** **Turf albedo + normal on the terrain grid.** UNBLOCKED as of this session:
   the grid carries world-space UVs (`UV_TILE = 6.0` wu per repeat).
   `ShapeGeometry` never gave usable UVs, which is why this waited. Biggest
   single visual win available.
2. **[DONE on feat/realism-tier1]** **Mowing stripes.** The strongest "this is a golf broadcast" cue there is,
   and it is nearly free -- a directional stripe factor in the shader or a
   second UV channel. Green gets a tight cross-cut, fairway/tee a wider stripe,
   rough none. Do it with (1); same material work.
3. **[DONE on feat/realism-tier1]** **Water depth gradient.** The lake is one flat blue. Real water shallows to
   olive/tan at the bank. Sample distance-to-shore (`lakeEdgeDistance` already
   exists) and blend `waterShallow` -> `waterDeep`. Also add fresnel so grazing
   angles go reflective and overhead goes transparent.

### Tier 2 -- clear wins, more work

4. **Green surface contours.** The real 17 green is tiered -- back-left shelf,
   front-right runoff into the bunker. Currently perfectly flat, which reads as
   a putting mat. Needs its own small height function; `heightAt` is terrain-only
   and forced to 0 over the island.
5. **Bunker sand.** Flat cream at the moment. Wants a sand normal map, a darker
   lip, and rake lines. Small mesh, high per-pixel payoff on close shots.
6. **[DONE on feat/comfy-props -- local ComfyUI, 2026-12-04]** **Prop pipeline.** `Prop` component (useGLTF + Draco + shadow
   flags) and the palette-clamping material override. Generated props must be
   forced into the scene palette or they read as pasted-in stickers.
   **Vendor the Draco decoder to `public/draco/`** -- drei defaults to a CDN and
   a CDN fetch has already broken this scene once (hence the local HDR).

### Tier 3 -- polish / open questions

7. **Elevation source.** Synthetic mounds are in and look right. Real USGS 3DEP
   is the accurate path, but the cost is not sampling -- it is that the cart
   path and tee pads are fixed-height flat meshes and need explicit flatten
   corridors. Decide only if the mounds start looking wrong.
8. **Cart path + walkway texture.** Asphalt is flat grey; the walkway is flat
   green. Both would take the same world-space UV treatment as the turf.
9. **Postprocessing.** Installed, wired, off. `EffectComposer` breaks
   `MeshReflectorMaterial` and flattens the lake to grey. Revisit only after (3)
   -- if water moves to a custom shader the conflict likely disappears, and then
   SMAA + subtle bloom become free.

### Deliberately NOT next

- More prop placement tuning. The stands/crowds are behind the PROPS toggle and
  are placeholder geometry until the Higgsfield pipeline lands; refining their
  positions now is work that gets thrown away.
- Hole16 precision. Same reason -- it is approximate by the user's own account
  and inside the toggle.

## Known cosmetic issues

- Small bulkhead fragments poke through the grass on the south-east shore where
  terrain elevation rises over the wall cap.
- Flower bed edge is slightly uneven where the outline curves tightly. Reads
  fine at tower distance.
- `Hole16.tsx` is admittedly approximate (user: "slapped on") and is inside the
  props toggle, so it is off by default.

## Unmounted but kept (fallbacks, not dead weight)

`Background`, `Bunkers`, `Causeway`, `TeeBox`, `WalkWay`, `DistanceMarkers`,
`Shoreline`. Nothing was deleted this session by explicit instruction.
`Shoreline` was unmounted because its tube drew at a fixed y and would hover
over the now-sloped bank.
