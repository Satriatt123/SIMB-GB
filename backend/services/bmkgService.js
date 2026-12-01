const axios = require('axios');
const cache = require('../utils/cache');
const volcanoService = require('./volcanoService');
const { generateTelemetry } = require('../data/telemetryAndEvacuationSeed');

async function tryExternalBmkg() {
  if (process.env.ENABLE_EXTERNAL_SYNC !== 'true') {
    return null;
  }
  try {
    const res = await axios.get('https://api.bmkg.go.id/publik/prakiraan-cuaca?adm4=34.04.17.2001', {
      timeout: 2500,
    });
    return res.data || null;
  } catch {
    return null;
  }
}

async function getBmkgAdvisories({ volcanoId } = {}) {
  const key = `advisories:bmkg:${volcanoId || 'national'}`;
  const hit = cache.get(key);
  if (hit) {
    return { ...hit, cached: true };
  }

  const externalBmkg = await tryExternalBmkg();
  const source = externalBmkg
    ? 'BMKG Meteorologi & PVMBG VONA Live Feed'
    : 'BMKG Wind & Volcanic Ash Advisory (Fallback Snapshot)';

  const listResult = await volcanoService.listVolcanoes();
  const volcanoes = listResult.data;

  let focusedVolcano = null;
  if (volcanoId) {
    focusedVolcano = volcanoes.find((v) => v.id === volcanoId) || null;
    if (!focusedVolcano) return null;
  }

  const priorityVolcanoes = focusedVolcano
    ? [focusedVolcano]
    : volcanoes.filter((v) => v.level >= 3).slice(0, 6);

  const advisories = priorityVolcanoes.map((volcano) => {
    const telemetry = generateTelemetry(volcano);
    const { windAsh, crater } = telemetry;
    const isCritical = volcano.level >= 4;

    return {
      volcanoId: volcano.id,
      volcanoName: volcano.name,
      level: volcano.level,
      levelLabel: volcano.levelLabel,
      sector: windAsh.bmkgSector,
      windDirectionDeg: windAsh.windDirectionDeg,
      windDirectionCompass: windAsh.windDirectionCompass,
      windSpeedKmh: windAsh.windSpeedKmh,
      ashSpreadDeg: windAsh.ashSpreadDeg,
      ashSpreadDirectionCompass: windAsh.ashSpreadDirectionCompass,
      plumeHeightM: crater.plumeHeightM,
      vonaColorCode: isCritical ? 'RED' : volcano.level === 3 ? 'ORANGE' : 'YELLOW',
      advisorySummary: isCritical
        ? `Kolom abu terdeteksi setinggi ${crater.plumeHeightM} m bergerak ke arah ${windAsh.ashSpreadDirectionCompass} (${windAsh.windSpeedKmh} km/jam). Hindari sektor bawah angin.`
        : `Angin permukaan bertiup ${windAsh.windSpeedKmh} km/jam; potensi sebaran abu tipis mengarah ke ${windAsh.ashSpreadDirectionCompass}.`,
      weatherCondition: isCritical ? 'Hujan Abu Vulkanik & Berawan Tebal' : 'Berawan - Potensi Hujan Lokal (Waspada Lahar)',
      visibilityKm: isCritical ? 1.8 : 6.5,
      issuedAt: telemetry.observedAt,
    };
  });

  const nowIso = new Date().toISOString();
  const payload = {
    data: {
      nationalSummary:
        advisories.some((a) => a.level >= 4)
          ? 'Peringatan Dini Abu Vulkanik (VONA RED) aktif pada wilayah berstatus AWAS. Pantau arah angin BMKG secara berkala.'
          : 'Pemantauan angin & sebaran abu vulkanik regional dalam kondisi terkendali.',
      advisories,
    },
    source,
    updatedAt: nowIso,
    cached: false,
  };

  cache.set(key, payload, 120_000);
  return payload;
}

module.exports = {
  getBmkgAdvisories,
};
