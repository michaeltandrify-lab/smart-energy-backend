const express = require('express');
const {
  getSettings,
  updateSettings
} = require('../controllers/settingsController');

const router = express.Router();

// GET /api/settings
router.get('/', getSettings);

// PUT /api/settings → Mise à jour des seuils et tarifs
router.put('/', updateSettings);

module.exports = router;