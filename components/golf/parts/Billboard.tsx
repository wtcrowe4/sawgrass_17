"use client";

// Billboard -- camera-facing impostor plane for generated cutouts
// (trees, crowd strips). At tower distance a flat RGBA card with
// alphaTest reads as well as geometry for a fraction of the cost.

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";

interface BillboardProps {
  url: string;
  /** world-unit height of the card */
  height: number;
  position: [number, number, number];
  /** fixed y rotation; ignored when faceCamera is on */
  rotationY?: number;
  /** spin around y each frame to face the camera (single cards) */
  faceCamera?: boolean;
  /** stretch the width beyond the texture aspect (crowd strips) */
  widthScale?: number;
  /** darken/tint toward scene lighting; 1 = texture as-is */
  tint?: string;
}

export function Billboard({
  url,
  height,
  position,
  rotationY = 0,
  faceCamera = false,
  widthScale = 1,
  tint = "#ffffff",
}: BillboardProps) {
  const tex = useTexture(url);
  const group = useRef<THREE.Group>(null);

  const { mat, width } = useMemo(() => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const img = tex.image as { width?: number; height?: number } | undefined;
    const aspect = img && img.width && img.height ? img.width / img.height : 1;
    const material = new THREE.MeshStandardMaterial({
      map: tex,
      color: tint,
      transparent: false,
      alphaTest: 0.5,
      roughness: 1,
      metalness: 0,
      side: THREE.DoubleSide,
    });
    return { mat: material, width: height * aspect * widthScale };
  }, [tex, height, widthScale, tint]);

  useFrame(({ camera }) => {
    if (!faceCamera || !group.current) return;
    const p = group.current.position;
    group.current.rotation.y = Math.atan2(camera.position.x - p.x, camera.position.z - p.z);
  });

  return (
    <group ref={group} position={position} rotation={[0, rotationY, 0]}>
      <mesh material={mat} position={[0, height / 2, 0]} castShadow>
        <planeGeometry args={[width, height]} />
      </mesh>
    </group>
  );
}
