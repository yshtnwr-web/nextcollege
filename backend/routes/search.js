// routes/search.js
const router = require('express').Router();
const { query } = require('../models/db');

router.get('/', async (req, res) => {
  const { q } = req.query;
  if (!q || q.length < 2) return res.json([]);
  try {
    const { rows } = await query(
      `SELECT c.id, c.name, c.college_type, ci.name AS city, s.name AS state, c.nirf_rank
       FROM colleges c
       JOIN cities ci ON c.city_id=ci.id
       JOIN states s ON ci.state_id=s.id
       WHERE c.name ILIKE $1 AND c.is_active=TRUE
       ORDER BY c.nirf_rank NULLS LAST LIMIT 10`,
      [`%${q}%`]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
