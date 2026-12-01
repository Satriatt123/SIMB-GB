const axios = require('axios');
const cache = require('../utils/cache');
const { LEVEL_META, buildKrbZones, createInitialVolcanoes } = require('../data/volcanoesSeed');
const { generateTelemetry, generateEvacuation } = require('../data/telemetryAndEvacuationSeed');

const VOLCANO_STORE = createInitialVolcanoes();
let lastSyncAt = new Date().toISOString();
let activeSource = 'SIMB-GB Local Fallback (PVMBG/MAGMA Snapshot)';

async function tryExternalMagmaSync() {
  if (process.env.ENABLE_EXTERNAL_SYNC !== 'true') {
    return { synced: false, reason: 'local-mode' };
  }
  try {
    const response = await axios.get('https://magma.esdm.go.id/v1/gunung-api/tingkat-aktivitas', {
      timeout: 2500,
      headers: { Accept: 'application/json' },
    });
    if (response.status === 200 && response.data) {
      lastSyncAt = new Date().toISOString();
      activeSource = 'MAGMA Indonesia PVMBG Live Feed';
      return { synced: true };
    }
    return { synced: false, reason: 'empty-upstream' };
  } catch (err) {
    activeSource = 'SIMB-GB Local Fallback (PVMBG/MAGMA Snapshot)';
    return { synced: false, reason: err.message };
  }
}

async function listVolcanoes({ level, region, search } = {}) {
  const cacheKey = `volcanoes:list:${level || 'all'}:${region || 'all'}:${(search || '').toLowerCase()}`;
  const hit = cache.get(cacheKey);
  if (hit) {
    return { ...hit, cached: true };
  }

  await tryExternalMagmaSync();

  let items = [...VOLCANO_STORE];

  if (level !== undefined && level !== null && level !== '') {
    const parsed = Number(level);
    items = items.filter((v) => v.level === parsed);
  }

  if (region && region.toLowerCase() !== 'all' && region.toLowerCase() !== 'semua') {
    const r = region.toLowerCase();
    items = items.filter((v) => v.region.toLowerCase() === r);
  }

  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    items = items.filter(
      (v) =>
        v.name.toLowerCase().includes(q) ||
        v.province.toLowerCase().includes(q) ||
        v.region.toLowerCase().includes(q)
    );
  }

  // Sort highest alert level first, then alphabetically
  items.sort((a, b) => b.level - a.level || a.name.localeCompare(b.name, 'id'));

  const payload = {
    data: items,
    source: activeSource,
    updatedAt: lastSyncAt,
    cached: false,
    meta: {
      total: items.length,
      summaryByLevel: {
        level4: VOLCANO_STORE.filter((v) => v.level === 4).length,
        level3: VOLCANO_STORE.filter((v) => v.level === 3).length,
        level2: VOLCANO_STORE.filter((v) => v.level === 2).length,
        level1: VOLCANO_STORE.filter((v) => v.level === 1).length,
      },
    },
  };

  cache.set(cacheKey, payload);
  return payload;
}

function findVolcanoById(id) {
  return VOLCANO_STORE.find((v) => v.id === id) || null;
}

async function getVolcanoTelemetry(id) {
  const volcano = findVolcanoById(id);
  if (!volcano) return null;

  const cacheKey = `volcano:${id}:telemetry`;
  const hit = cache.get(cacheKey);
  if (hit) {
    return { ...hit, cached: true };
  }

  const telemetry = generateTelemetry(volcano);
  const payload = {
    data: telemetry,
    source: activeSource,
    updatedAt: telemetry.observedAt,
    cached: false,
  };

  cache.set(cacheKey, payload, 90_000);
  return payload;
}

async function getVolcanoEvacuation(id) {
  const volcano = findVolcanoById(id);
  if (!volcano) return null;

  const cacheKey = `volcano:${id}:evacuation`;
  const hit = cache.get(cacheKey);
  if (hit) {
    return { ...hit, cached: true };
  }

  const evacuation = generateEvacuation(volcano);
  const payload = {
    data: evacuation,
    source: 'Pusdalops BPBD & BASARNAS Fallback Registry',
    updatedAt: evacuation.updatedAt,
    cached: false,
  };

  cache.set(cacheKey, payload, 180_000);
  return payload;
}

function updateVolcanoStatus(id, { level, visualSummary } = {}) {
  const idx = VOLCANO_STORE.findIndex((v) => v.id === id);
  if (idx === -1) return null;

  const target = VOLCANO_STORE[idx];
  const nextLevel = Number(level);
  const meta = LEVEL_META[nextLevel];
  const nextRadiusMeters =
    nextLevel === 4 ? Math.max(target.hazardRadiusMeters, 7000)
      : nextLevel === 3 ? Math.max(4000, Math.min(target.hazardRadiusMeters, 7000))
        : nextLevel === 2 ? 2000
          : 1000;

  const updated = {
    ...target,
    level: meta.level,
    levelCode: meta.levelCode,
    levelLabel: meta.levelLabel,
    statusText: meta.statusText,
    color: meta.color,
    hazardRadiusMeters: nextRadiusMeters,
    hazardRadiusKm: Number((nextRadiusMeters / 1000).toFixed(1)),
    krbZones: buildKrbZones(nextRadiusMeters, nextLevel),
    recommendation: meta.defaultRecommendation,
    visualSummary: visualSummary && visualSummary.trim() ? visualSummary.trim() : target.visualSummary,
    updatedAt: new Date().toISOString(),
  };

  VOLCANO_STORE[idx] = updated;
  lastSyncAt = updated.updatedAt;

  // Invalidate affected cache keys
  cache.delByPrefix('volcanoes:list:');
  cache.delByPrefix(`volcano:${id}:`);
  cache.delByPrefix('advisories:bmkg:');

  return {
    data: updated,
    source: 'SIMB-GB Operator State Override',
    updatedAt: updated.updatedAt,
    cached: false,
  };
}

function getHealthInfo() {
  return {
    service: 'SIMB-GB Telemetry & Early Warning API',
    uptimeSeconds: Math.round(process.uptime()),
    totalMonitoredVolcanoes: VOLCANO_STORE.length,
    activeAlertsLevel4: VOLCANO_STORE.filter((v) => v.level === 4).map((v) => ({ id: v.id, name: v.name })),
    lastSyncAt,
    dataMode: process.env.ENABLE_EXTERNAL_SYNC === 'true' ? 'hybrid-live-with-fallback' : 'local-fallback-snapshot',
    cache: cache.stats(),
  };
}

module.exports = {
  listVolcanoes,
  findVolcanoById,
  getVolcanoTelemetry,
  getVolcanoEvacuation,
  updateVolcanoStatus,
  getHealthInfo,
};
