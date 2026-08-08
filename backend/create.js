
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./src/models/User');

mongoose.connect(process.env.MONGO_URI).then(async () => {
  const email = 'admin@streamwa.local';
  const password = 'Admin' + Math.random().toString(36).slice(-8) + '!';

  const existing = await User.findOne({ email });
  if (existing) {
    existing.password = password;
    existing.role = 'admin';
    await existing.save();
    console.log('UPDATED', email, password);
  } else {
    await User.create({ name: 'Admin StreamWA', email, password, role: 'admin' });
    console.log('CREATED', email, password);
  }
  process.exit(0);
});
