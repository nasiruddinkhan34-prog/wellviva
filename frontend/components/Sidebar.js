const items = [['Dashboard','▦'],['Users','👤'],['Products','📦'],['Orders','🛒'],['Network','🔗'],
  ['Income','💰'],['Wallet','👛'],['KYC','🪪'],['Marketing','📣'],['Reports','📊'],['Settings','⚙️']];
export default function Sidebar() {
  return (
    <aside className="side">
      <div className="logo">🌿 Wellviva<small>ADMIN</small></div>
      <nav className="nav">
        {items.map(([n, i]) => (
          <a key={n} href="#" className={n === 'Dashboard' ? 'on' : ''}><span>{i}</span>{n}</a>
        ))}
      </nav>
    </aside>
  );
}
