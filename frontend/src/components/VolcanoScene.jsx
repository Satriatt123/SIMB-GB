import React, { Component, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Line } from '@react-three/drei';
import * as THREE from 'three';
import { Layers, ShieldAlert, Compass, RotateCcw } from 'lucide-react';

/**
 * Error boundary so any headless WebGL edge case never crashes the page.
 */
class CanvasErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="h-full w-full flex flex-col items-center justify-center bg-[#0F172A] text-slate-300 p-6 text-center">
          <p className="text-sm font-semibold text-white">Visualisasi 3D WebGL tidak tersedia pada perangkat ini.</p>
          <p className="mt-1 text-xs text-slate-400">
            Data telemetri real-time, peta KRB, dan rute evakuasi tetap aktif di panel samping.
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

/* -------------------------------------------------------------------------- */
/*  Deterministic 2D/3D Noise & Eroded Stratovolcano Heightfield              */
/* -------------------------------------------------------------------------- */

function hash2D(ix, iz) {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise2D(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);

  const a = hash2D(ix, iz);
  const b = hash2D(ix + 1, iz);
  const c = hash2D(ix, iz + 1);
  const d = hash2D(ix + 1, iz + 1);

  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm2D(x, z, octaves = 4) {
  let value = 0;
  let amp = 0.5;
  let freq = 1.0;
  for (let i = 0; i < octaves; i += 1) {
    value += amp * valueNoise2D(x * freq, z * freq);
    freq *= 2.07;
    amp *= 0.5;
  }
  return value;
}

function ridgedFbm2D(x, z, octaves = 3) {
  let value = 0;
  let amp = 0.55;
  let freq = 1.0;
  for (let i = 0; i < octaves; i += 1) {
    const n = valueNoise2D(x * freq, z * freq);
    const ridge = 1.0 - Math.abs(n * 2.0 - 1.0);
    value += amp * ridge * ridge;
    freq *= 2.13;
    amp *= 0.48;
  }
  return value;
}

const MAX_TERRAIN_R = 3.75;
const GULLY_ANGLES = [0.22, 1.08, 2.05, 2.98, 4.02, 5.15];

// Cutaway wedge removed facing the default front-right camera (theta in [0.04*PI, 0.50*PI])
const CUT_ANGLE_B = 0.04 * Math.PI; // Right-side cut face
const CUT_ANGLE_A = 0.50 * Math.PI; // Left-side cut face
const CUT_SWEEP_FULL = Math.PI * 2;
const CUT_SWEEP_OPEN = Math.PI * 2 - (CUT_ANGLE_A - CUT_ANGLE_B); // 1.54 * PI solid body

function sampleStratovolcano(r, theta) {
  const x = r * Math.cos(theta);
  const z = r * Math.sin(theta);

  const asym = 1.0 + 0.08 * Math.cos(theta - 0.7) + 0.05 * Math.sin(theta * 2.0 + 1.1);
  const rEff = r / asym;
  const normR = Math.min(1, rEff / MAX_TERRAIN_R);

  const coneCore = Math.pow(Math.max(0, 1 - normR), 1.85) * 2.52;
  const shoulder = Math.exp(-rEff * rEff * 0.48) * 0.42;
  const baseSkirt = 1.0 - THREE.MathUtils.smoothstep(r, 2.75, MAX_TERRAIN_R);

  let gullyStrength = 0;
  for (let i = 0; i < GULLY_ANGLES.length; i += 1) {
    const meander =
      GULLY_ANGLES[i] +
      Math.sin(r * 1.45 + i * 1.7) * 0.14 +
      (fbm2D(x * 0.8 + i * 3.1, z * 0.8 - i * 2.3, 2) - 0.5) * 0.22;
    const dAng = Math.abs(((theta - meander + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    const width = 0.16 + 0.05 * Math.min(1, r / 2.5);
    if (dAng < width) {
      const profile = Math.cos((dAng / width) * Math.PI * 0.5);
      const weight = i % 2 === 0 ? 1.0 : 0.72;
      gullyStrength = Math.max(gullyStrength, profile * profile * weight);
    }
  }

  const slopeBand =
    THREE.MathUtils.smoothstep(r, 0.34, 0.75) * (1.0 - THREE.MathUtils.smoothstep(r, 2.35, 3.35));
  const gullyCarve = gullyStrength * slopeBand * 0.23;

  const ridgeDetail = (ridgedFbm2D(x * 1.45 + 4.2, z * 1.45 - 2.8, 3) - 0.35) * 0.24;
  const microBump = (fbm2D(x * 3.6 - 1.5, z * 3.6 + 6.1, 3) - 0.5) * 0.09;
  const flankMask = THREE.MathUtils.smoothstep(r, 0.28, 0.85) * baseSkirt;

  const rimRadius =
    0.42 +
    0.055 * Math.sin(theta * 3.0 + 0.4) +
    0.035 * Math.cos(theta * 5.0 - 1.2) +
    (fbm2D(Math.cos(theta) * 2.2, Math.sin(theta) * 2.2, 2) - 0.5) * 0.05;
  const rimNotch =
    0.065 * Math.sin(theta * 4.0 + 0.8) + 0.04 * Math.cos(theta * 7.0 - 0.5);
  const craterFloor = r < rimRadius ? (1.0 - Math.pow(r / rimRadius, 1.9)) * 0.56 : 0;
  const rimCrest =
    Math.exp(-Math.pow((r - rimRadius) / 0.16, 2)) * (0.14 + rimNotch);

  const rawY =
    (coneCore + shoulder) * baseSkirt +
    (ridgeDetail + microBump) * flankMask +
    rimCrest -
    gullyCarve -
    craterFloor;

  const height = Math.max(0.0, rawY * baseSkirt);
  const craterMask =
    r < rimRadius * 1.05 ? 1.0 - THREE.MathUtils.smoothstep(r, rimRadius * 0.45, rimRadius * 1.08) : 0.0;

  return {
    y: height,
    gully: THREE.MathUtils.clamp(gullyStrength * slopeBand, 0, 1),
    crater: THREE.MathUtils.clamp(craterMask, 0, 1),
  };
}

function buildStratovolcanoGeometry(isCutaway) {
  const radialSteps = 48;
  const angularSteps = isCutaway ? 68 : 84;
  const startAngle = isCutaway ? CUT_ANGLE_A : 0;
  const sweepAngle = isCutaway ? CUT_SWEEP_OPEN : CUT_SWEEP_FULL;

  const positions = [];
  const gullies = [];
  const craters = [];
  const indices = [];

  for (let i = 0; i <= radialSteps; i += 1) {
    const t = i / radialSteps;
    const r = Math.pow(t, 1.15) * MAX_TERRAIN_R;
    for (let j = 0; j <= angularSteps; j += 1) {
      const theta = startAngle + (j / angularSteps) * sweepAngle;
      const x = r * Math.cos(theta);
      const z = r * Math.sin(theta);
      const sample = sampleStratovolcano(r, theta);
      positions.push(x, sample.y, z);
      gullies.push(sample.gully);
      craters.push(sample.crater);
    }
  }

  const stride = angularSteps + 1;
  for (let i = 0; i < radialSteps; i += 1) {
    for (let j = 0; j < angularSteps; j += 1) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('aGully', new THREE.Float32BufferAttribute(gullies, 1));
  geo.setAttribute('aCrater', new THREE.Float32BufferAttribute(craters, 1));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a dense vertical geological cross-section wall mesh along angle `theta`,
 * with UVs/radial coordinates so the Cutaway Shader renders realistic rock strata,
 * contact metamorphism around the magma chamber, and embedded lateral dikes.
 */
function buildCutawayFaceGeometry(theta, flipNormal = false) {
  const rSteps = 44;
  const ySteps = 20;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= rSteps; i += 1) {
    const t = i / rSteps;
    const r = Math.pow(t, 1.12) * MAX_TERRAIN_R;
    const x = r * Math.cos(theta);
    const z = r * Math.sin(theta);
    const topY = sampleStratovolcano(r, theta).y;
    const baseY = 0.0;

    for (let j = 0; j <= ySteps; j += 1) {
      const vFrac = j / ySteps;
      const y = THREE.MathUtils.lerp(baseY, topY, vFrac);
      positions.push(x, y, z);
      // Store (r, y) in UV for shader geological strata & chamber proximity
      uvs.push(r, y);
    }
  }

  const stride = ySteps + 1;
  for (let i = 0; i < rSteps; i += 1) {
    for (let j = 0; j < ySteps; j += 1) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      if (flipNormal) {
        indices.push(a, c, b);
        indices.push(a, d, c);
      } else {
        indices.push(a, b, c);
        indices.push(a, c, d);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds the solid bedrock cutaway floor cap closing the bottom of the sliced wedge
 * so the cross-section reads as carved solid mass with zero hollow gap.
 */
function buildCutawayFloorGeometry() {
  const rSteps = 28;
  const aSteps = 24;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= rSteps; i += 1) {
    const r = (i / rSteps) * MAX_TERRAIN_R;
    for (let j = 0; j <= aSteps; j += 1) {
      const theta = THREE.MathUtils.lerp(CUT_ANGLE_B, CUT_ANGLE_A, j / aSteps);
      const x = r * Math.cos(theta);
      const z = r * Math.sin(theta);
      // Slight rocky micro-relief on the exposed bedrock floor inside the cut
      const relief = (fbm2D(x * 3.1, z * 3.1, 2) - 0.5) * 0.025 * (1 - r / MAX_TERRAIN_R);
      positions.push(x, 0.008 + relief, z);
      uvs.push(r, 0.0);
    }
  }

  const stride = aSteps + 1;
  for (let i = 0; i < rSteps; i += 1) {
    for (let j = 0; j < aSteps; j += 1) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an organic, non-spherical magma dome seated cleanly into the bedrock floor.
 */
function buildOrganicChamberGeometry() {
  const geo = new THREE.SphereGeometry(0.74, 30, 22);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i += 1) {
    v.fromBufferAttribute(pos, i);
    // Asymmetric plutonic dome: wider laterally, flattened at bottom, domed upward toward conduit
    const n = fbm2D(v.x * 2.1 + 1.4, v.z * 2.1 - 0.8, 3);
    const nY = fbm2D(v.y * 2.4 + 3.2, v.x * 1.9, 2);
    const radialScale = 1.08 + (n - 0.5) * 0.34;
    v.x *= radialScale;
    v.z *= radialScale * 0.96;
    v.y = v.y * (v.y > 0 ? 0.82 : 0.38) + (nY - 0.5) * 0.14;
    // Clamp flat bottom so it seats solidly into the cutaway bedrock floor (no floating sphere)
    if (v.y < -0.02) v.y = -0.02;
    pos.setXYZ(i, v.x, v.y, v.z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a winding, organically tapered main volcanic conduit from the magma chamber
 * dome up into the summit crater vent (zero rigid straight cylinder).
 */
function buildSinuousConduitGeometry() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.38, 0.0),
    new THREE.Vector3(0.06, 0.82, -0.04),
    new THREE.Vector3(-0.04, 1.32, 0.05),
    new THREE.Vector3(0.03, 1.78, -0.02),
    new THREE.Vector3(0.0, 2.08, 0.0),
  ]);

  const tubularSegments = 28;
  const radialSegments = 16;
  const geo = new THREE.TubeGeometry(curve, tubularSegments, 0.15, radialSegments, false);
  const pos = geo.attributes.position;
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const center = new THREE.Vector3();
  const vert = new THREE.Vector3();

  // Taper radius smoothly from broad chamber throat (y=0.38) to narrow crater vent (y=2.08)
  const ringStride = radialSegments + 1;
  for (let i = 0; i <= tubularSegments; i += 1) {
    const t = i / tubularSegments;
    curve.getPointAt(t, center);
    // Wide flared root at chamber, slightly pinched middle, gentle flare at summit vent
    const taper = 1.48 * Math.pow(1 - t, 1.25) + 0.52 + Math.pow(t, 3.0) * 0.25;
    for (let j = 0; j <= radialSegments; j += 1) {
      const idx = i * ringStride + j;
      vert.fromBufferAttribute(pos, idx);
      const offset = vert.sub(center);
      const bump = 1.0 + Math.sin(t * 14.0 + j * 1.1) * 0.07;
      offset.multiplyScalar(taper * bump);
      pos.setXYZ(idx, center.x + offset.x, center.y + offset.y, center.z + offset.z);
    }
  }
  void frames;
  geo.computeVertexNormals();
  return geo;
}

/* -------------------------------------------------------------------------- */
/*  GLSL Shaders: Exterior Basalt, Solid Strata Cutaway & Molten Magma        */
/* -------------------------------------------------------------------------- */

const VOLCANO_VERT = /* glsl */ `
  attribute float aGully;
  attribute float aCrater;

  varying vec3 vPos;
  varying vec3 vWorldNormal;
  varying float vRadial;
  varying float vElevation;
  varying float vGully;
  varying float vCrater;

  void main() {
    vPos = position;
    vWorldNormal = normalize(normal);
    vRadial = length(position.xz);
    vElevation = position.y;
    vGully = aGully;
    vCrater = aCrater;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const VOLCANO_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uLevel;
  uniform float uLavaIntensity;

  varying vec3 vPos;
  varying vec3 vWorldNormal;
  varying float vRadial;
  varying float vElevation;
  varying float vGully;
  varying float vCrater;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p *= 2.08;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = vPos.xz;
    float nCoarse = fbm(uv * 1.9);
    float nFine = fbm(uv * 8.5 + vec2(3.7, -2.1));
    float nMicro = noise(uv * 22.0);

    float eps = 0.04;
    float hC = fbm(uv * 7.2);
    float hX = fbm((uv + vec2(eps, 0.0)) * 7.2);
    float hZ = fbm((uv + vec2(0.0, eps)) * 7.2);
    vec3 bumpOffset = vec3((hC - hX) * 2.2, 0.0, (hC - hZ) * 2.2);
    vec3 N = normalize(vWorldNormal + bumpOffset * 0.42);

    float slope = 1.0 - clamp(N.y, 0.0, 1.0);
    vec3 basaltDark = vec3(0.085, 0.108, 0.148);
    vec3 andesiteMid = vec3(0.165, 0.195, 0.245);
    vec3 scoriaWarm = vec3(0.235, 0.165, 0.145);
    vec3 tephraAsh = vec3(0.285, 0.312, 0.355);

    float strata = sin(vElevation * 11.5 + nCoarse * 3.4) * 0.5 + 0.5;
    vec3 rockCol = mix(basaltDark, andesiteMid, strata * 0.6 + nFine * 0.35);
    rockCol = mix(rockCol, tephraAsh, smoothstep(0.95, 2.2, vElevation) * (1.0 - slope * 0.65) * 0.6);
    rockCol = mix(rockCol, scoriaWarm, smoothstep(1.5, 2.45, vElevation) * nFine * 0.55);
    rockCol = mix(rockCol, basaltDark * 0.82, vGully * 0.55);
    rockCol *= (0.86 + nMicro * 0.28);

    vec3 keyDir = normalize(vec3(0.62, 0.82, 0.48));
    vec3 fillDir = normalize(vec3(-0.6, 0.35, -0.5));
    vec3 viewDir = normalize(cameraPosition - vPos);
    vec3 halfVec = normalize(keyDir + viewDir);

    float diffKey = max(dot(N, keyDir), 0.0);
    float diffFill = max(dot(N, fillDir), 0.0);
    float roughness = mix(0.88, 0.52, clamp(slope * 1.2 + (1.0 - nFine) * 0.35, 0.0, 1.0));
    float specPower = mix(8.0, 38.0, 1.0 - roughness);
    float spec = pow(max(dot(N, halfVec), 0.0), specPower) * (1.0 - roughness) * 0.26;

    float ao = 1.0 - vGully * 0.26 - vCrater * 0.22;
    vec3 litColor = rockCol * (0.28 + diffKey * 0.88 + diffFill * 0.24) * ao + vec3(0.75, 0.82, 0.92) * spec;

    float fissure = smoothstep(0.48, 0.78, fbm(uv * 5.2 + vec2(uTime * 0.08, 0.0)));
    float emberPulse = 0.78 + 0.22 * sin(uTime * 2.6 + nCoarse * 4.0);
    float ventHeat = vCrater * (0.45 + 0.55 * fissure) * emberPulse;
    float craterLevelScale = uLevel >= 4.0 ? 1.05 : uLevel >= 3.0 ? 0.65 : uLevel >= 2.0 ? 0.28 : 0.08;
    vec3 ventColor = mix(vec3(0.92, 0.20, 0.08), vec3(1.0, 0.72, 0.18), fissure * 0.85);
    litColor = mix(litColor, ventColor, clamp(ventHeat * craterLevelScale, 0.0, 0.95));

    if (uLavaIntensity > 0.015) {
      vec2 radialDir = normalize(uv + vec2(0.0001));
      float flowPattern = fbm(uv * 4.2 - radialDir * (uTime * 0.55));
      float crustBreak = smoothstep(0.32, 0.66, flowPattern);
      float channelCore = smoothstep(0.28, 0.78, vGully);
      float reachMask = 1.0 - smoothstep(1.95, 3.05, vRadial);

      float lavaAlpha = channelCore * reachMask * uLavaIntensity;
      vec3 cooledCrust = vec3(0.14, 0.05, 0.04);
      vec3 moltenCore = mix(vec3(0.95, 0.22, 0.06), vec3(1.0, 0.78, 0.22), crustBreak);
      vec3 lavaSurface = mix(cooledCrust, moltenCore * 1.25, 0.35 + 0.65 * crustBreak);

      litColor = mix(litColor, lavaSurface, clamp(lavaAlpha * 1.15, 0.0, 0.96));
    }

    float edgeFade = smoothstep(2.85, 3.72, vRadial);
    vec3 bgSlate = vec3(0.0588, 0.0902, 0.1647);
    vec3 finalColor = mix(litColor, bgSlate, edgeFade);
    float alpha = 1.0 - smoothstep(3.35, 3.74, vRadial);

    gl_FragColor = vec4(finalColor, alpha);
  }
`;

/**
 * Geological Cross-Section Face & Bedrock Floor Shader:
 * Renders dipping volcanic strata bands, rough fractured basalt texture,
 * baked thermal aureole around the magma chamber & conduit, and embedded lateral dikes
 * strictly inside the rock plane (no protruding sticks).
 */
const CUTAWAY_STRATA_VERT = /* glsl */ `
  varying vec3 vPos;
  varying vec3 vWorldNormal;
  varying vec2 vRockUv;

  void main() {
    vPos = position;
    vWorldNormal = normalize(normal);
    vRockUv = uv; // uv.x = radial distance r, uv.y = elevation y
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const CUTAWAY_STRATA_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uLevel;
  uniform float uIsFloor;

  varying vec3 vPos;
  varying vec3 vWorldNormal;
  varying vec2 vRockUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p *= 2.1;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    float r = vRockUv.x;
    float y = vRockUv.y;
    vec2 texCoord = uIsFloor > 0.5 ? vPos.xz * 2.8 : vec2(r * 2.6, y * 3.8);

    float nCoarse = fbm(texCoord);
    float nGrain = noise(texCoord * 7.5);

    // Dipping stratovolcano layers: follow flank slope upward toward summit
    float dipCoord = y + r * 0.48 + nCoarse * 0.16;
    float bandSignal = sin(dipCoord * 16.5);
    float fineBand = sin(dipCoord * 34.0 + nGrain * 1.5);

    // Alternating geological beds: dense basalt, pyroclastic ash, oxidized tuff
    vec3 basement = vec3(0.075, 0.095, 0.135);
    vec3 basaltBed = vec3(0.135, 0.162, 0.210);
    vec3 tephraBed = vec3(0.245, 0.270, 0.315);
    vec3 tuffBed = vec3(0.205, 0.155, 0.145);

    vec3 rockCol = mix(basaltBed, tephraBed, smoothstep(-0.2, 0.65, bandSignal));
    rockCol = mix(rockCol, tuffBed, smoothstep(0.35, 0.9, fineBand) * 0.42);
    rockCol = mix(basement, rockCol, smoothstep(0.0, 0.45, y));
    rockCol *= (0.84 + nGrain * 0.30);

    // Outer shell thickness rim highlight along the top slope edge
    if (uIsFloor < 0.5) {
      float crustRim = smoothstep(0.0, 0.06, abs(bandSignal)) * 0.06;
      rockCol += vec3(crustRim);
    }

    // Thermal contact metamorphism aureole around magma chamber & central conduit
    float chamberDist = length(vec2(r * 0.92, (y - 0.12) * 1.25));
    float conduitDist = abs(r - 0.04 * sin(y * 3.5));
    float conduitMask = smoothstep(0.0, 0.35, y) * (1.0 - smoothstep(1.9, 2.2, y));

    float heatAureole = smoothstep(1.32, 0.52, chamberDist) + smoothstep(0.45, 0.12, conduitDist) * conduitMask * 0.7;
    heatAureole = clamp(heatAureole, 0.0, 1.0);

    float levelBoost = uLevel >= 4.0 ? 1.15 : uLevel >= 3.0 ? 0.85 : 0.55;
    float pulse = 0.88 + 0.12 * sin(uTime * 2.4 - chamberDist * 3.0);

    // Baked crimson-amber rock crust transitioning into magma edge
    vec3 bakedCrust = vec3(0.46, 0.11, 0.06);
    vec3 hotAureole = vec3(0.88, 0.28, 0.08);
    rockCol = mix(rockCol, bakedCrust, smoothstep(0.1, 0.65, heatAureole) * 0.78 * levelBoost);
    rockCol = mix(rockCol, hotAureole, smoothstep(0.62, 0.98, heatAureole) * 0.65 * pulse * levelBoost);

    // Embedded geological intrusion sill / dike INSIDE the wall plane (never protruding!)
    if (uIsFloor < 0.5) {
      float sillCurve = 0.46 + 0.24 * sin((r - 0.55) * 2.4) + (nCoarse - 0.5) * 0.08;
      float sillDist = abs(y - sillCurve);
      float sillMask = (1.0 - smoothstep(0.015, 0.055, sillDist))
        * smoothstep(0.48, 0.68, r)
        * (1.0 - smoothstep(1.35, 1.85, r));
      vec3 dikeGlow = mix(vec3(0.75, 0.16, 0.05), vec3(1.0, 0.62, 0.18), pulse * (1.0 - smoothstep(0.55, 1.65, r)));
      rockCol = mix(rockCol, dikeGlow, sillMask * 0.85 * levelBoost);
    }

    // Matte rocky directional shading + subtle roughness grain
    vec3 keyDir = normalize(vec3(0.7, 0.75, 0.6));
    float diff = max(dot(normalize(vWorldNormal), keyDir), 0.24);
    vec3 lit = rockCol * (0.48 + diff * 0.72);

    // Softly blend floor outer apron into #0F172A background
    if (uIsFloor > 0.5) {
      float edgeFade = smoothstep(2.85, 3.72, r);
      vec3 bgSlate = vec3(0.0588, 0.0902, 0.1647);
      lit = mix(lit, bgSlate, edgeFade);
      float alpha = 1.0 - smoothstep(3.35, 3.74, r);
      gl_FragColor = vec4(lit, alpha);
    } else {
      float edgeFade = smoothstep(3.25, 3.74, r);
      vec3 bgSlate = vec3(0.0588, 0.0902, 0.1647);
      lit = mix(lit, bgSlate, edgeFade);
      gl_FragColor = vec4(lit, 1.0);
    }
  }
`;

/**
 * Churning Molten Magma Shader for the Organic Chamber & Sinuous Conduit:
 * Convective dark basalt crust ribbons floating over deep crimson, fiery orange,
 * and a bright incandescent core.
 */
const MAGMA_VERT = /* glsl */ `
  varying vec3 vPos;
  varying vec3 vWorldNormal;

  void main() {
    vPos = position;
    vWorldNormal = normalize(normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const MAGMA_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uLevel;

  varying vec3 vPos;
  varying vec3 vWorldNormal;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p *= 2.05;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 flowUv = vec2(vPos.x + vPos.z * 0.7, vPos.y * 1.4 - uTime * 0.28);
    float swirl = fbm(flowUv * 3.2 + vec2(sin(uTime * 0.35) * 0.4, 0.0));
    float cells = fbm(flowUv * 6.5 - swirl * 1.8);

    vec3 viewDir = normalize(cameraPosition - vPos);
    float fresnel = 1.0 - max(dot(normalize(vWorldNormal), viewDir), 0.0);

    float heat = clamp(cells * 1.15 - fresnel * 0.35, 0.0, 1.0);
    float pulse = 0.88 + 0.12 * sin(uTime * (uLevel >= 4.0 ? 3.8 : 2.0) - vPos.y * 3.0);

    vec3 deepCrust = vec3(0.38, 0.05, 0.03);
    vec3 moltenRed = vec3(0.92, 0.20, 0.05);
    vec3 fieryOrange = vec3(0.99, 0.52, 0.11);
    vec3 coreGold = vec3(1.0, 0.88, 0.52);

    vec3 col = mix(deepCrust, moltenRed, smoothstep(0.15, 0.45, heat));
    col = mix(col, fieryOrange, smoothstep(0.42, 0.72, heat));
    col = mix(col, coreGold, smoothstep(0.70, 0.95, heat) * (uLevel >= 3.0 ? 1.0 : 0.65));

    col *= pulse * (uLevel >= 4.0 ? 1.22 : uLevel >= 3.0 ? 1.05 : 0.85);
    gl_FragColor = vec4(col, 1.0);
  }
`;

/* -------------------------------------------------------------------------- */
/*  Reusable Crisp Pill Sprite & Procedural Soft Smoke Texture                */
/* -------------------------------------------------------------------------- */

function LabelSprite({
  text,
  position,
  borderColor = '#F59E0B',
  textColor = '#F8FAFC',
  bgColor = '#0F172A',
  scaleFactor = 1.0,
  onClick,
}) {
  const { texture, aspect } = useMemo(() => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const fontSize = 24;
    const padX = 16;
    const padY = 10;
    ctx.font = `600 ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
    const metrics = ctx.measureText(text);
    const w = Math.ceil(metrics.width + padX * 2);
    const h = fontSize + padY * 2;
    canvas.width = w;
    canvas.height = h;

    ctx.font = `600 ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillStyle = bgColor;
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 2.5;

    const r = 9;
    ctx.beginPath();
    ctx.moveTo(r, 2);
    ctx.lineTo(w - r, 2);
    ctx.quadraticCurveTo(w - 2, 2, w - 2, r);
    ctx.lineTo(w - 2, h - r);
    ctx.quadraticCurveTo(w - 2, h - 2, w - r, h - 2);
    ctx.lineTo(r, h - 2);
    ctx.quadraticCurveTo(2, h - 2, 2, h - r);
    ctx.lineTo(2, r);
    ctx.quadraticCurveTo(2, 2, r, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = textColor;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText(text, w / 2, h / 2 + 1);

    const tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return { texture: tex, aspect: w / h };
  }, [text, borderColor, textColor, bgColor]);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  const spriteHeight = 0.24 * scaleFactor;
  const spriteWidth = spriteHeight * aspect;

  return (
    <sprite
      position={position}
      scale={[spriteWidth, spriteHeight, 1]}
      onClick={
        onClick
          ? (e) => {
              e.stopPropagation();
              onClick();
            }
          : undefined
      }
    >
      <spriteMaterial map={texture} transparent depthTest={false} depthWrite={false} />
    </sprite>
  );
}

function createSoftPlumeTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const data = img.data;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const nx = (x / size) * 2 - 1;
      const ny = (y / size) * 2 - 1;
      const dist = Math.sqrt(nx * nx + ny * ny);
      const radial = Math.max(0, 1 - dist);
      const cloud = fbm2D(nx * 3.2 + 5.1, ny * 3.2 - 2.4, 3);
      const alpha = Math.pow(radial, 1.75) * (0.45 + 0.65 * cloud);
      const idx = (y * size + x) * 4;
      const shade = Math.round(210 + cloud * 40);
      data[idx] = shade;
      data[idx + 1] = shade;
      data[idx + 2] = Math.min(255, shade + 6);
      data[idx + 3] = Math.round(THREE.MathUtils.clamp(alpha, 0, 1) * 255);
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/* -------------------------------------------------------------------------- */
/*  Thermal Embers inside Cutaway Chamber & Conduit Zone (28 motes)           */
/* -------------------------------------------------------------------------- */

function MagmaEmberMotes({ level }) {
  const pointsRef = useRef();
  const count = 26;

  const { geometry, seeds } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const seedList = Array.from({ length: count }).map((_, i) => ({
      phase: i / count,
      angle: ((i * 137.5) * Math.PI) / 180,
      radius: 0.08 + ((i * 23) % 10) * 0.048,
      speed: 0.24 + ((i * 17) % 7) * 0.035,
    }));
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return { geometry: geo, seeds: seedList };
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useFrame(({ clock }) => {
    if (!pointsRef.current) return;
    const t = clock.elapsedTime;
    const posAttr = pointsRef.current.geometry.attributes.position;
    for (let i = 0; i < count; i += 1) {
      const s = seeds[i];
      const life = (t * s.speed + s.phase) % 1;
      const y = 0.1 + life * 1.9;
      const rScale = life < 0.35 ? 1.0 : 0.45;
      const theta = s.angle + t * 0.5;
      // Bias slightly toward open cutaway quadrant so embers glisten inside the cavity
      const x = Math.cos(theta) * s.radius * rScale + 0.14;
      const z = Math.sin(theta) * s.radius * rScale + 0.14;
      posAttr.setXYZ(i, x, y, z);
    }
    posAttr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef} geometry={geometry}>
      <pointsMaterial
        color={level >= 4 ? '#FDE047' : '#FB923C'}
        size={0.055}
        transparent
        opacity={0.78}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

/* -------------------------------------------------------------------------- */
/*  Sub-Components: Terrain + Geological Cutaway, Ash Plume, KRB & Shelters   */
/* -------------------------------------------------------------------------- */

function StratovolcanoMesh({ level, crossSection }) {
  const exteriorUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uLevel: { value: level },
      uLavaIntensity: { value: level >= 4 ? 1.0 : 0.0 },
    }),
    []
  );

  const wallUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uLevel: { value: level },
      uIsFloor: { value: 0.0 },
    }),
    []
  );

  const floorUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uLevel: { value: level },
      uIsFloor: { value: 1.0 },
    }),
    []
  );

  const magmaUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uLevel: { value: level },
    }),
    []
  );

  const terrainGeo = useMemo(() => buildStratovolcanoGeometry(crossSection), [crossSection]);
  const cutWallA = useMemo(() => buildCutawayFaceGeometry(CUT_ANGLE_A, false), []);
  const cutWallB = useMemo(() => buildCutawayFaceGeometry(CUT_ANGLE_B, true), []);
  const cutFloorGeo = useMemo(() => buildCutawayFloorGeometry(), []);
  const chamberGeo = useMemo(() => buildOrganicChamberGeometry(), []);
  const conduitGeo = useMemo(() => buildSinuousConduitGeometry(), []);

  const volcanoMatRef = useRef();
  const wallMatARef = useRef();
  const wallMatBRef = useRef();
  const floorMatRef = useRef();
  const chamberMatRef = useRef();
  const conduitMatRef = useRef();
  const chamberMeshRef = useRef();

  useEffect(() => {
    return () => {
      terrainGeo.dispose();
    };
  }, [terrainGeo]);

  useEffect(() => {
    return () => {
      cutWallA.dispose();
      cutWallB.dispose();
      cutFloorGeo.dispose();
      chamberGeo.dispose();
      conduitGeo.dispose();
      [volcanoMatRef, wallMatARef, wallMatBRef, floorMatRef, chamberMatRef, conduitMatRef].forEach((ref) => {
        if (ref.current) ref.current.dispose();
      });
    };
  }, [cutWallA, cutWallB, cutFloorGeo, chamberGeo, conduitGeo]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    // Flowing valley lava rivers strictly reserved for Level IV (Awas); Level I-III show crater glow only
    const lavaTarget = level >= 4 ? 1.0 : 0.0;

    if (volcanoMatRef.current?.uniforms) {
      volcanoMatRef.current.uniforms.uTime.value = t;
      volcanoMatRef.current.uniforms.uLevel.value = level;
      volcanoMatRef.current.uniforms.uLavaIntensity.value = lavaTarget;
    }

    [wallMatARef, wallMatBRef, floorMatRef].forEach((ref) => {
      if (ref.current?.uniforms) {
        ref.current.uniforms.uTime.value = t;
        ref.current.uniforms.uLevel.value = level;
      }
    });

    [chamberMatRef, conduitMatRef].forEach((ref) => {
      if (ref.current?.uniforms) {
        ref.current.uniforms.uTime.value = t;
        ref.current.uniforms.uLevel.value = level;
      }
    });

    if (chamberMeshRef.current) {
      const pulse = 1.0 + Math.sin(t * (level >= 4 ? 3.8 : 1.9)) * 0.028;
      chamberMeshRef.current.scale.set(pulse, 1.0 + (pulse - 1.0) * 1.4, pulse);
    }
  });

  return (
    <group>
      {/* Exterior Procedural Stratovolcano */}
      <mesh geometry={terrainGeo}>
        <shaderMaterial
          ref={volcanoMatRef}
          vertexShader={VOLCANO_VERT}
          fragmentShader={VOLCANO_FRAG}
          uniforms={exteriorUniforms}
          transparent
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Recessed Molten Crater Vent */}
      <mesh position={[0, 2.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.24, 24]} />
        <meshBasicMaterial
          color={level >= 4 ? '#FF5722' : level === 3 ? '#F59E0B' : '#431407'}
        />
      </mesh>

      {/* Solid Geological Cross-Section Assembly */}
      {crossSection && (
        <group>
          {/* Solid Bedrock Floor Cap closing the cut wedge */}
          <mesh geometry={cutFloorGeo}>
            <shaderMaterial
              ref={floorMatRef}
              vertexShader={CUTAWAY_STRATA_VERT}
              fragmentShader={CUTAWAY_STRATA_FRAG}
              uniforms={floorUniforms}
              transparent
              side={THREE.DoubleSide}
            />
          </mesh>

          {/* Left Geological Strata Cut Wall (with embedded lateral intrusion sill) */}
          <mesh geometry={cutWallA}>
            <shaderMaterial
              ref={wallMatARef}
              vertexShader={CUTAWAY_STRATA_VERT}
              fragmentShader={CUTAWAY_STRATA_FRAG}
              uniforms={wallUniforms}
              side={THREE.DoubleSide}
            />
          </mesh>

          {/* Right Geological Strata Cut Wall */}
          <mesh geometry={cutWallB}>
            <shaderMaterial
              ref={wallMatBRef}
              vertexShader={CUTAWAY_STRATA_VERT}
              fragmentShader={CUTAWAY_STRATA_FRAG}
              uniforms={wallUniforms}
              side={THREE.DoubleSide}
            />
          </mesh>

          {/* Organic Churning Magma Chamber seated cleanly in the bedrock */}
          <mesh ref={chamberMeshRef} geometry={chamberGeo} position={[0, 0.0, 0]}>
            <shaderMaterial
              ref={chamberMatRef}
              vertexShader={MAGMA_VERT}
              fragmentShader={MAGMA_FRAG}
              uniforms={magmaUniforms}
            />
          </mesh>

          {/* Sinuous Tapered Main Conduit up to Crater Vent */}
          <mesh geometry={conduitGeo}>
            <shaderMaterial
              ref={conduitMatRef}
              vertexShader={MAGMA_VERT}
              fragmentShader={MAGMA_FRAG}
              uniforms={magmaUniforms}
            />
          </mesh>

          {/* Warm Chamber Glow Light illuminating interior rock walls */}
          <pointLight
            position={[0.35, 0.45, 0.35]}
            intensity={level >= 4 ? 2.6 : 1.7}
            distance={3.2}
            color="#F97316"
          />

          {/* Subtle Rising Thermal Embers */}
          <MagmaEmberMotes level={level} />

          {/* Clean Cutaway Callouts Positioned Outside Rock Silhouette */}
          <LabelSprite
            text="Dapur Magma (850-1100°C)"
            position={[1.28, 0.36, 0.72]}
            borderColor="#991B1B"
            textColor="#F8FAFC"
            bgColor="#0F172A"
            scaleFactor={0.88}
          />
          <LabelSprite
            text="Saluran Magma Utama"
            position={[0.72, 1.48, 0.65]}
            borderColor="#92400E"
            textColor="#E2E8F0"
            bgColor="#0F172A"
            scaleFactor={0.85}
          />
        </group>
      )}
    </group>
  );
}

/**
 * Lightweight 38-sprite procedural noise plume that continuously rises, expands,
 * warms near the vent, and disperses downwind per BMKG ash vector.
 */
function VolcanicAshPlume({ level, windAsh }) {
  const groupRef = useRef();
  const count = 38;

  const smokeTexture = useMemo(() => createSoftPlumeTexture(), []);
  useEffect(() => {
    return () => {
      smokeTexture.dispose();
    };
  }, [smokeTexture]);

  const seeds = useMemo(
    () =>
      Array.from({ length: count }).map((_, i) => ({
        phase: i / count,
        swirlPhase: ((i * 29) % 100) / 15.9,
        jitterR: 0.06 + ((i * 17) % 10) * 0.015,
        speed: 0.18 + ((i * 19) % 10) * 0.014,
        baseScale: level >= 4 ? 0.52 : level === 3 ? 0.42 : 0.3,
        rotSpeed: (i % 2 === 0 ? 1 : -1) * (0.2 + (i % 5) * 0.08),
      })),
    [level]
  );

  const spreadRad = ((windAsh?.ashSpreadDeg ?? 90) * Math.PI) / 180;
  const windFactor = Math.min(2.3, Math.max(0.45, (windAsh?.windSpeedKmh || 18) / 14));
  const maxRise = level >= 4 ? 2.55 : level === 3 ? 1.85 : level === 2 ? 1.15 : 0.7;
  const maxOpacity = level >= 4 ? 0.52 : level === 3 ? 0.4 : level === 2 ? 0.28 : 0.16;

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.elapsedTime;
    const dirX = Math.sin(spreadRad);
    const dirZ = -Math.cos(spreadRad);

    groupRef.current.children.forEach((sprite, idx) => {
      const s = seeds[idx];
      const life = (t * s.speed + s.phase) % 1;
      const rise = Math.pow(life, 0.85) * maxRise;
      const drift = Math.pow(life, 1.4) * windFactor * 1.95;

      const swirlX = Math.sin(t * 0.9 + s.swirlPhase + life * 4.0) * s.jitterR * (1 + life * 3.5);
      const swirlZ = Math.cos(t * 0.8 + s.swirlPhase + life * 3.5) * s.jitterR * (1 + life * 3.5);

      sprite.position.set(dirX * drift + swirlX, 2.12 + rise, dirZ * drift + swirlZ);

      const scale = s.baseScale * (0.42 + Math.pow(life, 0.78) * (level >= 3 ? 2.85 : 1.7));
      sprite.scale.set(scale, scale * 0.92, 1);

      const fadeIn = THREE.MathUtils.smoothstep(life, 0.0, 0.14);
      const fadeOut = 1.0 - THREE.MathUtils.smoothstep(life, 0.48, 1.0);
      sprite.material.opacity = fadeIn * fadeOut * maxOpacity;
      sprite.material.rotation = t * s.rotSpeed + s.swirlPhase;

      if (level >= 3 && life < 0.24) {
        const heat = 1.0 - life / 0.24;
        sprite.material.color.setRGB(
          0.32 + heat * (level >= 4 ? 0.58 : 0.35),
          0.34 + heat * 0.14,
          0.38 - heat * 0.14
        );
      } else {
        const ashShade = level >= 4 ? 0.28 : level === 3 ? 0.36 : 0.56;
        sprite.material.color.setRGB(ashShade, ashShade + 0.02, ashShade + 0.05);
      }
    });
  });

  return (
    <group ref={groupRef}>
      {seeds.map((_, i) => (
        <sprite key={i}>
          <spriteMaterial map={smokeTexture} transparent opacity={0} depthWrite={false} />
        </sprite>
      ))}
    </group>
  );
}

function KrbHazardRings({ krbZones, showKrb }) {
  if (!showKrb || !krbZones) return null;

  const maxKm = Math.max(krbZones.krb1Km || 6, 4);
  const scaleKm = (km) => 3.05 + (km / maxKm) * 1.55;

  const rings = [
    { label: `KRB III (${krbZones.krb3Km} km)`, radius: scaleKm(krbZones.krb3Km), color: '#DC2626', border: '#7F1D1D', angle: -0.25 },
    { label: `KRB II (${krbZones.krb2Km} km)`, radius: scaleKm(krbZones.krb2Km), color: '#D97706', border: '#78350F', angle: 0.42 },
    { label: `KRB I (${krbZones.krb1Km} km)`, radius: scaleKm(krbZones.krb1Km), color: '#CA8A04', border: '#713F12', angle: 1.05 },
  ];

  return (
    <group position={[0, 0.025, 0]}>
      {rings.map((ring) => (
        <group key={ring.label}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[ring.radius - 0.028, ring.radius, 80]} />
            <meshBasicMaterial color={ring.color} transparent opacity={0.68} side={THREE.DoubleSide} />
          </mesh>
          <LabelSprite
            text={ring.label}
            position={[Math.cos(ring.angle) * ring.radius, 0.2, Math.sin(ring.angle) * ring.radius]}
            borderColor={ring.border}
            textColor="#CBD5E1"
            bgColor="#0F172A"
            scaleFactor={0.84}
          />
        </group>
      ))}
    </group>
  );
}

function ShelterBeacons({ shelters, selectedShelterId, onSelectShelter, showShelters, crossSection }) {
  const spacedShelters = useMemo(() => {
    if (!shelters || shelters.length === 0) return [];
    const placedAngles = [];
    // Reserve front-right KRB label angles (~75..160 deg compass) & summit back-sector when cutaway is active
    const reserved = [104, 114, 150];
    return shelters.map((shelter, idx) => {
      let deg = shelter.safeVectorDeg ?? idx * 115 + 40;
      for (let attempt = 0; attempt < 9; attempt += 1) {
        const conflictPlaced = placedAngles.some((a) => {
          const diff = Math.abs((((deg - a) % 360) + 540) % 360 - 180);
          return diff < 46;
        });
        const conflictKrb = reserved.some((a) => {
          const diff = Math.abs((((deg - a) % 360) + 540) % 360 - 180);
          return diff < 26;
        });
        // Keep shelters out of the back-left corner behind the summit when cutaway is open
        const behindSummit = crossSection && (deg > 285 || deg < 25);
        if (!conflictPlaced && !conflictKrb && !behindSummit) break;
        deg = (deg + 42) % 360;
      }
      placedAngles.push(deg);
      return { shelter, deg };
    });
  }, [shelters, crossSection]);

  if (!showShelters || spacedShelters.length === 0) return null;

  return (
    <group>
      {spacedShelters.map(({ shelter, deg }, idx) => {
        const rad = (deg * Math.PI) / 180;
        const dist = 4.95 + (idx % 2) * 0.25;
        const x = Math.sin(rad) * dist;
        const z = -Math.cos(rad) * dist;
        const isSelected = selectedShelterId === shelter.id;

        const pathPoints = [
          [Math.sin(rad) * 3.25, 0.04, -Math.cos(rad) * 3.25],
          [x, 0.04, z],
        ];

        const shortName = shelter.name.split(' ').slice(0, 2).join(' ');

        return (
          <group key={shelter.id}>
            <Line
              points={pathPoints}
              color={isSelected ? '#34D399' : '#10B981'}
              lineWidth={isSelected ? 2.4 : 1.4}
              dashed
              dashScale={6}
              dashSize={0.38}
              gapSize={0.25}
            />
            <mesh
              position={[x, 0.22, z]}
              onClick={(e) => {
                e.stopPropagation();
                onSelectShelter?.(shelter.id);
              }}
            >
              <cylinderGeometry args={[0.1, 0.14, 0.38, 12]} />
              <meshStandardMaterial
                color={isSelected ? '#34D399' : '#10B981'}
                emissive="#10B981"
                emissiveIntensity={isSelected ? 1.15 : 0.45}
              />
            </mesh>
            <LabelSprite
              text={`Posko: ${shortName}`}
              position={[x, 0.62, z]}
              borderColor={isSelected ? '#10B981' : '#334155'}
              textColor={isSelected ? '#F8FAFC' : '#CBD5E1'}
              bgColor={isSelected ? '#065F46' : '#0F172A'}
              scaleFactor={0.84}
              onClick={() => onSelectShelter?.(shelter.id)}
            />
          </group>
        );
      })}
    </group>
  );
}

function WindVectorIndicator({ windAsh }) {
  if (!windAsh) return null;
  const rad = ((windAsh.ashSpreadDeg ?? 90) * Math.PI) / 180;
  const start = [0, 2.85, 0];
  const end = [Math.sin(rad) * 1.4, 2.85, -Math.cos(rad) * 1.4];

  // Keep label clear of the top-left identity card if ash blows NW
  const labelX = Math.max(0.15, end[0] * 0.55);
  const labelZ = end[2] * 0.55;

  return (
    <group>
      <Line points={[start, end]} color="#94A3B8" lineWidth={1.5} />
      <LabelSprite
        text={`Abu -> ${windAsh.ashSpreadDirectionCompass} (${windAsh.windSpeedKmh} km/j)`}
        position={[labelX, 3.2, labelZ]}
        borderColor="#475569"
        textColor="#CBD5E1"
        bgColor="#0F172A"
        scaleFactor={0.84}
      />
    </group>
  );
}

function GroundApron() {
  return (
    <group position={[0, -0.005, 0]}>
      <gridHelper args={[18, 26, '#1E293B', '#162032']} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.004, 0]}>
        <ringGeometry args={[2.9, 4.15, 72]} />
        <meshBasicMaterial color="#162032" transparent opacity={0.45} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

export default function VolcanoScene({
  volcano,
  telemetry,
  evacuation,
  crossSection,
  onToggleCrossSection,
  showKrb,
  onToggleKrb,
  showShelters,
  onToggleShelters,
  selectedShelterId,
  onSelectShelter,
}) {
  const controlsRef = useRef();
  const level = volcano?.level || 2;

  const resetCamera = () => {
    if (controlsRef.current) {
      controlsRef.current.reset();
    }
  };

  return (
    <div
      className="relative h-full w-full bg-[#0F172A] overflow-hidden select-none"
      data-testid="volcano-scene-container"
    >
      <CanvasErrorBoundary>
        <Canvas
          camera={{ position: [6.4, 4.85, 7.0], fov: 44, near: 0.1, far: 100 }}
          dpr={[1, 1.5]}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
        >
          <color attach="background" args={['#0F172A']} />
          <fog attach="fog" args={['#0F172A', 12.5, 25]} />

          <ambientLight intensity={0.45} />
          <directionalLight position={[6, 9, 5]} intensity={1.25} color="#F8FAFC" />
          <pointLight
            position={[0, 2.45, 0]}
            intensity={level >= 4 ? 3.2 : level === 3 ? 1.6 : 0.6}
            distance={8.5}
            color={level >= 4 ? '#EF4444' : '#F59E0B'}
          />

          <GroundApron />

          <StratovolcanoMesh level={level} crossSection={crossSection} />

          <VolcanicAshPlume level={level} windAsh={telemetry?.windAsh} />

          <WindVectorIndicator windAsh={telemetry?.windAsh} />

          <KrbHazardRings krbZones={volcano?.krbZones} showKrb={showKrb} />

          <ShelterBeacons
            shelters={evacuation?.shelters}
            selectedShelterId={selectedShelterId}
            onSelectShelter={onSelectShelter}
            showShelters={showShelters}
            crossSection={crossSection}
          />

          <OrbitControls
            ref={controlsRef}
            enablePan={false}
            minDistance={4.0}
            maxDistance={13.0}
            maxPolarAngle={Math.PI * 0.46}
            minPolarAngle={0.22}
            enableDamping
            dampingFactor={0.07}
          />
        </Canvas>
      </CanvasErrorBoundary>

      {/* Top-Left Volcano Identity Overlay */}
      {volcano && (
        <div className="pointer-events-none absolute top-3 left-3 sm:top-4 sm:left-4 z-10 max-w-[230px] sm:max-w-sm space-y-2">
          <div className="rounded-lg border border-slate-700/70 bg-[#0F172A]/88 backdrop-blur-md px-3 py-2 sm:px-3.5 sm:py-2.5">
            <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-telemetry text-slate-400">
              <span className="truncate">{volcano.province}</span>
              <span>•</span>
              <span className="shrink-0">{volcano.elevationM} mdpl</span>
            </div>
            <h1 className="mt-0.5 text-sm sm:text-xl font-bold tracking-tight text-white">
              Gunung {volcano.name}
            </h1>
            <p className="hidden sm:line-clamp-2 mt-1 text-xs text-slate-300 leading-relaxed">
              {volcano.visualSummary}
            </p>
          </div>

          {crossSection && (
            <div
              data-testid="cutaway-legend"
              className="rounded-lg border border-[#EF4444]/50 bg-[#0F172A]/90 backdrop-blur-md px-3 py-2 text-[11px] text-slate-200 space-y-1"
            >
              <p className="font-semibold text-[#F87171]">Penampang Stratovolcano Aktif</p>
              <p className="text-slate-300">
                Dapur Magma (850–1.100°C) → Saluran Magma → Intrusi Lapisan Batuan
              </p>
            </div>
          )}
        </div>
      )}

      {/* Bottom-Left Interactive 3D Controls HUD — Calm Industrial */}
      <div className="absolute bottom-4 left-4 z-20 flex flex-wrap items-center gap-2">
        <button
          type="button"
          data-testid="toggle-cross-section"
          onClick={onToggleCrossSection}
          aria-pressed={crossSection}
          className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer backdrop-blur-md ${
            crossSection
              ? 'border-slate-400 bg-slate-800/95 text-white'
              : 'border-slate-700/80 bg-[#0F172A]/88 text-slate-300 hover:border-slate-500 hover:text-white'
          }`}
        >
          <Layers className="w-3.5 h-3.5 text-slate-400" />
          <span>{crossSection ? 'Tutup Potongan Magma' : 'Potong Lapisan Magma'}</span>
          {crossSection && <span className="h-1.5 w-1.5 rounded-full bg-[#EF4444]" />}
        </button>

        <button
          type="button"
          data-testid="toggle-krb-rings"
          onClick={onToggleKrb}
          aria-pressed={showKrb}
          className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer backdrop-blur-md ${
            showKrb
              ? 'border-slate-500 bg-slate-800/90 text-slate-100'
              : 'border-slate-700/80 bg-[#0F172A]/88 text-slate-400 hover:border-slate-500 hover:text-slate-200'
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5 text-slate-400" />
          <span>Radius KRB</span>
          {showKrb && <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />}
        </button>

        <button
          type="button"
          data-testid="toggle-shelters-3d"
          onClick={onToggleShelters}
          aria-pressed={showShelters}
          className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer backdrop-blur-md ${
            showShelters
              ? 'border-slate-500 bg-slate-800/90 text-slate-100'
              : 'border-slate-700/80 bg-[#0F172A]/88 text-slate-400 hover:border-slate-500 hover:text-slate-200'
          }`}
        >
          <Compass className="w-3.5 h-3.5 text-slate-400" />
          <span>Rute & Posko</span>
          {showShelters && <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />}
        </button>

        <button
          type="button"
          onClick={resetCamera}
          data-testid="reset-camera-btn"
          title="Reset sudut kamera 3D"
          className="inline-flex items-center justify-center rounded-lg border border-slate-700/80 bg-[#0F172A]/88 p-2 text-slate-300 hover:text-white hover:border-slate-500 transition-colors cursor-pointer backdrop-blur-md"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
