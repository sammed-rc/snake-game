require('dotenv').config();
const mysql = require('mysql2/promise');

async function removeEmailUnique() {
  const config = {
    host: process.env.MYSQL_HOST || '127.0.0.1',
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    database: 'snake',
    port: process.env.MYSQL_PORT ? Number(process.env.MYSQL_PORT) : 3306
  };

  try {
    const connection = await mysql.createConnection(config);
    
    console.log('Removing UNIQUE constraint from email column...');
    
    // Drop the unique index on email
    try {
      await connection.query('ALTER TABLE users DROP INDEX email');
      console.log('✓ Removed UNIQUE constraint from email');
    } catch (err) {
      if (err.code === 'ER_CANT_DROP_FIELD_OR_KEY') {
        console.log('✓ Email column already has no unique constraint');
      } else {
        throw err;
      }
    }
    
    // Also delete the admin user if you want
    await connection.query("DELETE FROM users WHERE email = 'admin@evoting.com'");
    console.log('✓ Deleted admin@evoting.com user');
    
    await connection.end();
    console.log('\n✓ Database updated! Multiple users can now use the same email.');
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

removeEmailUnique();
