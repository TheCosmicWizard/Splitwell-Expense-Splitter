import { useMemo, useRef, useState } from 'react';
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
  const [success, setSuccess] = useState('');
  const [touched, setTouched] = useState({});
  const [busy, setBusy] = useState(false);
  const descriptionRef = useRef(null);

  const total = toPaise(amount);
  const chosen = members.filter((m) => included.has(m._id));
  const amountValid = Number.isFinite(total) && total > 0;
  const exactShares = chosen.map((m) => toPaise(values[m._id]));
  const exactValid = splitType !== 'exact' || (
    exactShares.every((share) => Number.isFinite(share) && share >= 0)
    && exactShares.reduce((sum, share) => sum + share, 0) === total
  );
  const percentShares = chosen.map((m) => Number.parseFloat(values[m._id]));
  const percentValid = splitType !== 'percent' || (
    percentShares.every((share) => Number.isFinite(share) && share >= 0)
    && Math.abs(percentShares.reduce((sum, share) => sum + share, 0) - 100) < 0.005
  );
  const valid = description.trim().length > 0 && amountValid && chosen.length > 0 && exactValid && percentValid;

  // Live "remaining" hint so users can fix exact/percent splits before submitting.
  const remaining = useMemo(() => {
    if (splitType === 'exact') return total - chosen.reduce((a, m) => a + (toPaise(values[m._id]) || 0), 0);
    if (splitType === 'percent') return 100 - chosen.reduce((a, m) => a + (parseFloat(values[m._id]) || 0), 0);
    return 0;
  }, [splitType, values, chosen, total]);
  const sharePreview = useMemo(() => {
    if (!amountValid || chosen.length === 0) return null;
    if (splitType === 'exact') {
      return chosen.map((member, index) => ({ member, paise: exactShares[index] || 0 }));
    }

    const weights = splitType === 'percent'
      ? percentShares.map((share) => Number.isFinite(share) ? share : 0)
      : chosen.map(() => 100 / chosen.length);
    const paise = weights.map((share) => Math.floor(total * share / 100));
    const remainder = total - paise.reduce((sum, share) => sum + share, 0);
    for (let i = 0; i < remainder; i += 1) paise[i % paise.length] += 1;
    return chosen.map((member, index) => ({ member, paise: paise[index] }));
  }, [amountValid, chosen, exactShares, percentShares, splitType, total]);

  const toggle = (id) => {
    const next = new Set(included);
    next.has(id) ? next.delete(id) : next.add(id);
    setIncluded(next);
    setSuccess('');
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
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
      setTouched({});
      setSuccess('Expense added successfully.');
      descriptionRef.current?.focus();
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
        <label htmlFor="expense-description">What was it for?
          <input
            ref={descriptionRef}
            id="expense-description"
            value={description}
            onChange={(e) => { setDescription(e.target.value); setSuccess(''); }}
            onBlur={() => setTouched({ ...touched, description: true })}
            required
            maxLength={120}
            aria-invalid={touched.description && !description.trim()}
            aria-describedby={touched.description && !description.trim() ? 'expense-description-error' : undefined}
          />
          {touched.description && !description.trim() && <span className="field-error" id="expense-description-error">Enter a description.</span>}
        </label>
        <label htmlFor="expense-amount">Amount (₹)
          <input
            id="expense-amount"
            type="number"
            step="0.01"
            min="0.01"
            value={amount}
            onChange={(e) => { setAmount(e.target.value); setSuccess(''); }}
            onBlur={() => setTouched({ ...touched, amount: true })}
            required
            inputMode="decimal"
            aria-invalid={touched.amount && !amountValid}
            aria-describedby={touched.amount && !amountValid ? 'expense-amount-error' : undefined}
          />
          {touched.amount && !amountValid && <span className="field-error" id="expense-amount-error">Enter an amount greater than zero.</span>}
        </label>
        <label>Paid by
          <select value={paidBy} onChange={(e) => { setPaidBy(e.target.value); setSuccess(''); }}>
            {members.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
          </select>
        </label>
        <label>Split
          <select value={splitType} onChange={(e) => { setSplitType(e.target.value); setSuccess(''); }}>
            <option value="equal">Equally</option>
            <option value="exact">By exact amounts</option>
            <option value="percent">By percentage</option>
          </select>
        </label>
      </div>

      <fieldset aria-describedby={chosen.length === 0 ? 'expense-participants-error' : undefined}>
        <legend>Split between</legend>
        <div className="split-members" aria-describedby={chosen.length === 0 ? 'expense-participants-error' : undefined}>
        {members.map((m) => {
          const share = splitType === 'exact' ? toPaise(values[m._id]) : Number.parseFloat(values[m._id]);
          const shareValid = Number.isFinite(share) && share >= 0;
          const shareErrorId = `${m._id}-share-error`;

          return (
            <div className="split-row" key={m._id}>
            <label className="check">
              <input
                type="checkbox"
                checked={included.has(m._id)}
                onChange={() => toggle(m._id)}
                aria-invalid={chosen.length === 0}
              />
              {m.name}
            </label>
            {splitType !== 'equal' && included.has(m._id) && (
              <span className="share-field">
                <input
                  className="mini"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder={splitType === 'exact' ? '₹' : '%'}
                  value={values[m._id] ?? ''}
                  onChange={(e) => { setValues({ ...values, [m._id]: e.target.value }); setSuccess(''); }}
                  onBlur={() => setTouched({ ...touched, [m._id]: true })}
                  aria-label={`${m.name} share`}
                  aria-invalid={touched[m._id] && !shareValid}
                  aria-describedby={touched[m._id] && !shareValid ? shareErrorId : splitType === 'exact' ? 'expense-exact-error' : 'expense-percent-error'}
                />
                {touched[m._id] && !shareValid && (
                  <span className="field-error" id={shareErrorId}>Enter a valid {splitType === 'exact' ? 'amount' : 'percentage'}.</span>
                )}
              </span>
            )}
            </div>
          );
        })}
        </div>
        {splitType === 'exact' && <p className={remaining === 0 ? 'muted' : 'error'} id="expense-exact-error" aria-live="polite">Remaining to assign: {formatINR(remaining || 0)}</p>}
        {splitType === 'percent' && <p className={Math.abs(remaining) < 0.005 ? 'muted' : 'error'} id="expense-percent-error" aria-live="polite">Remaining: {remaining.toFixed(2)}%</p>}
        {chosen.length === 0 && <p className="field-error" id="expense-participants-error">Choose at least one participant.</p>}
      </fieldset>

      {sharePreview && (
        <div className="share-preview" aria-live="polite">
          <h3>{splitType === 'equal' && sharePreview.every((share) => share.paise === sharePreview[0].paise) ? 'Each person pays' : 'Per-person share preview'}</h3>
          {splitType === 'equal' && sharePreview.every((share) => share.paise === sharePreview[0].paise)
            ? <p>Each person pays {formatINR(sharePreview[0].paise)}</p>
            : <ul>
              {sharePreview.map(({ member, paise }) => (
                <li key={member._id}><span>{member.name}</span><strong>{formatINR(paise)}</strong></li>
              ))}
            </ul>}
        </div>
      )}

      {error && <p className="error" role="alert">{error}</p>}
      {success && <p className="success-message" role="status">{success}</p>}
      <button className="primary" disabled={busy || !valid}>Add expense</button>
    </form>
  );
}
