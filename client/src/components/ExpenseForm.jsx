import { useMemo, useState } from 'react';
import api, { errorMessage } from '../api';
import { toPaise, formatINR } from '../money';

export default function ExpenseForm({ group, currentUserId, onCreated }) {
  const members = group.members;
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState(currentUserId);
  const [splitType, setSplitType] = useState('equal');
  const [included, setIncluded] = useState(() => new Set(members.map((m) => m._id)));
  const [values, setValues] = useState({}); // per-user exact (₹) or percent
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const total = toPaise(amount);
  const chosen = members.filter((m) => included.has(m._id));

  // Live "remaining" hint so users can fix exact/percent splits before submitting.
  const remaining = useMemo(() => {
    if (splitType === 'exact') return total - chosen.reduce((a, m) => a + (toPaise(values[m._id]) || 0), 0);
    if (splitType === 'percent') return 100 - chosen.reduce((a, m) => a + (parseFloat(values[m._id]) || 0), 0);
    return 0;
  }, [splitType, values, chosen, total]);

  const toggle = (id) => {
    const next = new Set(included);
    next.has(id) ? next.delete(id) : next.add(id);
    setIncluded(next);
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!Number.isFinite(total) || total <= 0) return setError('Enter an amount greater than zero.');
    if (chosen.length === 0) return setError('Pick at least one person to split with.');
    const participants = chosen.map((m) => ({
      user: m._id,
      value: splitType === 'exact' ? toPaise(values[m._id]) || 0 : splitType === 'percent' ? parseFloat(values[m._id]) || 0 : undefined,
    }));
    setBusy(true);
    try {
      await api.post(`/groups/${group._id}/expenses`, { description, amount: total, paidBy, splitType, participants });
      setDescription(''); setAmount(''); setValues({});
      onCreated();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="panel" onSubmit={submit}>
      <h2>Add an expense</h2>
      <div className="grid2">
        <label>What was it for?<input value={description} onChange={(e) => setDescription(e.target.value)} required maxLength={120} /></label>
        <label>Amount (₹)<input type="number" step="0.01" min="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required inputMode="decimal" /></label>
        <label>Paid by
          <select value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
            {members.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
          </select>
        </label>
        <label>Split
          <select value={splitType} onChange={(e) => setSplitType(e.target.value)}>
            <option value="equal">Equally</option>
            <option value="exact">By exact amounts</option>
            <option value="percent">By percentage</option>
          </select>
        </label>
      </div>

      <fieldset>
        <legend>Split between</legend>
        {members.map((m) => (
          <div className="split-row" key={m._id}>
            <label className="check">
              <input type="checkbox" checked={included.has(m._id)} onChange={() => toggle(m._id)} />
              {m.name}
            </label>
            {splitType !== 'equal' && included.has(m._id) && (
              <input className="mini" type="number" step="0.01" min="0" placeholder={splitType === 'exact' ? '₹' : '%'}
                value={values[m._id] ?? ''} onChange={(e) => setValues({ ...values, [m._id]: e.target.value })} aria-label={`${m.name} share`} />
            )}
          </div>
        ))}
        {splitType === 'exact' && <p className={remaining === 0 ? 'muted' : 'error'}>Remaining to assign: {formatINR(remaining || 0)}</p>}
        {splitType === 'percent' && <p className={Math.abs(remaining) < 0.005 ? 'muted' : 'error'}>Remaining: {remaining.toFixed(2)}%</p>}
      </fieldset>

      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary" disabled={busy}>Add expense</button>
    </form>
  );
}
