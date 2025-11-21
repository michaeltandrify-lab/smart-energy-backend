const express = require('express');
const {
  getAlerts,
  markAsRead,
  deleteAlert
} = require('../controllers/alertController');

const router = express.Router();

// GET /api/alerts → Toutes les alertes
router.get('/', getAlerts);

// PUT /api/alerts/:id → Marquer comme lue
router.put('/:id', markAsRead);

// DELETE /api/alerts/:id → Supprimer une alerte
router.delete('/:id', deleteAlert);

module.exports = router;