/**
 * Run once to seed an admin user:
 *   node scripts/createAdmin.js
 */

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const User = require('../models/User');

const ADMIN = {
  name:     'Admin',
  email:    'admin@novashop.com',
  password: 'Admin@1234',
  role:     'admin',
};

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB');

  const existing = await User.findOne({ email: ADMIN.email });
  if (existing) {
    console.log(`Admin already exists: ${ADMIN.email}`);
    process.exit(0);
  }

  await User.create(ADMIN);
  console.log(`Admin created — email: ${ADMIN.email}  password: ${ADMIN.password}`);
  process.exit(0);
})().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
