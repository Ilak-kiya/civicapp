import React, { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, LineChart, Line,
} from 'recharts';
import { api } from '../services/api';

const COLORS = ['#1a56db', '#16a34a', '#d97706', '#dc2626', '#0891b2', '#7c3aed', '#db2777'];

export default function AnalyticsPage() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getIssueStats()
      .then(res => setStats(res))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading">Loading analytics…</div>;
  if (error) return <div className="error-msg">{error}</div>;
  if (!stats) return null;

  const statusData: any[] = stats.byStatus ?? [];
  const categoryData: any[] = stats.byCategory ?? [];
  const dateData: any[] = (stats.byDate ?? []).slice(0, 30).reverse();

  const resolvedCount = statusData.find((d: any) => d.status === 'resolved')?.count ?? 0;
  const pendingCount = statusData.find((d: any) => d.status === 'pending')?.count ?? 0;
  const inProgressCount = statusData.find((d: any) => d.status === 'in_progress')?.count ?? 0;
  const resolvedVsPending = [
    { name: 'Resolved', value: Number(resolvedCount) },
    { name: 'Pending', value: Number(pendingCount) },
    { name: 'In Progress', value: Number(inProgressCount) },
  ].filter(d => d.value > 0);

  return (
    <>
      <div className="page-header">
        <h2>Analytics</h2>
        <p>Issue trends and statistics from real backend data</p>
      </div>

      <div className="charts-grid">
        <div className="card">
          <div className="card-header"><h3>Issues by Status</h3></div>
          <div className="card-body">
            {statusData.length === 0 ? <div className="empty"><span>No data</span></div> : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={statusData.map((d: any) => ({ name: d.status, count: Number(d.count) }))}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#1a56db" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header"><h3>Issues by Category</h3></div>
          <div className="card-body">
            {categoryData.length === 0 ? <div className="empty"><span>No data</span></div> : (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie data={categoryData.map((d: any) => ({ name: d.category || 'Unknown', value: Number(d.count) }))} cx="50%" cy="50%" outerRadius={90} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                    {categoryData.map((_: any, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header"><h3>Issues Over Time (Last 30 Days)</h3></div>
          <div className="card-body">
            {dateData.length === 0 ? <div className="empty"><span>No data</span></div> : (
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={dateData.map((d: any) => ({ date: d.date?.slice(5), count: Number(d.count) }))}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="count" stroke="#1a56db" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header"><h3>Resolved vs Pending vs In Progress</h3></div>
          <div className="card-body">
            {resolvedVsPending.length === 0 ? <div className="empty"><span>No data</span></div> : (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie data={resolvedVsPending} cx="50%" cy="50%" innerRadius={60} outerRadius={90} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                    {resolvedVsPending.map((_, i) => <Cell key={i} fill={[COLORS[1], COLORS[2], COLORS[0]][i]} />)}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
