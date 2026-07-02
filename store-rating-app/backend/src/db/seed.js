require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('../config/db');

async function seed() {
  const name = process.env.ADMIN_NAME || 'System Administrator Account';
  const email = process.env.ADMIN_EMAIL || 'admin@storerating.com';
  const password = process.env.ADMIN_PASSWORD || 'Admin@1234';
  const address = process.env.ADMIN_ADDRESS || 'Head Office, Platform Admin Address';

  try {
    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length > 0) {
      console.log('ℹ️  Admin user already exists, skipping seed.');
      return;
    }

    const hashed = await bcrypt.hash(password, 10);
    await pool.query(
      `INSERT INTO users (name, email, password, address, role)
       VALUES ($1, $2, $3, $4, 'ADMIN')`,
      [name, email, hashed, address]
    );
    console.log('✅ Default admin user created:');
    console.log(`   Email:    ${email}`);
    console.log(`   Password: ${password}`);
  } catch (err) {
    console.error('❌ Seeding failed:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

seed();
