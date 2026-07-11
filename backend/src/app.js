const express = require('express');
const cors = require('cors');
const { config } = require('./config/env');
const importRoutes = require('./routes/import.routes');
const healthRoutes = require('./routes/health.routes');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler.middleware');

function createApp() {
  const app = express();

  app.use(
    cors({
      origin: config.corsOrigins,
      methods: ['GET', 'POST'],
    })
  );
  app.use(express.json());

  app.use('/api', healthRoutes);
  app.use('/api', importRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
