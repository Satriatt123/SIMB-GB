require('dotenv').config();
const express = require('express');
const cors = require('cors');
const apiRoutes = require('./routes/apiRoutes');
const { sendError } = require('./utils/response');

const app = express();

const allowedOrigins = (process.env.ALLOWED_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Allow same-origin/CLI requests without Origin header or localhost dev ports
      if (!origin || allowedOrigins.includes(origin) || /^http:\/\/localhost:\d+$/.test(origin)) {
        return callback(null, true);
      }
      return callback(null, true);
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '1mb' }));

app.use('/api', apiRoutes);

// Handle unknown /api routes with normalized 404
app.use('/api', (req, res) => {
  return sendError(res, {
    statusCode: 404,
    code: 'ENDPOINT_NOT_FOUND',
    message: `Endpoint ${req.method} ${req.originalUrl} tidak tersedia.`,
  });
});

// Global error handler
app.use((err, req, res, _next) => {
  console.error('[SIMB-GB API Error]', err);
  if (err && err.type === 'entity.parse.failed') {
    return sendError(res, {
      statusCode: 400,
      code: 'INVALID_JSON',
      message: 'Payload JSON pada body request tidak valid.',
    });
  }
  return sendError(res, {
    statusCode: err.statusCode || 500,
    code: err.code || 'INTERNAL_SERVER_ERROR',
    message: err.message || 'Terjadi gangguan internal pada server SIMB-GB.',
  });
});

if (require.main === module && process.env.NODE_ENV !== 'production') {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`SIMB-GB API server running on port ${PORT}`));
}

module.exports = app;
