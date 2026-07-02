import React, { useEffect, useState } from 'react';
import client from '../api/client';

export default function OwnerDashboard() {
  const [stores, setStores] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    client
      .get('/owner/dashboard')
      .then(({ data }) => setStores(data.stores))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load dashboard.'));
  }, []);

  return (
    <div className="container">
      <div className="section-title">
        <h2>My Store Dashboard</h2>
      </div>
      {error && <div className="alert alert-error">{error}</div>}

      {stores.length === 0 && !error && (
        <div className="card empty-state">No store is currently assigned to your account. Contact an administrator.</div>
      )}

      {stores.map((store) => (
        <div className="card" key={store.id}>
          <h3>{store.name}</h3>
          <p style={{ color: 'var(--text-muted)' }}>{store.address}</p>

          <div className="stat-grid" style={{ marginBottom: 20 }}>
            <div className="stat-card">
              <div className="value">{store.avgRating} ⭐</div>
              <div className="label">Average Rating</div>
            </div>
            <div className="stat-card">
              <div className="value">{store.ratingCount}</div>
              <div className="label">Total Ratings</div>
            </div>
          </div>

          <h4>Users Who Rated This Store</h4>
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Rating</th>
              </tr>
            </thead>
            <tbody>
              {store.raters.map((r) => (
                <tr key={r.userId}>
                  <td>{r.name}</td>
                  <td>{r.email}</td>
                  <td>{r.rating} ⭐</td>
                </tr>
              ))}
            </tbody>
          </table>
          {store.raters.length === 0 && <div className="empty-state">No ratings submitted yet.</div>}
        </div>
      ))}
    </div>
  );
}
