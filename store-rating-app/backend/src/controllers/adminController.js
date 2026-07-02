const bcrypt = require('bcryptjs');
const pool = require('../config/db');

const SORTABLE_USER_FIELDS = ['name', 'email', 'address', 'role', 'created_at'];
const SORTABLE_STORE_FIELDS = ['name', 'email', 'address', 'rating', 'created_at'];

function sortClause(field, order, allowed, fallback) {
  const col = allowed.includes(field) ? field : fallback;
  const dir = String(order).toLowerCase() === 'desc' ? 'DESC' : 'ASC';
  return `${col} ${dir}`;
}

// GET /api/admin/dashboard
async function dashboard(req, res) {
  try {
    const [{ rows: userCount }, { rows: storeCount }, { rows: ratingCount }] = await Promise.all([
      pool.query('SELECT COUNT(*)::int AS count FROM users'),
      pool.query('SELECT COUNT(*)::int AS count FROM stores'),
      pool.query('SELECT COUNT(*)::int AS count FROM ratings'),
    ]);

    return res.json({
      totalUsers: userCount[0].count,
      totalStores: storeCount[0].count,
      totalRatings: ratingCount[0].count,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error fetching dashboard stats.' });
  }
}

// POST /api/admin/users  (Admin can create NORMAL_USER, STORE_OWNER, or ADMIN)
async function createUser(req, res) {
  const { name, email, password, address, role } = req.body;
  const validRoles = ['ADMIN', 'NORMAL_USER', 'STORE_OWNER'];
  const finalRole = validRoles.includes(role) ? role : 'NORMAL_USER';

  try {
    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const hashed = await bcrypt.hash(password, 10);
    const result = await pool.query(
      `INSERT INTO users (name, email, password, address, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name, email, address, role, created_at`,
      [name, email, hashed, address, finalRole]
    );

    return res.status(201).json({ user: result.rows[0] });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error while creating user.' });
  }
}

// GET /api/admin/users?name=&email=&address=&role=&sortBy=&order=
async function listUsers(req, res) {
  const { name = '', email = '', address = '', role = '', sortBy = 'name', order = 'asc' } = req.query;

  try {
    const clauses = [];
    const values = [];
    let idx = 1;

    if (name) { clauses.push(`name ILIKE $${idx++}`); values.push(`%${name}%`); }
    if (email) { clauses.push(`email ILIKE $${idx++}`); values.push(`%${email}%`); }
    if (address) { clauses.push(`address ILIKE $${idx++}`); values.push(`%${address}%`); }
    if (role) { clauses.push(`role = $${idx++}`); values.push(role); }

    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const orderSql = sortClause(sortBy, order, SORTABLE_USER_FIELDS, 'name');

    const query = `
      SELECT id, name, email, address, role, created_at
      FROM users
      ${where}
      ORDER BY ${orderSql}
    `;

    const result = await pool.query(query, values);
    return res.json({ users: result.rows });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error while listing users.' });
  }
}

// GET /api/admin/users/:id  (includes rating if STORE_OWNER)
async function getUserDetail(req, res) {
  const { id } = req.params;
  try {
    const result = await pool.query(
      'SELECT id, name, email, address, role, created_at FROM users WHERE id = $1',
      [id]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'User not found.' });

    const user = result.rows[0];

    if (user.role === 'STORE_OWNER') {
      const ratingResult = await pool.query(
        `SELECT COALESCE(AVG(r.rating), 0)::float AS avg_rating, COUNT(r.id)::int AS rating_count
         FROM stores s
         LEFT JOIN ratings r ON r.store_id = s.id
         WHERE s.owner_id = $1`,
        [id]
      );
      user.averageRating = Number(ratingResult.rows[0].avg_rating.toFixed(2));
      user.ratingCount = ratingResult.rows[0].rating_count;
    }

    return res.json({ user });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error while fetching user detail.' });
  }
}

// POST /api/admin/stores
async function createStore(req, res) {
  const { name, email, address, ownerId } = req.body;

  try {
    if (ownerId) {
      const ownerCheck = await pool.query('SELECT id, role FROM users WHERE id = $1', [ownerId]);
      if (ownerCheck.rows.length === 0) {
        return res.status(400).json({ message: 'Specified store owner does not exist.' });
      }
      if (ownerCheck.rows[0].role !== 'STORE_OWNER') {
        return res.status(400).json({ message: 'Specified user is not a Store Owner.' });
      }
    }

    const existing = await pool.query('SELECT id FROM stores WHERE email = $1', [email]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ message: 'A store with this email already exists.' });
    }

    const result = await pool.query(
      `INSERT INTO stores (name, email, address, owner_id)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, address, owner_id, created_at`,
      [name, email, address, ownerId || null]
    );

    return res.status(201).json({ store: result.rows[0] });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error while creating store.' });
  }
}

// GET /api/admin/stores?name=&email=&address=&sortBy=&order=
async function listStores(req, res) {
  const { name = '', email = '', address = '', sortBy = 'name', order = 'asc' } = req.query;

  try {
    const clauses = [];
    const values = [];
    let idx = 1;

    if (name) { clauses.push(`s.name ILIKE $${idx++}`); values.push(`%${name}%`); }
    if (email) { clauses.push(`s.email ILIKE $${idx++}`); values.push(`%${email}%`); }
    if (address) { clauses.push(`s.address ILIKE $${idx++}`); values.push(`%${address}%`); }

    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const sortField = SORTABLE_STORE_FIELDS.includes(sortBy) ? sortBy : 'name';
    const dir = String(order).toLowerCase() === 'desc' ? 'DESC' : 'ASC';
    const orderSql = sortField === 'rating' ? `avg_rating ${dir}` : `s.${sortField} ${dir}`;

    const query = `
      SELECT s.id, s.name, s.email, s.address, s.owner_id, s.created_at,
             COALESCE(AVG(r.rating), 0)::float AS avg_rating,
             COUNT(r.id)::int AS rating_count
      FROM stores s
      LEFT JOIN ratings r ON r.store_id = s.id
      ${where}
      GROUP BY s.id
      ORDER BY ${orderSql}
    `;

    const result = await pool.query(query, values);
    const stores = result.rows.map((s) => ({ ...s, avg_rating: Number(s.avg_rating.toFixed(2)) }));
    return res.json({ stores });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error while listing stores.' });
  }
}

module.exports = {
  dashboard,
  createUser,
  listUsers,
  getUserDetail,
  createStore,
  listStores,
};
