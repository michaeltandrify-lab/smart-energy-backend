const transporter = require('../config/email');

const severityMap = {
  high: { color: '#e74c3c', icon: '🔴', label: 'CRITIQUE' },
  medium: { color: '#f39c12', icon: '🟠', label: 'MOYENNE' },
  low: { color: '#3498db', icon: '🔵', label: 'FAIBLE' }
};

async function sendAlertEmail({ type, severity = 'medium', message, value, threshold }) {
  const s = severityMap[severity] || severityMap.medium;

  const html = `
<!DOCTYPE html>
<html><head><meta charset="utf-8">
<style>
  body {font-family: Arial, sans-serif; background:#f6f9fc; margin:0; padding:20px;}
  .card {max-width:600px; margin:auto; background:white; border-radius:12px; overflow:hidden; box-shadow:0 10px 30px rgba(0,0,0,0.1);}
  .header {background:linear-gradient(135deg,#667eea,#764ba2); color:white; padding:30px; text-align:center;}
  .body {padding:30px;}
  .alert {border-left:6px solid ${s.color}; background:#f8f9fa; padding:20px; border-radius:8px;}
  .row {display:flex; justify-content:space-between; padding:10px 0; font-size:15px;}
  .label {font-weight:bold; color:#2c3e50;}
  .value {color:${s.color}; font-weight:bold;}
  .btn {display:inline-block; background:#667eea; color:white; padding:14px 32px; text-decoration:none; border-radius:8px; margin-top:20px;}
  .footer {text-align:center; padding:20px; color:#95a5a6; font-size:12px;}
</style>
</head>
<body>
<div class="card">
  <div class="header"><h1>🚨 Alerte Énergétique</h1><p>Système de surveillance intelligent</p></div>
  <div class="body">
    <div class="alert">
      <h2 style="color:${s.color}; margin-top:0">${s.icon} ${s.label}</h2>
      <p style="font-size:17px; font-weight:bold; margin:15px 0">${message}</p>
      <div class="row"><span class="label">Type</span><span class="value">${type}</span></div>
      <div class="row"><span class="label">Valeur actuelle</span><span class="value">${value}</span></div>
      <div class="row"><span class="label">Seuil</span><span class="value">${threshold}</span></div>
      <div class="row"><span class="label">Détectée le</span><span class="value">${new Date().toLocaleString('fr-FR')}</span></div>
    </div>
    <div style="text-align:center">
      <a href="http://localhost:3000" class="btn">📊 Voir le Dashboard</a>
    </div>
  </div>
  <div class="footer">Email automatique • © 2025 Energy Monitor</div>
</div>
</body></html>`;

  try {
    const info = await transporter.sendMail({
      from: `"Energy Monitor" <${process.env.EMAIL_USER}>`,
      to: process.env.ALERT_EMAIL,
      subject: `${s.icon} Alerte ${s.label} - ${type}`,
      html,
      text: `${message} | Valeur: ${value} | Seuil: ${threshold}`
    });
    console.log(`✅ Email envoyé → ${info.messageId}`);
    return true;
  } catch (err) {
    console.error('❌ Échec envoi email:', err.message);
    return false;
  }
}

module.exports = { sendAlertEmail };