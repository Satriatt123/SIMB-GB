import dataGunung from '../data/gunung.json';
import riwayatData from '../data/Riwayat.json';

const ENV_API = import.meta.env.VITE_API_URL;
const API_BASE = ENV_API ? ENV_API.replace(/\/$/, '') : '';

const COMPASS_DIRS = ['Utara', 'Timur Laut', 'Timur', 'Tenggara', 'Selatan', 'Barat Daya', 'Barat', 'Barat Laut'];

function hashId(str = '') {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function degToCompass(deg) {
  const norm = ((deg % 360) + 360) % 360;
  return COMPASS_DIRS[Math.round(norm / 45) % 8];
}

function parseLevel(statusStr = '') {
  const s = statusStr.toLowerCase();
  if (s.includes('awas') || s.includes('level iv')) return 4;
  if (s.includes('siaga') || s.includes('level iii')) return 3;
  if (s.includes('waspada') || s.includes('level ii')) return 2;
  return 1;
}

const LEVEL_META = {
  1: { levelCode: 'Level I', levelLabel: 'Normal', statusText: 'Normal (Level I)', color: '#10B981' },
  2: { levelCode: 'Level II', levelLabel: 'Waspada', statusText: 'Waspada (Level II)', color: '#EAB308' },
  3: { levelCode: 'Level III', levelLabel: 'Siaga', statusText: 'Siaga (Level III)', color: '#F59E0B' },
  4: { levelCode: 'Level IV', levelLabel: 'Awas', statusText: 'Awas (Level IV)', color: '#EF4444' },
};

const PROVINCE_BY_ID = {
  'lewotobi': 'Nusa Tenggara Timur',
  'merapi': 'DI Yogyakarta & Jawa Tengah',
  'semeru': 'Jawa Timur',
  'anak-krakatau': 'Lampung (Selat Sunda)',
  'sinabung': 'Sumatera Utara',
  'bromo': 'Jawa Timur',
  'dukono': 'Maluku Utara',
  'gamalama': 'Maluku Utara',
  'awu': 'Sulawesi Utara',
};

const ELEVATIONS_M = {
  'lewotobi': 1584,
  'merapi': 2968,
  'semeru': 3676,
  'anak-krakatau': 157,
  'sinabung': 2460,
  'bromo': 2329,
  'dukono': 1335,
  'gamalama': 1715,
  'awu': 1320,
};

const CURATED_WIND_BY_ID = {
  'lewotobi': { windDirectionDeg: 245, windSpeedKmh: 28, bmkgSector: 'Flores Timur - Laut Flores' },
  'merapi': { windDirectionDeg: 285, windSpeedKmh: 19, bmkgSector: 'Sleman - Boyolali - Klaten' },
  'semeru': { windDirectionDeg: 115, windSpeedKmh: 24, bmkgSector: 'Lumajang - Malang Selatan' },
  'anak-krakatau': { windDirectionDeg: 70, windSpeedKmh: 31, bmkgSector: 'Selat Sunda - Banten' },
  'sinabung': { windDirectionDeg: 145, windSpeedKmh: 16, bmkgSector: 'Karo - Sumatera Utara' },
  'bromo': { windDirectionDeg: 260, windSpeedKmh: 14, bmkgSector: 'Probolinggo - Pasuruan' },
};

const CURATED_SHELTERS_BY_ID = {
  'lewotobi': [
    {
      id: 'posko-lewo-kong',
      name: 'Posko Terpadu Konga',
      type: 'Posko Utama BPBD',
      distanceKm: 8.6,
      offsetLat: -0.055,
      offsetLon: 0.068,
      capacity: 1200,
      occupied: 940,
      medicalSupplyLevel: 'Siap (92%)',
      waterSupplyPercent: 88,
      status: 'Aktif - Prioritas',
      safeVectorDeg: 130,
    },
    {
      id: 'posko-lewo-bokang',
      name: 'SMPN 1 Wulanggitang',
      type: 'Sekolah Evakuasi',
      distanceKm: 10.2,
      offsetLat: -0.072,
      offsetLon: -0.058,
      capacity: 750,
      occupied: 510,
      medicalSupplyLevel: 'Cukup (78%)',
      waterSupplyPercent: 84,
      status: 'Tersedia',
      safeVectorDeg: 220,
    },
  ],
  'merapi': [
    {
      id: 'posko-merapi-glagah',
      name: 'Barak Glagaharjo Cangkringan',
      type: 'Barak Permanen BPBD',
      distanceKm: 9.4,
      offsetLat: -0.076,
      offsetLon: 0.036,
      capacity: 850,
      occupied: 320,
      medicalSupplyLevel: 'Siap (90%)',
      waterSupplyPercent: 94,
      status: 'Tersedia',
      safeVectorDeg: 155,
    },
    {
      id: 'posko-merapi-tlogolele',
      name: 'TPPS Tlogolele Boyolali',
      type: 'Titik Kumpul Barat Laut',
      distanceKm: 8.8,
      offsetLat: 0.035,
      offsetLon: -0.074,
      capacity: 500,
      occupied: 140,
      medicalSupplyLevel: 'Cukup (81%)',
      waterSupplyPercent: 86,
      status: 'Tersedia',
      safeVectorDeg: 255,
    },
  ],
  'semeru': [
    {
      id: 'posko-semeru-penanggal',
      name: 'Lapangan Penanggal Candipuro',
      type: 'Posko Terpadu Lumajang',
      distanceKm: 15.2,
      offsetLat: -0.088,
      offsetLon: 0.105,
      capacity: 1500,
      occupied: 620,
      medicalSupplyLevel: 'Siap (89%)',
      waterSupplyPercent: 90,
      status: 'Tersedia',
      safeVectorDeg: 132,
    },
    {
      id: 'posko-semeru-pasirian',
      name: 'RSUD Pasirian & Posko Logistik',
      type: 'Posko Medis Rujukan',
      distanceKm: 19.6,
      offsetLat: -0.112,
      offsetLon: 0.135,
      capacity: 1000,
      occupied: 290,
      medicalSupplyLevel: 'Penuh (95%)',
      waterSupplyPercent: 96,
      status: 'Tersedia',
      safeVectorDeg: 215,
    },
  ],
};

function normalizeLocalVolcanoes() {
  const eruptions = riwayatData?.letusan2026 || {};
  return dataGunung
    .map((item, idx) => {
      const isLewotobi = item.id === 'lewotobi';
      const level = isLewotobi ? 4 : parseLevel(item.status);
      const meta = LEVEL_META[level];
      const radiusMeters = isLewotobi ? 7000 : (item.radiusBahaya || 2000);
      const baseKm = Number((radiusMeters / 1000).toFixed(1));
      return {
        id: item.id,
        name: item.nama,
        nama: item.nama,
        region: item.pulau || 'Indonesia',
        pulau: item.pulau || 'Indonesia',
        province: PROVINCE_BY_ID[item.id] || item.pulau || 'Indonesia',
        elevationM: ELEVATIONS_M[item.id] || 1800 + ((idx * 137) % 1600),
        coordinates: item.koordinat,
        koordinat: item.koordinat,
        level,
        levelCode: meta.levelCode,
        levelLabel: meta.levelLabel,
        statusText: meta.statusText,
        status: meta.statusText,
        color: meta.color,
        warna: meta.color,
        hazardRadiusMeters: radiusMeters,
        radiusBahaya: radiusMeters,
        hazardRadiusKm: baseKm,
        krbZones: {
          krb3Km: Number(Math.max(1.0, baseKm * (level >= 4 ? 0.55 : 0.45)).toFixed(1)),
          krb2Km: Number(Math.max(2.0, baseKm * 0.85).toFixed(1)),
          krb1Km: Number(Math.max(3.5, baseKm * 1.35).toFixed(1)),
        },
        visualSummary: isLewotobi
          ? 'Erupsi eksplosif dan aliran lava pijar teramati ke sektor timur laut-tenggara. Kolom abu mencapai 2.500 m di atas puncak.'
          : item.visual,
        visual: item.visual,
        recommendation:
          level === 4
            ? 'EVAKUASI SEGERA dari radius bahaya. Jauhi lembah/aliran sungai berhulu puncak dan kenakan masker N95.'
            : level === 3
              ? 'Kosongkan zona bahaya KRB III, siapkan tas siaga bencana, dan pantau arahan BPBD setempat.'
              : level === 2
                ? 'Dilarang mendekati kawah aktif sesuai radius KRB III. Pantau pembaruan PVMBG.'
                : 'Tidak ada gejala menuju letusan. Patuhi batas aman kawah.',
        eruptions2026: eruptions[item.id] || 0,
        reportedAt: item.waktuUpdate || 'Terbaru',
        waktuUpdate: item.waktuUpdate || 'Terbaru',
        updatedAt: new Date().toISOString(),
      };
    })
    .sort((a, b) => b.level - a.level || a.name.localeCompare(b.name, 'id'));
}

function buildFallbackTelemetry(volcano) {
  const id = volcano?.id || 'merapi';
  const seed = hashId(id);
  const level = volcano?.level || 2;
  const baseVa = level === 4 ? 64 : level === 3 ? 28 : level === 2 ? 9 : 2;
  const baseVb = level === 4 ? 92 : level === 3 ? 41 : level === 2 ? 14 : 3;
  const baseTemp = level === 4 ? 780 : level === 3 ? 520 : level === 2 ? 260 : 95;
  const baseTilt = level === 4 ? 14.8 : level === 3 ? 6.9 : level === 2 ? 2.4 : 0.4;
  const basePlume = level === 4 ? 2600 : level === 3 ? 950 : level === 2 ? 250 : 50;

  const vaCount = Math.max(0, baseVa + ((seed % 11) - 3));
  const vbCount = Math.max(0, baseVb + ((seed % 15) - 4));
  const temp = Math.round(baseTemp + ((seed % 75) - 20));
  const plumeHeightM = Math.max(20, Math.round(basePlume + ((seed % 320) - 80)));

  const curatedWind = CURATED_WIND_BY_ID[id];
  const windDirectionDeg = curatedWind ? curatedWind.windDirectionDeg : seed % 360;
  const windSpeedKmh = curatedWind ? curatedWind.windSpeedKmh : 10 + (seed % 22);
  const ashSpreadDeg = (windDirectionDeg + 180) % 360;

  return {
    volcanoId: id,
    volcanoName: volcano?.name || id,
    level,
    levelCode: volcano?.levelCode || 'Level II',
    levelLabel: volcano?.levelLabel || 'Waspada',
    seismic: {
      vaCount,
      vbCount,
      tremorAmplitudeMm: Number((level === 4 ? 18.4 : level === 3 ? 6.2 : level === 2 ? 1.8 : 0.3).toFixed(1)),
      eruptionCount24h: level >= 4 ? 14 : level === 3 ? 4 : level === 2 ? 1 : 0,
      statusTrend: level >= 4 ? 'Eskalasi Kritis' : level === 3 ? 'Meningkat' : level === 2 ? 'Fluktuatif' : 'Landai',
    },
    deformation: {
      tiltmeterRadialMicrorad: Number((baseTilt + (seed % 9) * 0.15).toFixed(2)),
      tiltmeterTangentialMicrorad: Number((baseTilt * 0.42 + (seed % 5) * 0.1).toFixed(2)),
      inflationRate: level >= 4 ? '+2.8 µrad/hari (Inflasi Tinggi)' : level === 3 ? '+1.1 µrad/hari (Inflasi Sedang)' : '+0.1 µrad/hari (Stabil)',
    },
    crater: {
      temperatureC: temp,
      plumeHeightM,
      plumeColor: level >= 4 ? 'Kelabu pekat + pijar' : level === 3 ? 'Putih-kelabu tebal' : level === 2 ? 'Putih sedang' : 'Putih tipis',
      gasFluxSo2TonDay: level >= 4 ? 3200 + (seed % 700) : level === 3 ? 1450 + (seed % 400) : 380 + (seed % 140),
    },
    windAsh: {
      windDirectionDeg,
      windDirectionCompass: degToCompass(windDirectionDeg),
      windSpeedKmh,
      ashSpreadDeg,
      ashSpreadDirectionCompass: degToCompass(ashSpreadDeg),
      ashAdvisoryLevel:
        level >= 4 ? 'VONA RED - Sebaran Abu Signifikan'
          : level === 3 ? 'VONA ORANGE - Potensi Hujan Abu Sektor Bawah Angin'
            : level === 2 ? 'VONA YELLOW - Emisi Gas & Abu Tipis Lokal'
              : 'VONA GREEN - Tidak Ada Sebaran Abu Signifikan',
      bmkgSector: curatedWind ? curatedWind.bmkgSector : `Sektor ${volcano?.province || 'Indonesia'}`,
    },
    history24h: Array.from({ length: 12 }).map((_, i) => ({
      time: `${String((i * 2) % 24).padStart(2, '0')}:00`,
      va: Math.max(1, Math.round(vaCount * (0.75 + Math.sin(i + (seed % 4)) * 0.15))),
      vb: Math.max(1, Math.round(vbCount * (0.75 + Math.cos(i + (seed % 3)) * 0.15))),
      craterTempC: Math.round(temp + Math.sin(i * 0.8) * 18),
      tiltMicrorad: Number((baseTilt * (0.9 + i * 0.01)).toFixed(2)),
    })),
    observedAt: new Date().toISOString(),
  };
}

function buildFallbackEvacuation(volcano) {
  const id = volcano?.id || 'merapi';
  const [lat, lon] = volcano?.coordinates || [-7.54, 110.446];
  const minSafeKm = Number((volcano?.krbZones?.krb1Km || 6).toFixed(1));
  const curated = CURATED_SHELTERS_BY_ID[id];

  const shelters = (curated || [
    {
      id: `${id}-posko-utama`,
      name: `Posko Utama BPBD ${volcano?.name || ''}`.trim(),
      type: 'Posko Komando & Logistik',
      distanceKm: Number((minSafeKm + 1.8).toFixed(1)),
      offsetLat: -0.065,
      offsetLon: 0.055,
      capacity: 900,
      occupied: volcano?.level >= 3 ? 410 : 80,
      medicalSupplyLevel: 'Siap (88%)',
      waterSupplyPercent: 92,
      status: volcano?.level >= 4 ? 'Aktif - Prioritas' : 'Siap Siaga',
      safeVectorDeg: 140,
    },
    {
      id: `${id}-posko-barat`,
      name: `GOR Kecamatan ${volcano?.name || ''}`.trim(),
      type: 'Titik Evakuasi Sektor Barat',
      distanceKm: Number((minSafeKm + 3.2).toFixed(1)),
      offsetLat: 0.045,
      offsetLon: -0.075,
      capacity: 650,
      occupied: volcano?.level >= 3 ? 210 : 25,
      medicalSupplyLevel: 'Penuh (95%)',
      waterSupplyPercent: 95,
      status: 'Tersedia',
      safeVectorDeg: 235,
    },
  ]).map((s) => ({
    ...s,
    coordinates: [Number((lat + s.offsetLat).toFixed(4)), Number((lon + s.offsetLon).toFixed(4))],
    availableBeds: Math.max(0, s.capacity - s.occupied),
  }));

  return {
    volcanoId: id,
    volcanoName: volcano?.name || id,
    hazardRadiusKm: volcano?.hazardRadiusKm || 5,
    safeMinimumRadiusKm: minSafeKm,
    shelters,
    routes: shelters.map((s, idx) => ({
      id: `route-${id}-${idx + 1}`,
      name: `Jalur Evakuasi ${degToCompass(s.safeVectorDeg)} #${idx + 1}`,
      fromArea: `Batas KRB II (${volcano?.krbZones?.krb2Km || 4} km)`,
      toShelterId: s.id,
      toShelterName: s.name,
      distanceKm: s.distanceKm,
      estimatedMinutes: Math.round(s.distanceKm * 2.5),
      condition: 'Lancar - Jalur Prioritas',
      azimuthDeg: s.safeVectorDeg,
    })),
    emergencyContacts: [
      { id: 'pusdalops-bpbd', label: 'Pusdalops BPBD', number: '117', phoneHref: 'tel:117', priority: 'utama' },
      { id: 'basarnas', label: 'BASARNAS / SAR', number: '115', phoneHref: 'tel:115', priority: 'utama' },
      { id: 'pvmbg', label: `Pos Pantau ${volcano?.name || ''}`.trim(), number: '022-7272606', phoneHref: 'tel:0227272606', priority: 'pantau' },
      { id: 'psc-119', label: 'PSC 119 Medis', number: '119', phoneHref: 'tel:119', priority: 'medis' },
    ],
    updatedAt: new Date().toISOString(),
  };
}

async function fetchJson(path, options = {}) {
  const url = `${API_BASE}${path}`;
  const res = await fetch(url, {
    ...options,
    signal: options.signal || AbortSignal.timeout(6000),
    headers: {
      Accept: 'application/json',
      ...(options.headers || {}),
    },
  });
  const json = await res.json();
  if (!res.ok || json.status === 'error') {
    throw new Error(json?.error?.message || `HTTP ${res.status}`);
  }
  return json;
}

export async function fetchVolcanoes(filters = {}) {
  const params = new URLSearchParams();
  if (filters.level) params.set('level', String(filters.level));
  if (filters.region) params.set('region', filters.region);
  if (filters.search) params.set('search', filters.search);
  const qs = params.toString() ? `?${params.toString()}` : '';

  try {
    const payload = await fetchJson(`/api/volcanoes${qs}`);
    const normalized = payload.data.map((v) => ({
      ...v,
      nama: v.name,
      status: v.statusText,
      koordinat: v.coordinates,
      waktuUpdate: v.reportedAt,
      visual: v.visualSummary,
      radiusBahaya: v.hazardRadiusMeters,
      warna: v.color,
      pulau: v.region,
    }));
    return { ...payload, data: normalized, isFallback: false };
  } catch (err) {
    console.warn('[SIMB-GB API] Menggunakan dataset fallback lokal:', err.message);
    const local = normalizeLocalVolcanoes();
    return {
      status: 'ok',
      source: 'Mode Lokal (Offline)',
      cached: false,
      updatedAt: new Date().toISOString(),
      data: local,
      meta: {
        total: local.length,
        summaryByLevel: {
          level4: local.filter((v) => v.level === 4).length,
          level3: local.filter((v) => v.level === 3).length,
          level2: local.filter((v) => v.level === 2).length,
          level1: local.filter((v) => v.level === 1).length,
        },
      },
      isFallback: true,
    };
  }
}

export async function fetchVolcanoTelemetry(volcanoId, fallbackVolcano = null) {
  try {
    const payload = await fetchJson(`/api/volcanoes/${encodeURIComponent(volcanoId)}/telemetry`);
    return { ...payload, isFallback: false };
  } catch (err) {
    console.warn('[SIMB-GB Telemetry] Fallback lokal:', err.message);
    return {
      status: 'ok',
      source: 'Mode Lokal',
      cached: false,
      updatedAt: new Date().toISOString(),
      data: buildFallbackTelemetry(fallbackVolcano),
      isFallback: true,
    };
  }
}

export async function fetchVolcanoEvacuation(volcanoId, fallbackVolcano = null) {
  try {
    const payload = await fetchJson(`/api/volcanoes/${encodeURIComponent(volcanoId)}/evacuation`);
    return { ...payload, isFallback: false };
  } catch (err) {
    console.warn('[SIMB-GB Evacuation] Fallback lokal:', err.message);
    return {
      status: 'ok',
      source: 'Mode Lokal',
      cached: false,
      updatedAt: new Date().toISOString(),
      data: buildFallbackEvacuation(fallbackVolcano),
      isFallback: true,
    };
  }
}

export async function fetchBmkgAdvisories(volcanoId = '') {
  const qs = volcanoId ? `?volcanoId=${encodeURIComponent(volcanoId)}` : '';
  try {
    const payload = await fetchJson(`/api/advisories/bmkg${qs}`);
    return { ...payload, isFallback: false };
  } catch {
    return {
      status: 'ok',
      source: 'Mode Lokal',
      cached: false,
      updatedAt: new Date().toISOString(),
      data: {
        nationalSummary: 'Menampilkan arah angin regional dari snapshot lokal.',
        advisories: [],
      },
      isFallback: true,
    };
  }
}

export async function updateVolcanoStatusLevel(volcanoId, level) {
  return fetchJson(`/api/volcanoes/${encodeURIComponent(volcanoId)}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ level }),
  });
}

export async function fetchMagmaRealtimeData() {
  const res = await fetchVolcanoes();
  return res.data;
}
