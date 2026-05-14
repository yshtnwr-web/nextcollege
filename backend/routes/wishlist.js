// routes/wishlist.js
const router = require('express').Router();
const auth = require('../middleware/auth');
const { query } = require('../models/db');

router.get('/', auth, async (req, res) => {
  const { rows } = await query(
    `SELECT w.*, c.name AS college_name, ci.name AS city, cr.name AS course_name,
            cc.annual_fees_min, cc.specialization
     FROM wishlists w
     JOIN college_courses cc ON w.college_course_id = cc.id
     JOIN colleges c ON cc.college_id = c.id
     JOIN cities ci ON c.city_id = ci.id
     JOIN courses cr ON cc.course_id = cr.id
     WHERE w.user_id = $1 ORDER BY w.added_at DESC`,
    [req.userId]
  );
  res.json(rows);
});

router.post('/', auth, async (req, res) => {
  const { college_course_id, notes } = req.body;
  try {
    await query(
      `INSERT INTO wishlists (user_id, college_course_id, notes) VALUES ($1,$2,$3)
       ON CONFLICT (user_id, college_course_id) DO UPDATE SET notes=$3`,
      [req.userId, college_course_id, notes || null]
    );
    res.json({ saved: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', auth, async (req, res) => {
  await query('DELETE FROM wishlists WHERE id=$1 AND user_id=$2', [req.params.id, req.userId]);
  res.json({ deleted: true });
});

module.exports = router;
