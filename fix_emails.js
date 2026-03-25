require('dotenv').config();
const mysql = require('mysql2/promise');

async function fixEmails() {
  const config = {
    host: process.env.MYSQL_HOST || '127.0.0.1',
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    database: 'snake',
    port: process.env.MYSQL_PORT ? Number(process.env.MYSQL_PORT) : 3306
  };

  try {
    const connection = await mysql.createConnection(config);
    
    console.log('Fixing email addresses...');
    
    // Get all users
    const [users] = await connection.query('SELECT username, email FROM users');
    
    for (const user of users) {
      let newEmail = user.email;
      
      // If email ends with @example.com and username looks like an email
      if (user.email.endsWith('@example.com') && user.username.includes('@')) {
        // Use the username as the email
        newEmail = user.username;
      } else if (user.email.endsWith('@example.com')) {
        // Keep the generated email
        newEmail = user.email;
      }
      
      // Update the email
      await connection.query('UPDATE users SET email = ? WHERE username = ?', [newEmail, user.username]);
      console.log(`✓ Updated ${user.username}: ${user.email} → ${newEmail}`);
    }
    
    await connection.end();
    console.log('\n✓ Email fix complete!');
  } catch (err) {
    console.error('Error fixing emails:', err.message);
    process.exit(1);
  }
}

fixEmails();
