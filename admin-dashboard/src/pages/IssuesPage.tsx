import React, { useEffect, useState, useCallback } from 'react';
import { api } from '../services/api';
import type { Issue } from '../types';

const STATUSES = ['', 'pending', 'in_progress', 'resolved', 'rejected'];

function statusBadge(s: string) {
  const cls = `badge badge-${s?.toLowerCase().replace(' ', '_')}`;
  return <span className={cls}>{s || '—'}</span>;
}

export default function IssuesPage() {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(0);
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<Issue | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    api.getIssues(page, 20, status || undefined, category || undefined)
      .then(res => {
        setIssues(res.issues ?? []);
        setTotal(res.totalElements ?? 0);
        setTotalPages(res.totalPages ?? 1);
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [page, status, category]);

  useEffect(() => { load(); }, [load]);

  const filtered = search
    ? issues.filter(i => i.title?.toLowerCase().includes(search.toLowerCase()) || i.category?.toLowerCase().includes(search.toLowerCase()) || i.address?.toLowerCase().includes(search.toLowerCase()))
    : issues;

  return (
    <>
      <div className="page-header">
        <h2>Issues Management</h2>
        <p>{total} total issues</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h3>All Issues</h3>
        </div>
        <div style={{ padding: '14px 20px' }}>
          <div className="filters">
            <input className="form-control search-input" placeholder="Search title, category, address…" value={search} onChange={e => setSearch(e.target.value)} />
            <select className="form-control" value={status} onChange={e => { setStatus(e.target.value); setPage(0); }}>
              {STATUSES.map(s => <option key={s} value={s}>{s || 'All Statuses'}</option>)}
            </select>
            <input className="form-control" placeholder="Category filter" value={category} onChange={e => { setCategory(e.target.value); setPage(0); }} style={{ minWidth: 140 }} />
          </div>
        </div>

        {error && <div className="error-msg" style={{ margin: '0 20px' }}>{error}</div>}

        <div className="table-wrap">
          {loading ? <div className="loading">Loading…</div> : filtered.length === 0 ? (
            <div className="empty"><span>No issues found</span></div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th>Votes</th>
                  <th>Location</th>
                  <th>Created</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(issue => (
                  <tr key={issue.id}>
                    <td style={{ maxWidth: 220 }}>
                      <div style={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{issue.title}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{issue.id.slice(0, 8)}…</div>
                    </td>
                    <td><span style={{ background: 'var(--primary-light)', color: 'var(--primary)', padding: '2px 8px', borderRadius: 12, fontSize: 11, fontWeight: 600 }}>{issue.category}</span></td>
                    <td>{statusBadge(issue.status)}</td>
                    <td>{issue.votes}</td>
                    <td style={{ maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 12, color: 'var(--text-muted)' }}>{issue.address || '—'}</td>
                    <td style={{ fontSize: 12, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{issue.createdAt ? new Date(issue.createdAt).toLocaleDateString() : '—'}</td>
                    <td><button className="btn btn-secondary btn-sm" onClick={() => setSelected(issue)}>View</button></td>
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

      {selected && <IssueModal issue={selected} onClose={() => setSelected(null)} onUpdated={load} />}
    </>
  );
}

function IssueModal({ issue, onClose, onUpdated }: { issue: Issue; onClose: () => void; onUpdated: () => void }) {
  const [detail, setDetail] = useState<Issue>(issue);
  const [newStatus, setNewStatus] = useState(issue.status);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getIssue(issue.id).then(res => setDetail(res.issue ?? res)).catch(() => {});
  }, [issue.id]);

  const handleStatusUpdate = async () => {
    setSaving(true);
    setError('');
    try {
      await api.updateIssueStatus(issue.id, newStatus);
      onUpdated();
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
          <h3>Issue Details</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">
          {error && <div className="error-msg">{error}</div>}
          {detail.image && <img src={detail.image} alt="Issue" className="issue-image" style={{ marginBottom: 16 }} />}
          <h4 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>{detail.title}</h4>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 16 }}>{detail.description}</p>

          <div className="detail-grid" style={{ marginBottom: 16 }}>
            <div className="detail-item"><div className="label">Category</div><div className="value">{detail.category}</div></div>
            <div className="detail-item"><div className="label">Status</div><div className="value">{statusBadge(detail.status)}</div></div>
            <div className="detail-item"><div className="label">Votes</div><div className="value">{detail.votes}</div></div>
            <div className="detail-item"><div className="label">Created</div><div className="value">{detail.createdAt ? new Date(detail.createdAt).toLocaleString() : '—'}</div></div>
            <div className="detail-item" style={{ gridColumn: '1/-1' }}><div className="label">Address</div><div className="value">{detail.address || '—'}</div></div>
            {detail.locationLat && <div className="detail-item"><div className="label">Coordinates</div><div className="value">{detail.locationLat?.toFixed(5)}, {detail.locationLong?.toFixed(5)}</div></div>}
            <div className="detail-item"><div className="label">Citizen ID</div><div className="value" style={{ fontSize: 11 }}>{detail.userId || '—'}</div></div>
          </div>

          {/* AI Analysis Section */}
          <div style={{ background: 'var(--bg-secondary, #f8f9fa)', borderRadius: 10, padding: '14px 16px', marginBottom: 16, border: '1px solid var(--border-color, #e5e7eb)' }}>
            <div style={{ fontWeight: 700, fontSize: 13, letterSpacing: 1, color: 'var(--primary, #6366f1)', marginBottom: 12, textTransform: 'uppercase' }}>🤖 AI Analysis</div>
            <div className="detail-grid">
              <div className="detail-item">
                <div className="label">Detected Category</div>
                <div className="value">
                  {detail.aiCategory
                    ? <span style={{ background: '#e0e7ff', color: '#4338ca', padding: '2px 10px', borderRadius: 12, fontWeight: 700, fontSize: 12 }}>{detail.aiCategory}</span>
                    : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                </div>
              </div>
              <div className="detail-item">
                <div className="label">Confidence</div>
                <div className="value">
                  {detail.aiConfidence != null
                    ? (() => {
                        const pct = Math.round(detail.aiConfidence! * 100);
                        const color = pct >= 70 ? '#16a34a' : pct >= 40 ? '#d97706' : '#dc2626';
                        const label = pct >= 70 ? `${pct}%` : `${pct}% — LOW CONFIDENCE`;
                        return <span style={{ color, fontWeight: 700 }}>{label}</span>;
                      })()
                    : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                </div>
              </div>
              <div className="detail-item">
                <div className="label">Image Authenticity</div>
                <div className="value">
                  {(() => {
                    const s = detail.authenticityStatus;
                    if (!s) return <span style={{ color: 'var(--text-muted)' }}>—</span>;
                    const cfg: Record<string, { bg: string; color: string; label: string }> = {
                      ORIGINAL_LIKELY:               { bg: '#dcfce7', color: '#15803d', label: '✅ ORIGINAL LIKELY' },
                      POSSIBLE_REUSED_IMAGE:         { bg: '#fef9c3', color: '#92400e', label: '⚠️ POSSIBLE REUSED IMAGE' },
                      POSSIBLE_EDITED_OR_DOWNLOADED: { bg: '#fee2e2', color: '#b91c1c', label: '⚠️ POSSIBLE EDITED / DOWNLOADED' },
                      UNKNOWN:                       { bg: '#f3f4f6', color: '#6b7280', label: '❓ UNKNOWN' },
                    };
                    const c = cfg[s] ?? cfg['UNKNOWN'];
                    return <span style={{ background: c.bg, color: c.color, padding: '2px 10px', borderRadius: 12, fontWeight: 700, fontSize: 12 }}>{c.label}</span>;
                  })()}
                </div>
              </div>
              <div className="detail-item">
                <div className="label">Reuse Detection</div>
                <div className="value">
                  {detail.reuseDetected
                    ? <span style={{ background: '#fef9c3', color: '#92400e', padding: '2px 10px', borderRadius: 12, fontWeight: 700, fontSize: 12 }}>⚠️ POSSIBLE REUSED IMAGE</span>
                    : <span style={{ background: '#dcfce7', color: '#15803d', padding: '2px 10px', borderRadius: 12, fontWeight: 700, fontSize: 12 }}>✅ NOT DETECTED</span>}
                </div>
              </div>
              <div className="detail-item">
                <div className="label">AI Processing</div>
                <div className="value">
                  {detail.aiProcessed
                    ? <span style={{ background: '#dcfce7', color: '#15803d', padding: '2px 10px', borderRadius: 12, fontWeight: 700, fontSize: 12 }}>✅ COMPLETED</span>
                    : <span style={{ background: '#f3f4f6', color: '#6b7280', padding: '2px 10px', borderRadius: 12, fontWeight: 700, fontSize: 12 }}>PENDING</span>}
                </div>
              </div>
              {detail.authenticityRisk != null && (
                <div className="detail-item">
                  <div className="label">Authenticity Risk Score</div>
                  <div className="value" style={{ fontWeight: 600 }}>{(detail.authenticityRisk * 100).toFixed(0)}%</div>
                </div>
              )}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Update Status</label>
            <select className="form-control" value={newStatus} onChange={e => setNewStatus(e.target.value)}>
              {STATUSES.filter(Boolean).map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleStatusUpdate} disabled={saving || newStatus === issue.status}>
            {saving ? 'Saving…' : 'Update Status'}
          </button>
        </div>
      </div>
    </div>
  );
}
