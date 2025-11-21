const express = require('express');
const { sendAlertEmail } = require('../services/emailService');
const router = express.Router();

router.post('/', async (req, res) => {
  const { type = 'test', severity = 'high', message = 'Test email OK', value = '999', threshold = '100' } = req.body;
  const sent = await sendAlertEmail({ type, severity, message, value, threshold });
  res.json({ success: sent });
});

router.post('/all', async (req, res) => {
  const tests = [
    { type: 'threshold', severity: 'high', message: 'Puissance > 3000W', value: '3500', threshold: '3000' },
    { type: 'cost', severity: 'medium', message: 'Budget à 92%', value: '2.30', threshold: '2.50' },
    { type: 'anomaly', severity: 'high', message: 'Pic +150%', value: '2800', threshold: '1100' },
    { type: 'info', severity: 'low', message: 'Test basse priorité', value: '500', threshold: '1000' }
  ];

  for (const t of tests) {
    await sendAlertEmail(t);
    await new Promise(r => setTimeout(r, 2500));
  }
  res.json({ success: true, count: tests.length });
});

module.exports = router;