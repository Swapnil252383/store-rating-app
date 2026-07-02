import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import client from '../api/client';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    client
      .get('/admin/dashboard')
      .then(({ data }) => setStats(data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load dashboard.'));
  }, []);

  return (
    <div className="container">
      <div className="section-title">
        <h2>Admin Dashboard</h2>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      {stats && (
        <div className="stat-grid">
          <div className="stat-card">
            <div className="value">{stats.totalUsers}</div>
            <div className="label">Total Users</div>
          </div>
          <div className="stat-card">
            <div className="value">{stats.totalStores}</div>
            <div className="label">Total Stores</div>
          </div>
          <div className="stat-card">
            <div className="value">{stats.totalRatings}</div>
            <div className="label">Total Ratings Submitted</div>
          </div>
        </div>
      )}

      <div className="card" style={{ marginTop: 24, display: 'flex', gap: 16 }}>
        <Link to="/admin/users" className="btn">Manage Users</Link>
        <Link to="/admin/stores" className="btn secondary">Manage Stores</Link>
      </div>
    </div>
  );
}
