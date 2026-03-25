require('dotenv').config();
const mysql = require('mysql2/promise');

async function createDatabase() {
  const config = {
    host: process.env.MYSQL_HOST || '127.0.0.1',
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    port: process.env.MYSQL_PORT ? Number(process.env.MYSQL_PORT) : 3306
  };

  try {
    const connection = await mysql.createConnection(config);
    await connection.query('CREATE DATABASE IF NOT EXISTS snake');
    console.log('✓ Database "snake" created successfully');
    await connection.end();
  } catch (err) {
    console.error('Error creating database:', err.message);
    process.exit(1);
  }
}

createDatabase();
