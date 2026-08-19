import React, { useEffect, useState, useCallback } from 'react';
import { api } from '../services/api';
import type { Officer, Department } from '../types';

const RANKS = ['JUNIOR_ENGINEER', 'ASSISTANT_ENGINEER', 'ASSISTANT_COMMISSIONER', 'COMMISSIONER'];

export default function OfficersPage() {
  const [officers, setOfficers] = useState<Officer[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([api.getOfficers(), api.getDepartments()])
      .then(([oRes, dRes]) => {
        setOfficers(oRes.officers ?? []);
        setDepartments(dRes.departments ?? []);
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = search
    ? officers.filter(o => o.name?.toLowerCase().includes(search.toLowerCase()) || o.email?.toLowerCase().includes(search.toLowerCase()) || o.employeeId?.toLowerCase().includes(search.toLowerCase()) || o.departmentName?.toLowerCase().includes(search.toLowerCase()))
    : officers;

  const toggleActive = async (o: Officer) => {
    try {
      await api.updateOfficer(o.id, { active: !o.active });
      load();
    } catch (err: any) { setError(err.message); }
  };

  return (
    <>
      <div className="page-header" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <h2>Officer Management</h2>
          <p>{officers.length} officers registered</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Officer</button>
      </div>

      <div className="card">
        <div style={{ padding: '14px 20px' }}>
          <input className="form-control search-input" placeholder="Search name, email, employee ID, department…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>

        {error && <div className="error-msg" style={{ margin: '0 20px' }}>{error}</div>}

        <div className="table-wrap">
          {loading ? <div className="loading">Loading…</div> : filtered.length === 0 ? (
            <div className="empty"><span>No officers found</span></div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Employee ID</th>
                  <th>Department</th>
                  <th>Rank</th>
                  <th>Ward / Zone</th>
                  <th>Status</th>
                  <th>Joined</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(o => (
                  <tr key={o.id}>
                    <td>
                      <div style={{ fontWeight: 500 }}>{o.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{o.email}</div>
                    </td>
                    <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{o.employeeId || '—'}</td>
                    <td>{o.departmentName || '—'}</td>
                    <td><span style={{ fontSize: 11, background: 'var(--primary-light)', color: 'var(--primary)', padding: '2px 8px', borderRadius: 12, fontWeight: 600 }}>{o.rank?.replace(/_/g, ' ')}</span></td>
                    <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{[o.wardName, o.zoneName].filter(Boolean).join(' / ') || '—'}</td>
                    <td><span className={`badge badge-${o.active ? 'active' : 'inactive'}`}>{o.active ? 'Active' : 'Inactive'}</span></td>
                    <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{o.createdAt ? new Date(o.createdAt).toLocaleDateString() : '—'}</td>
                    <td>
                      <button className={`btn btn-sm ${o.active ? 'btn-danger' : 'btn-secondary'}`} onClick={() => toggleActive(o)}>
                        {o.active ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {showCreate && <CreateOfficerModal departments={departments} onClose={() => setShowCreate(false)} onCreated={load} />}
    </>
  );
}

function CreateOfficerModal({ departments, onClose, onCreated }: { departments: Department[]; onClose: () => void; onCreated: () => void }) {
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', employeeId: '', rank: RANKS[0], departmentId: departments[0]?.id ?? '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.createOfficer(form);
      onCreated();
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h3>Add New Officer</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <div className="error-msg">{error}</div>}
            <div className="form-row">
              <div className="form-group"><label className="form-label">Full Name</label><input className="form-control" required value={form.name} onChange={e => set('name', e.target.value)} /></div>
              <div className="form-group"><label className="form-label">Email</label><input className="form-control" type="email" required value={form.email} onChange={e => set('email', e.target.value)} /></div>
            </div>
            <div className="form-row">
              <div className="form-group"><label className="form-label">Password</label><input className="form-control" type="password" required value={form.password} onChange={e => set('password', e.target.value)} /></div>
              <div className="form-group"><label className="form-label">Phone</label><input className="form-control" value={form.phone} onChange={e => set('phone', e.target.value)} /></div>
            </div>
            <div className="form-row">
              <div className="form-group"><label className="form-label">Employee ID</label><input className="form-control" required value={form.employeeId} onChange={e => set('employeeId', e.target.value)} /></div>
              <div className="form-group">
                <label className="form-label">Rank</label>
                <select className="form-control" value={form.rank} onChange={e => set('rank', e.target.value)}>
                  {RANKS.map(r => <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Department</label>
              <select className="form-control" required value={form.departmentId} onChange={e => set('departmentId', e.target.value)}>
                <option value="">Select department…</option>
                {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Creating…' : 'Create Officer'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
