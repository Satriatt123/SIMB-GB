import React, { Component, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ExternalLink, Info } from 'lucide-react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import PageHeader from '../component/PageHeader.jsx';

const TEAM_MEMBERS = [
  { nama: 'Vanessa Putri Anazwa',       nim: '124250061', peran: 'UI/3D Designer & Report Compiler' },
  { nama: 'Satria Anjasmara Hammam',    nim: '124250063', peran: 'Lead Web Developer & QA' },
  { nama: 'Chairil Fikri Maulidi',      nim: '124250055', peran: 'GIS & Map Developer' },
  { nama: 'Ajeng Marganingtyas',        nim: '124250059', peran: 'Backend, Database & System Analyst' },
  { nama: 'Nabila Tata Arinda',         nim: '124250060', peran: 'Content Integrator & Technical Writer' },
];

const TECH_STACK = [
  { nama: 'React', deskripsi: 'Antarmuka pengguna dan routing SPA' },
  { nama: 'Three.js / R3F', deskripsi: 'Visualisasi 3D prosedural gunung api & simulasi tektonik' },
  { nama: 'Leaflet', deskripsi: 'Peta interaktif Kawasan Rawan Bencana' },
  { nama: 'Tailwind CSS', deskripsi: 'Styling utility-first dan design system' },
  { nama: 'Express.js', deskripsi: 'Backend API dan integrasi data' },
];

const DATA_SOURCES = [
  {
    nama: 'PVMBG',
    deskripsi: 'Pusat Vulkanologi dan Mitigasi Bencana Geologi',
    url: 'https://vsi.esdm.go.id/',
  },
  {
    nama: 'MAGMA Indonesia',
    deskripsi: 'Multiplatform Application for Geohazard Mitigation and Assessment',
    url: 'https://magma.esdm.go.id/',
  },
];

const HOTSPOTS = [
  { id: 'lewotobi', nama: 'Lewotobi Laki-laki', status: 'Awas (Level IV)', level: 4, lat: -8.538, lon: 122.778 },
  { id: 'merapi', nama: 'Merapi', status: 'Siaga (Level III)', level: 3, lat: -7.54, lon: 110.446 },
  { id: 'semeru', nama: 'Semeru', status: 'Siaga (Level III)', level: 3, lat: -8.108, lon: 112.92 },
  { id: 'anak-krakatau', nama: 'Anak Krakatau', status: 'Siaga (Level III)', level: 3, lat: -6.102, lon: 105.423 },
  { id: 'sinabung', nama: 'Sinabung', status: 'Siaga (Level III)', level: 3, lat: 3.17, lon: 98.392 },
];

class GlobeErrorBoundary extends Component {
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
        <div className="h-full w-full flex items-center justify-center p-6 text-center text-xs text-slate-400">
          Visualisasi Globe 3D tidak tersedia pada perangkat ini.
        </div>
      );
    }
    return this.props.children;
  }
}

/**
 * Matches Three.js SphereGeometry equirectangular UV projection.
 */
function latLonToVector3(lat, lon, radius) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -(radius * Math.sin(phi) * Math.cos(theta)),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

/**
 * High-contrast procedural Earth & Indonesian Archipelago texture (Canvas 2D, 1024x512).
 * Landmass polygons use exact (lon, lat) coordinates matching latLonToVector3().
 */
function generateProceduralEarthTexture() {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const toXY = (lon, lat) => [((lon + 180) / 360) * w, ((90 - lat) / 180) * h];

  // Deep ocean gradient
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, h);
  oceanGrad.addColorStop(0, '#0B1628');
  oceanGrad.addColorStop(0.5, '#0F1E34');
  oceanGrad.addColorStop(1, '#0B1628');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, w, h);

  // Graticule grid every 15 degrees
  ctx.lineWidth = 1;
  for (let lon = -180; lon <= 180; lon += 15) {
    const [x] = toXY(lon, 0);
    ctx.strokeStyle = lon % 45 === 0 ? 'rgba(56, 189, 248, 0.14)' : 'rgba(148, 163, 184, 0.08)';
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let lat = -75; lat <= 75; lat += 15) {
    const [, y] = toXY(0, lat);
    ctx.strokeStyle = lat === 0 ? 'rgba(245, 158, 11, 0.22)' : 'rgba(148, 163, 184, 0.08)';
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  const drawLand = (coords, fill, stroke, lineWidth = 1.2) => {
    ctx.beginPath();
    coords.forEach(([lon, lat], i) => {
      const [x, y] = toXY(lon, lat);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    }
  };

  // Regional landmasses (Asia, Indochina, Australia, Americas, Africa)
  const regionFill = '#1D2E46';
  const regionStroke = '#365173';

  // Eurasia / East & Southeast Asia
  drawLand(
    [
      [10, 58], [55, 68], [135, 66], [170, 64], [142, 46], [128, 36], [120, 24],
      [108, 18], [104, 2], [98, 12], [92, 21], [80, 10], [72, 21], [62, 25],
      [42, 16], [32, 31], [15, 38],
    ],
    regionFill,
    regionStroke
  );

  // Africa
  drawLand(
    [[ -16, 15 ], [ 10, 36 ], [ 33, 30 ], [ 50, 11 ], [ 40, -12 ], [ 28, -33 ], [ 16, -34 ], [ 10, 4 ], [ -14, 7 ]],
    '#18273B',
    '#2E4563'
  );

  // Australia
  drawLand(
    [[114, -22], [130, -12], [142, -11], [153, -27], [148, -38], [134, -34], [116, -34]],
    regionFill,
    regionStroke
  );

  // Japan & Philippines (Ring of Fire northern arc)
  drawLand([[130, 32], [139, 36], [144, 44], [140, 45], [134, 37]], '#243A57', '#4B6E99');
  drawLand([[120, 18], [123, 14], [126, 7], [122, 6], [119, 13]], '#243A57', '#4B6E99');

  // Americas (far Pacific rim)
  drawLand([[-165, 64], [-130, 56], [-115, 32], [-95, 16], [-80, 9], [-72, 11], [-55, 5], [-36, -8], [-55, -35], [-70, -52], [-76, -42], [-72, -16], [-82, -2], [-105, 22], [-125, 48], [-150, 60]], '#18273B', '#2E4563');

  // Indonesian Archipelago (High-contrast focus)
  const idFill = '#2E4C6F';
  const idStroke = '#6090C4';
  // Sumatra
  drawLand([[95.5, 5.5], [99.5, 3.2], [105.8, -5.8], [104.2, -5.9], [97.5, 1.8]], idFill, idStroke, 1.5);
  // Java + Bali + Nusa Tenggara chain
  drawLand([[105.5, -6.1], [114.4, -7.8], [114.2, -8.7], [106.2, -7.2]], idFill, idStroke, 1.5);
  drawLand([[114.6, -8.2], [124.2, -8.4], [124.0, -9.2], [115.2, -8.8]], idFill, idStroke, 1.4);
  // Kalimantan
  drawLand([[109.0, 1.5], [117.5, 4.2], [118.2, 0.8], [115.5, -3.6], [110.2, -3.1]], idFill, idStroke, 1.5);
  // Sulawesi
  drawLand([[119.2, 1.2], [125.0, 1.5], [122.4, -0.5], [122.8, -4.6], [119.4, -5.4], [119.0, -1.5]], idFill, idStroke, 1.5);
  // Halmahera / Maluku
  drawLand([[127.4, 2.0], [128.6, 1.2], [128.1, -0.8], [127.2, 0.5]], idFill, idStroke, 1.4);
  // Papua
  drawLand([[131.0, -1.5], [141.0, -2.5], [141.0, -8.5], [134.5, -5.2], [132.0, -3.2]], idFill, idStroke, 1.5);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

const ATMOSPHERE_VERT = /* glsl */ `
  varying vec3 vNormalDir;
  varying vec3 vViewDir;

  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormalDir = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const ATMOSPHERE_FRAG = /* glsl */ `
  varying vec3 vNormalDir;
  varying vec3 vViewDir;

  void main() {
    float intensity = pow(clamp(0.68 - dot(vNormalDir, vViewDir), 0.0, 1.0), 3.0);
    gl_FragColor = vec4(0.22, 0.65, 0.95, 1.0) * intensity * 0.42;
  }
`;

function HologramEarth({ activeSpot, onSelectSpot }) {
  const globeGroup = useRef();
  const ringRef = useRef();

  const earthTexture = useMemo(() => generateProceduralEarthTexture(), []);

  const { sundaTrenchGeo, pacificArcGeo } = useMemo(() => {
    // Sunda-Banda Subduction Trench (South of Sumatra, Java, Nusa Tenggara)
    const sundaPoints = [];
    for (let lon = 92; lon <= 134; lon += 2) {
      const lat =
        lon < 105
          ? 4.0 - ((lon - 92) / 13) * 11.5
          : -7.5 - Math.sin(((lon - 105) / 29) * Math.PI) * 3.0;
      sundaPoints.push(latLonToVector3(lat, lon, 1.825));
    }
    const sundaCurve = new THREE.CatmullRomCurve3(sundaPoints);

    // Eastern Ring of Fire Arc (Maluku - Philippines - Japan)
    const pacPoints = [];
    for (let lat = -4; lat <= 44; lat += 4) {
      const lon = 127 + Math.sin(((lat + 4) / 48) * Math.PI) * 14;
      pacPoints.push(latLonToVector3(lat, lon, 1.825));
    }
    const pacCurve = new THREE.CatmullRomCurve3(pacPoints);

    return {
      sundaTrenchGeo: new THREE.TubeGeometry(sundaCurve, 56, 0.015, 8, false),
      pacificArcGeo: new THREE.TubeGeometry(pacCurve, 40, 0.011, 8, false),
    };
  }, []);

  useEffect(() => {
    return () => {
      earthTexture.dispose();
      sundaTrenchGeo.dispose();
      pacificArcGeo.dispose();
    };
  }, [earthTexture, sundaTrenchGeo, pacificArcGeo]);

  useFrame((_state, delta) => {
    if (globeGroup.current) {
      // Gentle slow rotation only when user isn't inspecting a spot
      globeGroup.current.rotation.y += delta * (activeSpot ? 0.012 : 0.045);
    }
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * 0.1;
    }
  });

  const hotspots3D = useMemo(() => {
    return HOTSPOTS.map((spot) => ({
      ...spot,
      pos: latLonToVector3(spot.lat, spot.lon, 1.83),
    }));
  }, []);

  return (
    <group position={[0, 0, 0]}>
      {/* Initial rotation faces Indonesia (~112°E) directly toward the +Z camera */}
      <group ref={globeGroup} rotation={[0.16, 2.74, 0]}>
        <mesh>
          <sphereGeometry args={[1.8, 48, 48]} />
          <meshStandardMaterial map={earthTexture} roughness={0.62} metalness={0.12} />
        </mesh>

        {/* Subtle Fresnel Atmospheric Rim */}
        <mesh>
          <sphereGeometry args={[1.88, 36, 36]} />
          <shaderMaterial
            vertexShader={ATMOSPHERE_VERT}
            fragmentShader={ATMOSPHERE_FRAG}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>

        {/* Sunda-Banda & Pacific Subduction Arcs */}
        <mesh geometry={sundaTrenchGeo}>
          <meshBasicMaterial color="#F59E0B" />
        </mesh>
        <mesh geometry={pacificArcGeo}>
          <meshBasicMaterial color="#D97706" transparent opacity={0.75} />
        </mesh>

        {/* Interactive Volcano Hotspots */}
        {hotspots3D.map((spot) => {
          const isActive = activeSpot?.id === spot.id;
          const dotColor = spot.level === 4 ? '#EF4444' : '#F59E0B';
          return (
            <group key={spot.id} position={spot.pos}>
              {/* Generous invisible hit sphere for easy hover/tap */}
              <mesh
                onPointerOver={(e) => {
                  e.stopPropagation();
                  document.body.style.cursor = 'pointer';
                  onSelectSpot(spot);
                }}
                onPointerOut={() => {
                  document.body.style.cursor = 'auto';
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectSpot(spot);
                }}
              >
                <sphereGeometry args={[0.12, 12, 12]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} />
              </mesh>

              {/* Outer active halo */}
              {isActive && (
                <mesh>
                  <sphereGeometry args={[0.088, 16, 16]} />
                  <meshBasicMaterial color={dotColor} transparent opacity={0.35} />
                </mesh>
              )}

              {/* Visible Volcano Marker */}
              <mesh>
                <sphereGeometry args={[isActive ? 0.056 : 0.044, 16, 16]} />
                <meshBasicMaterial color={isActive ? '#FFFFFF' : dotColor} />
              </mesh>
            </group>
          );
        })}
      </group>

      {/* Orbital Ring of Fire Radar Halo */}
      <mesh ref={ringRef} rotation-x={Math.PI / 3.4}>
        <ringGeometry args={[2.18, 2.2, 72]} />
        <meshBasicMaterial color="#F59E0B" side={THREE.DoubleSide} transparent opacity={0.28} />
      </mesh>
    </group>
  );
}

const staggerContainer = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
};

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.25, 0.1, 0.25, 1] },
  },
};

export default function AboutUs() {
  const [bukaInfo, setBukaInfo] = useState(false);
  const [activeSpot, setActiveSpot] = useState(HOTSPOTS[0]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  return (
    <>
      <PageHeader
        title="Tentang Kami"
        description="Tim mahasiswa di balik SIMB-GB — Sistem Informasi Manajemen Bencana Gunung Berapi."
      />

      <main className="mx-auto max-w-[1920px] px-6 lg:px-12 xl:px-16 py-16 lg:py-24">
        <section className="border-b border-slate-800 pb-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7">
            <motion.h2
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.4 }}
              className="simb-display text-3xl lg:text-4xl leading-none text-[#f1efe8]"
            >
              Tentang SIMB-GB
            </motion.h2>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.4, delay: 0.1 }}
              className="mt-6 max-w-prose space-y-4 text-lg leading-relaxed text-[#a9ada9]"
            >
              <p>
                <strong className="text-[#dcd9d0]">SIMB-GB</strong> (Sistem
                Informasi Manajemen Bencana Gunung Berapi) adalah platform
                informasi kebencanaan vulkanik di Indonesia. Sistem ini dirancang
                untuk menyajikan data gunung berapi secara interaktif melalui
                visualisasi 3D, peta Kawasan Rawan Bencana (KRB), ensiklopedia
                gunung api, serta panduan mitigasi bencana.
              </p>
              <p>
                Proyek ini dikembangkan sebagai tugas semester oleh mahasiswa
                Sistem Informasi, Universitas Pembangunan Nasional. Seluruh data
                bersumber dari lembaga resmi pemerintah Indonesia.
              </p>
            </motion.div>
          </div>

          {/* 3D Ring of Fire Globe Visualizer */}
          <div
            data-testid="about-globe-card"
            className="lg:col-span-5 h-[400px] rounded-lg border border-slate-800 bg-[#0B1220] overflow-hidden relative"
          >
            <div className="absolute top-3 left-3 z-10 flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-100">
                Pemantauan Vulkanik Cincin Api 3D
              </span>
              <button
                type="button"
                onClick={() => setBukaInfo(!bukaInfo)}
                className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                title="Petunjuk Model 3D"
                aria-label="Petunjuk Model 3D"
              >
                <Info size={15} />
              </button>
            </div>

            {/* Active / Hovered Hotspot HUD Card (zero DOM portal issues) */}
            {activeSpot && (
              <div
                data-testid="globe-hotspot-tooltip"
                className="absolute top-10 left-3 z-10 rounded-lg border border-slate-700/80 bg-[#0F172A]/90 backdrop-blur-md px-3 py-2 text-xs shadow-lg max-w-[230px]"
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2 w-2 rounded-full shrink-0 ${
                      activeSpot.level === 4 ? 'bg-[#EF4444]' : 'bg-[#F59E0B]'
                    }`}
                  />
                  <span className="font-semibold text-white truncate">{activeSpot.nama}</span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-300">{activeSpot.status}</p>
                <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] font-telemetry text-slate-400">
                  <span>
                    {activeSpot.lat.toFixed(2)}, {activeSpot.lon.toFixed(2)}
                  </span>
                  <Link
                    to={`/gunung/${activeSpot.id}`}
                    className="text-slate-200 hover:text-white underline underline-offset-2"
                  >
                    Detail
                  </Link>
                </div>
              </div>
            )}

            {/* Quick Volcano Selector Pills + Legend */}
            <div className="absolute bottom-3 left-3 right-3 z-10 flex flex-col gap-2 bg-[#0F172A]/90 backdrop-blur-md px-3 py-2 rounded-lg border border-slate-800">
              <div className="flex flex-wrap items-center gap-1.5">
                {HOTSPOTS.map((spot) => {
                  const selected = activeSpot?.id === spot.id;
                  return (
                    <button
                      key={spot.id}
                      type="button"
                      data-testid={`globe-hotspot-btn-${spot.id}`}
                      onClick={() => setActiveSpot(spot)}
                      className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-[10px] font-medium transition-colors cursor-pointer border ${
                        selected
                          ? 'border-slate-500 bg-slate-800 text-white'
                          : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          spot.level === 4 ? 'bg-[#EF4444]' : 'bg-[#F59E0B]'
                        }`}
                      />
                      <span>{spot.nama}</span>
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap gap-3 text-[11px] text-slate-400 border-t border-slate-800/80 pt-1.5">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#EF4444]" /> Titik Gunung Api (Hover / Klik)
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-[#F59E0B]" /> Jalur Subduksi Lempeng
                </span>
              </div>
            </div>

            {bukaInfo && (
              <div className="absolute inset-0 z-20 bg-[#0F172A]/95 p-6 text-sm text-slate-200 flex flex-col justify-center gap-3">
                <h3 className="font-semibold text-white">Model 3D Ring of Fire</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Visualisasi 3D ini memetakan posisi gunung api aktif Indonesia di sepanjang busur subduksi lempeng tektonik Indo-Australia dan Eurasia.
                </p>
                <p className="text-xs text-slate-400">
                  Putar bola bumi dengan mouse/sentuhan, lalu arahkan kursor atau klik titik gunung api untuk melihat status PVMBG-nya.
                </p>
                <button
                  type="button"
                  onClick={() => setBukaInfo(false)}
                  className="mt-2 self-start rounded border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700 cursor-pointer"
                >
                  Mengerti
                </button>
              </div>
            )}

            <GlobeErrorBoundary>
              <Canvas camera={{ position: [0, 0, 4.9], fov: 44 }} dpr={[1, 1.5]}>
                <ambientLight intensity={0.85} />
                <hemisphereLight args={['#93C5FD', '#0F172A', 0.6]} />
                <directionalLight position={[5, 3, 5]} intensity={1.55} color="#F8FAFC" />
                <directionalLight position={[-4, -2, -3]} intensity={0.55} color="#38BDF8" />
                <HologramEarth activeSpot={activeSpot} onSelectSpot={setActiveSpot} />
                <OrbitControls enableZoom={false} enablePan={false} enableDamping dampingFactor={0.07} rotateSpeed={0.55} />
              </Canvas>
            </GlobeErrorBoundary>
          </div>
        </section>

        <section className="border-b border-slate-800 py-16">
          <motion.h2
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.4 }}
            className="simb-display text-3xl lg:text-4xl leading-none text-[#f1efe8]"
          >
            Tech Stack
          </motion.h2>

          <motion.ul
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-40px' }}
            className="mt-8 m-0 p-0 list-none"
          >
            {TECH_STACK.map((tech) => (
              <motion.li
                key={tech.nama}
                variants={fadeUp}
                className="grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-x-8 gap-y-1 py-4 border-t border-slate-800 last:border-b"
              >
                <span className="simb font-semibold text-[#f1efe8]">
                  {tech.nama}
                </span>
                <span className="text-[#a9ada9]">{tech.deskripsi}</span>
              </motion.li>
            ))}
          </motion.ul>
        </section>

        <section className="border-b border-slate-800 py-16">
          <motion.h2
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.4 }}
            className="simb-display text-3xl lg:text-4xl leading-none text-[#f1efe8]"
          >
            Anggota Tim
          </motion.h2>

          <p className="mt-3 text-[#8a908d]">Kelompok 2</p>

          <motion.ul
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-40px' }}
            className="mt-8 m-0 p-0 list-none"
          >
            {TEAM_MEMBERS.map((member) => (
              <motion.li
                key={member.nim}
                variants={fadeUp}
                className="grid grid-cols-1 sm:grid-cols-[1fr_auto] items-baseline gap-x-8 gap-y-1 py-5 border-t border-slate-800 last:border-b"
              >
                <div className="min-w-0">
                  <h4 className="simb text-base font-semibold text-[#f1efe8] leading-snug">
                    {member.nama}
                  </h4>
                  <p className="mt-0.5 text-sm text-[#8a908d] simb-num">
                    NIM {member.nim}
                  </p>
                </div>
                <span className="text-sm text-[#a9ada9] sm:text-right">{member.peran}</span>
              </motion.li>
            ))}
          </motion.ul>
        </section>

        <section className="pt-16">
          <motion.h2
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.4 }}
            className="simb-display text-3xl lg:text-4xl leading-none text-[#f1efe8]"
          >
            Sumber Data
          </motion.h2>

          <p className="mt-3 max-w-prose text-[#a9ada9]">
            Data gunung berapi dan status kebencanaan bersumber dari lembaga
            resmi pemerintah Indonesia berikut.
          </p>

          <motion.ul
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-40px' }}
            className="mt-8 m-0 p-0 list-none"
          >
            {DATA_SOURCES.map((src) => (
              <motion.li
                key={src.nama}
                variants={fadeUp}
                className="grid grid-cols-1 sm:grid-cols-[180px_1fr_auto] items-center gap-x-8 gap-y-1 py-4 border-t border-slate-800 last:border-b"
              >
                <span className="simb font-semibold text-[#f1efe8]">
                  {src.nama}
                </span>
                <span className="text-[#a9ada9] text-sm sm:text-base">
                  {src.deskripsi}
                </span>
                <a
                  href={src.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm text-[#f1efe8] underline underline-offset-4 decoration-slate-600 hover:decoration-slate-300 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-slate-300"
                >
                  Kunjungi
                  <ExternalLink size={14} aria-hidden="true" />
                </a>
              </motion.li>
            ))}
          </motion.ul>
        </section>
      </main>
    </>
  );
}
