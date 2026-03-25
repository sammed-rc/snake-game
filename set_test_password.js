require('dotenv').config();
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

async function setTestPassword() {
  const config = {
    host: process.env.MYSQL_HOST || '127.0.0.1',
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    database: 'snake',
    port: process.env.MYSQL_PORT ? Number(process.env.MYSQL_PORT) : 3306
  };

  const email = process.argv[2];
  const newPassword = process.argv[3] || 'password123';

  if (!email) {
    console.log('Usage: node set_test_password.js <email> [password]');
    console.log('Example: node set_test_password.js admin@evoting.com mypassword');
    process.exit(1);
  }

  try {
    const connection = await mysql.createConnection(config);
    
    // Check if user exists
    const [users] = await connection.query('SELECT username, email FROM users WHERE email = ?', [email]);
    
    if (users.length === 0) {
      console.log(`❌ User with email "${email}" not found`);
      console.log('\nAvailable users:');
      const [allUsers] = await connection.query('SELECT username, email FROM users');
      allUsers.forEach(u => console.log(`  - ${u.email} (${u.username})`));
      await connection.end();
      process.exit(1);
    }

    // Hash the new password
    const hash = await bcrypt.hash(newPassword, 10);
    
    // Update the password
    await connection.query('UPDATE users SET password_hash = ? WHERE email = ?', [hash, email]);
    
    console.log(`✓ Password updated for ${email}`);
    console.log(`  New password: ${newPassword}`);
    console.log(`\nYou can now login at http://localhost:3000/login.html`);
    
    await connection.end();
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

setTestPassword();
