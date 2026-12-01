const volcanoService = require('../services/volcanoService');
const { sendSuccess, sendError } = require('../utils/response');

const VALID_ID_REGEX = /^[a-z0-9-]+$/;

function getHealth(req, res) {
  const health = volcanoService.getHealthInfo();
  return sendSuccess(res, {
    data: health,
    source: 'SIMB-GB Health Monitor',
    updatedAt: health.lastSyncAt,
  });
}

async function getVolcanoes(req, res, next) {
  try {
    const { level, region, search } = req.query;

    if (level !== undefined && level !== '') {
      const parsed = Number(level);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 4) {
        return sendError(res, {
          statusCode: 400,
          code: 'INVALID_LEVEL_FILTER',
          message: 'Parameter query "level" harus berupa bilangan bulat antara 1 sampai 4.',
        });
      }
    }

    const result = await volcanoService.listVolcanoes({ level, region, search });
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}

async function getVolcanoTelemetry(req, res, next) {
  try {
    const { id } = req.params;
    if (!id || !VALID_ID_REGEX.test(id)) {
      return sendError(res, {
        statusCode: 400,
        code: 'INVALID_VOLCANO_ID',
        message: 'Format ID gunung api tidak valid. Gunakan huruf kecil, angka, atau tanda hubung.',
      });
    }

    const result = await volcanoService.getVolcanoTelemetry(id);
    if (!result) {
      return sendError(res, {
        statusCode: 404,
        code: 'VOLCANO_NOT_FOUND',
        message: `Gunung api dengan ID "${id}" tidak ditemukan dalam daftar pantauan PVMBG.`,
      });
    }

    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}

async function getVolcanoEvacuation(req, res, next) {
  try {
    const { id } = req.params;
    if (!id || !VALID_ID_REGEX.test(id)) {
      return sendError(res, {
        statusCode: 400,
        code: 'INVALID_VOLCANO_ID',
        message: 'Format ID gunung api tidak valid.',
      });
    }

    const result = await volcanoService.getVolcanoEvacuation(id);
    if (!result) {
      return sendError(res, {
        statusCode: 404,
        code: 'VOLCANO_NOT_FOUND',
        message: `Data evakuasi untuk gunung api "${id}" tidak ditemukan.`,
      });
    }

    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}

async function patchVolcanoStatus(req, res, next) {
  try {
    const { id } = req.params;
    if (!id || !VALID_ID_REGEX.test(id)) {
      return sendError(res, {
        statusCode: 400,
        code: 'INVALID_VOLCANO_ID',
        message: 'Format ID gunung api tidak valid.',
      });
    }

    const { level, visualSummary } = req.body || {};
    const parsedLevel = Number(level);
    if (!Number.isInteger(parsedLevel) || parsedLevel < 1 || parsedLevel > 4) {
      return sendError(res, {
        statusCode: 400,
        code: 'INVALID_STATUS_LEVEL',
        message: 'Field "level" wajib berupa integer 1 (Normal), 2 (Waspada), 3 (Siaga), atau 4 (Awas).',
      });
    }

    const result = volcanoService.updateVolcanoStatus(id, {
      level: parsedLevel,
      visualSummary,
    });

    if (!result) {
      return sendError(res, {
        statusCode: 404,
        code: 'VOLCANO_NOT_FOUND',
        message: `Gunung api "${id}" tidak ditemukan.`,
      });
    }

    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getHealth,
  getVolcanoes,
  getVolcanoTelemetry,
  getVolcanoEvacuation,
  patchVolcanoStatus,
};
