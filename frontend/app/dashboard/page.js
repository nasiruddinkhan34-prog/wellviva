'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, inr } from '../../lib';
import Sidebar from '../../components/Sidebar';
import StatCard from '../../components/StatCard';
import SalesChart from '../../components/SalesChart';

export default function Dashboard() {
  const router = useRouter();
  const [s, setS] = useState(null);
  const [orders, setOrders] = useState([]);
  const [sales, setSales] = useState({ data: [] });
  const [range, setRange] = useState('month');
  const [name, setName] = useState('Admin');

  const guard = (e) => { if (e.status === 401 || e.status === 403) router.push('/login'); };

  useEffect(() => {
    setName(localStorage.getItem('name') || 'Admin');
    api('/api/admin/stats').then(setS).catch(guard);
    api('/api/admin/orders/recent').then(setOrders).catch(guard);
  }, []);
  useEffect(() => { api('/api/admin/sales?range=' + range).then(setSales).catch(guard); }, [range]);

  const cards = s && [
    ['💳', '#2f9e5b', inr(s.totalSales), 'Total Sales'],
    ['🧾', '#2b7de0', s.totalOrders.toLocaleString('en-IN'), 'Total Orders'],
    ['👥', '#2b7de0', s.customers.toLocaleString('en-IN'), 'Customers'],
    ['🧑‍💼', '#2b7de0', s.distributors.toLocaleString('en-IN'), 'Distributors'],
    ['🤝', '#5b4bdb', s.affiliates.toLocaleString('en-IN'), 'Affiliates'],
    ['💸', '#c9892a', inr(s.commissionPayable), 'Commission Payable'],
    ['⏳', '#d64545', inr(s.pendingWithdrawal), 'Pending Withdrawal'],
    ['🪪', '#e0a41f', s.kycPending, 'KYC Pending'],
  ];

  return (
    <div className="shell">
      <Sidebar />
      <main className="main">
        <div className="top">
          <span>🔔</span>
          <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span className="avatar">{name[0]}</span>{name}
          </span>
        </div>
        <div className="grid">{cards?.map(c => <StatCard key={c[3]} icon={c[0]} color={c[1]} value={c[2]} label={c[3]} />)}</div>
        <div className="panels">
          <div className="card">
            <h3>Sales Overview
              <select value={range} onChange={e => setRange(e.target.value)}>
                <option value="month">This Month</option><option value="year">This Year</option>
              </select>
            </h3>
            <SalesChart data={sales.data} />
          </div>
          <div className="card">
            <h3>Recent Orders <a href="#" style={{ fontSize: 12, color: '#2b7de0' }}>View All</a></h3>
            {orders.map(o => (
              <div className="row" key={o.order_no}>
                <span>#{o.order_no}</span><span>{inr(o.total)}</span>
                <span className={`badge ${o.status}`}>{o.status}</span>
              </div>
            ))}
            {!orders.length && <p style={{ color: '#7b8498', fontSize: 13 }}>No orders yet.</p>}
          </div>
        </div>
      </main>
    </div>
  );
}
