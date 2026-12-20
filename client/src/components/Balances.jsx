import { formatINR } from '../money';

export default function Balances({ members, balances, settlements, onSettle, currentUserId }) {
  const name = (id) => members.find((m) => m._id === id)?.name ?? 'Unknown';
  const settled = settlements.length === 0;

  return (
    <section className="panel">
      <h2>Balances</h2>
      <ul className="ledger">
        {members.map((m) => {
          const v = balances[m._id] ?? 0;
          return (
            <li key={m._id}>
              <span>{m.name}{m._id === currentUserId && ' (you)'}</span>
              <span className={v > 0 ? 'pos' : v < 0 ? 'neg' : 'muted'}>
                {v > 0 ? `gets back ${formatINR(v)}` : v < 0 ? `owes ${formatINR(-v)}` : 'settled'}
              </span>
            </li>
          );
        })}
      </ul>

      <h3>{settled ? 'Everyone is settled up' : `Settle up in ${settlements.length} payment${settlements.length > 1 ? 's' : ''}`}</h3>
      <ul className="ledger">
        {settlements.map((s) => (
          <li key={`${s.from}-${s.to}`}>
            <span>{name(s.from)} pays {name(s.to)} <strong>{formatINR(s.amount)}</strong></span>
            <button className="link" onClick={() => onSettle(s)}>Mark as paid</button>
          </li>
        ))}
      </ul>
    </section>
  );
}
