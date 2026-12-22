import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { CREW, type CrewId, type CrewMember } from '../content';

export interface CrewSceneProps {
  activeId: CrewId;
  /** Friend currently previewed from the roster or the 3D stage. */
  hoverId?: CrewId | null;
  /** False parks the render loop while the stage is off screen (state is kept). */
  active?: boolean;
  onSelect: (id: CrewId) => void;
  onHover: (id: CrewId | null) => void;
  onFailure?: () => void;
}

/* ---------- layout ---------- */

const COLS = 5;
const ROWS = 2;
const FOV = 30;
/** Every figure is modelled at hero scale (~2 units tall) and shrunk into its cell. */
const FIG_SCALE = 0.5;
/** Inner-units nudge so body + prop sit centred in the cell. */
const SHIFT_X = -0.3;
const BODY_X = SHIFT_X * FIG_SCALE;
const SPACING_Y = 2.2;

function cellFor(index: number, spacingX: number): [number, number] {
  const col = index % COLS;
  const row = Math.floor(index / COLS);
  return [(col - (COLS - 1) / 2) * spacingX, ((ROWS - 1) / 2 - row) * SPACING_Y];
}

/* ---------- prop art direction (colours come from content.ts) ---------- */

const PROP_TILT: Record<CrewId, number> = {
  scout: -0.22,
  blueprint: 0.42,
  forge: 0.34,
  pixel: 0.38,
  probe: -0.05,
  sentinel: -0.14,
  wrench: 0.42,
  quill: 0.5,
  ledger: 0.08,
  echo: 0.1,
};

const COINS = [
  { p: [0.03, -0.36, 0.0], r: 0.4 },
  { p: [-0.03, -0.28, 0.02], r: 1.3 },
  { p: [0.03, -0.2, -0.02], r: 2.2 },
  { p: [-0.02, -0.12, 0.02], r: 0.9 },
  { p: [0.02, -0.04, 0.0], r: 1.7 },
] as const;

const BUBBLE_DOTS = [-0.15, 0, 0.15] as const;

const DROPS = [
  { base: [0.56, 0.96, 0.08], r: 0.082, speed: 0.95, phase: 0.4, amp: 0.075 },
  { base: [-0.98, 0.2, 0.1], r: 0.062, speed: 1.2, phase: 2.1, amp: 0.065 },
] as const;

/* ---------- geometry + material factories ---------- */

function makeBodyGeometry() {
  const geo = new THREE.SphereGeometry(1, 40, 28);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    // Same pear-ish gumdrop silhouette as the hero jelly.
    const taper = 1 - 0.12 * v.y - 0.08 * v.y * v.y;
    const angle = Math.atan2(v.z, v.x);
    const lobes = 1 + 0.018 * Math.cos(angle * 3 + v.y * 1.4) * (1 - 0.35 * v.y);
    pos.setXYZ(i, v.x * taper * 1.05 * lobes, v.y * 1.04, v.z * taper * 0.92 * lobes);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function makeCurlGeometry() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.01, 0.27, 0.02),
    new THREE.Vector3(0.11, 0.48, 0.035),
    new THREE.Vector3(0.3, 0.45, 0.05),
    new THREE.Vector3(0.41, 0.27, 0.055),
  ]);
  return new THREE.TubeGeometry(curve, 20, 0.097, 8, false);
}

function makeGlowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.36, 'rgba(255,255,255,0.42)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface CrewGeometries {
  body: THREE.BufferGeometry;
  curl: THREE.BufferGeometry;
  blob: THREE.SphereGeometry;
  mouth: THREE.BufferGeometry;
  box: THREE.BoxGeometry;
  cyl: THREE.BufferGeometry;
  hex: THREE.BufferGeometry;
  cone: THREE.BufferGeometry;
  torus: THREE.BufferGeometry;
  jaw: THREE.BufferGeometry;
  flask: THREE.BufferGeometry;
  liquid: THREE.BufferGeometry;
  ring: THREE.BufferGeometry;
  plane: THREE.BufferGeometry;
}

interface SharedMaterials {
  sclera: THREE.MeshPhysicalMaterial;
  pupil: THREE.MeshPhysicalMaterial;
  highlight: THREE.MeshBasicMaterial;
  mouth: THREE.MeshPhysicalMaterial;
  cheek: THREE.MeshBasicMaterial;
  hit: THREE.MeshBasicMaterial;
  cream: THREE.MeshPhysicalMaterial;
  gold: THREE.MeshPhysicalMaterial;
  dark: THREE.MeshPhysicalMaterial;
}

interface PropMaterials {
  body: THREE.MeshPhysicalMaterial;
  accent: THREE.MeshPhysicalMaterial;
  cream: THREE.MeshPhysicalMaterial;
  gold: THREE.MeshPhysicalMaterial;
  dark: THREE.MeshPhysicalMaterial;
}

/* ---------- procedural props ---------- */

function CrewProp({ id, g, m }: { id: CrewId; g: CrewGeometries; m: PropMaterials }) {
  switch (id) {
    case 'scout':
      // magnifying glass
      return (
        <>
          <mesh geometry={g.torus} material={m.cream} position={[0, 0.2, 0]} scale={0.2} />
          <mesh geometry={g.blob} material={m.accent} position={[0, 0.2, 0]} scale={[0.2, 0.2, 0.05]} />
          <mesh
            geometry={g.cyl}
            material={m.dark}
            position={[0.33, -0.13, 0]}
            rotation={[0, 0, 0.785]}
            scale={[0.06, 0.52, 0.06]}
          />
        </>
      );
    case 'blueprint':
      // big pencil
      return (
        <>
          <mesh geometry={g.hex} material={m.accent} position={[0, 0.06, 0]} scale={[0.12, 0.56, 0.12]} />
          <mesh geometry={g.cyl} material={m.cream} position={[0, 0.36, 0]} scale={[0.125, 0.08, 0.125]} />
          <mesh geometry={g.cyl} material={m.body} position={[0, 0.44, 0]} scale={[0.12, 0.1, 0.12]} />
          <mesh geometry={g.cone} material={m.cream} position={[0, -0.32, 0]} rotation={[0, 0, Math.PI]} scale={[0.118, 0.2, 0.118]} />
          <mesh geometry={g.cone} material={m.dark} position={[0, -0.455, 0]} rotation={[0, 0, Math.PI]} scale={[0.048, 0.085, 0.048]} />
        </>
      );
    case 'forge':
      // hammer
      return (
        <>
          <mesh geometry={g.cyl} material={m.dark} position={[0, -0.08, 0]} scale={[0.07, 0.64, 0.07]} />
          <mesh geometry={g.blob} material={m.dark} position={[0, -0.4, 0]} scale={[0.08, 0.06, 0.08]} />
          <mesh geometry={g.box} material={m.cream} position={[0, 0.3, 0]} scale={[0.46, 0.24, 0.26]} />
          <mesh geometry={g.box} material={m.body} position={[0, 0.3, 0]} scale={[0.11, 0.26, 0.28]} />
        </>
      );
    case 'pixel':
      // paintbrush
      return (
        <>
          <mesh geometry={g.cyl} material={m.accent} position={[0, -0.08, 0]} scale={[0.062, 0.6, 0.062]} />
          <mesh geometry={g.blob} material={m.accent} position={[0, -0.4, 0]} scale={[0.066, 0.07, 0.066]} />
          <mesh geometry={g.cyl} material={m.cream} position={[0, 0.3, 0]} scale={[0.085, 0.17, 0.085]} />
          <mesh geometry={g.blob} material={m.dark} position={[0, 0.49, 0]} scale={[0.12, 0.2, 0.1]} />
          <mesh geometry={g.blob} material={m.body} position={[0, 0.67, 0]} scale={[0.06, 0.1, 0.055]} />
        </>
      );
    case 'probe':
      // Erlenmeyer flask with bubbly potion
      return (
        <>
          <mesh geometry={g.flask} material={m.accent} position={[0, -0.07, 0]} />
          <mesh geometry={g.liquid} material={m.body} position={[0, -0.15, 0]} />
          <mesh geometry={g.cyl} material={m.accent} position={[0, 0.24, 0]} scale={[0.085, 0.16, 0.085]} />
          <mesh geometry={g.torus} material={m.cream} position={[0, 0.33, 0]} rotation={[Math.PI / 2, 0, 0]} scale={0.105} />
          <mesh geometry={g.blob} material={m.cream} position={[0.06, 0.46, 0]} scale={0.042} />
          <mesh geometry={g.blob} material={m.cream} position={[0.13, 0.57, 0]} scale={0.028} />
        </>
      );
    case 'sentinel':
      // shield with a cross emblem
      return (
        <>
          <mesh geometry={g.box} material={m.cream} position={[0, 0.16, 0]} scale={[0.46, 0.36, 0.13]} />
          <mesh geometry={g.cone} material={m.cream} position={[0, -0.2, 0]} rotation={[0, 0, Math.PI]} scale={[0.23, 0.36, 0.115]} />
          <mesh geometry={g.box} material={m.body} position={[0, 0.12, 0.07]} scale={[0.07, 0.28, 0.05]} />
          <mesh geometry={g.box} material={m.body} position={[0, 0.19, 0.07]} scale={[0.2, 0.07, 0.05]} />
        </>
      );
    case 'wrench':
      // ring spanner
      return (
        <>
          <mesh geometry={g.box} material={m.cream} position={[0, -0.04, 0]} scale={[0.13, 0.66, 0.08]} />
          <mesh geometry={g.jaw} material={m.cream} position={[0, 0.35, 0]} rotation={[0, 0, 2.36]} scale={0.17} />
          <mesh geometry={g.torus} material={m.cream} position={[0, -0.44, 0]} scale={0.105} />
        </>
      );
    case 'quill':
      // feather quill
      return (
        <>
          <mesh geometry={g.blob} material={m.cream} position={[0, 0.16, 0]} scale={[0.18, 0.42, 0.06]} />
          <mesh geometry={g.blob} material={m.accent} position={[0.1, -0.02, 0.012]} rotation={[0, 0, -0.5]} scale={[0.13, 0.27, 0.05]} />
          <mesh geometry={g.cyl} material={m.dark} position={[0, -0.16, 0]} scale={[0.027, 0.68, 0.027]} />
          <mesh geometry={g.cone} material={m.dark} position={[0, -0.53, 0]} rotation={[0, 0, Math.PI]} scale={[0.036, 0.1, 0.036]} />
        </>
      );
    case 'ledger':
      // stacked coins
      return (
        <>
          {COINS.map((coin, i) => (
            <mesh
              key={i}
              geometry={g.cyl}
              material={m.gold}
              position={[coin.p[0], coin.p[1], coin.p[2]]}
              rotation={[0, coin.r, 0]}
              scale={[0.17, 0.08, 0.17]}
            />
          ))}
          <mesh geometry={g.cyl} material={m.accent} position={[0.02, 0.001, 0]} rotation={[0, 1.7, 0]} scale={[0.1, 0.02, 0.1]} />
        </>
      );
    case 'echo':
      // speech bubbles
      return (
        <>
          <mesh geometry={g.blob} material={m.cream} position={[0, 0.16, 0]} scale={[0.36, 0.28, 0.11]} />
          <mesh geometry={g.cone} material={m.cream} position={[-0.17, -0.09, 0]} rotation={[0, 0, 2.55]} scale={[0.1, 0.2, 0.07]} />
          {BUBBLE_DOTS.map((x) => (
            <mesh key={x} geometry={g.blob} material={m.body} position={[x, 0.16, 0.105]} scale={0.052} />
          ))}
          <mesh geometry={g.blob} material={m.cream} position={[0.28, 0.5, -0.06]} scale={[0.15, 0.115, 0.06]} />
        </>
      );
    default:
      return null;
  }
}

/* ---------- one friend ---------- */

interface CrewBuddyProps {
  member: CrewMember;
  index: number;
  x: number;
  y: number;
  active: boolean;
  activePos: [number, number];
  hovered: boolean;
  pointer: { current: { x: number; y: number } };
  geos: CrewGeometries;
  shared: SharedMaterials;
  glowTex: THREE.Texture;
  onSelect: (id: CrewId) => void;
  onHover: (id: CrewId | null) => void;
}

function CrewBuddy({
  member,
  index,
  x,
  y,
  active,
  activePos,
  hovered,
  pointer,
  geos,
  shared,
  glowTex,
  onSelect,
  onHover,
}: CrewBuddyProps) {
  const motionRef = useRef<THREE.Group>(null);
  const squishRef = useRef<THREE.Group>(null);
  const curlRef = useRef<THREE.Group>(null);
  const faceRef = useRef<THREE.Group>(null);
  const eyeLRef = useRef<THREE.Group>(null);
  const eyeRRef = useRef<THREE.Group>(null);
  const pupilLRef = useRef<THREE.Group>(null);
  const pupilRRef = useRef<THREE.Group>(null);
  const propRef = useRef<THREE.Group>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const dropRefs = useRef<(THREE.Mesh | null)[]>([]);

  const anim = useRef({
    active: active ? 1 : 0,
    hover: hovered ? 1 : 0,
    blinkStart: -1,
    blinkNext: 1.3 + (index % 5) * 0.47 + (index % 3) * 0.21,
    blinkDouble: false,
    faceX: 0,
    faceY: 0,
  });

  const mats = useMemo(() => {
    const body = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(member.color),
      roughness: 0.15,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
      sheen: 0.45,
      sheenColor: new THREE.Color(member.colorLight),
      sheenRoughness: 0.45,
      envMapIntensity: 1.15,
      emissive: new THREE.Color(member.colorDark),
      emissiveIntensity: 0.07,
    });
    const droplet = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(member.color),
      roughness: 0.12,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.25,
      emissive: new THREE.Color(member.colorDark),
      emissiveIntensity: 0.07,
    });
    // Scout's lens and Probe's flask are glass; the rest wear their light tone as paint.
    const glass = member.id === 'scout' || member.id === 'probe';
    const accent = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(member.colorLight),
      roughness: 0.1,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
      envMapIntensity: glass ? 1.5 : 1.2,
      transparent: glass,
      opacity: glass ? 0.58 : 1,
      depthWrite: !glass,
      emissive: new THREE.Color(member.colorLight),
      emissiveIntensity: glass ? 0.18 : 0.04,
    });
    const glow = new THREE.MeshBasicMaterial({
      map: glowTex,
      color: new THREE.Color(member.color),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    const ring = new THREE.MeshBasicMaterial({
      color: new THREE.Color(member.colorLight),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    return { body, droplet, accent, glow, ring };
  }, [member, glowTex]);

  useEffect(
    () => () => {
      mats.body.dispose();
      mats.droplet.dispose();
      mats.accent.dispose();
      mats.glow.dispose();
      mats.ring.dispose();
    },
    [mats],
  );

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const phase = index * 1.37;
    const k = 1 - Math.exp(-dt * 9);
    const s = anim.current;

    s.active += ((active ? 1 : 0) - s.active) * k;
    s.hover += ((hovered ? 1 : 0) - s.hover) * k;

    const px = pointer.current.x;
    const py = pointer.current.y;

    // idle bob + hover pop + selected lift
    const bob = Math.sin(t * 1.1 + phase);
    const lift = s.active * 0.085 + s.hover * 0.05;
    const motion = motionRef.current;
    if (motion) {
      motion.position.y = bob * 0.045 + lift;
      motion.scale.setScalar(FIG_SCALE * (1 + s.active * 0.09 + s.hover * 0.07 + bob * 0.012));
      motion.rotation.z = Math.sin(t * 0.8 + phase * 0.7) * 0.035 - px * 0.07 * s.hover + Math.sin(t * 2.1 + phase) * 0.015 * s.hover;
      motion.rotation.x = Math.sin(t * 0.9 + phase) * 0.03 - py * 0.05 * s.hover;
      motion.rotation.y = Math.sin(t * 0.55 + phase) * 0.05 + px * 0.08 * s.hover;
    }

    // breathing / squish
    const breath = Math.sin(t * 1.9 + phase);
    const squish = squishRef.current;
    if (squish) {
      squish.scale.set(
        1 + breath * 0.02 + s.active * 0.025,
        1 - breath * 0.028 + s.active * 0.035,
        1 + breath * 0.016 + s.active * 0.025,
      );
    }

    // signature curl
    const curl = curlRef.current;
    if (curl) {
      curl.rotation.z = Math.sin(t * 1.5 + phase) * 0.08 + px * 0.07 + s.hover * 0.12;
      curl.rotation.x = Math.sin(t * 1.1 + phase) * 0.05 - py * 0.04;
    }

    // where this friend is looking
    const dx = activePos[0] - x;
    const dy = activePos[1] - y;
    const dist = Math.max(0.7, Math.hypot(dx, dy));
    const lookX = active
      ? px * 0.07
      : (dx / dist) * 0.058 + px * 0.014;
    const lookY = active
      ? -py * 0.052
      : (dy / dist) * 0.052 - py * 0.014;
    const idleX = Math.sin(t * 0.55 + phase) * 0.006;
    const idleY = Math.cos(t * 0.47 + phase) * 0.005;

    for (const pupil of [pupilLRef.current, pupilRRef.current]) {
      if (!pupil) continue;
      pupil.position.x += (lookX + idleX - pupil.position.x) * k;
      pupil.position.y += (lookY + idleY - pupil.position.y) * k;
    }

    const targetFaceY = active ? px * 0.17 : Math.max(-1, Math.min(1, dx / dist)) * 0.2;
    const targetFaceX = active ? -py * 0.1 : -Math.max(-1, Math.min(1, dy / dist)) * 0.11;
    s.faceY += (targetFaceY - s.faceY) * k;
    s.faceX += (targetFaceX - s.faceX) * k;
    const face = faceRef.current;
    if (face) {
      face.rotation.y = s.faceY + Math.sin(t * 0.5 + phase) * 0.025;
      face.rotation.x = s.faceX;
    }

    // random blinking, staggered per friend
    if (s.blinkStart < 0 && t > s.blinkNext) {
      s.blinkStart = t;
      s.blinkNext = t + 2.3 + Math.random() * 3.4;
      s.blinkDouble = Math.random() < 0.22;
    }
    let blink = 0;
    if (s.blinkStart >= 0) {
      const e = t - s.blinkStart;
      const dur = 0.14;
      if (e < dur) blink = Math.sin((e / dur) * Math.PI);
      else if (s.blinkDouble && e < dur * 2.5) {
        blink = Math.max(0, Math.sin(Math.max(0, (e - dur * 1.35) / dur) * Math.PI));
      } else {
        s.blinkStart = -1;
      }
    }
    const eyeScale = 1 - blink * 0.93;
    if (eyeLRef.current) eyeLRef.current.scale.y = eyeScale;
    if (eyeRRef.current) eyeRRef.current.scale.y = eyeScale;

    // floating droplets
    dropRefs.current.forEach((mesh, i) => {
      if (!mesh) return;
      const d = DROPS[i];
      const p = phase + d.phase;
      mesh.position.set(
        d.base[0] + Math.sin(t * d.speed + p) * d.amp,
        d.base[1] + Math.cos(t * d.speed * 0.85 + p) * d.amp * 1.15 + s.active * 0.04,
        d.base[2] + Math.sin(t * d.speed * 0.5 + p) * 0.06,
      );
      const sc = d.r * (1 + Math.sin(t * d.speed * 1.6 + p) * 0.06 + s.hover * 0.12);
      mesh.scale.set(sc * 0.94, sc * 1.08, sc * 0.94);
    });

    // prop bob + pop
    const prop = propRef.current;
    if (prop) {
      prop.position.y = 0.06 + Math.sin(t * 1.3 + phase + 1) * 0.055 + s.active * 0.03;
      prop.rotation.z = PROP_TILT[member.id] + Math.sin(t * 0.95 + phase) * 0.07 + s.hover * 0.12;
      prop.rotation.y = Math.sin(t * 0.7 + phase + 0.6) * 0.16;
      prop.scale.setScalar(1 + s.hover * 0.07 + s.active * 0.03);
    }

    // spotlight glow + ring behind the figure
    mats.glow.opacity = Math.min(0.9, s.active * (0.64 + Math.sin(t * 2.2 + phase) * 0.08) + s.hover * 0.32);
    mats.ring.opacity = Math.min(1, s.active * (0.88 + Math.sin(t * 2.2 + phase) * 0.1) + s.hover * 0.42);
    if (glowRef.current) glowRef.current.scale.setScalar(2.45 * (0.88 + s.active * 0.2 + s.hover * 0.08));
    if (ringRef.current) {
      ringRef.current.scale.setScalar(0.95 + s.active * 0.17 + s.hover * 0.09 + Math.sin(t * 2.2 + phase) * 0.02 * s.active);
      ringRef.current.rotation.z = t * 0.22;
    }
  });

  const enter = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    onHover(member.id);
  };
  const leave = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    onHover(null);
  };
  const click = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    onSelect(member.id);
  };

  return (
    <group position={[x, y, 0]}>
      <mesh ref={glowRef} geometry={geos.plane} material={mats.glow} position={[BODY_X, 0.02, -0.32]} />
      <mesh ref={ringRef} geometry={geos.ring} material={mats.ring} position={[BODY_X, 0.02, -0.26]} />

      <group
        ref={motionRef}
        position={[0, 0, 0]}
        scale={FIG_SCALE}
        onPointerOver={enter}
        onPointerOut={leave}
        onClick={click}
      >
        <group position={[SHIFT_X, 0, 0]}>
          <group ref={squishRef}>
            {/* body + curl */}
            <mesh geometry={geos.body} material={mats.body} />
            <group ref={curlRef} position={[0.02, 0.96, 0]}>
              <mesh geometry={geos.curl} material={mats.body} />
              <mesh geometry={geos.blob} material={mats.body} position={[0.41, 0.27, 0.055]} scale={0.108} />
            </group>

            {/* cheeks */}
            <mesh geometry={geos.blob} material={shared.cheek} position={[-0.58, -0.06, 0.745]} rotation={[0, -0.58, 0]} scale={[0.135, 0.086, 0.026]} />
            <mesh geometry={geos.blob} material={shared.cheek} position={[0.58, -0.06, 0.745]} rotation={[0, 0.58, 0]} scale={[0.135, 0.086, 0.026]} />

            {/* googly eyes */}
            <group ref={faceRef} position={[0, 0.12, 0.825]}>
              <group ref={eyeLRef} position={[-0.335, 0, 0]} rotation={[0, -0.22, 0]}>
                <mesh geometry={geos.blob} material={shared.sclera} scale={[0.205, 0.272, 0.115]} />
                <group ref={pupilLRef} position={[0, 0, 0.098]}>
                  <mesh geometry={geos.blob} material={shared.pupil} scale={[0.108, 0.138, 0.056]} />
                  <mesh geometry={geos.blob} material={shared.highlight} position={[-0.036, 0.048, 0.044]} scale={0.03} />
                  <mesh geometry={geos.blob} material={shared.highlight} position={[0.031, -0.044, 0.044]} scale={0.0135} />
                </group>
              </group>
              <group ref={eyeRRef} position={[0.335, 0, 0]} rotation={[0, 0.22, 0]}>
                <mesh geometry={geos.blob} material={shared.sclera} scale={[0.205, 0.272, 0.115]} />
                <group ref={pupilRRef} position={[0, 0, 0.098]}>
                  <mesh geometry={geos.blob} material={shared.pupil} scale={[0.108, 0.138, 0.056]} />
                  <mesh geometry={geos.blob} material={shared.highlight} position={[-0.036, 0.048, 0.044]} scale={0.03} />
                  <mesh geometry={geos.blob} material={shared.highlight} position={[0.031, -0.044, 0.044]} scale={0.0135} />
                </group>
              </group>
            </group>

            {/* smile */}
            <mesh geometry={geos.mouth} material={shared.mouth} position={[0, -0.235, 0.9]} rotation={[0.04, 0, Math.PI]} />
          </group>

          {/* floating droplets */}
          {DROPS.map((d, i) => (
            <mesh
              key={i}
              ref={(el) => {
                dropRefs.current[i] = el;
              }}
              geometry={geos.blob}
              material={mats.droplet}
              position={[d.base[0], d.base[1], d.base[2]]}
              scale={d.r}
            />
          ))}
        </group>

        {/* signature prop */}
        <group ref={propRef} position={[1.3, 0.06, 0.22]} rotation={[0, 0, PROP_TILT[member.id]]}>
          <CrewProp
            id={member.id}
            g={geos}
            m={{ body: mats.body, accent: mats.accent, cream: shared.cream, gold: shared.gold, dark: shared.dark }}
          />
        </group>

        {/* generous tap target */}
        <mesh geometry={geos.blob} material={shared.hit} position={[0.3, 0.12, 0.1]} scale={[1.25, 1.3, 0.75]} />
      </group>
    </group>
  );
}

/* ---------- world: camera fit, lights, ten friends ---------- */

function CrewWorld({ activeId, hoverId, onSelect, onHover }: Required<Pick<CrewSceneProps, 'activeId' | 'hoverId' | 'onSelect' | 'onHover'>>) {
  const size = useThree((state) => state.size);
  const camera = useThree((state) => state.camera) as THREE.PerspectiveCamera;
  const gl = useThree((state) => state.gl);
  const pointer = useRef({ x: 0, y: 0 });

  const aspect = Math.max(0.6, size.width / Math.max(1, size.height));
  const spacingX = aspect < 1.72 ? 1.56 : 1.66;
  const activeIndex = Math.max(
    0,
    CREW.findIndex((member) => member.id === activeId),
  );
  const activePos = cellFor(activeIndex, spacingX);

  // Fit the whole 5×2 grid, including the hover pop and the curl on top.
  useLayoutEffect(() => {
    const tan = Math.tan((FOV * Math.PI) / 360);
    const halfW = 2 * spacingX + 0.94;
    const halfH = SPACING_Y / 2 + 1.13;
    const dist = Math.max(halfH / tan, halfW / (tan * aspect));
    camera.position.set(0, 0, dist);
    camera.fov = FOV;
    camera.near = 0.1;
    camera.far = 90;
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }, [camera, aspect, spacingX]);

  // One pointer listener for every pupil; removed with the scene. The gaze is
  // normalised against the canvas itself, so it stays correct wherever the
  // stage sits on the page.
  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const rect = gl.domElement.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) return;
      pointer.current.x = THREE.MathUtils.clamp(((event.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
      pointer.current.y = THREE.MathUtils.clamp(((event.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [gl]);

  // Pointer cursor only while a figure is under the pointer.
  useEffect(() => {
    if (!hoverId) return;
    const previous = document.body.style.cursor;
    document.body.style.cursor = 'pointer';
    return () => {
      document.body.style.cursor = previous;
    };
  }, [hoverId]);

  const geos = useMemo<CrewGeometries>(
    () => ({
      body: makeBodyGeometry(),
      curl: makeCurlGeometry(),
      blob: new THREE.SphereGeometry(1, 20, 14),
      mouth: new THREE.TorusGeometry(0.108, 0.027, 8, 20, Math.PI),
      box: new THREE.BoxGeometry(1, 1, 1),
      cyl: new THREE.CylinderGeometry(1, 1, 1, 18),
      hex: new THREE.CylinderGeometry(1, 1, 1, 6),
      cone: new THREE.ConeGeometry(1, 1, 18),
      torus: new THREE.TorusGeometry(1, 0.3, 10, 26),
      jaw: new THREE.TorusGeometry(1, 0.36, 8, 22, Math.PI * 1.45),
      flask: new THREE.CylinderGeometry(0.085, 0.27, 0.46, 20, 1),
      liquid: new THREE.CylinderGeometry(0.125, 0.232, 0.3, 18, 1),
      ring: new THREE.RingGeometry(0.6, 0.66, 64),
      plane: new THREE.PlaneGeometry(1, 1),
    }),
    [],
  );

  const glowTex = useMemo(makeGlowTexture, []);

  const shared = useMemo<SharedMaterials>(
    () => ({
      sclera: new THREE.MeshPhysicalMaterial({
        color: '#fffaf0',
        roughness: 0.12,
        clearcoat: 1,
        clearcoatRoughness: 0.05,
        envMapIntensity: 1.1,
      }),
      pupil: new THREE.MeshPhysicalMaterial({
        color: '#1c0f0c',
        roughness: 0.08,
        clearcoat: 1,
        clearcoatRoughness: 0.03,
        envMapIntensity: 1.5,
      }),
      highlight: new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }),
      mouth: new THREE.MeshPhysicalMaterial({
        color: '#36171d',
        roughness: 0.24,
        clearcoat: 0.9,
        clearcoatRoughness: 0.1,
      }),
      cheek: new THREE.MeshBasicMaterial({
        color: '#ff7f9a',
        transparent: true,
        opacity: 0.26,
        depthWrite: false,
        toneMapped: false,
      }),
      hit: new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }),
      cream: new THREE.MeshPhysicalMaterial({
        color: '#fff6e6',
        roughness: 0.18,
        clearcoat: 0.9,
        clearcoatRoughness: 0.12,
        envMapIntensity: 1.15,
      }),
      gold: new THREE.MeshPhysicalMaterial({
        color: '#ffc94a',
        roughness: 0.24,
        metalness: 0.35,
        clearcoat: 0.8,
        clearcoatRoughness: 0.1,
        envMapIntensity: 1.3,
      }),
      dark: new THREE.MeshPhysicalMaterial({
        color: '#2a1826',
        roughness: 0.3,
        clearcoat: 0.6,
        clearcoatRoughness: 0.15,
        envMapIntensity: 1,
      }),
    }),
    [],
  );

  useEffect(
    () => () => {
      Object.values(geos).forEach((geometry) => geometry.dispose());
      Object.values(shared).forEach((material) => material.dispose());
      glowTex.dispose();
    },
    [geos, shared, glowTex],
  );

  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[4, 6, 9]} intensity={2.5} color="#fff6e8" />
      <directionalLight position={[-6, 3, 5]} intensity={1} color="#d6e4ff" />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={4.5} color="#fff7e8" position={[0, 5, 4]} scale={[10, 4, 1]} />
        <Lightformer form="rect" intensity={3} color="#ffd9e6" position={[-6, 1, 2]} scale={[3, 7, 1]} rotation-y={Math.PI / 2} />
        <Lightformer form="rect" intensity={2.6} color="#c9e8ff" position={[6, 0, 2]} scale={[3, 6, 1]} rotation-y={-Math.PI / 2} />
        <Lightformer form="ring" intensity={2.2} color="#ffe2c6" position={[0, -5, 0]} scale={6} />
      </Environment>

      {CREW.map((member, index) => {
        const [x, y] = cellFor(index, spacingX);
        return (
          <CrewBuddy
            key={member.id}
            member={member}
            index={index}
            x={x}
            y={y}
            active={member.id === activeId}
            activePos={activePos}
            hovered={member.id === hoverId}
            pointer={pointer}
            geos={geos}
            shared={shared}
            glowTex={glowTex}
            onSelect={onSelect}
            onHover={onHover}
          />
        );
      })}
    </>
  );
}

function ContextGuard({ onFailure }: { onFailure?: () => void }) {
  const gl = useThree((state) => state.gl);
  useEffect(() => {
    const canvas = gl.domElement;
    const onLost = (event: Event) => {
      event.preventDefault();
      onFailure?.();
    };
    canvas.addEventListener('webglcontextlost', onLost);
    return () => canvas.removeEventListener('webglcontextlost', onLost);
  }, [gl, onFailure]);
  return null;
}

/**
 * All ten friends of Team Zero in a single Canvas: one 5 × 2 grid of glossy
 * jelly figures, each with a procedural prop, its own palette, and a shared
 * pointer / selection state driven from the DOM roster above the fold.
 */
export default function CrewScene({
  activeId,
  hoverId = null,
  active = true,
  onSelect,
  onHover,
  onFailure,
}: CrewSceneProps) {
  return (
    <Canvas
      dpr={[1, 1.75]}
      frameloop={active ? 'always' : 'never'}
      camera={{ position: [0, 0, 11], fov: FOV, near: 0.1, far: 90 }}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      style={{ position: 'absolute', inset: 0, background: 'transparent' }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.06;
      }}
    >
      <ContextGuard onFailure={onFailure} />
      <CrewWorld activeId={activeId} hoverId={hoverId} onSelect={onSelect} onHover={onHover} />
    </Canvas>
  );
}
