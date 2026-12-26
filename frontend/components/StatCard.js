export default function StatCard({ icon, color, value, label }) {
  return (
    <div className="card stat">
      <div className="ico" style={{ background: color + '22', color }}>{icon}</div>
      <div><b>{value}</b><span>{label}</span></div>
    </div>
  );
}
