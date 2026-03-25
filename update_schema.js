require('dotenv').config();
const mysql = require('mysql2/promise');

async function updateSchema() {
  const config = {
    host: process.env.MYSQL_HOST || '127.0.0.1',
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    database: 'snake',
    port: process.env.MYSQL_PORT ? Number(process.env.MYSQL_PORT) : 3306
  };

  try {
    const connection = await mysql.createConnection(config);
    
    console.log('Updating users table schema...');
    
    // Check if email column exists
    const [columns] = await connection.query("SHOW COLUMNS FROM users LIKE 'email'");
    
    if (columns.length === 0) {
      // Add new columns
      await connection.query('ALTER TABLE users ADD COLUMN email VARCHAR(255) UNIQUE');
      console.log('✓ Added email column');
      
      await connection.query('ALTER TABLE users ADD COLUMN phone VARCHAR(20)');
      console.log('✓ Added phone column');
      
      await connection.query('ALTER TABLE users ADD COLUMN is_registered BOOLEAN DEFAULT FALSE');
      console.log('✓ Added is_registered column');
      
      // Update existing users to have dummy emails
      await connection.query("UPDATE users SET email = CONCAT(username, '@example.com'), is_registered = TRUE WHERE email IS NULL");
      console.log('✓ Updated existing users with default emails');
      
      // Make email NOT NULL after setting defaults
      await connection.query('ALTER TABLE users MODIFY email VARCHAR(255) NOT NULL');
      console.log('✓ Made email column NOT NULL');
    } else {
      console.log('✓ Schema already up to date');
    }
    
    await connection.end();
    console.log('\n✓ Schema update complete!');
  } catch (err) {
    console.error('Error updating schema:', err.message);
    process.exit(1);
  }
}

updateSchema();
