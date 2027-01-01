#!/usr/bin/env bash
# Asset optimisation for generated props. Keep the bundle small:
#   glb: draco-compress + weld + simplify (Hunyuan3D meshes are dense)
#   tex: trim transparent borders, cap size, encode webp
# Usage:
#   scripts/comfy/optimize.sh glb in.glb out.glb
#   scripts/comfy/optimize.sh tex in.png out.webp [maxDim]
set -euo pipefail
cd "$(dirname "$0")/../.."

cmd="${1:?glb|tex}"; shift
case "$cmd" in
  glb)
    npx gltf-transform optimize "$1" "$2" \
      --compress draco --texture-compress webp --simplify true
    ls -la "$1" "$2"
    ;;
  tex)
    node scripts/comfy/resize.mjs "$@"
    ;;
  *)
    echo "unknown subcommand: $cmd" >&2; exit 1
    ;;
esac
