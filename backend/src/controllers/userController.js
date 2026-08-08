const asyncHandler = require('express-async-handler');
const User = require('../models/User');
const { recordAudit } = require('../utils/audit');

// GET /api/users?search=&role=&status= (admin)
const listUsers = asyncHandler(async (req, res) => {
  const { search, role, status } = req.query;
  const filter = {};
  if (role) filter.role = role;
  if (status) filter.status = status;
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ];
  }

  const users = await User.find(filter).select('-password').sort({ createdAt: -1 }).limit(200);
  res.json(users);
});

// PATCH /api/users/:id/block (admin) — bloque ou débloque un compte en un clic
const setUserBlocked = asyncHandler(async (req, res) => {
  const { blocked, reason = '' } = req.body;
  const user = await User.findById(req.params.id);

  if (!user) {
    res.status(404);
    throw new Error('Utilisateur introuvable');
  }
  if (String(user._id) === String(req.user._id)) {
    res.status(400);
    throw new Error('Impossible de bloquer votre propre compte');
  }

  user.status = blocked ? 'blocked' : 'active';
  user.blockedReason = blocked ? reason : '';
  user.blockedAt = blocked ? new Date() : null;
  await user.save();

  await recordAudit(req, {
    action: blocked ? 'user.block' : 'user.unblock',
    targetType: 'User',
    targetId: user._id,
    reason,
    metadata: { email: user.email },
  });

  res.json({ id: user._id, status: user.status });
});

module.exports = { listUsers, setUserBlocked };
