import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useGLTF, ContactShadows } from "@react-three/drei";
import * as THREE from "three";
import { sceneConfig, type QualityTier } from "../config/sceneConfig";

/**
 * THE GALLARDO TURNTABLE (V6)
 *
 * the archive's own Lamborghini Gallardo model (BlendSwap CC-BY .blend, converted
 * to GLB with its real materials rebuilt — orange paint, chrome rims,
 * glass, rubber — and meshopt-compressed to ~2.9 MB) staged like a GTA
 * in-game garage shot: warm sunset key light, pink/cyan neon rim light,
 * and a glossy showroom disc with sunset ring inlays. (A mirrored
 * reflector floor and a generated HDRI environment were tried first and
 * dropped — under software rendering they left the stage empty.)
 *
 * NO CONTROLS. There is deliberately no OrbitControls, no drag handler,
 * no button and no pointer interaction of any kind — the canvas ignores
 * pointer events entirely. The car simply turns on its turntable.
 */

const MODEL_URL = "/models/gallardo.glb";
useGLTF.preload(MODEL_URL);

function GallardoModel() {
  const { scene } = useGLTF(MODEL_URL);
  const spinRef = useRef<THREE.Group>(null);

  /* Normalise: centre the car, rest it on y=0, scale its longest
     horizontal dimension to 4.5 units — whatever the .blend's native
     units/orientation were, the staging below can rely on this.
     Bounds come from a PERCENTILE sample of world-space vertices
     (0.5%–99.5% per axis): the source .blend carries a couple of
     outlier meshes far from the car, and a naive Box3 inflates the
     volume so the car ends up small and floating above the floor. */
  const normalized = useMemo(() => {
    const root = scene.clone(true);
    root.updateWorldMatrix(true, true);
    const xs: number[] = [];
    const ys: number[] = [];
    const zs: number[] = [];
    const v = new THREE.Vector3();
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const pos = mesh.geometry?.getAttribute("position");
      if (!pos) return;
      const step = Math.max(1, Math.floor(pos.count / 4000));
      for (let i = 0; i < pos.count; i += step) {
        v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
        xs.push(v.x);
        ys.push(v.y);
        zs.push(v.z);
      }
    });
    const pct = (arr: number[], p: number) => {
      const sorted = [...arr].sort((a, b) => a - b);
      return sorted[Math.min(sorted.length - 1, Math.max(0, Math.floor(p * sorted.length)))];
    };
    const min = new THREE.Vector3(pct(xs, 0.005), pct(ys, 0.002), pct(zs, 0.005));
    const max = new THREE.Vector3(pct(xs, 0.995), pct(ys, 0.998), pct(zs, 0.995));
    const size = max.clone().sub(min);
    const center = min.clone().add(max).multiplyScalar(0.5);
    const length = Math.max(size.x, size.z) || 1;
    const s = 4.5 / length;
    root.scale.setScalar(s);
    root.position.set(-center.x * s, -min.y * s, -center.z * s);
    root.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        const mesh = o as THREE.Mesh;
        mesh.castShadow = true;
        /* The meshopt/quantized geometry's bounding volumes do not
           survive the group transform reliably — never cull the car. */
        mesh.frustumCulled = false;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (mat && "envMapIntensity" in mat) mat.envMapIntensity = 1.15;
      }
    });
    /* If the car's length runs along X, yaw it so the turntable presents
       a three-quarter front view as it turns. */
    const yaw = size.x > size.z ? Math.PI / 2 : 0;
    return { root, yaw };
  }, [scene]);

  useFrame((_, delta) => {
    if (spinRef.current) spinRef.current.rotation.y += delta * 0.3;
  });

  return (
    <group ref={spinRef} rotation={[0, normalized.yaw + 0.6, 0]}>
      <primitive object={normalized.root} />
    </group>
  );
}

function ShowroomFloor() {
  return (
    <group>
      {/* Glossy showroom disc — deep plum-black, metal-flake sheen from
          the sunset lights (a mirrored reflector floor proved unreliable
          in software rendering; this reads the same on screen). */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <circleGeometry args={[5.4, 64]} />
        <meshStandardMaterial color="#0d0a16" roughness={0.32} metalness={0.72} />
      </mesh>
      {/* Sunset ring inlay */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
        <ringGeometry args={[3.06, 3.13, 96]} />
        <meshBasicMaterial color="#ffa948" transparent opacity={0.5} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
        <ringGeometry args={[3.22, 3.25, 96]} />
        <meshBasicMaterial color="#f76685" transparent opacity={0.3} />
      </mesh>
    </group>
  );
}

export function GallardoCanvas({
  tier,
  reducedMotion,
}: {
  tier: QualityTier;
  reducedMotion: boolean;
}) {
  const host = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [hasMounted, setHasMounted] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      setHasMounted(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          setVisible(e.isIntersecting);
          if (e.isIntersecting) setHasMounted(true);
        }
      },
      { rootMargin: "500px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      className="gallardo-canvas"
      ref={host}
      role="img"
      aria-label="3D Lamborghini Gallardo in Arancio orange on a sunset showroom turntable, slowly rotating on its own. Non-interactive."
      style={{ pointerEvents: "none" }}
    >
      {hasMounted ? (
        <Canvas
          shadows
          dpr={[1, sceneConfig.quality[tier].dprMax]}
          frameloop={!visible || reducedMotion ? "demand" : "always"}
          camera={{ fov: 36, near: 0.1, far: 60, position: [5.4, 1.7, 5.4] }}
          gl={{ antialias: sceneConfig.quality[tier].antialias, alpha: false }}
          onCreated={({ camera }) => {
            camera.lookAt(0, 0.5, 0);
            setReady(true);
          }}
          style={{ opacity: ready ? 1 : 0, transition: "opacity 600ms var(--ease-out)" }}
          eventSource={undefined}
        >
          <color attach="background" args={["#0b0714"]} />
          <fog attach="fog" args={["#0b0714", 14, 30]} />

          {/* Sunset showroom lighting */}
          <hemisphereLight args={["#ffd9b0", "#1b1030", 0.55]} />
          <directionalLight
            position={[6, 8, 3]}
            intensity={3.2}
            color="#ffb066"
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-camera-left={-5}
            shadow-camera-right={5}
            shadow-camera-top={5}
            shadow-camera-bottom={-5}
          />
          <directionalLight position={[-7, 3, -5]} intensity={1.6} color="#f76685" />
          <directionalLight position={[-2, 2.5, 7]} intensity={1.1} color="#62b6c4" />
          <spotLight position={[0, 9, 0]} angle={0.5} penumbra={1} intensity={120} color="#fff1dc" />

          <Suspense fallback={null}>
            <ShowroomFloor />
            <GallardoModel />
          </Suspense>
          <ContactShadows position={[0, 0.01, 0]} opacity={0.55} scale={11} blur={2.6} far={4} color="#000000" />
        </Canvas>
      ) : null}
    </div>
  );
}
