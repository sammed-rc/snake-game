// Import existing db.json into MySQL using the same schema as db_mysql.init
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

async function main(){
  const file = path.join(__dirname, '..', 'db.json');
  if (!fs.existsSync(file)){
    console.error('No db.json found at', file);
    process.exitCode = 1; return;
  }

  const data = JSON.parse(fs.readFileSync(file, 'utf8'));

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
    connectionLimit: 5
  });

  try{
    const conn = await pool.getConnection();
    await conn.beginTransaction();

    // Insert users
    if (Array.isArray(data.users)){
      for (const u of data.users){
        const username = u.username;
        const passwordHash = u.passwordHash || u.password_hash || '';
        const created_at = u.created_at || new Date().toISOString();
        try{
          await conn.execute('INSERT IGNORE INTO users (username, password_hash, created_at) VALUES (?, ?, ?)', [username, passwordHash, created_at]);
        } catch (err){
          console.warn('Could not insert user', username, err.message || err);
        }
      }
    }

    // Insert scores
    if (Array.isArray(data.scores)){
      for (const s of data.scores){
        const name = s.name;
        const score = s.score;
        const created_at = s.created_at || new Date().toISOString();
        try{
          await conn.execute('INSERT INTO scores (name, score, created_at) VALUES (?, ?, ?)', [name, score, created_at]);
        } catch (err){
          console.warn('Could not insert score for', name, err.message || err);
        }
      }
    }

    await conn.commit();
    conn.release();
    console.log('Import completed successfully');
  } catch(err){
    console.error('Import failed:', err.message || err);
    process.exitCode = 1;
  } finally{
    await pool.end();
  }
}

main();
