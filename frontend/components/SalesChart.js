// Dependency-free SVG line + area chart
export default function SalesChart({ data = [] }) {
  const W = 480, H = 200, L = 40, B = 24, T = 10;
  const max = Math.max(...data, 1);
  const top = Math.ceil(max / 100000) * 100000 || 100000;
  const x = (i) => L + (i * (W - L - 8)) / Math.max(data.length - 1, 1);
  const y = (v) => T + (H - T - B) * (1 - v / top);
  const pts = data.map((v, i) => `${x(i)},${y(v)}`).join(' ');
  const ticks = [0, 1, 2, 3, 4].map(i => (top / 4) * i);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%">
      <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#2f9e5b" stopOpacity=".35" /><stop offset="1" stopColor="#2f9e5b" stopOpacity="0" />
      </linearGradient></defs>
      {ticks.map(t => (<g key={t}>
        <line x1={L} x2={W} y1={y(t)} y2={y(t)} stroke="#e6ebf1" />
        <text x={L - 6} y={y(t) + 4} fontSize="10" textAnchor="end" fill="#7b8498">{t / 1000}K</text>
      </g>))}
      {data.length > 1 && <>
        <polygon points={`${L},${y(0)} ${pts} ${x(data.length - 1)},${y(0)}`} fill="url(#g)" />
        <polyline points={pts} fill="none" stroke="#2f9e5b" strokeWidth="2" />
      </>}
      {[0, 6, 13, 20, 27].filter(i => i < data.length).map(i => (
        <text key={i} x={x(i)} y={H - 6} fontSize="10" textAnchor="middle" fill="#7b8498">{i + 1}</text>
      ))}
    </svg>
  );
}
