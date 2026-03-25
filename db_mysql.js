const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

let pool;

function getPool() {
  if (pool) return pool;
  const url = process.env.MYSQL_URL;

  // In production, require explicit credentials (avoid root/empty password)
  if (process.env.NODE_ENV === 'production' && !url) {
    const u = process.env.MYSQL_USER;
    const pss = process.env.MYSQL_PASSWORD;
    if (!u || !pss || u === 'root') {
      throw new Error('Production requires a secure MySQL connection: set MYSQL_URL or MYSQL_USER & MYSQL_PASSWORD and avoid root/empty password');
    }
  }

  if (url) {
    pool = mysql.createPool(url);
    return pool;
  }
  const config = {
    host: process.env.MYSQL_HOST || '127.0.0.1',
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || 'snake',
    port: process.env.MYSQL_PORT ? Number(process.env.MYSQL_PORT) : undefined,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  };
  pool = mysql.createPool(config);
  return pool;
}

async function init() {
  const p = getPool();
  const migrationsFile = path.join(__dirname, 'migrations', 'init.sql');
  if (fs.existsSync(migrationsFile)) {
    const sql = fs.readFileSync(migrationsFile, 'utf8');
    // split on semicolons followed by newline to keep multi-line statements intact
    const stmts = sql.split(/;\s*\n/).map(s => s.trim()).filter(Boolean);
    const conn = await p.getConnection();
    try {
      for (const stmt of stmts) {
        await conn.query(stmt);
      }
    } finally {
      conn.release();
    }
    return;
  }

  // Fallback (keeps previous behavior if no migration file present)
  await p.execute(`
    CREATE TABLE IF NOT EXISTS users (
      username VARCHAR(100) PRIMARY KEY,
      email VARCHAR(255) NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      phone VARCHAR(20),
      is_registered BOOLEAN DEFAULT FALSE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await p.execute(`
    CREATE TABLE IF NOT EXISTS scores (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      score INT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_score (score),
      INDEX idx_name (name)
    )
  `);
}

async function insertScore(name, score) {
  const p = getPool();
  const [res] = await p.execute('INSERT INTO scores (name, score) VALUES (?, ?)', [name, score]);
  const [rows] = await p.execute('SELECT name, score, created_at FROM scores WHERE id = ?', [res.insertId]);
  return rows[0];
}

async function getTop(limit = 10) {
  const p = getPool();
  const [rows] = await p.execute('SELECT name, score, created_at FROM scores ORDER BY score DESC, created_at ASC LIMIT ?', [Number(limit)]);
  return rows;
}

async function findUserByUsername(username) {
  const p = getPool();
  const [rows] = await p.execute('SELECT username, email, password_hash, phone, is_registered, created_at FROM users WHERE username = ?', [username]);
  return rows[0] || null;
}

async function findUserByEmail(email) {
  const p = getPool();
  const [rows] = await p.execute('SELECT username, email, password_hash, phone, is_registered, created_at FROM users WHERE email = ?', [email]);
  return rows[0] || null;
}

async function createUser(username, email, password) {
  const p = getPool();
  const passwordHash = await bcrypt.hash(password, 10);
  try {
    await p.execute('INSERT INTO users (username, email, password_hash, is_registered) VALUES (?, ?, ?, FALSE)', [username, email, passwordHash]);
    return { username, email, passwordHash, is_registered: false, created_at: new Date().toISOString() };
  } catch (err) {
    if (err && err.code === 'ER_DUP_ENTRY') throw new Error('Username already exists');
    throw err;
  }
}

async function completeRegistration(email, phone) {
  const p = getPool();
  const [res] = await p.execute('UPDATE users SET phone = ?, is_registered = TRUE WHERE email = ?', [phone, email]);
  if (res.affectedRows === 0) throw new Error('User not found');
  return true;
}

async function validateUserByEmail(email, password) {
  const p = getPool();
  // Get all users with this email
  const [users] = await p.execute('SELECT username, email, password_hash, phone, is_registered, created_at FROM users WHERE email = ?', [email]);
  
  // Try to validate password against each user with this email
  for (const user of users) {
    const valid = await bcrypt.compare(password, user.password_hash);
    if (valid) return user;
  }
  
  return null;
}

async function validateUser(username, password) {
  const user = await findUserByUsername(username);
  if (!user) return false;
  return await bcrypt.compare(password, user.password_hash);
}

async function getUserScores(username) {
  const p = getPool();
  const [rows] = await p.execute('SELECT name, score, created_at FROM scores WHERE name = ? ORDER BY score DESC, created_at ASC', [username]);
  return rows;
}

async function setPassword(username, newPassword) {
  const p = getPool();
  const hash = await bcrypt.hash(newPassword, 10);
  const [res] = await p.execute('UPDATE users SET password_hash = ? WHERE username = ?', [hash, username]);
  if (res.affectedRows === 0) throw new Error('User not found');
  return true;
}

async function deleteUser(username) {
  const p = getPool();
  await p.execute('DELETE FROM scores WHERE name = ?', [username]);
  await p.execute('DELETE FROM users WHERE username = ?', [username]);
  return true;
}

module.exports = { init, insertScore, getTop, findUserByUsername, findUserByEmail, createUser, completeRegistration, validateUser, validateUserByEmail, getUserScores, setPassword, deleteUser };
