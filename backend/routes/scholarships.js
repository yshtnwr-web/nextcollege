// routes/scholarships.js
const router = require('express').Router();
const { query } = require('../models/db');

router.get('/', async (req, res) => {
  const { marks_pct, category, stream, gender, income } = req.query;

  try {
    let conditions = ['is_active = TRUE'];
    let params = [];
    let pi = 1;

    if (marks_pct) {
      conditions.push(`(min_marks_pct IS NULL OR min_marks_pct <= $${pi++})`);
      conditions.push(`(max_marks_pct IS NULL OR max_marks_pct >= $${pi - 1})`);
      params.push(parseFloat(marks_pct), parseFloat(marks_pct));
      pi++;
    }
    if (category) {
      conditions.push(`(eligible_categories IS NULL OR $${pi++} = ANY(eligible_categories))`);
      params.push(category);
    }
    if (gender) {
      conditions.push(`(gender_restriction = 'all' OR gender_restriction = $${pi++})`);
      params.push(gender);
    }

    const { rows } = await query(
      `SELECT * FROM scholarships WHERE ${conditions.join(' AND ')} ORDER BY amount_per_year DESC`,
      params
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
