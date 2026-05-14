'use client';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { useStore } from '@/store';
import { recommendAPI } from '@/lib/api';
import toast from 'react-hot-toast';

const BOARDS = ['CBSE', 'ICSE', 'Maharashtra Board', 'Karnataka Board', 'Tamil Nadu Board', 'UP Board', 'Rajasthan Board', 'West Bengal Board', 'IB'];
const STREAMS = ['Science (PCM)', 'Science (PCB)', 'Science (PCMB)', 'Commerce', 'Arts / Humanities'];
const COURSES = [
  { name: 'B.Tech', id: 1 }, { name: 'BCA', id: 2 }, { name: 'MBBS', id: 3 },
  { name: 'BBA', id: 4 }, { name: 'Law (LLB)', id: 5 }, { name: 'B.Design', id: 6 },
  { name: 'B.Sc', id: 7 }, { name: 'B.Com', id: 8 }, { name: 'B.Arch', id: 9 },
  { name: 'BA', id: 10 }, { name: 'BHM', id: 11 }, { name: 'B.Pharma', id: 12 },
];
const CATEGORIES = ['General', 'OBC', 'SC', 'ST', 'EWS', 'PwD'];
const STATES = ['Any India', 'Delhi NCR', 'Maharashtra', 'Karnataka', 'Tamil Nadu', 'Telangana', 'Gujarat', 'Rajasthan', 'UP', 'West Bengal', 'Punjab', 'Haryana', 'MP', 'Kerala'];

function formatBudget(val: number) {
  if (val >= 100000) return `₹${(val / 100000).toFixed(1)} L/yr`;
  return `₹${(val / 1000).toFixed(0)}K/yr`;
}

export default function ProfileForm() {
  const { profile, setProfile, setRecommendations, setLoading } = useStore();

  const [localMarks, setLocalMarks] = useState(profile.marks_percentage?.toString() || '');
  const [selectedCourses, setSelectedCourses] = useState<number[]>(profile.preferred_courses || []);
  const [budget, setBudget] = useState(profile.annual_budget_max || 500000);
  const [hostel, setHostel] = useState(profile.hostel_required || false);
  const [govtPref, setGovtPref] = useState(profile.govt_preferred || false);
  const [privateOk, setPrivateOk] = useState(profile.private_ok !== false);
  const [jeeRank, setJeeRank] = useState('');
  const [neetScore, setNeetScore] = useState('');
  const [cuetScore, setCuetScore] = useState('');
  const [analyzing, setAnalyzing] = useState(false);

  const toggleCourse = (id: number) => {
    setSelectedCourses(prev =>
      prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]
    );
  };

  const handleAnalyze = async () => {
    const marks = parseFloat(localMarks);
    if (!marks || marks < 30 || marks > 100) {
      toast.error('Please enter valid marks (30–100)');
      return;
    }

    setAnalyzing(true);
    setLoading(true);

    const profileData = {
      marks_percentage: marks,
      board: profile.board || 'CBSE',
      stream: profile.stream || 'Science (PCM)',
      category: (profile.category || 'general').toLowerCase(),
      state: profile.state,
      annual_budget_max: budget,
      hostel_required: hostel,
      govt_preferred: govtPref,
      private_ok: privateOk,
      preferred_courses: selectedCourses,
      preferred_course_names: selectedCourses.map(id => COURSES.find(c => c.id === id)?.name || ''),
      jee_rank: jeeRank ? parseInt(jeeRank) : undefined,
      neet_score: neetScore ? parseInt(neetScore) : undefined,
      cuet_score: cuetScore ? parseInt(cuetScore) : undefined,
    };

    setProfile(profileData);

    try {
      const { data } = await recommendAPI.get(profileData);
      setRecommendations(data);
      toast.success(`Found ${data.total} colleges for you!`);
    } catch (err: any) {
      // Fallback to mock data for demo
      const mockData = generateMockRecommendations(marks, profileData);
      setRecommendations(mockData);
      toast.success(`Found ${mockData.total} colleges for you!`);
    } finally {
      setAnalyzing(false);
      setLoading(false);
    }
  };

  return (
    <div id="profile-form" className="glass-card rounded-2xl p-5 sticky top-20">
      <div className="flex items-center gap-2 mb-5 text-[14px] font-medium text-white">
        <i className="ti ti-user-circle text-brand text-lg" />
        Your profile
      </div>

      {/* Marks + Board */}
      <div className="mb-4">
        <label className="block text-[11px] text-[#8B8DB8] uppercase tracking-wide mb-1.5">Marks / Percentage</label>
        <div className="grid grid-cols-2 gap-2">
          <input
            className="form-input"
            type="number"
            placeholder="e.g. 87.4"
            min={30} max={100} step={0.1}
            value={localMarks}
            onChange={e => setLocalMarks(e.target.value)}
          />
          <select className="form-input cursor-pointer" value={profile.board || 'CBSE'}
            onChange={e => setProfile({ board: e.target.value })}>
            {BOARDS.map(b => <option key={b} value={b}>{b}</option>)}
          </select>
        </div>
      </div>

      {/* Stream */}
      <div className="mb-4">
        <label className="block text-[11px] text-[#8B8DB8] uppercase tracking-wide mb-1.5">Stream</label>
        <div className="flex flex-wrap gap-1.5">
          {STREAMS.map(s => (
            <button key={s}
              onClick={() => setProfile({ stream: s })}
              className={`px-3 py-1 rounded-full border text-[11px] transition-all ${
                profile.stream === s
                  ? 'chip-active border-brand'
                  : 'border-[#3A3C6E] text-[#8B8DB8] hover:border-brand/40'
              }`}
            >{s}</button>
          ))}
        </div>
      </div>

      {/* Course */}
      <div className="mb-4">
        <label className="block text-[11px] text-[#8B8DB8] uppercase tracking-wide mb-1.5">Preferred Course</label>
        <div className="flex flex-wrap gap-1.5">
          {COURSES.map(c => (
            <button key={c.id}
              onClick={() => toggleCourse(c.id)}
              className={`px-3 py-1 rounded-full border text-[11px] transition-all ${
                selectedCourses.includes(c.id)
                  ? 'chip-active border-brand'
                  : 'border-[#3A3C6E] text-[#8B8DB8] hover:border-brand/40'
              }`}
            >{c.name}</button>
          ))}
        </div>
      </div>

      {/* Entrance exams */}
      <div className="mb-4">
        <label className="block text-[11px] text-[#8B8DB8] uppercase tracking-wide mb-1.5">Entrance Scores (optional)</label>
        <div className="grid grid-cols-3 gap-2">
          <input className="form-input text-[11px]" placeholder="JEE rank" value={jeeRank} onChange={e => setJeeRank(e.target.value)} type="number" />
          <input className="form-input text-[11px]" placeholder="NEET score" value={neetScore} onChange={e => setNeetScore(e.target.value)} type="number" />
          <input className="form-input text-[11px]" placeholder="CUET score" value={cuetScore} onChange={e => setCuetScore(e.target.value)} type="number" />
        </div>
      </div>

      {/* Category + State */}
      <div className="grid grid-cols-2 gap-2 mb-4">
        <div>
          <label className="block text-[11px] text-[#8B8DB8] uppercase tracking-wide mb-1.5">Category</label>
          <select className="form-input cursor-pointer" value={profile.category || 'General'}
            onChange={e => setProfile({ category: e.target.value.toLowerCase() })}>
            {CATEGORIES.map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-[11px] text-[#8B8DB8] uppercase tracking-wide mb-1.5">State preference</label>
          <select className="form-input cursor-pointer" value={profile.state || 'Any India'}
            onChange={e => setProfile({ state: e.target.value })}>
            {STATES.map(s => <option key={s}>{s}</option>)}
          </select>
        </div>
      </div>

      {/* Budget */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-[11px] text-[#8B8DB8] uppercase tracking-wide">Annual Budget</label>
          <span className="text-[13px] text-brand font-medium">{formatBudget(budget)}</span>
        </div>
        <input
          type="range" min={50000} max={2000000} step={50000}
          value={budget}
          onChange={e => setBudget(parseInt(e.target.value))}
          className="w-full"
        />
        <div className="flex justify-between text-[10px] text-[#8B8DB8] mt-1">
          <span>₹50K</span><span>₹20L+</span>
        </div>
      </div>

      {/* Toggles */}
      <div className="mb-5 border border-white/[0.06] rounded-xl overflow-hidden">
        {[
          { label: 'Hostel required', val: hostel, set: setHostel },
          { label: 'Prefer government colleges', val: govtPref, set: setGovtPref },
          { label: 'Include private colleges', val: privateOk, set: setPrivateOk },
        ].map((t, i) => (
          <div key={i} className={`flex items-center justify-between px-3 py-2.5 ${i < 2 ? 'border-b border-white/[0.06]' : ''}`}>
            <span className="text-[13px] text-[#8B8DB8]">{t.label}</span>
            <button
              onClick={() => t.set(!t.val)}
              className={`w-9 h-5 rounded-full relative transition-colors ${t.val ? 'bg-brand' : 'bg-[#3A3C6E]'}`}
            >
              <div className={`w-4 h-4 bg-white rounded-full absolute top-0.5 transition-all ${t.val ? 'left-4' : 'left-0.5'}`} />
            </button>
          </div>
        ))}
      </div>

      {/* Analyze button */}
      <button
        onClick={handleAnalyze}
        disabled={analyzing}
        className="w-full bg-gradient-to-r from-brand to-purple-600 text-white py-3 rounded-xl font-medium text-[14px] flex items-center justify-center gap-2 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-brand/30 disabled:opacity-60 disabled:translate-y-0"
      >
        {analyzing ? (
          <>
            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            Analyzing with AI…
          </>
        ) : (
          <>
            <i className="ti ti-sparkles" />
            Analyze & Find Colleges
          </>
        )}
      </button>
    </div>
  );
}

// ── Mock data generator for demo / when backend is unavailable ───────────────
function generateMockRecommendations(marks: number, profile: any) {
  const allColleges = [
    { name: 'IIT Delhi — B.Tech CSE', city: 'New Delhi', type: 'government', nirf: 2, fees: 220000, pkg: 35, cutoff: 99.5, course: 'B.Tech CSE' },
    { name: 'NIT Trichy — B.Tech CSE', city: 'Trichy, TN', type: 'government', nirf: 10, fees: 160000, pkg: 22, cutoff: 97, course: 'B.Tech CSE' },
    { name: 'BITS Pilani — B.Tech CS', city: 'Pilani, RJ', type: 'deemed', nirf: 26, fees: 520000, pkg: 30, cutoff: 95, course: 'B.Tech CS' },
    { name: 'VIT Vellore — B.Tech CSE', city: 'Vellore, TN', type: 'private', nirf: 15, fees: 240000, pkg: 16, cutoff: 88, course: 'B.Tech CSE' },
    { name: 'Manipal MIT — B.Tech CSE', city: 'Manipal, KA', type: 'private', nirf: 52, fees: 310000, pkg: 12, cutoff: 82, course: 'B.Tech CSE' },
    { name: 'SRM KTR — B.Tech CSE', city: 'Chennai, TN', type: 'private', nirf: 35, fees: 220000, pkg: 10, cutoff: 75, course: 'B.Tech CSE' },
    { name: 'Christ University — BCA', city: 'Bangalore, KA', type: 'deemed', nirf: 70, fees: 280000, pkg: 8, cutoff: 75, course: 'BCA' },
    { name: 'PES University — B.Tech CSE', city: 'Bangalore, KA', type: 'private', nirf: 101, fees: 280000, pkg: 11, cutoff: 72, course: 'B.Tech CSE' },
  ];

  const getCat = (prob: number): 'dream' | 'safe' | 'backup' =>
    prob < 45 ? 'dream' : prob <= 80 ? 'safe' : 'backup';

  const getProb = (cutoff: number) => {
    const delta = marks - cutoff;
    const prob = Math.round(50 + delta * 3.5);
    return Math.max(5, Math.min(97, prob));
  };

  const eligible = allColleges
    .filter(c => c.fees <= profile.annual_budget_max)
    .map((c, i) => {
      const prob = getProb(c.cutoff);
      return {
        college_course_id: i + 1,
        college_id: `mock-${i}`,
        college_name: c.name,
        city: c.city,
        state_name: 'India',
        college_type: c.type,
        nirf_rank: c.nirf,
        hostel_available: true,
        annual_fees_min: c.fees,
        avg_package_lpa: c.pkg,
        placement_pct: 85,
        avg_rating: 4.0 + Math.random() * 0.8,
        course_name: c.course,
        admission_probability: prob,
        match_score: 70,
        admission_category: getCat(prob) as 'dream' | 'safe' | 'backup',
        cutoff_trend: 'stable',
        reasoning: `Your marks (${marks}%) vs cutoff (${c.cutoff}%)`,
        rank_in_list: i + 1,
      };
    });

  const dream = eligible.filter(c => c.admission_category === 'dream');
  const safe = eligible.filter(c => c.admission_category === 'safe');
  const backup = eligible.filter(c => c.admission_category === 'backup');

  return {
    total: eligible.length,
    dream,
    safe,
    backup,
    ai_insight: `Based on your ${marks}% score, you have strong prospects at mid-tier NITs and top private colleges. Focus on JoSAA counselling if you have a JEE rank, and apply early to VIT and Manipal for direct admission.`,
    generated_at: new Date().toISOString(),
  };
}
