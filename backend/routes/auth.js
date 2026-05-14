const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { query } = require('../models/db');
const { logger } = require('../utils/logger');
const rateLimit = require('express-rate-limit');

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20 });

const issueToken = (user) => jwt.sign(
  { userId: user.id, email: user.email },
  process.env.JWT_SECRET,
  { expiresIn: '30d' }
);

// ─── Register ─────────────────────────────────────────────────────────────────
router.post('/register', authLimiter, [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 8 }),
  body('name').trim().isLength({ min: 2 }),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { email, password, name, phone } = req.body;

  try {
    const existing = await query('SELECT id FROM users WHERE email=$1', [email]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const hash = await bcrypt.hash(password, 12);
    const { rows } = await query(
      `INSERT INTO users (email, password_hash, name, phone)
       VALUES ($1,$2,$3,$4) RETURNING id, email, name`,
      [email, hash, name, phone || null]
    );

    const user = rows[0];
    const token = issueToken(user);
    logger.info(`New user registered: ${email}`);

    res.status(201).json({ token, user: { id: user.id, email: user.email, name: user.name } });
  } catch (err) {
    logger.error('Register error:', err);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// ─── Login ────────────────────────────────────────────────────────────────────
router.post('/login', authLimiter, [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty(),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { email, password } = req.body;

  try {
    const { rows } = await query(
      'SELECT id, email, name, password_hash FROM users WHERE email=$1 AND is_active=TRUE',
      [email]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

    await query('UPDATE users SET last_login=NOW() WHERE id=$1', [user.id]);
    const token = issueToken(user);

    res.json({ token, user: { id: user.id, email: user.email, name: user.name } });
  } catch (err) {
    logger.error('Login error:', err);
    res.status(500).json({ error: 'Login failed' });
  }
});

// ─── Google OAuth callback ────────────────────────────────────────────────────
router.post('/google', authLimiter, async (req, res) => {
  const { google_token, name, email } = req.body;
  if (!email) return res.status(400).json({ error: 'Email required' });

  try {
    let { rows } = await query('SELECT id, email, name FROM users WHERE email=$1', [email]);

    if (rows.length === 0) {
      const ins = await query(
        `INSERT INTO users (email, name, auth_provider, is_verified)
         VALUES ($1,$2,'google',TRUE) RETURNING id, email, name`,
        [email, name]
      );
      rows = ins.rows;
    }

    const user = rows[0];
    const token = issueToken(user);
    res.json({ token, user: { id: user.id, email: user.email, name: user.name } });
  } catch (err) {
    res.status(500).json({ error: 'OAuth failed' });
  }
});

// ─── Me ───────────────────────────────────────────────────────────────────────
router.get('/me', require('../middleware/auth'), async (req, res) => {
  const { rows } = await query(
    'SELECT id, email, name, phone, created_at FROM users WHERE id=$1',
    [req.userId]
  );
  if (!rows.length) return res.status(404).json({ error: 'User not found' });
  res.json(rows[0]);
});

module.exports = router;
