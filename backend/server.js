const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

// Import routes
const authRoutes = require('./src/routes/auth');
const vaultRoutes = require('./src/routes/vault');
const nomineeRoutes = require('./src/routes/nominees');
const activityRoutes = require('./src/routes/activity');
const twofaRoutes = require('./src/routes/twofa');
const videoRoutes = require('./src/routes/videos');

// Import inactivity checker job
const { startInactivityChecker } = require('./src/jobs/inactivityChecker');

// Import email service
require('./src/emailService');

const app = express();
const PORT = process.env.PORT || 5000;

// ══════════════════════════════════════
// MIDDLEWARE
// ══════════════════════════════════════
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// ══════════════════════════════════════
// ROUTES
// ══════════════════════════════════════
app.use('/api/auth', authRoutes);
app.use('/api/vault', vaultRoutes);
app.use('/api/nominees', nomineeRoutes);
app.use('/api/activity', activityRoutes);
app.use('/api/2fa', twofaRoutes);
app.use('/api/videos', videoRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'JAVRIUS Vault Online',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// ══════════════════════════════════════
// ERROR HANDLER
// ══════════════════════════════════════
app.use((err, req, res, next) => {
  console.error('Error:', err.message);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error'
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ══════════════════════════════════════
// START SERVER
// ══════════════════════════════════════
app.listen(PORT, () => {
  console.log('═══════════════════════════════════════');
  console.log('  Digital Inheritance Vault');
  console.log(`  Backend running on port ${PORT}`);
  console.log('  Status: ONLINE');
  console.log('═══════════════════════════════════════');

  // Start background inactivity checker
  startInactivityChecker();
});

module.exports = app;