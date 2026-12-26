'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '../../lib';

export default function Login() {
  const router = useRouter();
  const [f, setF] = useState({ email: '', password: '' });
  const [err, setErr] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    try {
      const { token, name } = await api('/api/auth/login', { method: 'POST', body: f });
      localStorage.setItem('token', token); localStorage.setItem('name', name);
      router.push('/dashboard');
    } catch (x) { setErr(x.message); }
  };
  return (
    <form className="login card" onSubmit={submit}>
      <h2 style={{ marginBottom: 14 }}>Wellviva Admin</h2>
      {err && <p className="err">{err}</p>}
      <label>Email</label>
      <input type="email" required value={f.email} onChange={e => setF({ ...f, email: e.target.value })} />
      <label>Password</label>
      <input type="password" required value={f.password} onChange={e => setF({ ...f, password: e.target.value })} />
      <button>Log in</button>
    </form>
  );
}
