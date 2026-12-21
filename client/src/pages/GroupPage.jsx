import { useCallback, useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api, { errorMessage } from '../api';
import { useAuth } from '../context/AuthContext.jsx';
import { formatINR } from '../money';
import ExpenseForm from '../components/ExpenseForm.jsx';
import Balances from '../components/Balances.jsx';

export default function GroupPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [group, setGroup] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [paging, setPaging] = useState({ page: 1, pages: 1 });
  const [bal, setBal] = useState({ balances: {}, settlements: [] });
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const loadExpenses = useCallback(async (page = 1) => {
    const { data } = await api.get(`/groups/${id}/expenses`, { params: { page, limit: 10 } });
    setExpenses((prev) => (page === 1 ? data.expenses : [...prev, ...data.expenses]));
    setPaging({ page: data.page, pages: data.pages });
  }, [id]);

  const refresh = useCallback(async () => {
    try {
      const [g, , b] = await Promise.all([api.get(`/groups/${id}`), loadExpenses(1), api.get(`/groups/${id}/balances`)]);
      setGroup(g.data.group);
      setBal(b.data);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [id, loadExpenses]);

  useEffect(() => { refresh(); }, [refresh]);

  const run = (fn) => async (...args) => {
    setError('');
    try { await fn(...args); } catch (err) { setError(errorMessage(err)); }
  };

  const addMember = run(async (e) => {
    e.preventDefault();
    const { data } = await api.post(`/groups/${id}/members`, { email });
    setGroup(data.group);
    setEmail('');
    const b = await api.get(`/groups/${id}/balances`);
    setBal(b.data);
  });

  const remove = async (expenseId) => {
    setError('');
    setDeleting(expenseId);
    try {
      await api.delete(`/groups/${id}/expenses/${expenseId}`);
      setConfirmDelete(null);
      await refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setDeleting(null);
    }
  };

  const settle = async (s) => {
    setError('');
    try {
      await api.post(`/groups/${id}/payments`, s);
      await refresh();
      return true;
    } catch (err) {
      setError(errorMessage(err));
      return false;
    }
  };

  if (!group) return error ? <p className="error">{error}</p> : <p className="muted">Loading…</p>;
  const name = (uid) => group.members.find((m) => m._id === uid)?.name ?? 'Former member';
  const historyGroups = expenses.reduce((groups, expense) => {
    const date = new Date(expense.date);
    const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
    if (!groups[key]) {
      groups[key] = {
        label: date.toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
        entries: [],
      };
    }
    groups[key].entries.push(expense);
    return groups;
  }, {});

  return (
    <>
      <p><Link to="/">All groups</Link></p>
      <h1>{group.name}</h1>
      {error && <p className="error" role="alert">{error}</p>}

      <form className="row" onSubmit={addMember}>
        <input type="email" placeholder="Add a friend by email" value={email} onChange={(e) => setEmail(e.target.value)} required aria-label="Friend's email" />
        <button>Add member</button>
      </form>

      <div className="cols">
        <div>
          <Balances members={group.members} balances={bal.balances} settlements={bal.settlements} onSettle={settle} currentUserId={user.id} />
          <ExpenseForm key={group.members.length} group={group} currentUserId={user.id} onCreated={refresh} />
        </div>
        <section className="panel">
          <h2>History</h2>
          {expenses.length === 0 && <p className="muted">No entries yet. Add an expense to start your group history.</p>}
          {Object.entries(historyGroups).map(([date, groupEntries]) => (
            <section className="history-group" key={date}>
              <h3 className="history-date">{groupEntries.label}</h3>
              <ul className="history">
                {groupEntries.entries.map((e) => {
                  const payment = e.type === 'payment';
                  const description = payment
                    ? `${name(e.paidBy)} paid ${name(e.splits[0]?.user)}`
                    : e.description;
                  return (
                    <li className={`history-item ${payment ? 'history-payment' : 'history-expense'}`} key={e._id}>
                      <div>
                        <strong>{description}</strong>
                        <div className="muted small">
                          {payment ? 'Settle-up payment' : `${name(e.paidBy)} paid`}
                        </div>
                      </div>
                      <div className="right">
                        <span className="amt">{formatINR(e.amount)}</span>
                        {confirmDelete === e._id ? (
                          <span className="inline-confirm">
                            <span className="muted small">Delete this entry?</span>
                            <button type="button" className="primary" disabled={deleting === e._id} onClick={() => remove(e._id)}>
                              {deleting === e._id ? 'Deleting…' : 'Confirm'}
                            </button>
                            <button type="button" className="link" disabled={deleting === e._id} onClick={() => setConfirmDelete(null)}>Cancel</button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            className="link"
                            disabled={deleting !== null}
                            onClick={() => setConfirmDelete(e._id)}
                            aria-label={`Delete ${description}`}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
          {paging.page < paging.pages && <button onClick={() => loadExpenses(paging.page + 1)}>Load more</button>}
        </section>
      </div>
    </>
  );
}
