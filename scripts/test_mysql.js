// Simple MySQL connection test script
const mysql = require('mysql2/promise');

async function main(){
  try{
    const url = process.env.MYSQL_URL;
    let pool;
    if (url) pool = mysql.createPool(url);
    else pool = mysql.createPool({
      host: process.env.MYSQL_HOST || '127.0.0.1',
      user: process.env.MYSQL_USER || 'root',
      password: process.env.MYSQL_PASSWORD || '',
      database: process.env.MYSQL_DATABASE || 'snake',
      port: process.env.MYSQL_PORT ? Number(process.env.MYSQL_PORT) : undefined,
      waitForConnections: true,
      connectionLimit: 1
    });

    const [rows] = await pool.query('SELECT 1 AS ok');
    console.log('Connection test passed:', rows[0]);
    await pool.end();
  } catch(err){
    console.error('Connection test failed:', err.message || err);
    process.exitCode = 1;
  }
}

main();
