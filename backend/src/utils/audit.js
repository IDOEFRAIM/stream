const AuditLog = require('../models/AuditLog');

// Appelée explicitement depuis les controllers qui exécutent une mutation
// privilégiée — jamais en middleware générique. `req` fournit l'acteur,
// l'IP et le user-agent ; le controller fournit le "quoi" et le "pourquoi".
// Volontairement non-bloquant pour la requête HTTP : un échec d'écriture du
// log ne doit jamais faire échouer l'action de modération elle-même.
async function recordAudit(req, { action, targetType, targetId, reason = '', metadata = {} }) {
  try {
    await AuditLog.create({
      actor: req.user._id,
      actorEmail: req.user.email,
      action,
      targetType,
      targetId,
      reason,
      metadata,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'] || '',
    });
  } catch (err) {
    console.error("Échec d'écriture de l'audit log :", err.message);
  }
}

module.exports = { recordAudit };
