const pool = require('../config/db');

// GET /api/owner/dashboard
// Returns the store owner's store(s), average rating, and list of raters.
async function dashboard(req, res) {
  const ownerId = req.user.id;

  try {
    const storesResult = await pool.query(
      `SELECT id, name, email, address FROM stores WHERE owner_id = $1 ORDER BY name ASC`,
      [ownerId]
    );

    if (storesResult.rows.length === 0) {
      return res.json({ stores: [] });
    }

    const storeIds = storesResult.rows.map((s) => s.id);

    const ratingsResult = await pool.query(
      `SELECT r.id AS rating_id, r.rating, r.store_id, r.created_at,
              u.id AS user_id, u.name AS user_name, u.email AS user_email
       FROM ratings r
       JOIN users u ON u.id = r.user_id
       WHERE r.store_id = ANY($1::int[])
       ORDER BY r.created_at DESC`,
      [storeIds]
    );

    const avgResult = await pool.query(
      `SELECT store_id, COALESCE(AVG(rating), 0)::float AS avg_rating, COUNT(*)::int AS rating_count
       FROM ratings
       WHERE store_id = ANY($1::int[])
       GROUP BY store_id`,
      [storeIds]
    );

    const avgMap = {};
    avgResult.rows.forEach((r) => {
      avgMap[r.store_id] = { avgRating: Number(r.avg_rating.toFixed(2)), ratingCount: r.rating_count };
    });

    const stores = storesResult.rows.map((s) => ({
      ...s,
      avgRating: avgMap[s.id]?.avgRating || 0,
      ratingCount: avgMap[s.id]?.ratingCount || 0,
      raters: ratingsResult.rows
        .filter((r) => r.store_id === s.id)
        .map((r) => ({
          userId: r.user_id,
          name: r.user_name,
          email: r.user_email,
          rating: r.rating,
          ratedAt: r.created_at,
        })),
    }));

    return res.json({ stores });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error while fetching owner dashboard.' });
  }
}

module.exports = { dashboard };
