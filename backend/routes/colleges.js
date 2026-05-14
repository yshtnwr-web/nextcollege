const router = require('express').Router();
const { query } = require('../models/db');
const { getCache, setCache } = require('../utils/cache');

// ─── Search & list colleges ───────────────────────────────────────────────────
router.get('/', async (req, res) => {
  const {
    q, type, state_id, course_id, min_fees, max_fees,
    hostel, govt, page = 1, limit = 20, sort = 'nirf',
  } = req.query;

  const offset = (parseInt(page) - 1) * parseInt(limit);

  try {
    let conditions = ['c.is_active = TRUE'];
    let params = [];
    let pi = 1;

    if (q) { conditions.push(`c.name ILIKE $${pi++}`); params.push(`%${q}%`); }
    if (type) { conditions.push(`c.college_type = $${pi++}`); params.push(type); }
    if (state_id) { conditions.push(`s.id = $${pi++}`); params.push(state_id); }
    if (hostel === 'true') { conditions.push('c.hostel_available = TRUE'); }
    if (max_fees) { conditions.push(`cc.annual_fees_min <= $${pi++}`); params.push(parseInt(max_fees)); }

    const where = conditions.join(' AND ');
    const orderMap = { nirf: 'c.nirf_rank NULLS LAST', fees: 'cc.annual_fees_min', rating: 'avg_rating DESC' };
    const orderBy = orderMap[sort] || 'c.nirf_rank NULLS LAST';

    const sql = `
      SELECT DISTINCT ON (c.id)
        c.id, c.name, c.short_name, c.college_type, c.nirf_rank, c.naac_grade,
        c.hostel_available, c.logo_url,
        ci.name AS city, s.name AS state,
        cc.annual_fees_min, cc.annual_fees_max,
        COALESCE((SELECT ROUND(AVG(overall_rating)::numeric,1) FROM college_reviews WHERE college_id=c.id), 0) AS avg_rating,
        COALESCE((SELECT avg_package_lpa FROM placements WHERE college_id=c.id ORDER BY year DESC LIMIT 1), 0) AS avg_package_lpa
      FROM colleges c
      JOIN cities ci ON c.city_id = ci.id
      JOIN states s ON ci.state_id = s.id
      LEFT JOIN college_courses cc ON cc.college_id = c.id AND cc.is_active=TRUE
      WHERE ${where}
      ORDER BY c.id, ${orderBy}
      LIMIT $${pi++} OFFSET $${pi++}
    `;

    params.push(parseInt(limit), offset);
    const { rows } = await query(sql, params);

    // Count
    const countSql = `
      SELECT COUNT(DISTINCT c.id) as total
      FROM colleges c
      JOIN cities ci ON c.city_id=ci.id
      JOIN states s ON ci.state_id=s.id
      LEFT JOIN college_courses cc ON cc.college_id=c.id
      WHERE ${where}
    `;
    const { rows: countRows } = await query(countSql, params.slice(0, -2));

    res.json({
      colleges: rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: parseInt(countRows[0].total),
        pages: Math.ceil(countRows[0].total / parseInt(limit)),
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── College detail ───────────────────────────────────────────────────────────
router.get('/:id', async (req, res) => {
  const cacheKey = `college:${req.params.id}`;
  const cached = await getCache(cacheKey);
  if (cached) return res.json(cached);

  try {
    const { rows } = await query(`
      SELECT
        c.*,
        ci.name AS city, s.name AS state, s.code AS state_code,
        json_agg(DISTINCT jsonb_build_object(
          'id', cc.id,
          'course_name', cr.name,
          'specialization', cc.specialization,
          'seats', cc.total_seats,
          'fees_min', cc.annual_fees_min,
          'fees_max', cc.annual_fees_max,
          'fees_hostel', cc.annual_fees_hostel
        )) FILTER (WHERE cc.id IS NOT NULL) AS courses,
        json_agg(DISTINCT jsonb_build_object(
          'year', p.year,
          'avg_package', p.avg_package_lpa,
          'highest_package', p.highest_package_lpa,
          'placement_pct', p.placement_pct,
          'companies', p.companies_visited
        )) FILTER (WHERE p.id IS NOT NULL) AS placements,
        json_agg(DISTINCT jsonb_build_object(
          'rating', r.overall_rating,
          'text', r.review_text,
          'pros', r.pros,
          'cons', r.cons,
          'batch', r.batch_year
        )) FILTER (WHERE r.id IS NOT NULL AND r.is_verified=TRUE) AS reviews
      FROM colleges c
      JOIN cities ci ON c.city_id=ci.id
      JOIN states s ON ci.state_id=s.id
      LEFT JOIN college_courses cc ON cc.college_id=c.id AND cc.is_active=TRUE
      LEFT JOIN courses cr ON cr.id=cc.course_id
      LEFT JOIN placements p ON p.college_id=c.id
      LEFT JOIN college_reviews r ON r.college_id=c.id
      WHERE c.id=$1 AND c.is_active=TRUE
      GROUP BY c.id, ci.name, s.name, s.code
    `, [req.params.id]);

    if (!rows.length) return res.status(404).json({ error: 'College not found' });

    await setCache(cacheKey, rows[0], 3600);
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Cutoff history for a college-course ─────────────────────────────────────
router.get('/:id/cutoffs', async (req, res) => {
  const { course_id, category = 'general' } = req.query;

  try {
    const { rows } = await query(`
      SELECT cu.year, cu.category, cu.cutoff_score, cu.cutoff_rank,
             cu.board_pct_min, cu.round_number, e.short_name AS exam
      FROM cutoffs cu
      JOIN college_courses cc ON cu.college_course_id = cc.id
      LEFT JOIN entrance_exams e ON cu.exam_id = e.id
      WHERE cc.college_id = $1
        AND cu.category = $2
        ${course_id ? 'AND cc.course_id = $3' : ''}
      ORDER BY cu.year DESC, cu.round_number ASC
      LIMIT 50
    `, course_id ? [req.params.id, category, course_id] : [req.params.id, category]);

    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Compare multiple colleges ────────────────────────────────────────────────
router.post('/compare', async (req, res) => {
  const { college_ids } = req.body;
  if (!Array.isArray(college_ids) || college_ids.length < 2 || college_ids.length > 5) {
    return res.status(400).json({ error: 'Send 2–5 college IDs' });
  }

  try {
    const { rows } = await query(`
      SELECT
        c.id, c.name, c.college_type, c.nirf_rank, c.naac_grade,
        c.hostel_available, c.campus_area_acres,
        ci.name AS city, s.name AS state,
        MIN(cc.annual_fees_min) AS min_fees,
        MAX(cc.annual_fees_max) AS max_fees,
        COALESCE(MAX(p.avg_package_lpa),0) AS avg_package,
        COALESCE(MAX(p.highest_package_lpa),0) AS highest_package,
        COALESCE(MAX(p.placement_pct),0) AS placement_pct,
        COALESCE(ROUND(AVG(r.overall_rating)::numeric,1),0) AS avg_rating,
        COUNT(DISTINCT r.id) AS review_count
      FROM colleges c
      JOIN cities ci ON c.city_id=ci.id
      JOIN states s ON ci.state_id=s.id
      LEFT JOIN college_courses cc ON cc.college_id=c.id
      LEFT JOIN placements p ON p.college_id=c.id
      LEFT JOIN college_reviews r ON r.college_id=c.id
      WHERE c.id = ANY($1::uuid[])
      GROUP BY c.id, ci.name, s.name
    `, [college_ids]);

    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
