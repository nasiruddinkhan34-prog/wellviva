import mysql from "mysql2/promise";
import dns from "node:dns";
import dotenv from "dotenv";

dotenv.config();

const ipv4Lookup = (hostname, opts, cb) =>
  dns.lookup(hostname, { ...opts, family: 4 }, cb);

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  lookup: ipv4Lookup,
  connectTimeout: 15000,
  waitForConnections: true,
  connectionLimit: 5,
  maxIdle: 2,
  idleTimeout: 30000,
  enableKeepAlive: true,
  keepAliveInitialDelay: 10000,
  queueLimit: 0,
});

export default pool;