const bmkgService = require('../services/bmkgService');
const { sendSuccess, sendError } = require('../utils/response');

const VALID_ID_REGEX = /^[a-z0-9-]+$/;

async function getBmkgAdvisories(req, res, next) {
  try {
    const { volcanoId } = req.query;

    if (volcanoId !== undefined && volcanoId !== '' && !VALID_ID_REGEX.test(volcanoId)) {
      return sendError(res, {
        statusCode: 400,
        code: 'INVALID_VOLCANO_ID',
        message: 'Parameter "volcanoId" harus menggunakan format ID huruf kecil, angka, dan tanda hubung.',
      });
    }

    const result = await bmkgService.getBmkgAdvisories({ volcanoId });
    if (!result) {
      return sendError(res, {
        statusCode: 404,
        code: 'VOLCANO_NOT_FOUND',
        message: `Advisory BMKG untuk gunung api "${volcanoId}" tidak ditemukan.`,
      });
    }

    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getBmkgAdvisories,
};
