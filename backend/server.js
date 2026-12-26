require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('./db');

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());

// ---- auth ----
const adminOnly = (req, res, next) => {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  try {
    const user = jwt.verify(token, process.env.JWT_SECRET);
    if (user.role !== 'admin') return res.status(403).json({ message: 'Admin access only' });
    req.user = user; next();
  } catch { res.status(401).json({ message: 'Please log in again' }); }
};

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  const [[user]] = await db.query('SELECT * FROM users WHERE email=? AND role="admin"', [email]);
  if (!user || !(await bcrypt.compare(password, user.password)))
    return res.status(401).json({ message: 'Email or password is incorrect' });
  const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '8h' });
  res.json({ token, name: user.name });
});

// ---- dashboard ----
app.get('/api/admin/stats', adminOnly, async (req, res) => {
  const one = async (sql) => Object.values((await db.query(sql))[0][0])[0] || 0;
  const [totalSales, totalOrders, customers, distributors, affiliates,
    commissionPayable, pendingWithdrawal, kycPending] = await Promise.all([
    one("SELECT SUM(total) FROM orders WHERE status<>'cancelled'"),
    one('SELECT COUNT(*) FROM orders'),
    one("SELECT COUNT(*) FROM users WHERE role='customer'"),
    one("SELECT COUNT(*) FROM users WHERE role='distributor'"),
    one("SELECT COUNT(*) FROM users WHERE role='affiliate'"),
    one("SELECT SUM(amount) FROM commissions WHERE status='payable'"),
    one("SELECT SUM(amount) FROM withdrawals WHERE status='pending'"),
    one("SELECT COUNT(*) FROM users WHERE kyc_status='pending'"),
  ]);
  res.json({ totalSales: +totalSales, totalOrders, customers, distributors, affiliates,
    commissionPayable: +commissionPayable, pendingWithdrawal: +pendingWithdrawal, kycPending });
});

// range: month (daily, this month) | year (monthly, this year)
app.get('/api/admin/sales', adminOnly, async (req, res) => {
  const year = req.query.range === 'year';
  const [rows] = await db.query(year
    ? `SELECT MONTH(created_at) k, SUM(total) v FROM orders WHERE YEAR(created_at)=YEAR(CURDATE()) AND status<>'cancelled' GROUP BY k`
    : `SELECT DAY(created_at) k, SUM(total) v FROM orders WHERE YEAR(created_at)=YEAR(CURDATE()) AND MONTH(created_at)=MONTH(CURDATE()) AND status<>'cancelled' GROUP BY k`);
  const len = year ? 12 : new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
  const data = Array.from({ length: len }, (_, i) => +(rows.find(r => r.k === i + 1)?.v || 0));
  res.json({ labels: data.map((_, i) => i + 1), data });
});

app.get('/api/admin/orders/recent', adminOnly, async (req, res) => {
  const [rows] = await db.query(
    'SELECT order_no, total, status FROM orders ORDER BY created_at DESC LIMIT 5');
  res.json(rows);
});

app.listen(process.env.PORT || 5000, () => console.log('API running'));
