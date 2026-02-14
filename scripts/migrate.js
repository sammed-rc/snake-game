(async () => {
  try {
    const db = require('../db');
    if (db && typeof db.init === 'function') {
      await db.init();
      console.log('Migration completed successfully');
      process.exit(0);
    }
    console.log('No migration required for current DB adapter');
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  }
})();
