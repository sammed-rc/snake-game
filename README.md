# Snake — Fullstack

Simple full-stack Snake game built with Node.js + Express and SQLite. The frontend is static JS (canvas). Features:

- Playable snake game with keyboard and touch controls
- Pause, restart, difficulty settings
- Local high score and server leaderboard (top 10)
- Simple tests for backend

## Setup

1. Install dependencies:

   npm install

2. Run in development (requires nodemon for auto-reload):

   npm run dev

3. Open http://localhost:3000

## Tests

Run tests:

   npm test

## Notes

- By default the project uses a simple file-based JSON store (`db.json`).
- Optionally you can enable MySQL by setting `MYSQL_URL` or `MYSQL_HOST`, `MYSQL_USER`, `MYSQL_PASSWORD`, and `MYSQL_DATABASE`.
- A SQL migration file is included at `migrations/init.sql` and will be executed on server start via `db.init()`.

Production credential notes:

- For production set `NODE_ENV=production` and **do not** use the `root` user or an empty password.
- Prefer `MYSQL_URL` for a single connection string (or use a secret manager / CI env variables). See `.env.example` for recommended variables.
- Run `node scripts/import_dbjson_to_mysql.js` to import existing `db.json` data into your MySQL instance.

## MySQL sample

If you want to use MySQL as the data store, the project includes a migration at `migrations/init.sql` which creates the necessary tables. The `users` table looks like this:

```sql
CREATE TABLE IF NOT EXISTS users (
   username VARCHAR(100) PRIMARY KEY,
   password_hash VARCHAR(255) NOT NULL,
   created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

How to enable MySQL and run migrations:

1. Provide connection settings using either `MYSQL_URL` or `MYSQL_HOST`, `MYSQL_USER`, `MYSQL_PASSWORD`, and `MYSQL_DATABASE` environment variables.
2. Start the server (it will run `db.init()` on startup and apply `migrations/init.sql` automatically):

```bash
# Example: run locally with environment variables
MYSQL_HOST=127.0.0.1 MYSQL_USER=myuser MYSQL_PASSWORD=mypass MYSQL_DATABASE=snake node server.js
```

3. Optionally import existing data from `db.json`:

```bash
node scripts/import_dbjson_to_mysql.js
```

Security note: For production set `NODE_ENV=production` and avoid using the `root` user or empty passwords.

