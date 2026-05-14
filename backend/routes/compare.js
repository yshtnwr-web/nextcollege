// routes/compare.js
const router = require('express').Router();
const { query } = require('../models/db');

router.post('/', async (req, res) => {
  const { college_ids } = req.body;
  if (!Array.isArray(college_ids) || college_ids.length < 2) {
    return res.status(400).json({ error: 'At least 2 college IDs required' });
  }
  try {
    const { rows } = await query(
      `SELECT c.id, c.name, c.college_type, c.nirf_rank, c.naac_grade, c.hostel_available,
              ci.name AS city, s.name AS state,
              MIN(cc.annual_fees_min) AS min_fees,
              COALESCE(MAX(p.avg_package_lpa),0) AS avg_package,
              COALESCE(ROUND(AVG(r.overall_rating)::numeric,1),0) AS avg_rating
       FROM colleges c
       JOIN cities ci ON c.city_id=ci.id JOIN states s ON ci.state_id=s.id
       LEFT JOIN college_courses cc ON cc.college_id=c.id
       LEFT JOIN placements p ON p.college_id=c.id
       LEFT JOIN college_reviews r ON r.college_id=c.id
       WHERE c.id = ANY($1::uuid[]) GROUP BY c.id, ci.name, s.name`,
      [college_ids]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
