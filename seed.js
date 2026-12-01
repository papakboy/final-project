// Creates sample users with bcrypt-hashed passwords.  Run once:  npm run seed
require('dotenv').config();
const bcrypt = require('bcrypt');
const pool = require('./config/database');

(async () => {
  const users = [
    ['Admin', 'admin@example.com', 'admin123', 'admin'],
    ['Sample User', 'user@example.com', 'user123', 'user'],
  ];
  for (const [name, email, password, role] of users) {
    const hash = await bcrypt.hash(password, 10);
    await pool.query(
      `INSERT INTO users (name, email, password, role)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE name = VALUES(name), password = VALUES(password), role = VALUES(role)`,
      [name, email, hash, role]
    );
    console.log(`Seeded ${role}: ${email} / ${password}`);
  }
  await pool.end();
})().catch((e) => { console.error(e); process.exit(1); });
