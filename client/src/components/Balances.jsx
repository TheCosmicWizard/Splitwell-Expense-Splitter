import { useState } from 'react';
import { formatINR } from '../money';

export default function Balances({ members, balances, settlements, onSettle, currentUserId }) {
  const name = (id) => members.find((m) => m._id === id)?.name ?? 'Unknown';
  const initials = (value) => value.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  const [confirming, setConfirming] = useState(null);
  const [busy, setBusy] = useState(null);
  const position = balances[currentUserId] ?? 0;
  const settled = settlements.length === 0;

  const confirmSettlement = async (settlement) => {
    const key = `${settlement.from}-${settlement.to}`;
    setBusy(key);
    try {
      if (await onSettle(settlement)) setConfirming(null);
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="panel balances-panel">
      <section className="position-card" aria-labelledby="position-title">
        <h2 id="position-title">Your position</h2>
        <p className={position > 0 ? 'pos' : position < 0 ? 'neg' : 'muted'}>
          {position > 0
            ? `You are owed ${formatINR(position)}`
            : position < 0
              ? `You owe ${formatINR(-position)}`
              : "You're all settled up"}
        </p>
      </section>

      <h2>Balances</h2>
      <ul className="ledger">
        {members.map((m) => {
          const v = balances[m._id] ?? 0;
          return (
            <li className="balance-row" key={m._id}>
              <span className="member-info">
                <span className="member-avatar" aria-hidden="true">{initials(m.name)}</span>
                <span className="member-name">{m.name}{m._id === currentUserId && ' (you)'}</span>
              </span>
              <span className={`balance-amount ${v > 0 ? 'pos' : v < 0 ? 'neg' : 'muted'}`}>
                {v > 0 ? `gets back ${formatINR(v)}` : v < 0 ? `owes ${formatINR(-v)}` : 'settled'}
              </span>
            </li>
          );
        })}
      </ul>

      <h3>{settled ? 'Everyone is settled up' : `Settle up in ${settlements.length} payment${settlements.length > 1 ? 's' : ''}`}</h3>
      <ul className="ledger">
        {settlements.map((s) => {
          const key = `${s.from}-${s.to}`;
          return (
            <li className="settlement-row" key={key}>
              <span className="settlement-description">{name(s.from)} pays {name(s.to)} <strong>{formatINR(s.amount)}</strong></span>
              {confirming === key ? (
                <span className="inline-confirm">
                  <button type="button" className="primary" disabled={busy === key} onClick={() => confirmSettlement(s)}>
                    {busy === key ? 'Saving…' : 'Confirm'}
                  </button>
                  <button type="button" className="link" disabled={busy === key} onClick={() => setConfirming(null)}>Cancel</button>
                </span>
              ) : (
                <button type="button" className="link" disabled={busy !== null} onClick={() => setConfirming(key)}>Mark as paid</button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
