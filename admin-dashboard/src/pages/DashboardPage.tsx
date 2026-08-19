import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import type { DashboardStats } from '../types';

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getDashboard()
      .then(res => setStats(res.data))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading">Loading dashboard…</div>;
  if (error) return <div className="error-msg">{error}</div>;
  if (!stats) return null;

  return (
    <>
      <div className="page-header">
        <h2>Dashboard Overview</h2>
        <p>Real-time civic issue statistics for Tamil Nadu Municipal Administration</p>
      </div>

      <div className="stats-grid">
        <StatCard label="Total Issues" value={stats.totalIssues} color="blue" sub="All reported issues" />
        <StatCard label="Pending" value={stats.pendingIssues} color="orange" sub="Awaiting action" />
        <StatCard label="In Progress" value={stats.inProgressIssues} color="teal" sub="Being resolved" />
        <StatCard label="Resolved" value={stats.resolvedIssues} color="green" sub="Successfully closed" />
        <StatCard label="Total Citizens" value={stats.totalCitizens} color="blue" sub="Registered users" />
        <StatCard label="Total Officers" value={stats.totalOfficers} color="teal" sub="Field officers" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <div className="card">
          <div className="card-header"><h3>Complaint System Stats</h3></div>
          <div className="card-body">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <MiniStat label="Total Complaints" value={stats.totalComplaints} />
              <MiniStat label="Pending" value={stats.pending} />
              <MiniStat label="Resolved" value={stats.resolved} />
              <MiniStat label="Escalated" value={stats.escalated} />
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-header"><h3>Performance</h3></div>
          <div className="card-body">
            <div style={{ textAlign: 'center', padding: '12px 0' }}>
              <div style={{ fontSize: 40, fontWeight: 700, color: 'var(--primary)' }}>
                {stats.averageResolutionHours > 0 ? stats.averageResolutionHours.toFixed(1) : '—'}
              </div>
              <div style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>Average Resolution Hours</div>
            </div>
            {stats.totalIssues > 0 && (
              <div style={{ marginTop: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                  <span>Resolution Rate</span>
                  <span style={{ fontWeight: 600 }}>{((stats.resolvedIssues / stats.totalIssues) * 100).toFixed(1)}%</span>
                </div>
                <div style={{ background: 'var(--border)', borderRadius: 4, height: 8 }}>
                  <div style={{ background: 'var(--success)', borderRadius: 4, height: 8, width: `${Math.min((stats.resolvedIssues / stats.totalIssues) * 100, 100)}%` }} />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

function StatCard({ label, value, color, sub }: { label: string; value: number; color: string; sub: string }) {
  return (
    <div className={`stat-card ${color}`}>
      <div className="label">{label}</div>
      <div className="value">{value.toLocaleString()}</div>
      <div className="sub">{sub}</div>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: number }) {
  return (
    <div style={{ background: 'var(--bg)', borderRadius: 6, padding: '10px 14px' }}>
      <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 700, marginTop: 2 }}>{value.toLocaleString()}</div>
    </div>
  );
}
