const path = require('path');
const express = require('express');
const { initDatabase, getDatabase, closeDatabase } = require('./config/database');
const employeeRoutes = require('./routes/employeeRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const FRONTEND_DIR = path.resolve(__dirname, '..', '..', 'frontend');
const CHART_JS_BUNDLE = path.resolve(
  __dirname,
  '..',
  'node_modules',
  'chart.js',
  'dist',
  'chart.umd.min.js'
);

// Initialize SQLite connection and schema automatically before accepting requests.
initDatabase();

app.use(express.json());

// Database health verification route.
app.get('/api/health', (_req, res) => {
  try {
    const db = getDatabase();
    db.prepare('SELECT 1').get();
    res.json({ status: 'ok', database: 'connected' });
  } catch (error) {
    console.error('Database health check failed:', error.message);
    res.status(500).json({ status: 'error', database: 'disconnected' });
  }
});

// Employee CRUD and analytics API routes.
app.use('/api/employees', employeeRoutes);
app.use('/api/analytics', analyticsRoutes);

// Serve Chart.js locally so analytics work offline without external CDN dependencies.
app.get('/vendor/chart.umd.min.js', (_req, res) => {
  res.sendFile(CHART_JS_BUNDLE);
});

// Serve static frontend files on the same origin so fetch('/api/employees') works directly.
app.use(express.static(FRONTEND_DIR));

// Handle unknown routes and unexpected errors consistently.
app.use(notFoundHandler);
app.use(errorHandler);

const server = app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});

function shutdown(signal) {
  console.log(`\nReceived ${signal}. Shutting down gracefully...`);
  server.close(() => {
    closeDatabase();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
