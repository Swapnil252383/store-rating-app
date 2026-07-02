const pool = require('../config/db');

const SORTABLE_FIELDS = ['name', 'address', 'avg_rating'];

// GET /api/stores?name=&address=&sortBy=&order=
// Lists all stores with overall rating and the current user's own submitted rating.
async function listStoresForUser(req, res) {
  const { name = '', address = '', sortBy = 'name', order = 'asc' } = req.query;
  const userId = req.user.id;

  try {
    const clauses = [];
    const values = [userId];
    let idx = 2;

    if (name) { clauses.push(`s.name ILIKE $${idx++}`); values.push(`%${name}%`); }
    if (address) { clauses.push(`s.address ILIKE $${idx++}`); values.push(`%${address}%`); }

    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const sortField = SORTABLE_FIELDS.includes(sortBy) ? sortBy : 'name';
    const dir = String(order).toLowerCase() === 'desc' ? 'DESC' : 'ASC';

    const query = `
      SELECT s.id, s.name, s.address,
             COALESCE(AVG(r.rating), 0)::float AS avg_rating,
             COUNT(r.id)::int AS rating_count,
             ur.rating AS user_rating
      FROM stores s
      LEFT JOIN ratings r ON r.store_id = s.id
      LEFT JOIN ratings ur ON ur.store_id = s.id AND ur.user_id = $1
      ${where}
      GROUP BY s.id, ur.rating
      ORDER BY ${sortField} ${dir}
    `;

    const result = await pool.query(query, values);
    const stores = result.rows.map((s) => ({ ...s, avg_rating: Number(s.avg_rating.toFixed(2)) }));
    return res.json({ stores });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error while listing stores.' });
  }
}

// POST /api/stores/:storeId/rating   { rating }
// Submits a new rating. Fails if the user already rated this store (use PUT to modify).
async function submitRating(req, res) {
  const { storeId } = req.params;
  const { rating } = req.body;
  const userId = req.user.id;

  try {
    const store = await pool.query('SELECT id FROM stores WHERE id = $1', [storeId]);
    if (store.rows.length === 0) return res.status(404).json({ message: 'Store not found.' });

    const result = await pool.query(
      `INSERT INTO ratings (user_id, store_id, rating)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, store_id)
       DO UPDATE SET rating = EXCLUDED.rating
       RETURNING id, user_id, store_id, rating`,
      [userId, storeId, rating]
    );

    return res.status(201).json({ rating: result.rows[0] });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error while submitting rating.' });
  }
}

// PUT /api/stores/:storeId/rating   { rating }
// Modifies an existing rating.
async function updateRating(req, res) {
  const { storeId } = req.params;
  const { rating } = req.body;
  const userId = req.user.id;

  try {
    const result = await pool.query(
      `UPDATE ratings SET rating = $1
       WHERE user_id = $2 AND store_id = $3
       RETURNING id, user_id, store_id, rating`,
      [rating, userId, storeId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'No existing rating found to update. Submit one first.' });
    }

    return res.json({ rating: result.rows[0] });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error while updating rating.' });
  }
}

module.exports = { listStoresForUser, submitRating, updateRating };
