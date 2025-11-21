const db = require('../config/database');
const { createAlert } = require('../services/alertService');
const { getToday } = require('../utils/dateUtils');

const postLog = async (req, res) => {
  try {
    const { vrms, irms, real_power, apparent_power, power_factor, delta_kwh, device_id } = req.body;

    if (typeof delta_kwh !== 'number' || delta_kwh < 0) {
      return res.status(400).json({ error: 'delta_kwh invalide' });
    }

    const [settingsRow] = await db.query('SELECT * FROM settings WHERE id = 1');
    const settings = settingsRow[0] || {
      peak_hour_rate: 0.170,
      off_peak_rate: 0.130,
      power_threshold: 3000,
      daily_budget: 2.50
    };

    const hour = new Date().getHours();
    const isPeak = hour >= 8 && hour < 22;
    const rate = isPeak ? settings.peak_hour_rate : settings.off_peak_rate;
    const cost = delta_kwh * rate;

    await db.query(`
      INSERT INTO consumption_logs 
      (device_id, consumption_kwh, power_w, cost, is_peak_hour, vrms, irms, real_power, apparent_power, power_factor)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [device_id || null, delta_kwh, real_power || 0, cost, isPeak ? 1 : 0, vrms || null, irms || null, real_power || null, apparent_power || null, power_factor || null]);

    // === ALERTES ===
    if (real_power > settings.power_threshold) {
      await createAlert('threshold', `Puissance dépassée: ${real_power}W`, real_power, settings.power_threshold, 'high');
    }

    const today = getToday();
    const [daily] = await db.query('SELECT SUM(cost) as total FROM consumption_logs WHERE DATE(timestamp) = ?', [today]);
    const dailyCost = parseFloat(daily[0]?.total || 0).toFixed(2);

    if (dailyCost > settings.daily_budget) {
      await createAlert('cost', `Budget dépassé: ${dailyCost}€`, dailyCost, settings.daily_budget, 'high');
    } else if (dailyCost > settings.daily_budget * 0.85) {
      const percent = Math.round((dailyCost / settings.daily_budget) * 100);
      await createAlert('cost', `Budget à ${percent}%`, dailyCost, settings.daily_budget, 'medium');
    }

    // Pic de conso
    const [lastTwo] = await db.query('SELECT real_power FROM consumption_logs ORDER BY timestamp DESC LIMIT 2');
    if (lastTwo.length === 2 && lastTwo[0].real_power > lastTwo[1].real_power * 1.8) {
      const increase = Math.round((lastTwo[0].real_power / lastTwo[1].real_power - 1) * 100);
      await createAlert('anomaly', `Pic détecté +${increase}%`, lastTwo[0].real_power, lastTwo[1].real_power, 'high');
    }

    res.json({ success: true, cost: parseFloat(cost.toFixed(4)), daily_cost: dailyCost });
  } catch (err) {
    console.error('Erreur POST /logs:', err);
    res.status(500).json({ error: err.message });
  }
};

const getLogs = async (req, res) => {
  try {
    const { start, end, limit = 100 } = req.query;
    let sql = 'SELECT * FROM consumption_logs ORDER BY timestamp DESC LIMIT ?';
    let params = [parseInt(limit)];

    if (start && end) {
      sql = 'SELECT * FROM consumption_logs WHERE timestamp >= ? AND timestamp <= ? ORDER BY timestamp DESC';
      params = [start, end];
    }

    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { postLog, getLogs };