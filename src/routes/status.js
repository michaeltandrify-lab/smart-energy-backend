const express = require('express');
const { getStatus } = require('../controllers/statusController');

const router = express.Router();

// GET /api/status → État du serveur, DB et email
router.get('/', getStatus);

module.exports = router;