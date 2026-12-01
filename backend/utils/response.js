/**
 * Normalized JSON response and HTTP error helpers.
 */
function sendSuccess(res, { data, source = 'SIMB-GB Local Dataset', updatedAt = new Date().toISOString(), cached = false, statusCode = 200, meta }) {
  const payload = {
    status: 'ok',
    source,
    cached,
    updatedAt,
    data,
  };
  if (meta !== undefined) {
    payload.meta = meta;
  }
  return res.status(statusCode).json(payload);
}

function sendError(res, { statusCode = 500, code = 'INTERNAL_ERROR', message = 'Terjadi kesalahan pada server.', details }) {
  const payload = {
    status: 'error',
    source: 'SIMB-GB API',
    updatedAt: new Date().toISOString(),
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
    data: null,
  };
  return res.status(statusCode).json(payload);
}

module.exports = {
  sendSuccess,
  sendError,
};
