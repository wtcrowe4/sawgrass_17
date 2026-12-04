"use client";

// Prop -- generated-GLB loader (HANDOFF tier 2 item 6).
// useGLTF with the VENDORED Draco decoder (public/draco/): drei defaults
// to a CDN and a CDN fetch has already broken this scene once.
//
// Hunyuan3D meshes come out at arbitrary scale in an arbitrary-ish
// orientation, so the loader normalises: uniform-scale to a target
// height, drop the base to y=0, then apply position/rotation.

import { useMemo } from "react";
import * as THREE from "three";
import { useGLTF } from "@react-three/drei";
import { clampToPalette, type ClampSpec } from "@/lib/golf/paletteClamp";

const DRACO_PATH = "/draco/";

interface PropProps {
  url: string;
  clamp: ClampSpec;
  /** target world-unit height of the object's bounding box */
  height: number;
  position: [number, number, number];
  rotationY?: number;
  /** extra non-uniform stretch applied after the height fit */
  stretch?: [number, number, number];
}

export function Prop({ url, clamp, height, position, rotationY = 0, stretch }: PropProps) {
  const { scene } = useGLTF(url, DRACO_PATH);

  const object = useMemo(() => {
    const root = scene.clone(true);
    clampToPalette(root, clamp);
    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3();
    box.getSize(size);
    const s = size.y > 0 ? height / size.y : 1;
    root.scale.setScalar(s);
    // re-measure after scaling to sit the base on y=0
    const box2 = new THREE.Box3().setFromObject(root);
    root.position.y = -box2.min.y;
    // center x/z on the origin so placement coords mean "footprint center"
    const center = new THREE.Vector3();
    box2.getCenter(center);
    root.position.x = -center.x;
    root.position.z = -center.z;
    return root;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, url, height, clamp.body, clamp.roof]);

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={stretch ?? [1, 1, 1]}>
      <primitive object={object} />
    </group>
  );
}

export function preloadProp(url: string): void {
  useGLTF.preload(url, DRACO_PATH);
}
