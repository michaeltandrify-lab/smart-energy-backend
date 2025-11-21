const db = require('../config/database');

const getAlerts = async (req, res) => {
  const [rows] = await db.query('SELECT * FROM alerts ORDER BY triggered_at DESC');
  res.json(rows);
};

const markAsRead = async (req, res) => {
  const { id } = req.params;
  await db.query('UPDATE alerts SET is_read = 1 WHERE id = ?', [id]);
  res.json({ success: true });
};

const deleteAlert = async (req, res) => {
  const { id } = req.params;
  await db.query('DELETE FROM alerts WHERE id = ?', [id]);
  res.json({ success: true });
};

module.exports = { getAlerts, markAsRead, deleteAlert };