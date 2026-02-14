require('dotenv').config();
const express = require('express');
const path = require('path');
const session = require('express-session');
const db = require('./db');

// Initialize DB (for adapters that provide init)
if (db && typeof db.init === 'function') {
  db.init().catch(err => console.error('DB init error:', err));
}

const app = express();
app.use(express.json());
app.use(session({
  secret: process.env.SESSION_SECRET || 'dev_secret_change_me',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 24 }
}));

// Redirect unauthenticated visitors to the login page for key routes
app.use((req, res, next) => {
  const protectedPaths = ["/", "/index.html", "/account.html"];
  if (protectedPaths.includes(req.path) && !req.session.user) {
    return res.redirect('/login.html');
  }
  next();
});

app.use(express.static(path.join(__dirname, 'public')));

app.post('/api/register', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password || typeof username !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'Invalid payload' });
  }
  try {
    await db.createUser(username, password);
    req.session.user = { username };
    res.status(201).json({ ok: true });
  } catch (err) {
    if (err && err.message === 'User exists') return res.status(400).json({ error: 'User exists' });
    console.error('Register error:', err);
    res.status(500).json({ error: 'Could not create user' });
  }
});

app.post('/api/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: 'Invalid payload' });
  try {
    const ok = await db.validateUser(username, password);
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
    req.session.user = { username };
    res.json({ ok: true });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed' });
  }
});

app.post('/api/logout', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

app.get('/api/me', (req, res) => {
  if (!req.session.user) return res.json(null);
  res.json({ username: req.session.user.username });
});

// change password: requires currentPassword and newPassword
app.post('/api/change-password', async (req, res) => {
  if (!req.session || !req.session.user) return res.status(401).json({ error: 'Unauthorized' });
  const { currentPassword, newPassword } = req.body || {};
  if (!currentPassword || !newPassword || typeof newPassword !== 'string' || newPassword.length < 8) return res.status(400).json({ error: 'Invalid payload' });
  const username = req.session.user.username;
  try {
    const valid = await db.validateUser(username, currentPassword);
    if (!valid) return res.status(401).json({ error: 'Invalid current password' });
    await db.setPassword(username, newPassword);
    res.json({ ok: true });
  } catch (err) {
    console.error('Change password error:', err);
    res.status(500).json({ error: 'Could not set password' });
  }
});

// delete account: requires password confirmation
app.post('/api/delete-account', async (req, res) => {
  if (!req.session || !req.session.user) return res.status(401).json({ error: 'Unauthorized' });
  const { password } = req.body || {};
  if (!password) return res.status(400).json({ error: 'Invalid payload' });
  const username = req.session.user.username;
  try {
    const valid = await db.validateUser(username, password);
    if (!valid) return res.status(401).json({ error: 'Invalid password' });
    await db.deleteUser(username);
    req.session.destroy(() => res.json({ ok: true }));
  } catch (err) {
    console.error('Delete account error:', err);
    res.status(500).json({ error: 'Could not delete account' });
  }
});

app.get('/api/my-scores', async (req, res) => {
  if (!req.session || !req.session.user) return res.status(401).json({ error: 'Unauthorized' });
  try {
    const scores = await db.getUserScores(req.session.user.username);
    res.json(scores);
  } catch (err) {
    console.error('Get my scores error:', err);
    res.status(500).json({ error: 'Could not retrieve scores' });
  }
});

app.get('/api/scores', async (req, res) => {
  try {
    const top = await db.getTop(10);
    res.json(top);
  } catch (err) {
    console.error('Get top scores error:', err);
    res.status(500).json({ error: 'Could not retrieve leaderboard' });
  }
});

app.post('/api/scores', async (req, res) => {
  const score = req.body && req.body.score;
  let name = (req.session && req.session.user && req.session.user.username) || req.body && req.body.name;
  if (!name || typeof score !== 'number' || score < 0) {
    return res.status(400).json({ error: 'Invalid payload' });
  }
  try {
    await db.insertScore(name, score);
    res.status(201).json({ ok: true });
  } catch (err) {
    console.error('Insert score error:', err);
    res.status(500).json({ error: 'Could not insert score' });
  }
});

const PORT = process.env.PORT || 3000;
if (require.main === module) {
  app.listen(PORT, () => console.log(`Server listening on http://localhost:${PORT}`));
}

module.exports = app;
