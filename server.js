const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');

const app = express();
const port = 3000;

app.use(express.json());
app.use(cors());

const connection = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'energy_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

const db = connection.promise();

connection.getConnection((err, conn) => {
  if (err) {
    console.error('Erreur MySQL:', err);
    process.exit(1);
  }
  console.log('MySQL Connecté');
  if (conn) conn.release();
});

// === FONCTION D'ALERTE ===
async function checkAndCreateAlert(type, message, value, threshold, severity = 'medium') {
  try {
    const sql = `INSERT INTO alerts (alert_type, severity, message, value, threshold, triggered_at, is_read)
                 VALUES (?, ?, ?, ?, ?, NOW(), 0)`;
    await db.query(sql, [type, severity, message, value, threshold]);
  } catch (err) {
    console.error('Erreur alerte:', err);
  }
}

// POST logs + alertes
app.post('/api/logs', async (req, res) => {
  try {
    const {
      vrms, irms, real_power, apparent_power, power_factor, delta_kwh, device_id = null
    } = req.body;

    if (typeof delta_kwh !== 'number' || delta_kwh < 0) {
      return res.status(400).json({ error: 'delta_kwh invalide' });
    }

    const now = new Date();
    const hour = now.getHours();
    const is_peak_hour = (hour >= 8 && hour < 22) ? 1 : 0;

    // RÉCUPÈRE SETTINGS
    const [settingsRows] = await db.query('SELECT * FROM settings WHERE id = 1');
    const settings = settingsRows[0] || {
      peak_hour_rate: 0.170, off_peak_rate: 0.130, power_threshold: 3000, daily_budget: 2.50
    };

    const rate = is_peak_hour ? settings.peak_hour_rate : settings.off_peak_rate;
    const cost = delta_kwh * rate;

    // INSERT LOG
    await db.query(`
      INSERT INTO consumption_logs (
        device_id, timestamp, consumption_kwh, power_w, cost, is_peak_hour,
        vrms, irms, real_power, apparent_power, power_factor
      ) VALUES (?, NOW(), ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      device_id, delta_kwh, real_power || 0, cost, is_peak_hour,
      vrms || null, irms || null, real_power || null, apparent_power || null, power_factor || null
    ]);

    // === ALERTES ===
    if (real_power > settings.power_threshold) {
      await checkAndCreateAlert('threshold', `Puissance > ${settings.power_threshold}W`, real_power, settings.power_threshold, 'high');
    }

    const today = now.toISOString().split('T')[0];
    const [daily] = await db.query('SELECT SUM(cost) as total FROM consumption_logs WHERE DATE(timestamp) = ?', [today]);
    const dailyCost = daily[0]?.total || 0;
    if (dailyCost > settings.daily_budget * 0.85) {
      const percent = ((dailyCost / settings.daily_budget) * 100).toFixed(0);
      await checkAndCreateAlert('cost', `Budget à ${percent}%`, dailyCost, settings.daily_budget, dailyCost > settings.daily_budget ? 'high' : 'medium');
    }

    const [lastTwo] = await db.query('SELECT real_power FROM consumption_logs ORDER BY timestamp DESC LIMIT 2');
    if (lastTwo.length === 2 && lastTwo[0].real_power > lastTwo[1].real_power * 1.8) {
      const increase = ((lastTwo[0].real_power / lastTwo[1].real_power - 1) * 100).toFixed(0);
      await checkAndCreateAlert('anomaly', `Pic +${increase}%`, lastTwo[0].real_power, lastTwo[1].real_power, 'high');
    }

    res.json({ success: true });
  } catch (err) {
    console.error('Erreur logs:', err);
    res.status(500).json({ error: err.message });
  }
});

// === AUTRES ENDPOINTS (inchangés) ===
app.get('/api/logs', async (req, res) => {
  try {
    const { start, end } = req.query;
    let sql = 'SELECT * FROM consumption_logs ORDER BY timestamp DESC';
    let params = [];
    if (start && end) {
      sql = 'SELECT * FROM consumption_logs WHERE timestamp >= ? AND timestamp <= ? ORDER BY timestamp DESC';
      params = [start, end];
    }
    const [results] = await db.query(sql, params);
    res.json(results);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/devices', async (req, res) => {
  const [results] = await db.query('SELECT * FROM devices ORDER BY name');
  res.json(results);
});

app.get('/api/alerts', async (req, res) => {
  const [results] = await db.query('SELECT * FROM alerts ORDER BY triggered_at DESC');
  res.json(results);
});

app.put('/api/alerts/:id', async (req, res) => {
  const { id } = req.params;
  const { is_read } = req.body;
  await db.query('UPDATE alerts SET is_read = ? WHERE id = ?', [is_read ? 1 : 0, id]);
  res.json({ success: true });
});

app.delete('/api/alerts/:id', async (req, res) => {
  const { id } = req.params;
  await db.query('DELETE FROM alerts WHERE id = ?', [id]);
  res.json({ success: true });
});

app.get('/api/forecasts', async (req, res) => {
  const [results] = await db.query('SELECT * FROM forecasts ORDER BY forecast_date');
  res.json(results);
});

app.get('/api/consumption_targets', async (req, res) => {
  const [results] = await db.query('SELECT * FROM consumption_targets');
  res.json(results);
});

app.get('/api/settings', async (req, res) => {
  const [rows] = await db.query('SELECT * FROM settings WHERE id = 1');
  res.json(rows[0] || {
    peak_hour_rate: 0.170, off_peak_rate: 0.130, power_threshold: 3000,
    daily_budget: 2.50, weekly_budget: 17.00, monthly_budget: 68.00
  });
});

app.put('/api/settings', async (req, res) => {
  const { peak_hour_rate, off_peak_rate, power_threshold, daily_budget, weekly_budget, monthly_budget } = req.body;
  const sql = `UPDATE settings SET 
               peak_hour_rate = ?, off_peak_rate = ?, power_threshold = ?, 
               daily_budget = ?, weekly_budget = ?, monthly_budget = ?
               WHERE id = 1`;
  await db.query(sql, [peak_hour_rate, off_peak_rate, power_threshold, daily_budget, weekly_budget, monthly_budget]);
  res.json({ success: true });
});

app.get('/api/realtime', async (req, res) => {
  try {
    const { limit = 30 } = req.query;
    const [results] = await db.query(
      'SELECT * FROM consumption_logs ORDER BY timestamp DESC LIMIT ?',
      [parseInt(limit)]
    );
    res.json(results.reverse()); // Inverser pour ordre chronologique
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/current-power', async (req, res) => {
  try {
    const [results] = await db.query(
      'SELECT * FROM consumption_logs ORDER BY timestamp DESC LIMIT 1'
    );
    res.json(results[0] || null);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(port, () => {
  console.log(`API sur http://localhost:${port}`);
});