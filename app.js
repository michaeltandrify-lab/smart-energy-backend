const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const nodemailer = require('nodemailer');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());
app.use(cors());

// Configuration MySQL
const connection = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'energy_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

const db = connection.promise();

// Configuration Email
const emailTransporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

const ALERT_EMAIL = process.env.ALERT_EMAIL;

// Vérification de la connexion MySQL
connection.getConnection((err, conn) => {
  if (err) {
    console.error('❌ Erreur MySQL:', err);
    process.exit(1);
  }
  console.log('✅ MySQL Connecté avec succès');
  if (conn) conn.release();
});

// Vérification de la configuration email
emailTransporter.verify((error) => {
  if (error) {
    console.error('❌ Erreur configuration email:', error);
  } else {
    console.log('✅ Service email configuré avec succès');
    console.log(`📧 Emails d'alerte seront envoyés à: ${ALERT_EMAIL}`);
  }
});

// === FONCTIONS EMAIL ===
async function sendAlertEmail(alertType, severity, message, value, threshold) {
  try {
    const severityColors = {
      'high': '#e74c3c',
      'medium': '#f39c12', 
      'low': '#3498db'
    };

    const severityIcons = {
      'high': '🔴',
      'medium': '🟠',
      'low': '🔵'
    };

    const subject = `${severityIcons[severity]} Alerte Énergie - ${severity.toUpperCase()} - ${alertType}`;
    
    const emailBody = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333; }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; color: white; text-align: center; }
          .content { padding: 30px; background: #f8f9fa; }
          .alert-box { background: white; padding: 25px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); margin: 20px 0; }
          .severity-high { border-left: 5px solid #e74c3c; }
          .severity-medium { border-left: 5px solid #f39c12; }
          .severity-low { border-left: 5px solid #3498db; }
          .detail-row { display: flex; justify-content: space-between; margin: 10px 0; padding: 8px; background: #f8f9fa; border-radius: 5px; }
          .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
          .value { font-weight: bold; color: #2c3e50; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>🚨 Alerte Énergétique</h1>
          <p>Système de Surveillance Intelligent</p>
        </div>
        
        <div class="content">
          <div class="alert-box severity-${severity}">
            <h2 style="color: ${severityColors[severity]}; margin-top: 0;">
              ${severityIcons[severity]} Alerte ${severity.toUpperCase()}
            </h2>
            
            <div style="background: ${severityColors[severity]}20; padding: 15px; border-radius: 8px; margin: 15px 0;">
              <p style="margin: 0; font-size: 16px; font-weight: bold;">${message}</p>
            </div>
            
            <div class="detail-row">
              <span>Type d'alerte:</span>
              <span class="value">${alertType}</span>
            </div>
            <div class="detail-row">
              <span>Valeur actuelle:</span>
              <span class="value">${value}</span>
            </div>
            <div class="detail-row">
              <span>Seuil déclencheur:</span>
              <span class="value">${threshold}</span>
            </div>
            <div class="detail-row">
              <span>Niveau de sévérité:</span>
              <span style="color: ${severityColors[severity]}; font-weight: bold;">${severity.toUpperCase()}</span>
            </div>
            <div class="detail-row">
              <span>Heure de détection:</span>
              <span class="value">${new Date().toLocaleString('fr-FR')}</span>
            </div>
          </div>
          
          <div style="text-align: center; margin-top: 25px;">
            <a href="http://localhost:3000" style="background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">
              📊 Voir le Dashboard
            </a>
          </div>
        </div>
        
        <div class="footer">
          <p>Cet email a été généré automatiquement par le système de surveillance énergétique.</p>
          <p>© 2024 Energy Monitoring System. Tous droits réservés.</p>
        </div>
      </body>
      </html>
    `;

    const mailOptions = {
      from: `"Système Énergie" <${process.env.EMAIL_USER}>`,
      to: ALERT_EMAIL,
      subject: subject,
      html: emailBody,
      text: `Alerte ${severity.toUpperCase()} - ${alertType}\n\nMessage: ${message}\nValeur: ${value}\nSeuil: ${threshold}\nHeure: ${new Date().toLocaleString('fr-FR')}`
    };

    const info = await emailTransporter.sendMail(mailOptions);
    console.log(`✅ Email d'alerte envoyé à ${ALERT_EMAIL} (ID: ${info.messageId})`);
    return true;
  } catch (error) {
    console.error('❌ Erreur envoi email:', error);
    return false;
  }
}

// === FONCTION D'ALERTE ===
async function checkAndCreateAlert(type, message, value, threshold, severity = 'medium') {
  try {
    const sql = `INSERT INTO alerts (alert_type, severity, message, value, threshold, triggered_at, is_read)
                 VALUES (?, ?, ?, ?, ?, NOW(), 0)`;
    const [result] = await db.query(sql, [type, severity, message, value, threshold]);

    console.log(`🚨 Nouvelle alerte créée: ${type} - ${severity} - ${message}`);

    // Envoyer un email pour les alertes importantes
    if (severity === 'high' || severity === 'medium') {
      setTimeout(async () => {
        const emailSent = await sendAlertEmail(type, severity, message, value, threshold);
        if (emailSent) {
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

// === ROUTE DE TEST EMAIL ===
app.post('/api/test-email', async (req, res) => {
  try {
    const { type = 'test', severity = 'medium', message, value, threshold } = req.body;

    const testMessage = message || 'Ceci est un test du système d\'alerte par email';
    const testValue = value || '2500';
    const testThreshold = threshold || '2000';

    console.log('📧 Test d\'email en cours...');

    const emailSent = await sendAlertEmail(
      type, 
      severity, 
      testMessage, 
      testValue, 
      testThreshold
    );

    if (emailSent) {
      res.json({ 
        success: true, 
        message: '✅ Email de test envoyé avec succès!',
        details: {
          to: ALERT_EMAIL,
          type: type,
          severity: severity,
          message: testMessage
        }
      });
    } else {
      res.status(500).json({ 
        success: false, 
        error: 'Échec de l\'envoi de l\'email' 
      });
    }
  } catch (error) {
    console.error('❌ Erreur test email:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// === ROUTE POUR TESTER TOUS LES TYPES D'ALERTES ===
app.post('/api/test-all-alerts', async (req, res) => {
  try {
    const tests = [
      {
        type: 'threshold',
        severity: 'high',
        message: 'Puissance dépassée: 3500W > 3000W',
        value: '3500',
        threshold: '3000'
      },
      {
        type: 'cost',
        severity: 'medium', 
        message: 'Budget quotidien à 90%',
        value: '2.25',
        threshold: '2.50'
      },
      {
        type: 'anomaly',
        severity: 'high',
        message: 'Pic de consommation détecté: +120%',
        value: '2200',
        threshold: '1000'
      },
      {
        type: 'power_peak',
        severity: 'high',
        message: 'Pic de puissance détecté: 3600W',
        value: '3600',
        threshold: '3000'
      }
    ];

    const results = [];

    for (const test of tests) {
      console.log(`🧪 Test alerte: ${test.type} - ${test.severity}`);
      const emailSent = await sendAlertEmail(
        test.type,
        test.severity, 
        test.message,
        test.value,
        test.threshold
      );
      
      results.push({
        type: test.type,
        severity: test.severity,
        emailSent: emailSent,
        message: emailSent ? '✅ Email envoyé' : '❌ Échec envoi'
      });

      // Pause entre les envois
      await new Promise(resolve => setTimeout(resolve, 2000));
    }

    res.json({
      success: true,
      message: 'Tests d\'alertes complétés',
      results: results
    });

  } catch (error) {
    console.error('❌ Erreur tests alertes:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// === ROUTES PRINCIPALES ===

// POST logs + alertes
app.post('/api/logs', async (req, res) => {
  try {
    const {
      vrms, irms, real_power, apparent_power, power_factor, delta_kwh, 
      peak_power, avg_power, min_power, device_id = null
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
        vrms, irms, real_power, apparent_power, power_factor,
        peak_power, avg_power, min_power
      ) VALUES (?, NOW(), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      device_id, delta_kwh, real_power || 0, cost, is_peak_hour,
      vrms || null, irms || null, real_power || null, apparent_power || null, power_factor || null,
      peak_power || null, avg_power || null, min_power || null
    ]);

    // === ALERTES ===
    
    // Alerte puissance instantanée
    if (real_power > settings.power_threshold) {
      await checkAndCreateAlert(
        'threshold', 
        `Puissance élevée: ${real_power.toFixed(0)}W > ${settings.power_threshold}W`, 
        real_power.toFixed(0), 
        settings.power_threshold, 
        'high'
      );
    }

    // Alerte puissance moyenne (sur 5 minutes)
    if (avg_power > settings.power_threshold * 0.8) {
      await checkAndCreateAlert(
        'power_trend', 
        `Puissance moyenne élevée: ${avg_power.toFixed(0)}W (80% du seuil)`, 
        avg_power.toFixed(0), 
        (settings.power_threshold * 0.8).toFixed(0), 
        'medium'
      );
    }

    // Alerte pic de puissance
    if (peak_power > settings.power_threshold * 1.2) {
      await checkAndCreateAlert(
        'power_peak', 
        `Pic de puissance: ${peak_power.toFixed(0)}W > ${(settings.power_threshold * 1.2).toFixed(0)}W`, 
        peak_power.toFixed(0), 
        (settings.power_threshold * 1.2).toFixed(0), 
        'high'
      );
    }

    const today = now.toISOString().split('T')[0];
    const [daily] = await db.query('SELECT SUM(cost) as total FROM consumption_logs WHERE DATE(timestamp) = ?', [today]);
    const dailyCost = daily[0]?.total || 0;
    
    if (dailyCost > settings.daily_budget) {
      await checkAndCreateAlert(
        'cost', 
        `Budget quotidien dépassé: ${dailyCost.toFixed(2)}€ > ${settings.daily_budget}€`, 
        dailyCost.toFixed(2), 
        settings.daily_budget, 
        'high'
      );
    } else if (dailyCost > settings.daily_budget * 0.85) {
      const percent = ((dailyCost / settings.daily_budget) * 100).toFixed(0);
      await checkAndCreateAlert(
        'cost', 
        `Budget quotidien à ${percent}% (${dailyCost.toFixed(2)}€/${settings.daily_budget}€)`, 
        dailyCost.toFixed(2), 
        settings.daily_budget, 
        'medium'
      );
    }

    const [lastTwo] = await db.query('SELECT real_power FROM consumption_logs ORDER BY timestamp DESC LIMIT 2');
    if (lastTwo.length === 2 && lastTwo[0].real_power > lastTwo[1].real_power * 1.8) {
      const increase = ((lastTwo[0].real_power / lastTwo[1].real_power - 1) * 100).toFixed(0);
      await checkAndCreateAlert(
        'anomaly', 
        `Pic de consommation: +${increase}% (${lastTwo[0].real_power}W vs ${lastTwo[1].real_power}W)`, 
        lastTwo[0].real_power, 
        lastTwo[1].real_power, 
        'high'
      );
    }

    res.json({ 
      success: true, 
      cost: cost, 
      daily_cost: dailyCost,
      power_stats: {
        current: real_power,
        average: avg_power,
        peak: peak_power,
        min: min_power
      }
    });
  } catch (err) {
    console.error('Erreur logs:', err);
    res.status(500).json({ error: err.message });
  }
});

// NOUVELLE ROUTE POUR ANALYSE DE PUISSANCE
app.get('/api/power-analysis', async (req, res) => {
  try {
    const { period = '1h' } = req.query; // 1h, 24h, 7d
    
    let interval = '1 HOUR';
    let groupFormat = '%Y-%m-%d %H:%i:00';
    
    switch(period) {
      case '24h':
        interval = '24 HOUR';
        groupFormat = '%Y-%m-%d %H:00:00';
        break;
      case '7d':
        interval = '7 DAY';
        groupFormat = '%Y-%m-%d 00:00:00';
        break;
    }

    const [powerData] = await db.query(`
      SELECT 
        DATE_FORMAT(timestamp, ?) as time_group,
        AVG(real_power) as avg_power,
        MAX(real_power) as max_power,
        MIN(real_power) as min_power,
        AVG(peak_power) as avg_peak,
        AVG(avg_power) as trend_avg,
        COUNT(*) as readings
      FROM consumption_logs 
      WHERE timestamp >= DATE_SUB(NOW(), INTERVAL ${interval})
        AND real_power IS NOT NULL
      GROUP BY time_group
      ORDER BY time_group
    `, [groupFormat]);

    // Statistiques globales
    const [stats] = await db.query(`
      SELECT 
        AVG(real_power) as overall_avg,
        MAX(real_power) as overall_max,
        MIN(real_power) as overall_min,
        MAX(peak_power) as historical_peak,
        AVG(power_factor) as avg_power_factor,
        COUNT(*) as total_readings
      FROM consumption_logs 
      WHERE timestamp >= DATE_SUB(NOW(), INTERVAL ${interval})
    `);

    res.json({
      period,
      power_data: powerData,
      statistics: stats[0] || {},
      summary: {
        current_trend: powerData.length > 1 ? 
          powerData[powerData.length - 1].avg_power - powerData[0].avg_power : 0,
        data_points: powerData.length
      }
    });
  } catch (err) {
    console.error('Erreur analyse puissance:', err);
    res.status(500).json({ error: err.message });
  }
});

// ROUTE POUR ALERTES DE PUISSANCE
app.get('/api/power-alerts', async (req, res) => {
  try {
    const [alerts] = await db.query(`
      SELECT * FROM alerts 
      WHERE alert_type IN ('threshold', 'power_trend', 'power_peak')
      ORDER BY triggered_at DESC 
      LIMIT 50
    `);
    res.json(alerts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// === ROUTES EXISTANTES ===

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
    res.json(results.reverse());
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

// Route pour vérifier la configuration
app.get('/api/status', async (req, res) => {
  try {
    // Test MySQL
    const [dbResult] = await db.query('SELECT 1 as test');
    const dbStatus = dbResult[0].test === 1 ? '✅ Connecté' : '❌ Erreur';

    // Test Email
    let emailStatus = '❌ Non testé';
    try {
      await emailTransporter.verify();
      emailStatus = '✅ Configuré';
    } catch (emailError) {
      emailStatus = '❌ Erreur configuration';
    }

    res.json({
      server: '✅ En ligne',
      database: dbStatus,
      email: emailStatus,
      alert_email: ALERT_EMAIL,
      environment: process.env.NODE_ENV || 'development'
    });
  } catch (error) {
    res.status(500).json({ 
      server: '✅ En ligne',
      database: '❌ Erreur',
      email: '❌ Erreur',
      error: error.message 
    });
  }
});

app.listen(port, () => {
  console.log(`🚀 API Energy Monitor sur http://localhost:${port}`);
  console.log(`📧 Emails d'alerte: ${ALERT_EMAIL}`);
  console.log(`⚡ Analyse de puissance: GET http://localhost:${port}/api/power-analysis`);
  console.log(`🔧 Testez les emails: POST http://localhost:${port}/api/test-email`);
});