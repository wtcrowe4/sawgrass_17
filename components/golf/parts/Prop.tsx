"use client";

// Prop -- generated-GLB loader (HANDOFF tier 2 item 6).
// useGLTF with the VENDORED Draco decoder (public/draco/): drei defaults
// to a CDN and a CDN fetch has already broken this scene once.
//
// Hunyuan3D meshes come out at arbitrary scale and an arbitrary yaw, so
// the loader normalises: optional yaw correction, scale so the bounding
// box hits a target height (optionally a target length along local x),
// then base on y=0, footprint centered on the origin.

import { useMemo } from "react";
import * as THREE from "three";
import { useGLTF } from "@react-three/drei";
import { clampToPalette, type ClampSpec } from "@/lib/golf/paletteClamp";

const DRACO_PATH = "/draco/";

interface PropProps {
  url: string;
  clamp: ClampSpec;
  /** target world-unit height of the bounding box */
  height: number;
  /** optional target world-unit length along the model's local x axis
   *  (applied after yawOffset); depth follows the height scale */
  fitLength?: number;
  position: [number, number, number];
  rotationY?: number;
  /** per-asset yaw correction, radians -- Hunyuan3D output orientation
   *  follows the reference photo's three-quarter view */
  yawOffset?: number;
  /** fraction of the height to sink below ground. Hunyuan3D bakes a
   *  thin ground-plane pancake under the object; burying it in the
   *  terrain is cheaper than clipping it. Default 0.03. */
  sinkFrac?: number;
}

export function Prop({
  url,
  clamp,
  height,
  fitLength,
  position,
  rotationY = 0,
  yawOffset = 0,
  sinkFrac = 0.03,
}: PropProps) {
  const { scene } = useGLTF(url, DRACO_PATH);

  const { object, scale } = useMemo(() => {
    const root = scene.clone(true);
    clampToPalette(root, clamp);
    root.rotation.y = yawOffset;
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3();
    box.getSize(size);
    const sy = size.y > 0 ? height / size.y : 1;
    const sx = fitLength && size.x > 0 ? fitLength / size.x : sy;
    const sz = sy;
    // sit the base on y=0 and center the footprint (pre-scale space)
    const center = new THREE.Vector3();
    box.getCenter(center);
    root.position.set(-center.x, -box.min.y - sinkFrac * size.y, -center.z);
    const group = new THREE.Group();
    group.add(root);
    return { object: group, scale: [sx, sy, sz] as [number, number, number] };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, url, height, fitLength, yawOffset, sinkFrac, clamp.body, clamp.roof]);

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <primitive object={object} />
    </group>
  );
}

export function preloadProp(url: string): void {
  useGLTF.preload(url, DRACO_PATH);
}
