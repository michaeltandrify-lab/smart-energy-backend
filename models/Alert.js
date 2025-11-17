const db = require('../config/db');

const Alert = {
  findAll: (callback) => db.query('SELECT * FROM alerts ORDER BY triggered_at DESC', callback),
  create: (data, callback) => {
    const sql = `
      INSERT INTO alerts (alert_type, severity, message, value, threshold, triggered_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `;
    db.query(sql, [
      data.alert_type,
      data.severity,
      data.message,
      data.value,
      data.threshold,
      data.triggered_at || new Date()
    ], callback);
  },
  update: (id, is_read, callback) =>
    db.query('UPDATE alerts SET is_read = ? WHERE id = ?', [is_read, id], callback),
  delete: (id, callback) =>
    db.query('DELETE FROM alerts WHERE id = ?', [id], callback)
};

module.exports = Alert;
