const API = process.env.NEXT_PUBLIC_API_URL;
export async function api(path, opts = {}) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : '';
  const res = await fetch(API + path, {
    ...opts,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw Object.assign(new Error(data.message), { status: res.status });
  return data;
}
export const inr = (n) => '₹' + Number(n).toLocaleString('en-IN');
