const db = require('../config/database');
const { sendAlertEmail } = require('./emailService');

async function createAlert(type, message, value, threshold, severity = 'medium') {
  try {
    const [result] = await db.query(
      `INSERT INTO alerts (alert_type, severity, message, value, threshold, triggered_at, is_read)
       VALUES (?, ?, ?, ?, ?, NOW(), 0)`,
      [type, severity, message, value, threshold]
    );

    console.log(`🚨 Alerte [${severity.toUpperCase()}] ${type}: ${message}`);

    if (['high', 'medium'].includes(severity)) {
      setTimeout(async () => {
        const sent = await sendAlertEmail({ type, severity, message, value, threshold });
        if (sent) {
          await db.query('UPDATE alerts SET email_sent = 1 WHERE id = ?', [result.insertId]);
        }
      }, 1000);
    }

    return result.insertId;
  } catch (err) {
    console.error('❌ Erreur création alerte:', err);
    throw err;
  }
}

module.exports = { createAlert };