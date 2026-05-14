const router = require('express').Router();
const Anthropic = require('@anthropic-ai/sdk');
const { query } = require('../models/db');
const { optionalAuth } = require('../middleware/auth');
const rateLimit = require('express-rate-limit');
const { logger } = require('../utils/logger');
const { v4: uuidv4 } = require('uuid');

const ai = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const chatLimiter = rateLimit({ windowMs: 60 * 1000, max: 30 });

const SYSTEM_PROMPT = `You are Aria, an expert Indian college admission counselor at CollegeAI. 
You help students who have just received their 12th board results navigate the complex Indian college 
admission process. You are warm, empathetic, and deeply knowledgeable.

You know about:
- JEE Main/Advanced, NEET, CUET, CLAT, NID, NIFT entrance exams
- IITs, NITs, IIITs, central universities, state universities, private colleges
- JoSAA, CSAB counselling processes for engineering
- NEET counselling through MCC for medical
- CUET-UG for central universities
- State-level counselling processes
- Scholarships: INSPIRE, Central Sector, Pragati, NTS, State merit scholarships
- Career paths for B.Tech, MBBS, BBA, BCA, BA, B.Com, Law, Design, Architecture

Rules:
- Always be encouraging but realistic
- Give specific college names when helpful
- Mention approximate cutoffs when you know them
- Keep responses under 150 words unless the question needs more depth
- Use simple, friendly language — the student may be stressed
- If asked about mental health or extreme stress, be compassionate and suggest speaking to a counselor
- Never make guarantees about admissions`;

// ─── Start or continue a chat session ─────────────────────────────────────────
router.post('/message', chatLimiter, optionalAuth, async (req, res) => {
  const { message, session_id, history = [], student_context } = req.body;

  if (!message || message.trim().length === 0) {
    return res.status(400).json({ error: 'Message required' });
  }

  if (message.length > 2000) {
    return res.status(400).json({ error: 'Message too long (max 2000 chars)' });
  }

  try {
    // Build message history for context
    const messages = [
      ...history.slice(-10).map(m => ({ role: m.role, content: m.content })),
      { role: 'user', content: message },
    ];

    // Add student context if available
    let systemWithContext = SYSTEM_PROMPT;
    if (student_context) {
      systemWithContext += `\n\nCurrent student context: ${JSON.stringify(student_context)}`;
    }

    const aiRes = await ai.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 400,
      system: systemWithContext,
      messages,
    });

    const reply = aiRes.content[0]?.text || "I'm sorry, I couldn't process that. Please try again.";
    const tokensUsed = aiRes.usage?.input_tokens + aiRes.usage?.output_tokens || 0;

    // Save to DB if session exists and user is logged in
    let currentSessionId = session_id;
    if (req.userId) {
      try {
        if (!currentSessionId) {
          const sessionRes = await query(
            'INSERT INTO chat_sessions (user_id) VALUES ($1) RETURNING id',
            [req.userId]
          );
          currentSessionId = sessionRes.rows[0].id;
        }

        await query(
          'INSERT INTO chat_messages (session_id, role, content, tokens_used) VALUES ($1,$2,$3,$4)',
          [currentSessionId, 'user', message, 0]
        );
        await query(
          'INSERT INTO chat_messages (session_id, role, content, tokens_used) VALUES ($1,$2,$3,$4)',
          [currentSessionId, 'assistant', reply, tokensUsed]
        );
        await query(
          'UPDATE chat_sessions SET message_count = message_count + 2 WHERE id=$1',
          [currentSessionId]
        );
      } catch (dbErr) {
        logger.warn('Chat save failed:', dbErr.message);
      }
    }

    res.json({
      reply,
      session_id: currentSessionId,
      tokens_used: tokensUsed,
    });

  } catch (err) {
    logger.error('Chat error:', err);
    if (err.status === 429) {
      return res.status(429).json({ error: 'AI service busy, please try again in a moment' });
    }
    res.status(500).json({ error: 'Chat service error', reply: "I'm having trouble right now. Try asking: 'What are DU cutoffs?' or 'Is CSE better than ECE?'" });
  }
});

// ─── Get chat history ─────────────────────────────────────────────────────────
router.get('/history/:sessionId', optionalAuth, async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT role, content, created_at FROM chat_messages
       WHERE session_id = $1 ORDER BY created_at ASC LIMIT 100`,
      [req.params.sessionId]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Could not fetch history' });
  }
});

// ─── Quick question suggestions ───────────────────────────────────────────────
router.get('/suggestions', (req, res) => {
  res.json([
    "What are the JEE cutoffs for NIT Trichy CSE?",
    "Is VIT better than Manipal for B.Tech?",
    "What's the NEET cutoff for MBBS in government colleges?",
    "Which colleges accept 85% for BBA in Delhi?",
    "What scholarships am I eligible for with 90% marks?",
    "How does JoSAA counselling work?",
    "Which is better — B.Tech CSE or B.Tech AI?",
    "What documents do I need for college admission?",
  ]);
});

module.exports = router;
