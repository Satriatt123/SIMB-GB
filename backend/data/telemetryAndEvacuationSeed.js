/**
 * Realistic PVMBG telemetry, BMKG wind/ash advisory, and evacuation shelter generator.
 */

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
  const idx = Math.round(norm / 45) % 8;
  return COMPASS_DIRS[idx];
}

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
      name: 'SMPN 1 Wulanggitang (Shelter)',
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
    {
      id: 'posko-lewo-boruk',
      name: 'Lapangan Boru & Klinik Darurat',
      type: 'Titik Kumpul + Medis',
      distanceKm: 11.4,
      offsetLat: 0.068,
      offsetLon: -0.076,
      capacity: 900,
      occupied: 420,
      medicalSupplyLevel: 'Penuh (96%)',
      waterSupplyPercent: 95,
      status: 'Tersedia',
      safeVectorDeg: 315,
    },
  ],
  'merapi': [
    {
      id: 'posko-merapi-glagah',
      name: 'Barak Pengungsian Glagaharjo',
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
      id: 'posko-merapi-umbul',
      name: 'Shelter Umbulharjo Cangkringan',
      type: 'Posko Sektor Selatan',
      distanceKm: 11.0,
      offsetLat: -0.089,
      offsetLon: -0.022,
      capacity: 600,
      occupied: 185,
      medicalSupplyLevel: 'Siap (87%)',
      waterSupplyPercent: 91,
      status: 'Tersedia',
      safeVectorDeg: 194,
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
      safeVectorDeg: 295,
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
      safeVectorDeg: 138,
    },
  ],
};

function generateTelemetry(volcano) {
  const seed = hashId(volcano.id);
  const level = volcano.level || 1;
  const now = new Date();

  const baseVa = level === 4 ? 64 : level === 3 ? 28 : level === 2 ? 9 : 2;
  const baseVb = level === 4 ? 92 : level === 3 ? 41 : level === 2 ? 14 : 3;
  const baseTemp = level === 4 ? 780 : level === 3 ? 520 : level === 2 ? 260 : 95;
  const baseTilt = level === 4 ? 14.8 : level === 3 ? 6.9 : level === 2 ? 2.4 : 0.4;
  const basePlume = level === 4 ? 2600 : level === 3 ? 950 : level === 2 ? 250 : 50;
  const tremorMm = Number((level === 4 ? 18.4 : level === 3 ? 6.2 : level === 2 ? 1.8 : 0.3).toFixed(1));

  const vaVariance = (seed % 11) - 3;
  const vbVariance = (seed % 15) - 4;
  const vaCount = Math.max(0, baseVa + vaVariance);
  const vbCount = Math.max(0, baseVb + vbVariance);
  const craterTempC = Math.round(baseTemp + ((seed % 75) - 20));
  const plumeHeightM = Math.max(20, Math.round(basePlume + ((seed % 320) - 80)));

  const curatedWind = CURATED_WIND_BY_ID[volcano.id];
  const windDirectionDeg = curatedWind ? curatedWind.windDirectionDeg : (seed % 360);
  const windSpeedKmh = curatedWind ? curatedWind.windSpeedKmh : 10 + (seed % 22);
  // Ash moves downwind (windDirectionDeg is direction wind blows FROM; ash spreads TOWARD +180 deg)
  const ashSpreadDeg = (windDirectionDeg + 180) % 360;

  const history24h = Array.from({ length: 12 }).map((_, i) => {
    const pointDate = new Date(now.getTime() - (11 - i) * 2 * 3600 * 1000);
    const hh = String(pointDate.getHours()).padStart(2, '0');
    const wave = Math.sin((i + (seed % 5)) * 0.75);
    const ramp = i / 11;
    const trendBoost = level >= 3 ? Math.round(ramp * level * 4) : 0;

    return {
      time: `${hh}:00`,
      va: Math.max(0, Math.round(vaCount * (0.72 + wave * 0.18) + trendBoost)),
      vb: Math.max(0, Math.round(vbCount * (0.75 + wave * 0.16) + trendBoost)),
      craterTempC: Math.round(craterTempC + wave * (level * 12)),
      tiltMicrorad: Number((baseTilt * (0.85 + ramp * 0.2 + wave * 0.05)).toFixed(2)),
    };
  });

  const plumeColor =
    level >= 4 ? 'Kelabu pekat + pijar' : level === 3 ? 'Putih-kelabu tebal' : level === 2 ? 'Putih sedang' : 'Putih tipis';

  const ashAdvisoryLevel =
    level >= 4 ? 'VONA RED - Gangguan Penerbangan & Hujan Abu Lebat'
      : level === 3 ? 'VONA ORANGE - Potensi Hujan Abu Sektor Bawah Angin'
        : level === 2 ? 'VONA YELLOW - Emisi Gas & Abu Tipis Lokal'
          : 'VONA GREEN - Tidak Ada Sebaran Abu Signifikan';

  return {
    volcanoId: volcano.id,
    volcanoName: volcano.name,
    level: volcano.level,
    levelCode: volcano.levelCode,
    levelLabel: volcano.levelLabel,
    seismic: {
      vaCount,
      vbCount,
      tremorAmplitudeMm: tremorMm,
      eruptionCount24h: level >= 4 ? 14 : level === 3 ? 4 : level === 2 ? 1 : 0,
      statusTrend: level >= 4 ? 'Eskalasi Kritis' : level === 3 ? 'Meningkat' : level === 2 ? 'Fluktuatif' : 'Landai',
    },
    deformation: {
      tiltmeterRadialMicrorad: Number((baseTilt + ((seed % 9) * 0.15)).toFixed(2)),
      tiltmeterTangentialMicrorad: Number(((baseTilt * 0.42) + ((seed % 5) * 0.1)).toFixed(2)),
      inflationRate: level >= 4 ? '+2.8 µrad/hari (Inflasi Tinggi)' : level === 3 ? '+1.1 µrad/hari (Inflasi Sedang)' : '+0.1 µrad/hari (Stabil)',
    },
    crater: {
      temperatureC: craterTempC,
      plumeHeightM,
      plumeColor,
      gasFluxSo2TonDay: level >= 4 ? 3200 + (seed % 700) : level === 3 ? 1450 + (seed % 400) : level === 2 ? 480 + (seed % 150) : 120 + (seed % 60),
    },
    windAsh: {
      windDirectionDeg,
      windDirectionCompass: degToCompass(windDirectionDeg),
      windSpeedKmh,
      ashSpreadDeg,
      ashSpreadDirectionCompass: degToCompass(ashSpreadDeg),
      ashAdvisoryLevel,
      bmkgSector: curatedWind ? curatedWind.bmkgSector : `Sektor ${volcano.province}`,
    },
    history24h,
    observedAt: now.toISOString(),
  };
}

function generateEvacuation(volcano) {
  const seed = hashId(volcano.id);
  const [lat, lon] = volcano.coordinates || [-7.54, 110.446];
  const minSafeKm = Number((volcano.krbZones?.krb1Km || volcano.hazardRadiusKm + 2.5).toFixed(1));

  const curated = CURATED_SHELTERS_BY_ID[volcano.id];
  const shelters = (curated || [
    {
      id: `${volcano.id}-posko-utama`,
      name: `Posko Utama BPBD ${volcano.name}`,
      type: 'Posko Komando & Logistik',
      distanceKm: Number((minSafeKm + 1.8).toFixed(1)),
      offsetLat: -0.065,
      offsetLon: 0.055,
      capacity: 900,
      occupied: volcano.level >= 3 ? 410 : 80,
      medicalSupplyLevel: 'Siap (88%)',
      waterSupplyPercent: 92,
      status: volcano.level >= 4 ? 'Aktif - Prioritas' : 'Siap Siaga',
      safeVectorDeg: 140,
    },
    {
      id: `${volcano.id}-posko-barat`,
      name: `GOR Kecamatan Sektor Barat`,
      type: 'Titik Pengungsian Umum',
      distanceKm: Number((minSafeKm + 3.4).toFixed(1)),
      offsetLat: 0.042,
      offsetLon: -0.082,
      capacity: 650,
      occupied: volcano.level >= 3 ? 190 : 25,
      medicalSupplyLevel: 'Cukup (82%)',
      waterSupplyPercent: 89,
      status: 'Tersedia',
      safeVectorDeg: 295,
    },
    {
      id: `${volcano.id}-posko-medis`,
      name: `Puskesmas Rujukan & Pos SAR`,
      type: 'Fasilitas Medis Darurat',
      distanceKm: Number((minSafeKm + 4.9).toFixed(1)),
      offsetLat: -0.095,
      offsetLon: -0.045,
      capacity: 400,
      occupied: volcano.level >= 3 ? 115 : 15,
      medicalSupplyLevel: 'Penuh (95%)',
      waterSupplyPercent: 96,
      status: 'Tersedia',
      safeVectorDeg: 205,
    },
  ]).map((s) => ({
    id: s.id,
    name: s.name,
    type: s.type,
    distanceKm: s.distanceKm,
    coordinates: [
      Number((lat + s.offsetLat).toFixed(4)),
      Number((lon + s.offsetLon).toFixed(4)),
    ],
    capacity: s.capacity,
    occupied: s.occupied,
    availableBeds: Math.max(0, s.capacity - s.occupied),
    medicalSupplyLevel: s.medicalSupplyLevel,
    waterSupplyPercent: s.waterSupplyPercent,
    status: s.status,
    safeVectorDeg: s.safeVectorDeg,
  }));

  const routes = shelters.map((shelter, idx) => ({
    id: `route-${volcano.id}-${idx + 1}`,
    name: `Jalur Evakuasi ${degToCompass(shelter.safeVectorDeg)} #${idx + 1}`,
    fromArea: `Batas KRB II (${volcano.krbZones?.krb2Km || 4} km)`,
    toShelterId: shelter.id,
    toShelterName: shelter.name,
    distanceKm: shelter.distanceKm,
    estimatedMinutes: Math.round(shelter.distanceKm * 2.6 + (seed % 5)),
    condition: idx === 0 && volcano.level >= 4 ? 'Padat Terkendali (Dikawal Polisi/TNI)' : 'Lancar - Bebas Material Abu',
    azimuthDeg: shelter.safeVectorDeg,
  }));

  const emergencyContacts = [
    { id: 'pusdalops-bpbd', label: 'Pusdalops BPBD', number: '117 / (0274) 555-117', phoneHref: 'tel:117', priority: 'utama' },
    { id: 'basarnas', label: 'BASARNAS / SAR', number: '115', phoneHref: 'tel:115', priority: 'utama' },
    { id: 'pvmbg', label: `Pos Pengamatan ${volcano.name}`, number: '022-7272606', phoneHref: 'tel:0227272606', priority: 'pantau' },
    { id: 'ambulan', label: 'PSC 119 Medis', number: '119', phoneHref: 'tel:119', priority: 'medis' },
  ];

  return {
    volcanoId: volcano.id,
    volcanoName: volcano.name,
    hazardRadiusKm: volcano.hazardRadiusKm,
    safeMinimumRadiusKm: minSafeKm,
    shelters,
    routes,
    emergencyContacts,
    updatedAt: new Date().toISOString(),
  };
}

module.exports = {
  generateTelemetry,
  generateEvacuation,
  degToCompass,
};
