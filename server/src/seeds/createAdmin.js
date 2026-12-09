require('dotenv').config();

const User = require('../models/User');
const { connectDB, disconnectDB } = require('../config/db');

async function createAdmin() {
  try {
    if (process.env.USE_IN_MEMORY_DB === 'true') {
      throw new Error(
        'Admin creation blocked: USE_IN_MEMORY_DB must be false.'
      );
    }

    await connectDB();

    const email = 'admin@civiclens.com';
    const password = 'CivicLens@2026';

    let admin = await User.findOne({ email });

    const passwordHash = await User.hashPassword(password);

    if (admin) {
      admin.name = 'CivicLens Administrator';
      admin.passwordHash = passwordHash;
      admin.role = 'admin';
      admin.isActive = true;

      await admin.save();

      console.log('Existing admin account updated.');
    } else {
      await User.create({
        name: 'CivicLens Administrator',
        email,
        passwordHash,
        role: 'admin',
        isActive: true
      });

      console.log('Admin account created.');
    }

    console.log('Admin email:', email);
    console.log('Admin password reset successfully.');

  } catch (error) {
    console.error('Admin creation failed:', error.message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}

createAdmin();