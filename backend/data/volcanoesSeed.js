const baseGunung = require('./gunungBase.json');
const riwayatData = require('./riwayat2026.json');

const LEVEL_META = {
  1: {
    level: 1,
    levelCode: 'Level I',
    levelLabel: 'Normal',
    statusText: 'Normal (Level I)',
    color: '#10B981',
    defaultRecommendation: 'Tidak ada ancaman erupsi. Tetap patuhi jarak aman kawah dan pantau pembaruan PVMBG.',
  },
  2: {
    level: 2,
    levelCode: 'Level II',
    levelLabel: 'Waspada',
    statusText: 'Waspada (Level II)',
    color: '#F59E0B',
    defaultRecommendation: 'Warga dan pendaki dilarang mendekati kawah aktif sesuai radius KRB III.',
  },
  3: {
    level: 3,
    levelCode: 'Level III',
    levelLabel: 'Siaga',
    statusText: 'Siaga (Level III)',
    color: '#F59E0B',
    defaultRecommendation: 'Tingkatkan kesiapsiagaan. Kosongkan zona bahaya, siapkan tas siaga, dan ikuti arahan BPBD.',
  },
  4: {
    level: 4,
    levelCode: 'Level IV',
    levelLabel: 'Awas',
    statusText: 'Awas (Level IV)',
    color: '#EF4444',
    defaultRecommendation: 'EVAKUASI SEGERA dari radius bahaya. Jauhi lembah/aliran sungai berhulu puncak dan kenakan masker N95.',
  },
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
  'ibu': 1325,
  'ili-lewotolok': 1423,
  'marapi': 2891,
  'karangetang': 1784,
  'dempo': 3173,
  'agung': 3142,
  'rinjani': 3726,
  'slamet': 3428,
  'kelud': 1731,
  'raung': 3332,
  'ijen': 2386,
  'kerinci': 3805,
  'soputan': 1784,
  'lokon': 1580,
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
  'ibu': 'Maluku Utara',
  'ili-lewotolok': 'Nusa Tenggara Timur',
  'marapi': 'Sumatera Barat',
  'karangetang': 'Sulawesi Utara',
  'dempo': 'Sumatera Selatan',
  'agung': 'Bali',
  'rinjani': 'Nusa Tenggara Barat',
};

function parseLevelFromStatus(statusStr = '') {
  const s = statusStr.toLowerCase();
  if (s.includes('awas') || s.includes('level iv')) return 4;
  if (s.includes('siaga') || s.includes('level iii')) return 3;
  if (s.includes('waspada') || s.includes('level ii')) return 2;
  return 1;
}

function buildKrbZones(hazardRadiusMeters, level) {
  const baseKm = Math.max(1.5, Number(((hazardRadiusMeters || 2000) / 1000).toFixed(1)));
  const krb3Km = Number(Math.max(1.0, baseKm * (level >= 4 ? 0.55 : 0.45)).toFixed(1));
  const krb2Km = Number(Math.max(krb3Km + 1.0, baseKm * 0.85).toFixed(1));
  const krb1Km = Number(Math.max(krb2Km + 1.5, baseKm * 1.35).toFixed(1));
  return {
    krb3Km,
    krb2Km,
    krb1Km,
  };
}

function createInitialVolcanoes() {
  const eruptionsMap = riwayatData.letusan2026 || {};
  const nowIso = new Date().toISOString();

  return baseGunung.map((item, idx) => {
    // Promote Lewotobi Laki-laki to Level IV (Awas) as realistic active high-alert baseline
    const isLewotobi = item.id === 'lewotobi';
    const level = isLewotobi ? 4 : parseLevelFromStatus(item.status);
    const meta = LEVEL_META[level];
    const hazardRadiusMeters = isLewotobi ? 7000 : (item.radiusBahaya || 2000);
    const hazardRadiusKm = Number((hazardRadiusMeters / 1000).toFixed(1));
    const krbZones = buildKrbZones(hazardRadiusMeters, level);

    const visualSummary = isLewotobi
      ? 'Erupsi eksplosif dan aliran lava pijar teramati ke sektor timur laut-tenggara. Kolom abu mencapai 2.500 m di atas puncak.'
      : item.visual;

    return {
      id: item.id,
      name: item.nama,
      region: item.pulau || 'Indonesia',
      province: PROVINCE_BY_ID[item.id] || item.pulau || 'Indonesia',
      elevationM: ELEVATIONS_M[item.id] || 1800 + ((idx * 137) % 1600),
      coordinates: item.koordinat,
      level: meta.level,
      levelCode: meta.levelCode,
      levelLabel: meta.levelLabel,
      statusText: meta.statusText,
      color: meta.color,
      hazardRadiusMeters,
      hazardRadiusKm,
      krbZones,
      visualSummary,
      recommendation: meta.defaultRecommendation,
      eruptions2026: eruptionsMap[item.id] || 0,
      reportedAt: item.waktuUpdate || 'Terbaru',
      updatedAt: nowIso,
    };
  });
}

module.exports = {
  LEVEL_META,
  buildKrbZones,
  createInitialVolcanoes,
};
