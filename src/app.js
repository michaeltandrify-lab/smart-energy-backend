const express = require('express');
const cors = require('cors');
const logRoutes = require('./routes/logs');
const alertRoutes = require('./routes/alerts');
const settingsRoutes = require('./routes/settings');
const statusRoutes = require('./routes/status');
const { errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/logs', logRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/status', statusRoutes);
app.use('/api/test-email', require('./routes/testEmail')); // bonus

app.get('/', (req, res) => {
  res.json({
    project: "Energy Monitor API",
    version: "2.0",
    status: "running",
    endpoints: [
      "/api/logs", "/api/alerts", "/api/settings", "/api/status",
      "/api/test-email", "/api/test-all-alerts"
    ]
  });
});

app.use(errorHandler);

module.exports = app;