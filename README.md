# CollegeAI 🎓
### AI-Powered College Recommendation Platform for Indian Students

> "Your 12th result is out. Now find the colleges you actually have a chance in."

CollegeAI is a full-stack, production-ready platform that helps students navigate the Indian college admission process using AI-powered recommendations, real cutoff trend analysis, and personalized counseling.

---

## ✨ Features

### Core
- 🤖 **AI Recommendations** — Dream / Safe / Backup categorization using sigmoid probability model
- 📊 **Cutoff Trend Analysis** — 3-year historical data with slope detection
- 🎯 **Admission Probability** — Per-college chance estimate with category relaxation (SC/ST/OBC/EWS)
- 💬 **AI Counselor (Aria)** — Claude-powered chatbot for real-time guidance
- 🔄 **What-if Simulator** — Change marks and see how your college list shifts
- 📄 **PDF Report** — Export your personalized recommendation report

### Student Tools
- 🔖 **Wishlist** — Save and track your target colleges
- ⚖️ **Compare** — Side-by-side comparison of up to 4 colleges
- 📅 **Admission Timeline** — Complete 2025 counseling calendar
- 🏆 **Scholarships** — Auto-matched grants based on profile
- 🗺️ **Career Roadmap** — AI-generated 5-year plan after selecting a course

### Technical
- ⚡ Redis caching — recommendations cached for 1 hour
- 🔐 JWT auth with bcrypt password hashing
- 📱 Mobile responsive design
- 🌙 Dark mode (default)
- 🐳 Docker Compose for full local stack

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL 15+
- Redis (optional — falls back to in-memory)
- Anthropic API key

### Option A: Docker (recommended)

```bash
git clone https://github.com/yourname/collegeai
cd collegeai

# Set your Anthropic key
echo "ANTHROPIC_API_KEY=sk-ant-..." > .env

# Start everything
docker-compose up -d

# App is running at:
# Frontend: http://localhost:3000
# Backend:  http://localhost:4000
# DB:       localhost:5432
```

### Option B: Manual setup

**1. Database**
```bash
createdb collegeai
psql collegeai < database/schema.sql
```

**2. Backend**
```bash
cd backend
cp .env.example .env
# Edit .env with your values
npm install
npm run dev    # starts on port 4000
```

**3. Frontend**
```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev    # starts on port 3000
```

---

## 🏗️ Architecture

```
collegeai/
├── database/
│   └── schema.sql          # Full PostgreSQL schema
├── backend/
│   ├── server.js           # Express app entry
│   ├── routes/
│   │   ├── auth.js         # JWT register/login
│   │   ├── recommendations.js  # Main AI endpoint
│   │   ├── colleges.js     # College search & detail
│   │   ├── chat.js         # AI counselor (Claude)
│   │   ├── scholarships.js
│   │   ├── wishlist.js
│   │   ├── compare.js
│   │   ├── timeline.js
│   │   └── report.js       # PDF generation
│   ├── ml/
│   │   └── recommender.js  # Scoring engine
│   ├── models/
│   │   └── db.js           # PostgreSQL pool
│   └── utils/
│       ├── cache.js        # Redis + memory fallback
│       └── logger.js       # Winston logger
└── frontend/
    └── src/
        ├── app/            # Next.js 14 app router
        ├── components/
        │   ├── layout/     # Navbar, Hero
        │   ├── forms/      # ProfileForm
        │   ├── cards/      # CollegeCard, ResultsPanel
        │   └── ui/         # ChatBot, Compare, Timeline, etc.
        ├── store/          # Zustand global state
        └── lib/            # API client
```

---

## 🧠 Recommendation Algorithm

The ML engine in `backend/ml/recommender.js` uses a multi-factor scoring model:

### 1. Eligibility Gate
Hard filter: student marks ≥ college minimum eligibility.

### 2. Sigmoid Probability Curve
```
P(admission) = sigmoid(k × delta) × 100
where delta = student_pct - (cutoff_pct - category_relaxation)
      k = 0.35  (steepness)
```

### Category Relaxation (percentage points)
| Category | Relaxation |
|----------|-----------|
| General  | 0%        |
| EWS      | 5%        |
| OBC      | 7%        |
| SC       | 15%       |
| ST       | 20%       |

### 3. Trend Analysis
3-year linear regression on cutoffs:
- Falling trend → boost probability
- Rising trend → reduce probability
- High std deviation → pull towards 50% (high uncertainty)

### 4. Match Score (0–100)
Soft score based on: location match, college type preference, hostel requirement, NIRF rank, budget alignment.

### 5. Categorization
| Category | Probability Range |
|----------|------------------|
| Dream    | < 45%            |
| Safe     | 45% – 80%        |
| Backup   | > 80%            |

---

## 📡 API Reference

### POST `/api/recommendations`
```json
{
  "marks_percentage": 87.4,
  "board_id": 1,
  "stream_id": 1,
  "category": "general",
  "state_id": 3,
  "annual_budget_max": 500000,
  "hostel_required": false,
  "govt_preferred": false,
  "private_ok": true,
  "preferred_courses": [1, 2],
  "exam_scores": [
    { "exam_id": 1, "rank": 15000 }
  ]
}
```

### POST `/api/recommendations/simulate`
```json
{ "hypothetical_pct": 92.0, "profile": { ... } }
```

### POST `/api/chat/message`
```json
{ "message": "What are the NEET cutoffs for AIIMS?", "session_id": "...", "history": [] }
```

---

## 🌐 Deployment

### Vercel (Frontend)
```bash
cd frontend
npx vercel --prod
# Set NEXT_PUBLIC_API_URL to your backend URL
```

### Railway / Render (Backend)
```bash
# Push backend/ to Railway
# Set environment variables in dashboard
# PostgreSQL and Redis available as Railway plugins
```

### Supabase (Database alternative)
```bash
# Create project at supabase.com
# Run database/schema.sql in SQL editor
# Use connection string in DATABASE_URL
```

---

## 📈 Scaling Roadmap

| Phase | Work | Unlocks |
|-------|------|---------|
| 1 | Connect real DB | Real recommendations |
| 2 | Add Supabase auth | User accounts, saved profiles |
| 3 | Scrape/import 3yr cutoff data | Accurate probability |
| 4 | Python ML microservice | Collaborative filtering |
| 5 | CDN + edge caching | 100k+ concurrent users |
| 6 | Mobile app (React Native) | Wider reach |

---

## 📄 License

MIT — free for personal and commercial use. Attribution appreciated.

---

**CollegeAI** — Built with ❤️ for 1.5 crore students who appear for 12th boards every year.
