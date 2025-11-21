const db = require('../config/database');
const transporter = require('../config/email');

const getStatus = async (req, res) => {
  let dbStatus = '❌';
  let emailStatus = '❌';

  try { await db.query('SELECT 1'); dbStatus = '✅'; } catch {}
  try { await transporter.verify(); emailStatus = '✅'; } catch {}

  res.json({
    server: '✅ En ligne',
    database: dbStatus,
    email: emailStatus,
    alert_email: process.env.ALERT_EMAIL,
    timestamp: new Date().toLocaleString('fr-FR')
  });
};

module.exports = { getStatus };