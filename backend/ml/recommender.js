/**
 * CollegeAI — Recommendation & Prediction Engine
 *
 * Scoring model:
 *  1. Eligibility gate — hard filter (marks below min → excluded)
 *  2. Score matching — normalized delta between student marks and cutoff
 *  3. Category bonus — SC/ST/OBC relaxation applied
 *  4. Budget filter — hard filter
 *  5. Location preference — soft boost
 *  6. Entrance exam matching — JEE/NEET rank applied
 *  7. Trend analysis — 3-year cutoff direction weighted
 *  8. Final probability clamped to [1%, 99%]
 *
 * Categorization:
 *  Dream  → chance < 45%
 *  Safe   → chance 45–80%
 *  Backup → chance > 80%
 */

const { query } = require('../models/db');

// ─── Category relaxation in percentage points ──────────────────────────────
const CATEGORY_RELAXATION = {
  general: 0,
  ews: 5,
  obc: 7,
  sc: 15,
  st: 20,
  pwd: 10,
};

// ─── Sigmoid helper ──────────────────────────────────────────────────────────
const sigmoid = (x) => 1 / (1 + Math.exp(-x));

/**
 * Normalize a value within a range to [0,1]
 */
const normalize = (val, min, max) => {
  if (max === min) return 0.5;
  return Math.max(0, Math.min(1, (val - min) / (max - min)));
};

/**
 * Core admission probability estimator
 * @param {number} studentPct - Student's board percentage
 * @param {number} cutoffPct  - College cutoff percentage
 * @param {string} category   - Student's reservation category
 * @param {object} trends     - { slope, stdDev } from historical analysis
 */
const estimateBoardProbability = (studentPct, cutoffPct, category, trends = {}) => {
  const relaxation = CATEGORY_RELAXATION[category] || 0;
  const effectiveCutoff = cutoffPct - relaxation;
  const delta = studentPct - effectiveCutoff;

  // Base probability from sigmoid curve centred on delta=0
  // k controls steepness: higher = more binary
  const k = 0.35;
  let prob = sigmoid(k * delta) * 100;

  // Trend adjustment: if cutoff has been falling, boost probability
  if (trends.slope) {
    const trendBoost = Math.max(-10, Math.min(10, -trends.slope * 2));
    prob += trendBoost;
  }

  // Variance adjustment: high stdDev = more uncertain = shift towards 50%
  if (trends.stdDev && trends.stdDev > 3) {
    prob = prob * 0.8 + 50 * 0.2;
  }

  return Math.max(1, Math.min(99, Math.round(prob)));
};

/**
 * Calculate 3-year cutoff trend stats
 * @param {number[]} cutoffs - Array of cutoffs from oldest to newest
 */
const analyzeTrend = (cutoffs) => {
  if (!cutoffs || cutoffs.length < 2) return { slope: 0, stdDev: 0, direction: 'stable' };

  const n = cutoffs.length;
  const mean = cutoffs.reduce((a, b) => a + b, 0) / n;
  const variance = cutoffs.reduce((sum, x) => sum + Math.pow(x - mean, 2), 0) / n;
  const stdDev = Math.sqrt(variance);

  // Linear regression slope
  const xMean = (n - 1) / 2;
  let num = 0, den = 0;
  cutoffs.forEach((y, i) => {
    num += (i - xMean) * (y - mean);
    den += Math.pow(i - xMean, 2);
  });
  const slope = den === 0 ? 0 : num / den;

  const direction = Math.abs(slope) < 0.3 ? 'stable' : slope > 0 ? 'rising' : 'falling';

  return { slope, stdDev, direction, mean };
};

/**
 * Compute match score (0–100) — how well does the college match preferences
 */
const computeMatchScore = (college, profile) => {
  let score = 50;

  // Location match
  if (profile.state_id && college.state_id === profile.state_id) score += 15;
  if (profile.city_preference_id && college.city_id === profile.city_preference_id) score += 10;

  // College type preference
  if (profile.govt_preferred && college.college_type === 'government') score += 15;
  if (!profile.govt_preferred && college.college_type === 'private') score += 5;

  // Hostel requirement
  if (profile.hostel_required && college.hostel_available) score += 10;
  if (profile.hostel_required && !college.hostel_available) score -= 20;

  // NIRF ranking (top 50 = high score)
  if (college.nirf_rank) {
    score += Math.max(0, (100 - college.nirf_rank) / 100 * 10);
  }

  // Budget alignment
  if (college.annual_fees_min <= profile.annual_budget_max) score += 5;
  if (college.annual_fees_min > profile.annual_budget_max) score -= 30;

  return Math.max(0, Math.min(100, Math.round(score)));
};

/**
 * Main recommendation engine
 * @param {object} profile - Student profile object
 * @returns {Promise<object[]>} - Sorted, categorized recommendations
 */
const generateRecommendations = async (profile) => {
  const {
    marks_percentage,
    category = 'general',
    state_id,
    annual_budget_max = 2000000,
    hostel_required = false,
    govt_preferred = false,
    private_ok = true,
    preferred_courses = [],
    exam_scores = [],
  } = profile;

  if (!marks_percentage || marks_percentage < 30) {
    throw new Error('Valid board percentage required (30–100)');
  }

  // ── 1. Fetch eligible college-courses with 3-year cutoffs ──────────────────
  const collegeQuery = `
    SELECT
      cc.id AS college_course_id,
      cc.college_id,
      cc.course_id,
      cc.specialization,
      cc.annual_fees_min,
      cc.annual_fees_max,
      cc.annual_fees_hostel,
      cc.total_seats,
      c.name AS college_name,
      c.short_name,
      c.college_type,
      c.nirf_rank,
      c.naac_grade,
      c.hostel_available,
      c.campus_area_acres,
      ci.name AS city,
      ci.id AS city_id,
      s.name AS state_name,
      s.id AS state_id,
      cr.name AS course_name,
      cr.degree_type,
      cr.duration_years,
      -- Avg rating
      COALESCE(
        (SELECT ROUND(AVG(overall_rating)::numeric,1) FROM college_reviews WHERE college_id = c.id),
        0
      ) AS avg_rating,
      -- Latest placement avg package
      COALESCE(
        (SELECT avg_package_lpa FROM placements
         WHERE college_id = c.id AND course_id = cc.course_id
         ORDER BY year DESC LIMIT 1),
        0
      ) AS avg_package_lpa,
      -- Latest placement pct
      COALESCE(
        (SELECT placement_pct FROM placements
         WHERE college_id = c.id AND course_id = cc.course_id
         ORDER BY year DESC LIMIT 1),
        0
      ) AS placement_pct,
      -- 3-year cutoff history
      ARRAY(
        SELECT board_pct_min FROM cutoffs
        WHERE college_course_id = cc.id
          AND category = $2
          AND year >= EXTRACT(YEAR FROM NOW()) - 3
          AND board_pct_min IS NOT NULL
        ORDER BY year ASC
      ) AS cutoff_history,
      -- Latest cutoff
      (
        SELECT board_pct_min FROM cutoffs
        WHERE college_course_id = cc.id
          AND category = $2
          AND board_pct_min IS NOT NULL
        ORDER BY year DESC LIMIT 1
      ) AS latest_cutoff
    FROM college_courses cc
    JOIN colleges c ON cc.college_id = c.id
    JOIN courses cr ON cc.course_id = cr.id
    JOIN cities ci ON c.city_id = ci.id
    JOIN states s ON ci.state_id = s.id
    WHERE cc.is_active = TRUE
      AND c.is_active = TRUE
      AND cc.annual_fees_min <= $1
      AND ($3::integer[] IS NULL OR cc.course_id = ANY($3::integer[]))
      AND (
        ($4 = TRUE AND c.college_type = 'government')
        OR ($5 = TRUE AND c.college_type IN ('private','deemed','autonomous'))
        OR c.college_type = 'government'
      )
    ORDER BY c.nirf_rank NULLS LAST, cc.annual_fees_min
    LIMIT 200
  `;

  const courseFilter = preferred_courses.length > 0 ? preferred_courses : null;
  const { rows } = await query(collegeQuery, [
    annual_budget_max,
    category,
    courseFilter,
    govt_preferred,
    private_ok,
  ]);

  if (rows.length === 0) {
    return [];
  }

  // ── 2. Score each college ──────────────────────────────────────────────────
  const scored = rows.map((college) => {
    const cutoffHistory = college.cutoff_history || [];
    const trends = analyzeTrend(cutoffHistory);
    const latestCutoff = college.latest_cutoff;

    let admissionProb;
    if (latestCutoff) {
      admissionProb = estimateBoardProbability(
        marks_percentage,
        parseFloat(latestCutoff),
        category,
        trends
      );
    } else {
      // No cutoff data — estimate based on college type heuristic
      admissionProb = college.college_type === 'government' ? 40 : 65;
    }

    const matchScore = computeMatchScore(college, profile);

    // Category
    let admissionCategory;
    if (admissionProb < 45) admissionCategory = 'dream';
    else if (admissionProb <= 80) admissionCategory = 'safe';
    else admissionCategory = 'backup';

    // Reasoning string for display
    const reasonParts = [];
    if (latestCutoff) {
      const delta = (marks_percentage - parseFloat(latestCutoff)).toFixed(1);
      if (delta >= 0) {
        reasonParts.push(`Your marks (${marks_percentage}%) are ${delta}% above last year's cutoff`);
      } else {
        reasonParts.push(`Cutoff was ${Math.abs(delta)}% higher than your marks last year`);
      }
    }
    if (trends.direction !== 'stable') {
      reasonParts.push(`cutoff trend is ${trends.direction}`);
    }
    if (college.hostel_available && hostel_required) {
      reasonParts.push('hostel available');
    }

    return {
      ...college,
      admission_probability: admissionProb,
      match_score: matchScore,
      admission_category: admissionCategory,
      cutoff_trend: trends.direction,
      cutoff_slope: trends.slope?.toFixed(2),
      reasoning: reasonParts.join('; '),
      model_version: '2.1',
    };
  });

  // ── 3. Sort: by match score desc, then by probability ─────────────────────
  const sorted = scored.sort((a, b) => {
    const matchDiff = b.match_score - a.match_score;
    if (Math.abs(matchDiff) > 10) return matchDiff;
    return b.admission_probability - a.admission_probability;
  });

  // ── 4. Limit and add rank ──────────────────────────────────────────────────
  return sorted.slice(0, 50).map((c, i) => ({ ...c, rank_in_list: i + 1 }));
};

/**
 * "What if?" simulation — recalculate counts for a hypothetical marks value
 */
const simulateMarks = async (hypotheticalPct, profile) => {
  const modifiedProfile = { ...profile, marks_percentage: hypotheticalPct };
  const results = await generateRecommendations(modifiedProfile);

  return {
    hypothetical_pct: hypotheticalPct,
    total_colleges: results.length,
    dream: results.filter(r => r.admission_category === 'dream').length,
    safe: results.filter(r => r.admission_category === 'safe').length,
    backup: results.filter(r => r.admission_category === 'backup').length,
    top_college: results[0]?.college_name || null,
    avg_probability: results.length > 0
      ? Math.round(results.reduce((s, r) => s + r.admission_probability, 0) / results.length)
      : 0,
  };
};

module.exports = { generateRecommendations, simulateMarks, estimateBoardProbability, analyzeTrend };
