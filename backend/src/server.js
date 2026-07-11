const { createApp } = require('./app');
const { config } = require('./config/env');

const app = createApp();

app.listen(config.port, () => {
  console.log(`GrowEasy CSV Importer backend listening on port ${config.port}`);
});
