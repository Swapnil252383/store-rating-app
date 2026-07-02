import React, { useEffect, useState, useCallback } from 'react';
import client from '../api/client';
import SortableTh from '../components/SortableTh.jsx';

function AddStoreModal({ onClose, onCreated }) {
  const [form, setForm] = useState({ name: '', email: '', address: '', ownerId: '' });
  const [owners, setOwners] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    client
      .get('/admin/users', { params: { role: 'STORE_OWNER' } })
      .then(({ data }) => setOwners(data.users))
      .catch(() => {});
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!form.name.trim()) return setError('Store name is required.');
    if (!form.email.trim()) return setError('Store email is required.');
    if (!form.address.trim()) return setError('Store address is required.');

    setLoading(true);
    try {
      await client.post('/admin/stores', {
        ...form,
        ownerId: form.ownerId ? Number(form.ownerId) : null,
      });
      onCreated();
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create store.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>Add New Store</h3>
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Store Name</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Store Email</label>
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Address (max 400 characters)</label>
            <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Store Owner (optional)</label>
            <select value={form.ownerId} onChange={(e) => setForm({ ...form, ownerId: e.target.value })}>
              <option value="">-- None --</option>
              {owners.map((o) => (
                <option key={o.id} value={o.id}>{o.name} ({o.email})</option>
              ))}
            </select>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>
              Only users with the Store Owner role appear here. Create one first via "Add User" if needed.
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
            <button type="submit" className="btn" disabled={loading}>{loading ? 'Creating...' : 'Create Store'}</button>
            <button type="button" className="btn secondary" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AdminStores() {
  const [stores, setStores] = useState([]);
  const [filters, setFilters] = useState({ name: '', email: '', address: '' });
  const [sortBy, setSortBy] = useState('name');
  const [order, setOrder] = useState('asc');
  const [error, setError] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  const fetchStores = useCallback(() => {
    const params = { ...filters, sortBy, order };
    client
      .get('/admin/stores', { params })
      .then(({ data }) => setStores(data.stores))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load stores.'));
  }, [filters, sortBy, order]);

  useEffect(() => {
    fetchStores();
  }, [fetchStores]);

  function handleSort(field) {
    if (sortBy === field) {
      setOrder(order === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setOrder('asc');
    }
  }

  return (
    <div className="container">
      <div className="section-title">
        <h2>Stores</h2>
        <button className="btn" onClick={() => setShowAdd(true)}>+ Add Store</button>
      </div>

      <div className="filters">
        <input placeholder="Filter by name" value={filters.name} onChange={(e) => setFilters({ ...filters, name: e.target.value })} />
        <input placeholder="Filter by email" value={filters.email} onChange={(e) => setFilters({ ...filters, email: e.target.value })} />
        <input placeholder="Filter by address" value={filters.address} onChange={(e) => setFilters({ ...filters, address: e.target.value })} />
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <table>
          <thead>
            <tr>
              <SortableTh label="Name" field="name" sortBy={sortBy} order={order} onSort={handleSort} />
              <SortableTh label="Email" field="email" sortBy={sortBy} order={order} onSort={handleSort} />
              <SortableTh label="Address" field="address" sortBy={sortBy} order={order} onSort={handleSort} />
              <SortableTh label="Rating" field="rating" sortBy={sortBy} order={order} onSort={handleSort} />
            </tr>
          </thead>
          <tbody>
            {stores.map((s) => (
              <tr key={s.id}>
                <td>{s.name}</td>
                <td>{s.email}</td>
                <td>{s.address}</td>
                <td>{s.avg_rating} ⭐ ({s.rating_count})</td>
              </tr>
            ))}
          </tbody>
        </table>
        {stores.length === 0 && <div className="empty-state">No stores found.</div>}
      </div>

      {showAdd && <AddStoreModal onClose={() => setShowAdd(false)} onCreated={fetchStores} />}
    </div>
  );
}
