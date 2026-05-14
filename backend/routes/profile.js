// routes/profile.js
const router = require('express').Router();
const auth = require('../middleware/auth');
const { query } = require('../models/db');

router.get('/', auth, async (req, res) => {
  const { rows } = await query(
    `SELECT sp.*, b.name AS board_name, st.name AS state_name
     FROM student_profiles sp
     LEFT JOIN boards b ON sp.board_id = b.id
     LEFT JOIN states st ON sp.state_id = st.id
     WHERE sp.user_id = $1 ORDER BY sp.created_at DESC LIMIT 1`,
    [req.userId]
  );
  res.json(rows[0] || null);
});

router.post('/', auth, async (req, res) => {
  const { rows } = await query(
    `INSERT INTO student_profiles
     (user_id, board_id, stream_id, marks_percentage, category, state_id,
      annual_budget_min, annual_budget_max, hostel_required, govt_preferred, private_ok)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
    [req.userId, req.body.board_id, req.body.stream_id, req.body.marks_percentage,
     req.body.category || 'general', req.body.state_id,
     req.body.annual_budget_min || 0, req.body.annual_budget_max || 2000000,
     req.body.hostel_required || false, req.body.govt_preferred || false,
     req.body.private_ok !== false]
  );
  res.status(201).json(rows[0]);
});

module.exports = router;
