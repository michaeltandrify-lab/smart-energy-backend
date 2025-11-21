// Middleware global de gestion d'erreurs
const errorHandler = (err, req, res, next) => {
  console.error('Erreur serveur:', err.stack || err);

  const status = err.status || err.statusCode || 500;
  const message = err.message || 'Erreur interne du serveur';

  res.status(status).json({
    success: false,
    error: message,
    // En production, tu peux retirer stack si NODE_ENV !== 'development'
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};

module.exports = { errorHandler };