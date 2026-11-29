"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useTheme } from "next-themes";
import { useRef } from "react";
import type { Mesh } from "three";

function Wireframe({ color }: { color: string }) {
  const outer = useRef<Mesh>(null);

  useFrame((_, delta) => {
    const mesh = outer.current;
    if (!mesh) return;

    mesh.rotation.y += delta * 0.28;
    mesh.rotation.x += delta * 0.09;
  });

  return (
    <group rotation={[0.35, 0.2, 0]}>
      <mesh ref={outer}>
        <icosahedronGeometry args={[1.25, 1]} />
        <meshBasicMaterial color={color} wireframe transparent opacity={0.6} />
      </mesh>
      <mesh>
        <icosahedronGeometry args={[0.62, 0]} />
        <meshBasicMaterial color={color} wireframe transparent opacity={0.26} />
      </mesh>
    </group>
  );
}

/** Lazy-loaded landing scene. Mounted only after the client eligibility checks. */
export default function HeroScene() {
  const { resolvedTheme } = useTheme();
  const color = resolvedTheme === "dark" ? "#90d0e5" : "#004352";

  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 0, 3.6], fov: 45 }}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      aria-hidden="true"
    >
      <Wireframe color={color} />
    </Canvas>
  );
}
