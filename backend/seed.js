// Creates the admin login: admin@wellviva.com / Admin@123
const bcrypt = require('bcryptjs');
const db = require('./db');
(async () => {
  const hash = await bcrypt.hash('Admin@123', 10);
  await db.query(
    "INSERT IGNORE INTO users (name,email,password,role) VALUES ('Admin','admin@wellviva.com',?, 'admin')", [hash]);
  console.log('Admin ready'); process.exit();
})();
