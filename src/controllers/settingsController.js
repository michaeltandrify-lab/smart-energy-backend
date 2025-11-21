const db = require('../config/database');

const getSettings = async (req, res) => {
  const [rows] = await db.query('SELECT * FROM settings WHERE id = 1');
  res.json(rows[0] || {
    peak_hour_rate: 0.170, off_peak_rate: 0.130,
    power_threshold: 3000, daily_budget: 2.50,
    weekly_budget: 17, monthly_budget: 68
  });
};

const updateSettings = async (req, res) => {
  const { peak_hour_rate, off_peak_rate, power_threshold, daily_budget, weekly_budget, monthly_budget } = req.body;
  await db.query(`
    INSERT INTO settings (id, peak_hour_rate, off_peak_rate, power_threshold, daily_budget, weekly_budget, monthly_budget)
    VALUES (1, ?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE
    peak_hour_rate = ?, off_peak_rate = ?, power_threshold = ?, daily_budget = ?, weekly_budget = ?, monthly_budget = ?
  `, [peak_hour_rate, off_peak_rate, power_threshold, daily_budget, weekly_budget, monthly_budget,
      peak_hour_rate, off_peak_rate, power_threshold, daily_budget, weekly_budget, monthly_budget]);

  res.json({ success: true });
};

module.exports = { getSettings, updateSettings };