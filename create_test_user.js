require('dotenv').config();
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

async function createTestUser() {
  const config = {
    host: process.env.MYSQL_HOST || '127.0.0.1',
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    database: 'snake',
    port: process.env.MYSQL_PORT ? Number(process.env.MYSQL_PORT) : 3306
  };

  const username = 'admin';
  const email = 'admin@evoting.com';
  const password = 'admin123';
  const phone = '1234567890';

  try {
    const connection = await mysql.createConnection(config);
    
    // Check if user exists
    const [existing] = await connection.query('SELECT username FROM users WHERE email = ? OR username = ?', [email, username]);
    
    if (existing.length > 0) {
      console.log('User already exists, updating password...');
      const hash = await bcrypt.hash(password, 10);
      await connection.query('UPDATE users SET password_hash = ?, phone = ?, is_registered = TRUE WHERE username = ? OR email = ?', [hash, phone, username, email]);
      console.log('✓ Updated existing user');
    } else {
      console.log('Creating new user...');
      const hash = await bcrypt.hash(password, 10);
      await connection.query('INSERT INTO users (username, email, password_hash, phone, is_registered) VALUES (?, ?, ?, ?, TRUE)', [username, email, hash, phone]);
      console.log('✓ Created new user');
    }
    
    console.log('\n✓ Test user ready!');
    console.log('  Email:', email);
    console.log('  Password:', password);
    console.log('  Username:', username);
    console.log('\nLogin at: http://localhost:3000/login.html');
    
    await connection.end();
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

createTestUser();
