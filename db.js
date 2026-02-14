// db.js: adapter selector. Use MySQL if environment variables indicate it, otherwise fall back to file-based JSON store.

const useMySQL = process.env.DB_TYPE === 'mysql' || process.env.MYSQL_HOST || process.env.MYSQL_URL;

console.log('Database adapter:', useMySQL ? 'MySQL' : 'File-based JSON'); // DEBUG

module.exports = useMySQL ? require('./db_mysql') : require('./db_file');
 
