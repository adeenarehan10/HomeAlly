const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: 'localhost',
  user: 'root',         // change if your MySQL user is different
  password: '',         // change to your MySQL root password
  database: 'real_estate_db',
  waitForConnections: true,
  connectionLimit: 10,
});

module.exports = pool;
