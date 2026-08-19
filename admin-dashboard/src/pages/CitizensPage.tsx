import React, { useEffect, useState, useCallback } from 'react';
import { api } from '../services/api';
import type { Citizen } from '../types';

export default function CitizensPage() {
  const [citizens, setCitizens] = useState<Citizen[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    api.getCitizens(page, 20)
      .then(res => {
        setCitizens(res.users ?? []);
        setTotal(res.totalElements ?? 0);
        setTotalPages(res.totalPages ?? 1);
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [page]);

  useEffect(() => { load(); }, [load]);

  const filtered = search
    ? citizens.filter(c => c.name?.toLowerCase().includes(search.toLowerCase()) || c.email?.toLowerCase().includes(search.toLowerCase()))
    : citizens;

  const toggleActive = async (c: Citizen) => {
    try {
      await api.updateUser(c.id, { active: !c.active });
      load();
    } catch (err: any) { setError(err.message); }
  };

  return (
    <>
      <div className="page-header">
        <h2>Citizen Management</h2>
        <p>{total} registered citizens</p>
      </div>

      <div className="card">
        <div style={{ padding: '14px 20px' }}>
          <input className="form-control search-input" placeholder="Search name or email…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>

        {error && <div className="error-msg" style={{ margin: '0 20px' }}>{error}</div>}

        <div className="table-wrap">
          {loading ? <div className="loading">Loading…</div> : filtered.length === 0 ? (
            <div className="empty"><span>No citizens found</span></div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Issues Reported</th>
                  <th>Status</th>
                  <th>Joined</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(c => (
                  <tr key={c.id}>
                    <td style={{ fontWeight: 500 }}>{c.name}</td>
                    <td style={{ color: 'var(--text-muted)', fontSize: 13 }}>{c.email}</td>
                    <td style={{ color: 'var(--text-muted)', fontSize: 13 }}>{c.phone || '—'}</td>
                    <td>
                      <span style={{ background: 'var(--primary-light)', color: 'var(--primary)', padding: '2px 10px', borderRadius: 12, fontSize: 12, fontWeight: 600 }}>
                        {c.issueCount}
                      </span>
                    </td>
                    <td><span className={`badge badge-${c.active ? 'active' : 'inactive'}`}>{c.active ? 'Active' : 'Suspended'}</span></td>
                    <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{c.createdAt ? new Date(c.createdAt).toLocaleDateString() : '—'}</td>
                    <td>
                      <button className={`btn btn-sm ${c.active ? 'btn-danger' : 'btn-secondary'}`} onClick={() => toggleActive(c)}>
                        {c.active ? 'Suspend' : 'Restore'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="pagination">
          <span>Page {page + 1} of {totalPages} ({total} total)</span>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
            <button className="btn btn-secondary btn-sm" disabled={page === 0} onClick={() => setPage(p => p - 1)}>← Prev</button>
            <button className="btn btn-secondary btn-sm" disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)}>Next →</button>
          </div>
        </div>
      </div>
    </>
  );
}
