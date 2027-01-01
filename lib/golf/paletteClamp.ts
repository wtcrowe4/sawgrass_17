// Palette clamp for generated props (HANDOFF tier 2 item 6).
//
// Hunyuan3D 2.0 (core nodes) outputs UNTEXTURED geometry, so "clamping"
// here means assigning palette colours, not remapping texture pixels.
// A single flat colour loses the one cue that sells a grandstand -- navy
// walls under a white tarp roof -- so the clamp can split by surface
// orientation: faces whose normal points up get the roof colour, the
// rest get the body colour. Done once on the CPU as vertex colours; no
// shader surgery, nothing per-frame.

import * as THREE from "three";
import { PALETTE, ROUGHNESS, type PaletteKey } from "./palette";

export interface ClampSpec {
  /** Palette key for every surface (or the non-roof surfaces). */
  body: PaletteKey;
  /** Optional palette key for up-facing surfaces (tarp roofs). */
  roof?: PaletteKey;
  /** world-normal.y above this counts as roof. Default 0.65.
   *  Set to -1 to make the roof a pure HEIGHT band (every vertex above
   *  roofMinY): on Hunyuan voxel meshes the normal test speckles white
   *  across stair-stepped walls, while a height band reads like the real
   *  stands -- white tarp + top-tier rail over navy walls. */
  roofDot?: number;
  /** roof colour only above this fraction of the mesh's height.
   *  Keeps up-facing seat decks and voxel stair-steps on the walls from
   *  speckling white. Default 0.55. */
  roofMinY?: number;
  roughness?: number;
}

/**
 * Force every mesh in a loaded GLB into scene palette colours.
 * Mutates geometry (adds a color attribute) and swaps materials for a
 * single flat MeshStandardMaterial with vertexColors.
 */
export function clampToPalette(root: THREE.Object3D, spec: ClampSpec): void {
  const body = new THREE.Color(PALETTE[spec.body]);
  const roof = spec.roof ? new THREE.Color(PALETTE[spec.roof]) : null;
  const roofDot = spec.roofDot ?? 0.65;
  const roofMinY = spec.roofMinY ?? 0.55;

  const mat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    vertexColors: true,
    roughness: spec.roughness ?? ROUGHNESS.structure,
    metalness: 0,
  });

  root.traverse((obj: THREE.Object3D) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const geo = mesh.geometry as THREE.BufferGeometry;
    // Hunyuan3D surface-net meshes ship POSITION only -- lit shading and
    // the roof split both need normals.
    if (!geo.getAttribute("normal")) geo.computeVertexNormals();
    const normal = geo.getAttribute("normal");
    const pos = geo.getAttribute("position");
    geo.computeBoundingBox();
    const bb = geo.boundingBox;
    const yCut = bb ? bb.min.y + roofMinY * (bb.max.y - bb.min.y) : Infinity;
    const count = pos.count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const up = roof && normal ? normal.getY(i) : -1;
      const c = roof && up > roofDot && pos.getY(i) > yCut ? roof : body;
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    mesh.material = mat;
    mesh.castShadow = true;
    mesh.receiveShadow = false;
  });
}
