import dataGunung from '../data/gunung.json';
import riwayatData from '../data/Riwayat.json';

const ENV_API = import.meta.env.VITE_API_URL;
// In browser dev with Vite proxy or Vercel rewrites, relative `/api` works seamlessly; fallback to VITE_API_URL if set.
const API_BASE = ENV_API ? ENV_API.replace(/\/$/, '') : '';

function parseLevel(statusStr = '') {
  const s = statusStr.toLowerCase();
  if (s.includes('awas') || s.includes('level iv')) return 4;
  if (s.includes('siaga') || s.includes('level iii')) return 3;
  if (s.includes('waspada') || s.includes('level ii')) return 2;
  return 1;
}

const LEVEL_META = {
  1: { levelCode: 'Level I', levelLabel: 'Normal', statusText: 'Normal (Level I)', color: '#10B981' },
  2: { levelCode: 'Level II', levelLabel: 'Waspada', statusText: 'Waspada (Level II)', color: '#F59E0B' },
  3: { levelCode: 'Level III', levelLabel: 'Siaga', statusText: 'Siaga (Level III)', color: '#F59E0B' },
  4: { levelCode: 'Level IV', levelLabel: 'Awas', statusText: 'Awas (Level IV)', color: '#EF4444' },
};

function normalizeLocalVolcanoes() {
  const eruptions = riwayatData?.letusan2026 || {};
  return dataGunung
    .map((item) => {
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
        province: item.pulau || 'Indonesia',
        elevationM: 2400,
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
          krb3Km: Number(Math.max(1.0, baseKm * 0.5).toFixed(1)),
          krb2Km: Number(Math.max(2.0, baseKm * 0.85).toFixed(1)),
          krb1Km: Number(Math.max(3.5, baseKm * 1.35).toFixed(1)),
        },
        visualSummary: isLewotobi
          ? 'Erupsi eksplosif dan aliran lava pijar teramati. Kolom abu mencapai 2.500 m di atas puncak.'
          : item.visual,
        visual: item.visual,
        recommendation:
          level === 4
            ? 'EVAKUASI SEGERA dari radius bahaya. Jauhi lembah/aliran sungai berhulu puncak.'
            : level === 3
              ? 'Kosongkan zona bahaya KRB III dan siapkan tas siaga bencana.'
              : 'Patuhi radius aman PVMBG.',
        eruptions2026: eruptions[item.id] || 0,
        reportedAt: item.waktuUpdate || 'Terbaru',
        waktuUpdate: item.waktuUpdate || 'Terbaru',
        updatedAt: new Date().toISOString(),
      };
    })
    .sort((a, b) => b.level - a.level || a.name.localeCompare(b.name, 'id'));
}

function buildFallbackTelemetry(volcano) {
  const level = volcano?.level || 2;
  const vaCount = level === 4 ? 66 : level === 3 ? 28 : level === 2 ? 9 : 2;
  const vbCount = level === 4 ? 91 : level === 3 ? 41 : level === 2 ? 14 : 3;
  const temp = level === 4 ? 785 : level === 3 ? 520 : level === 2 ? 260 : 95;
  const tilt = level === 4 ? 14.8 : level === 3 ? 6.9 : level === 2 ? 2.4 : 0.4;
  return {
    volcanoId: volcano?.id || 'merapi',
    volcanoName: volcano?.name || 'Merapi',
    level,
    levelCode: volcano?.levelCode || 'Level II',
    levelLabel: volcano?.levelLabel || 'Waspada',
    seismic: {
      vaCount,
      vbCount,
      tremorAmplitudeMm: level === 4 ? 18.4 : level === 3 ? 6.2 : 1.5,
      eruptionCount24h: level >= 4 ? 14 : level === 3 ? 4 : 0,
      statusTrend: level >= 4 ? 'Eskalasi Kritis' : level === 3 ? 'Meningkat' : 'Landai',
    },
    deformation: {
      tiltmeterRadialMicrorad: tilt,
      tiltmeterTangentialMicrorad: Number((tilt * 0.42).toFixed(2)),
      inflationRate: level >= 4 ? '+2.8 µrad/hari (Inflasi Tinggi)' : '+0.8 µrad/hari (Stabil)',
    },
    crater: {
      temperatureC: temp,
      plumeHeightM: level === 4 ? 2600 : level === 3 ? 950 : 200,
      plumeColor: level >= 4 ? 'Kelabu pekat + pijar' : 'Putih-kelabu sedang',
      gasFluxSo2TonDay: level >= 4 ? 3200 : 850,
    },
    windAsh: {
      windDirectionDeg: 265,
      windDirectionCompass: 'Barat',
      windSpeedKmh: 22,
      ashSpreadDeg: 85,
      ashSpreadDirectionCompass: 'Timur',
      ashAdvisoryLevel: level >= 4 ? 'VONA RED - Sebaran Abu Signifikan' : 'VONA ORANGE - Pantauan Lokal',
      bmkgSector: `Sektor ${volcano?.province || 'Indonesia'}`,
    },
    history24h: Array.from({ length: 12 }).map((_, i) => ({
      time: `${String((i * 2) % 24).padStart(2, '0')}:00`,
      va: Math.max(1, Math.round(vaCount * (0.75 + Math.sin(i) * 0.15))),
      vb: Math.max(1, Math.round(vbCount * (0.75 + Math.cos(i) * 0.15))),
      craterTempC: Math.round(temp + Math.sin(i * 0.8) * 18),
      tiltMicrorad: Number((tilt * (0.9 + i * 0.01)).toFixed(2)),
    })),
    observedAt: new Date().toISOString(),
  };
}

function buildFallbackEvacuation(volcano) {
  const [lat, lon] = volcano?.coordinates || [-7.54, 110.446];
  const minSafeKm = Number((volcano?.krbZones?.krb1Km || 6).toFixed(1));
  return {
    volcanoId: volcano?.id || 'merapi',
    volcanoName: volcano?.name || 'Merapi',
    hazardRadiusKm: volcano?.hazardRadiusKm || 5,
    safeMinimumRadiusKm: minSafeKm,
    shelters: [
      {
        id: 'fallback-posko-1',
        name: `Posko Terpadu BPBD ${volcano?.name || ''}`.trim(),
        type: 'Posko Utama BPBD',
        distanceKm: Number((minSafeKm + 1.8).toFixed(1)),
        coordinates: [Number((lat - 0.065).toFixed(4)), Number((lon + 0.055).toFixed(4))],
        capacity: 900,
        occupied: 420,
        availableBeds: 480,
        medicalSupplyLevel: 'Siap (90%)',
        waterSupplyPercent: 92,
        status: 'Aktif - Prioritas',
        safeVectorDeg: 135,
      },
      {
        id: 'fallback-posko-2',
        name: 'Shelter Pendidikan & Klinik SAR',
        type: 'Titik Evakuasi Sektor Barat',
        distanceKm: Number((minSafeKm + 3.2).toFixed(1)),
        coordinates: [Number((lat + 0.045).toFixed(4)), Number((lon - 0.075).toFixed(4))],
        capacity: 650,
        occupied: 210,
        availableBeds: 440,
        medicalSupplyLevel: 'Penuh (95%)',
        waterSupplyPercent: 95,
        status: 'Tersedia',
        safeVectorDeg: 295,
      },
    ],
    routes: [
      {
        id: 'fallback-route-1',
        name: 'Jalur Evakuasi Tenggara #1',
        fromArea: `Batas KRB II (${volcano?.krbZones?.krb2Km || 4} km)`,
        toShelterId: 'fallback-posko-1',
        toShelterName: `Posko Terpadu BPBD ${volcano?.name || ''}`.trim(),
        distanceKm: Number((minSafeKm + 1.8).toFixed(1)),
        estimatedMinutes: 22,
        condition: 'Lancar - Jalur Prioritas',
        azimuthDeg: 135,
      },
    ],
    emergencyContacts: [
      { id: 'pusdalops-bpbd', label: 'Pusdalops BPBD', number: '117', phoneHref: 'tel:117', priority: 'utama' },
      { id: 'basarnas', label: 'BASARNAS / SAR', number: '115', phoneHref: 'tel:115', priority: 'utama' },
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
    // Add Indonesian legacy keys alongside normalized keys so existing pages work seamlessly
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
      source: 'Fallback Lokal (Offline Mode)',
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
      source: 'Telemetri Fallback Lokal',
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
      source: 'Evakuasi Fallback Lokal',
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
      source: 'BMKG Fallback Lokal',
      cached: false,
      updatedAt: new Date().toISOString(),
      data: {
        nationalSummary: 'Mode offline aktif. Menampilkan arah angin rata-rata regional.',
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

// Legacy helper preserved for secondary pages (PetaKRB, GunungDetail)
export async function fetchMagmaRealtimeData() {
  const res = await fetchVolcanoes();
  return res.data;
}
