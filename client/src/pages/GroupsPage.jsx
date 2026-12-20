import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../api';

export default function GroupsPage() {
  const [groups, setGroups] = useState(null);
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/groups').then((r) => setGroups(r.data.groups)).catch((e) => setError(errorMessage(e)));
  }, []);

  const create = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const { data } = await api.post('/groups', { name });
      setGroups((g) => [data.group, ...g]);
      setName('');
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <>
      <h1>Your groups</h1>
      <form className="row" onSubmit={create}>
        <input placeholder="Goa trip, Flat 4B, Office lunch…" value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} aria-label="Group name" />
        <button className="primary">Create group</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      {groups === null ? <p className="muted">Loading…</p> : groups.length === 0 ? (
        <p className="muted">No groups yet. Create one above, then add friends by email.</p>
      ) : (
        <ul className="list">
          {groups.map((g) => (
            <li key={g._id}><Link to={`/groups/${g._id}`}>{g.name}</Link><span className="muted">{g.members.length} members</span></li>
          ))}
        </ul>
      )}
    </>
  );
}
