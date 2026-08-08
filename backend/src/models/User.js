const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: { type: String, required: true, minlength: 6, select: false },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    // Préférence persistée pour ne pas re-forcer le choix à chaque session
    dataSaverMode: { type: Boolean, default: false },

    // Blocage de compte (litige, abus). Vérifié à CHAQUE requête authentifiée
    // (voir middleware/auth.js) — contrairement au rôle, ça doit prendre
    // effet immédiatement, pas seulement à l'expiration du JWT.
    status: { type: String, enum: ['active', 'blocked'], default: 'active' },
    blockedReason: { type: String, default: '' },
    blockedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

module.exports = mongoose.model('User', userSchema);
