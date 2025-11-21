const express = require('express');
const { postLog, getLogs } = require('../controllers/logController');
const router = express.Router();

router.post('/', postLog);
router.get('/', getLogs);

module.exports = router;