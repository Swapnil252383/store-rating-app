import React, { useEffect, useState, useCallback } from 'react';
import client from '../api/client';
import StarRating from '../components/StarRating.jsx';

export default function UserStores() {
  const [stores, setStores] = useState([]);
  const [filters, setFilters] = useState({ name: '', address: '' });
  const [sortBy, setSortBy] = useState('name');
  const [order, setOrder] = useState('asc');
  const [error, setError] = useState('');
  const [savingId, setSavingId] = useState(null);

  const fetchStores = useCallback(() => {
    const params = { ...filters, sortBy, order };
    client
      .get('/stores', { params })
      .then(({ data }) => setStores(data.stores))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load stores.'));
  }, [filters, sortBy, order]);

  useEffect(() => {
    fetchStores();
  }, [fetchStores]);

  async function handleRate(store, rating) {
    setSavingId(store.id);
    setError('');
    try {
      if (store.user_rating) {
        await client.put(`/stores/${store.id}/rating`, { rating });
      } else {
        await client.post(`/stores/${store.id}/rating`, { rating });
      }
      setStores((prev) =>
        prev.map((s) =>
          s.id === store.id
            ? {
                ...s,
                user_rating: rating,
              }
            : s
        )
      );
      // Refresh to get updated overall average
      fetchStores();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit rating.');
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="container">
      <div className="section-title">
        <h2>Browse Stores</h2>
        <select value={`${sortBy}:${order}`} onChange={(e) => {
          const [f, o] = e.target.value.split(':');
          setSortBy(f); setOrder(o);
        }}>
          <option value="name:asc">Name (A-Z)</option>
          <option value="name:desc">Name (Z-A)</option>
          <option value="avg_rating:desc">Highest Rated</option>
          <option value="avg_rating:asc">Lowest Rated</option>
        </select>
      </div>

      <div className="filters">
        <input placeholder="Search by name" value={filters.name} onChange={(e) => setFilters({ ...filters, name: e.target.value })} />
        <input placeholder="Search by address" value={filters.address} onChange={(e) => setFilters({ ...filters, address: e.target.value })} />
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="store-grid">
        {stores.map((store) => (
          <div className="store-card" key={store.id}>
            <h3>{store.name}</h3>
            <div className="addr">{store.address}</div>
            <div className="rating-row">
              <span>Overall Rating:</span>
              <strong>{store.avg_rating} ⭐ ({store.rating_count})</strong>
            </div>
            <div className="rating-row">
              <span>Your Rating:</span>
              <strong>{store.user_rating ? `${store.user_rating} ⭐` : 'Not rated yet'}</strong>
            </div>
            <div style={{ marginTop: 10 }}>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: 4 }}>
                {store.user_rating ? 'Modify your rating:' : 'Rate this store:'}
              </div>
              <StarRating
                value={store.user_rating || 0}
                disabled={savingId === store.id}
                onRate={(n) => handleRate(store, n)}
              />
            </div>
          </div>
        ))}
      </div>
      {stores.length === 0 && <div className="empty-state">No stores found.</div>}
    </div>
  );
}
