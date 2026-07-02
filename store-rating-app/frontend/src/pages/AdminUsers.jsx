import React, { useEffect, useState, useCallback } from 'react';
import client from '../api/client';
import SortableTh from '../components/SortableTh.jsx';
import { validateName, validateAddress, validateEmail, validatePassword } from '../utils/validate';

const ROLE_BADGE = {
  ADMIN: 'badge-admin',
  NORMAL_USER: 'badge-normal',
  STORE_OWNER: 'badge-owner',
};

function AddUserModal({ onClose, onCreated }) {
  const [form, setForm] = useState({ name: '', email: '', address: '', password: '', role: 'NORMAL_USER' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  function validateAll() {
    const errs = {
      name: validateName(form.name),
      email: validateEmail(form.email),
      address: validateAddress(form.address),
      password: validatePassword(form.password),
    };
    setErrors(errs);
    return Object.values(errs).every((e) => !e);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');
    if (!validateAll()) return;
    setLoading(true);
    try {
      await client.post('/admin/users', form);
      onCreated();
      onClose();
    } catch (err) {
      setServerError(err.response?.data?.message || 'Failed to create user.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>Add New User</h3>
        {serverError && <div className="alert alert-error">{serverError}</div>}
        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label>Name (20-60 characters)</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            {errors.name && <div className="field-error">{errors.name}</div>}
          </div>
          <div className="form-group">
            <label>Email</label>
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            {errors.email && <div className="field-error">{errors.email}</div>}
          </div>
          <div className="form-group">
            <label>Address (max 400 characters)</label>
            <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            {errors.address && <div className="field-error">{errors.address}</div>}
          </div>
          <div className="form-group">
            <label>Password (8-16 chars, 1 uppercase, 1 special char)</label>
            <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            {errors.password && <div className="field-error">{errors.password}</div>}
          </div>
          <div className="form-group">
            <label>Role</label>
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              <option value="NORMAL_USER">Normal User</option>
              <option value="STORE_OWNER">Store Owner</option>
              <option value="ADMIN">Administrator</option>
            </select>
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
            <button type="submit" className="btn" disabled={loading}>{loading ? 'Creating...' : 'Create User'}</button>
            <button type="button" className="btn secondary" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function UserDetailModal({ userId, onClose }) {
  const [user, setUser] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    client
      .get(`/admin/users/${userId}`)
      .then(({ data }) => setUser(data.user))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load user.'));
  }, [userId]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>User Details</h3>
        {error && <div className="alert alert-error">{error}</div>}
        {user && (
          <div>
            <p><strong>Name:</strong> {user.name}</p>
            <p><strong>Email:</strong> {user.email}</p>
            <p><strong>Address:</strong> {user.address}</p>
            <p><strong>Role:</strong> <span className={`badge ${ROLE_BADGE[user.role]}`}>{user.role}</span></p>
            {user.role === 'STORE_OWNER' && (
              <p><strong>Average Rating:</strong> {user.averageRating} ⭐ ({user.ratingCount} ratings)</p>
            )}
          </div>
        )}
        <button className="btn secondary" onClick={onClose} style={{ marginTop: 16 }}>Close</button>
      </div>
    </div>
  );
}

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [filters, setFilters] = useState({ name: '', email: '', address: '', role: '' });
  const [sortBy, setSortBy] = useState('name');
  const [order, setOrder] = useState('asc');
  const [error, setError] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [detailId, setDetailId] = useState(null);

  const fetchUsers = useCallback(() => {
    const params = { ...filters, sortBy, order };
    client
      .get('/admin/users', { params })
      .then(({ data }) => setUsers(data.users))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load users.'));
  }, [filters, sortBy, order]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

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
        <h2>Users</h2>
        <button className="btn" onClick={() => setShowAdd(true)}>+ Add User</button>
      </div>

      <div className="filters">
        <input placeholder="Filter by name" value={filters.name} onChange={(e) => setFilters({ ...filters, name: e.target.value })} />
        <input placeholder="Filter by email" value={filters.email} onChange={(e) => setFilters({ ...filters, email: e.target.value })} />
        <input placeholder="Filter by address" value={filters.address} onChange={(e) => setFilters({ ...filters, address: e.target.value })} />
        <select value={filters.role} onChange={(e) => setFilters({ ...filters, role: e.target.value })}>
          <option value="">All Roles</option>
          <option value="NORMAL_USER">Normal User</option>
          <option value="STORE_OWNER">Store Owner</option>
          <option value="ADMIN">Administrator</option>
        </select>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <table>
          <thead>
            <tr>
              <SortableTh label="Name" field="name" sortBy={sortBy} order={order} onSort={handleSort} />
              <SortableTh label="Email" field="email" sortBy={sortBy} order={order} onSort={handleSort} />
              <SortableTh label="Address" field="address" sortBy={sortBy} order={order} onSort={handleSort} />
              <SortableTh label="Role" field="role" sortBy={sortBy} order={order} onSort={handleSort} />
              <th></th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.name}</td>
                <td>{u.email}</td>
                <td>{u.address}</td>
                <td><span className={`badge ${ROLE_BADGE[u.role]}`}>{u.role}</span></td>
                <td><button className="btn secondary" onClick={() => setDetailId(u.id)}>View</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {users.length === 0 && <div className="empty-state">No users found.</div>}
      </div>

      {showAdd && <AddUserModal onClose={() => setShowAdd(false)} onCreated={fetchUsers} />}
      {detailId && <UserDetailModal userId={detailId} onClose={() => setDetailId(null)} />}
    </div>
  );
}
