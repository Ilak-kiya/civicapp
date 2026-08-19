import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import { api } from '../services/api';
import type { Issue } from '../types';

const STATUS_COLORS: Record<string, string> = {
  pending: '#d97706',
  in_progress: '#1a56db',
  resolved: '#16a34a',
  rejected: '#dc2626',
};

export default function MapPage() {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    // Load all issues (large page size to get all markers)
    api.getIssues(0, 500)
      .then(res => setIssues((res.issues ?? []).filter((i: Issue) => i.locationLat && i.locationLong)))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const withCoords = issues.filter(i => i.locationLat && i.locationLong);

  // Default center: Tamil Nadu
  const center: [number, number] = withCoords.length > 0
    ? [withCoords[0].locationLat!, withCoords[0].locationLong!]
    : [11.1271, 78.6569];

  if (loading) return <div className="loading">Loading map data…</div>;
  if (error) return <div className="error-msg">{error}</div>;

  return (
    <>
      <div className="page-header">
        <h2>Issue Map</h2>
        <p>{withCoords.length} issues with location data</p>
      </div>

      <div style={{ display: 'flex', gap: 12, marginBottom: 12, flexWrap: 'wrap' }}>
        {Object.entries(STATUS_COLORS).map(([s, c]) => (
          <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
            <div style={{ width: 12, height: 12, borderRadius: '50%', background: c }} />
            <span style={{ textTransform: 'capitalize' }}>{s.replace('_', ' ')}</span>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="map-container">
          {withCoords.length === 0 ? (
            <div className="empty" style={{ height: '100%' }}>
              <span>No issues with location data found</span>
            </div>
          ) : (
            <MapContainer center={center} zoom={10} style={{ height: '100%', width: '100%' }}>
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              {withCoords.map(issue => (
                <CircleMarker
                  key={issue.id}
                  center={[issue.locationLat!, issue.locationLong!]}
                  radius={8}
                  pathOptions={{
                    fillColor: STATUS_COLORS[issue.status] ?? '#64748b',
                    color: '#fff',
                    weight: 1.5,
                    fillOpacity: 0.85,
                  }}
                >
                  <Popup>
                    <div style={{ minWidth: 180 }}>
                      <strong style={{ fontSize: 13 }}>{issue.title}</strong>
                      <div style={{ fontSize: 12, marginTop: 4, color: '#64748b' }}>{issue.category}</div>
                      <div style={{ fontSize: 12, marginTop: 2 }}>
                        Status: <span style={{ color: STATUS_COLORS[issue.status], fontWeight: 600 }}>{issue.status}</span>
                      </div>
                      {issue.address && <div style={{ fontSize: 11, marginTop: 4, color: '#64748b' }}>{issue.address}</div>}
                      <div style={{ fontSize: 11, marginTop: 4, color: '#94a3b8' }}>Votes: {issue.votes}</div>
                    </div>
                  </Popup>
                </CircleMarker>
              ))}
            </MapContainer>
          )}
        </div>
      </div>
    </>
  );
}
