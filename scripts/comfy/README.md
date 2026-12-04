# ComfyUI prop pipeline

Generates tournament-dressing assets for the Sawgrass 17 scene from the
(uncommitted, licensed) reference photos, on the local ComfyUI box.

## The chain

```
reference photo (never committed)
  -> Qwen Image Edit 2511 + Lightning 4-step LoRA
       "clean isolated product-style render of ONE <prop>" -- an ORIGINAL
       render in the scene's language, not a crop of the photo
  -> BiRefNet background removal -> RGBA cutout
  -> kind=glb:        Hunyuan3D 2.0 image-to-3D -> GLB (geometry only)
     kind=billboard:  cutout becomes a camera-facing impostor texture
```

- `comfy_api.py` -- stdlib HTTP client. Tries the tailnet IP, falls back
  to `curl.exe` interop against Windows loopback (Tailscale shields-up
  blocks the tailnet route from WSL in the evenings). Files never travel
  over HTTP: inputs copy into `C:\ComfyUI\shared\input`, outputs read
  back from `C:\ComfyUI\shared\output` via /mnt/c. Those shared dirs are
  what `run_comfy_shared.bat` passes to the server -- NOT the portable
  install's own input/output.
- `props.json` -- the manifest: per prop a reference image, an edit
  instruction, a fixed seed (reruns reproduce committed assets), a kind.
- `workflows/*.json` -- API-format graphs with runner-patched fields.
- `gen_props.py` -- the runner. One GPU job at a time (shared box).
- `optimize.sh` -- `glb`: gltf-transform weld/simplify/draco;
  `tex`: sharp trim + resize + webp.

## Usage

```bash
python3 scripts/comfy/gen_props.py                  # everything
python3 scripts/comfy/gen_props.py --stage edit oak # one prop, one stage
scripts/comfy/optimize.sh glb scripts/comfy/out/grandstand/model.glb public/props/grandstand.glb
scripts/comfy/optimize.sh tex scripts/comfy/out/oak/cutout.png public/props/oak.webp
```

Stages write `scripts/comfy/out/<prop>/{render,cutout}.png` and
`model.glb` (gitignored); the optimized copies in `public/props/` are
what ships.

## Scene side

- `components/golf/parts/Prop.tsx` -- useGLTF + vendored Draco decoder
  (`public/draco/`, never the CDN), normalises Hunyuan3D scale/yaw,
  clamps materials into `lib/golf/palette.ts` via vertex colours
  (`lib/golf/paletteClamp.ts` -- up-facing normals can take a roof
  colour so stands keep the navy-walls/white-roof read).
- `components/golf/parts/Billboard.tsx` -- alphaTest impostor card.
- `components/golf/parts/ComfyProps.tsx` -- placements; behind the
  PROPS toggle like the box placeholders it replaces.

## Rules

Repo is PUBLIC. Reference photos (Getty `reference-photos/tournament/`,
`sawgrass-17-*`) stay uncommitted (gitignored). Generated assets must be
original renders, never close copies of a photo. No trademarks in
prompts or textures -- generic signage only.

## Models used (installed on the box)

qwen_image_edit_2511_fp8mixed + Lightning 4-step LoRA, birefnet,
hunyuan3d-dit-v2_fp16 (downloaded 2026-12-04 into models/checkpoints,
picked up without a server restart).
