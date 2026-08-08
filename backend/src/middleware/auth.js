const jwt = require('jsonwebtoken');
const asyncHandler = require('express-async-handler');
const User = require('../models/User');

// Vérifie le JWT et attache l'utilisateur à req.user
const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    res.status(401);
    throw new Error('Non autorisé, token manquant');
  }

  const token = header.split(' ')[1];
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    res.status(401);
    throw new Error('Non autorisé, token invalide');
  }

  req.user = await User.findById(decoded.id);
  if (!req.user) {
    res.status(401);
    throw new Error('Utilisateur introuvable');
  }

  // Revérifié à chaque requête (pas seulement à la connexion) : un blocage
  // décidé par un admin doit couper l'accès immédiatement, même si le JWT
  // émis avant le blocage est encore valide pour plusieurs jours.
  if (req.user.status === 'blocked') {
    res.status(403);
    throw new Error('Compte bloqué. Contactez le support.');
  }

  next();
});

// À utiliser après `protect` pour restreindre aux admins (upload, gestion catalogue)
const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') return next();
  res.status(403);
  throw new Error("Accès refusé : réservé aux administrateurs");
};

module.exports = { protect, adminOnly };
