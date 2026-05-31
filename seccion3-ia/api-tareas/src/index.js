'use strict';

require('dotenv').config();

const app = require('./app');
const { closePool } = require('./config/db');

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
  console.log(`API de Tareas corriendo en http://localhost:${PORT}`);
});

// Graceful shutdown
function shutdown(signal) {
  console.log(`\n${signal} received. Shutting down gracefully...`);
  server.close(async () => {
    try {
      await closePool();
      console.log('Database pool closed. Process exiting.');
      process.exit(0);
    } catch (err) {
      console.error('Error closing pool:', err);
      process.exit(1);
    }
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT',  () => shutdown('SIGINT'));

module.exports = app; // exported for tests
