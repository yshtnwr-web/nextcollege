const router = require('express').Router();
const { body, validationResult } = require('express-validator');
const { generateRecommendations, simulateMarks } = require('../ml/recommender');
const { query, transaction } = require('../models/db');
const { optionalAuth } = require('../middleware/auth');
const { getCache, setCache } = require('../utils/cache');
const { logger } = require('../utils/logger');
const Anthropic = require('@anthropic-ai/sdk');

const ai = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// ─── Main recommendation endpoint ─────────────────────────────────────────────
router.post('/', optionalAuth, [
  body('marks_percentage').isFloat({ min: 30, max: 100 }),
  body('category').isIn(['general','obc','sc','st','ews','pwd']).optional(),
  body('annual_budget_max').isInt({ min: 0 }).optional(),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const profile = {
      marks_percentage: parseFloat(req.body.marks_percentage),
      board_id: req.body.board_id,
      stream_id: req.body.stream_id,
      category: req.body.category || 'general',
      state_id: req.body.state_id,
      city_preference_id: req.body.city_preference_id,
      annual_budget_max: req.body.annual_budget_max || 2000000,
      hostel_required: req.body.hostel_required || false,
      govt_preferred: req.body.govt_preferred || false,
      private_ok: req.body.private_ok !== false,
      preferred_courses: req.body.preferred_courses || [],
      exam_scores: req.body.exam_scores || [],
    };

    // Cache key based on profile fingerprint
    const cacheKey = `rec:${JSON.stringify(profile)}`;
    const cached = await getCache(cacheKey);
    if (cached) return res.json({ ...cached, cached: true });

    const colleges = await generateRecommendations(profile);

    // Generate AI insight using Claude
    const insightPrompt = `
      Student profile: ${profile.marks_percentage}% marks, ${profile.category} category, 
      board percentage. Budget: ₹${(profile.annual_budget_max/100000).toFixed(1)} L/year.
      Top recommendations: ${colleges.slice(0,3).map(c => c.college_name).join(', ')}.
      
      Write a 2-sentence personalized insight for this student about their college prospects. 
      Be warm, realistic, and actionable. Mention their strongest options.
    `;

    let aiInsight = '';
    try {
      const aiRes = await ai.messages.create({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 150,
        messages: [{ role: 'user', content: insightPrompt }],
      });
      aiInsight = aiRes.content[0]?.text || '';
    } catch (aiErr) {
      logger.warn('AI insight skipped:', aiErr.message);
    }

    // Categorize
    const result = {
      total: colleges.length,
      dream: colleges.filter(c => c.admission_category === 'dream'),
      safe: colleges.filter(c => c.admission_category === 'safe'),
      backup: colleges.filter(c => c.admission_category === 'backup'),
      ai_insight: aiInsight,
      generated_at: new Date().toISOString(),
    };

    // Cache for 1 hour
    await setCache(cacheKey, result, 3600);

    // Save to DB if user is logged in
    if (req.userId) {
      try {
        const profileRes = await query(
          `INSERT INTO student_profiles
           (user_id, marks_percentage, category, annual_budget_max, hostel_required, govt_preferred, private_ok)
           VALUES ($1,$2,$3,$4,$5,$6,$7)
           ON CONFLICT DO NOTHING RETURNING id`,
          [req.userId, profile.marks_percentage, profile.category, profile.annual_budget_max,
           profile.hostel_required, profile.govt_preferred, profile.private_ok]
        );

        if (profileRes.rows.length > 0) {
          const profileId = profileRes.rows[0].id;
          // Save top 20 recommendations
          await Promise.all(colleges.slice(0, 20).map(c =>
            query(
              `INSERT INTO recommendations
               (profile_id, college_course_id, category, admission_probability, match_score, rank_in_list, reasoning, model_version)
               VALUES ($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT DO NOTHING`,
              [profileId, c.college_course_id, c.admission_category,
               c.admission_probability, c.match_score, c.rank_in_list,
               c.reasoning, c.model_version]
            )
          ));
        }
      } catch (dbErr) {
        logger.warn('Could not save recommendations:', dbErr.message);
      }
    }

    res.json(result);
  } catch (err) {
    logger.error('Recommendation error:', err);
    res.status(500).json({ error: 'Could not generate recommendations', detail: err.message });
  }
});

// ─── What-if simulation ───────────────────────────────────────────────────────
router.post('/simulate', async (req, res) => {
  const { hypothetical_pct, profile } = req.body;
  if (!hypothetical_pct || !profile) {
    return res.status(400).json({ error: 'hypothetical_pct and profile required' });
  }
  try {
    const result = await simulateMarks(parseFloat(hypothetical_pct), profile);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Career roadmap generation ────────────────────────────────────────────────
router.post('/career-roadmap', async (req, res) => {
  const { course, college_type, interests } = req.body;
  if (!course) return res.status(400).json({ error: 'course required' });

  try {
    const prompt = `
      Generate a detailed 5-year career roadmap for a student pursuing ${course} 
      from a ${college_type || 'private'} college in India.
      Student interests: ${interests || 'general'}.
      
      Include: Year 1-4 academic milestones, internship timeline, skill development, 
      placement preparation, and 3 possible career paths after graduation.
      Format as structured JSON with keys: years (array), career_paths (array), 
      key_skills (array), expected_salary_range.
    `;

    const aiRes = await ai.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 800,
      messages: [{ role: 'user', content: prompt }],
      system: 'Respond only with valid JSON. No markdown fences.',
    });

    const raw = aiRes.content[0]?.text || '{}';
    try {
      const roadmap = JSON.parse(raw);
      res.json(roadmap);
    } catch {
      res.json({ raw_text: raw });
    }
  } catch (err) {
    res.status(500).json({ error: 'Could not generate roadmap' });
  }
});

// ─── Admission strategy ────────────────────────────────────────────────────────
router.post('/strategy', async (req, res) => {
  const { profile, top_colleges } = req.body;

  try {
    const prompt = `
      Student: ${profile.marks_percentage}% in ${profile.board || 'CBSE'}, 
      ${profile.stream || 'PCM'}, ${profile.category} category.
      Considering colleges: ${(top_colleges || []).map(c => c.college_name).join(', ')}.
      
      Write a concise personalized admission strategy including:
      1. Which counselling processes to prioritize (JoSAA/CSAB/State/Direct)
      2. Key deadlines to watch
      3. Documents to prepare now
      4. Application strategy (apply to how many in each category)
      Keep it under 200 words, practical, and numbered.
    `;

    const aiRes = await ai.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 400,
      messages: [{ role: 'user', content: prompt }],
    });

    res.json({ strategy: aiRes.content[0]?.text || '' });
  } catch (err) {
    res.status(500).json({ error: 'Could not generate strategy' });
  }
});

module.exports = router;
