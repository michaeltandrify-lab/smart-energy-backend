const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

transporter.verify()
  .then(() => console.log('✅ Email (Gmail) prêt'))
  .catch(err => console.error('❌ Email config invalide:', err.message));

module.exports = transporter;