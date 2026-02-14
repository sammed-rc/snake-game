const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const file = path.join(__dirname, 'db.json');

function read() {
  try {
    const raw = fs.readFileSync(file, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    return { scores: [], users: [] };
  }
}

function write(data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

function ensureExists() {
  if (!fs.existsSync(file)) write({ scores: [], users: [] });
}

async function insertScore(name, score) {
  ensureExists();
  const db = read();
  const entry = { name, score, created_at: new Date().toISOString() };
  db.scores.push(entry);
  write(db);
  return entry;
}

async function getTop(limit = 10) {
  const db = read();
  return (db.scores || [])
    .slice()
    .sort((a, b) => b.score - a.score || (a.created_at < b.created_at ? -1 : 1))
    .slice(0, limit);
}

function findUserByUsername(username) {
  const db = read();
  return (db.users || []).find(u => u.username === username) || null;
}

async function createUser(username, password) {
  ensureExists();
  const db = read();
  db.users = db.users || [];
  if (db.users.some(u => u.username === username)) {
    throw new Error('User exists');
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const user = { username, passwordHash, created_at: new Date().toISOString() };
  db.users.push(user);
  write(db);
  return user;
}

async function validateUser(username, password) {
  const user = findUserByUsername(username);
  console.log('validateUser - user found:', !!user, 'username:', username); // DEBUG
  if (!user) return false;
  const result = await bcrypt.compare(password, user.passwordHash);
  console.log('validateUser - password match:', result); // DEBUG
  return result;
}

async function getUserScores(username) {
  const db = read();
  return (db.scores || [])
    .filter(s => s.name === username)
    .slice()
    .sort((a, b) => b.score - a.score || (a.created_at < b.created_at ? -1 : 1));
}

async function setPassword(username, newPassword) {
  ensureExists();
  const db = read();
  db.users = db.users || [];
  const user = db.users.find(u => u.username === username);
  if (!user) throw new Error('User not found');
  user.passwordHash = await bcrypt.hash(newPassword, 10);
  write(db);
  return true;
}

async function deleteUser(username) {
  ensureExists();
  const db = read();
  db.users = (db.users || []).filter(u => u.username !== username);
  db.scores = (db.scores || []).filter(s => s.name !== username);
  write(db);
  return true;
}

module.exports = { insertScore, getTop, findUserByUsername, createUser, validateUser, getUserScores, setPassword, deleteUser };
