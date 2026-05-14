'use client';
import { useStore } from '@/store';

const SCHOLARSHIPS = [
  { name: 'Central Sector Scheme of Scholarships', provider: 'Govt of India · UGC', amount: 12000, renewable: true, eligibility: 'Top 80th percentile in 12th board, family income < ₹8L', category: 'Merit-based' },
  { name: 'INSPIRE Scholarship', provider: 'DST, Govt of India', amount: 80000, renewable: true, eligibility: 'Top 1% in 12th board, pursuing Natural Sciences', category: 'Science' },
  { name: 'AICTE Pragati Scholarship', provider: 'AICTE', amount: 50000, renewable: true, eligibility: 'Girls pursuing technical education in AICTE-approved colleges', category: 'Girls in Tech' },
  { name: 'National Talent Search (NTS)', provider: 'NCERT', amount: 18000, renewable: true, eligibility: 'NTS exam qualified in Class 10', category: 'Merit-based' },
  { name: 'Post-Matric Scholarship (SC/ST)', provider: 'Ministry of Social Justice', amount: 25000, renewable: true, eligibility: 'SC/ST students, family income < ₹2.5L', category: 'Category-based' },
  { name: 'PM Yashasvi Scholarship', provider: 'Ministry of Education', amount: 75000, renewable: true, eligibility: 'OBC/EBC/DNT students, income < ₹2.5L', category: 'Category-based' },
  { name: 'Begum Hazrat Mahal Scholarship', provider: 'Maulana Azad Education Foundation', amount: 12000, renewable: false, eligibility: 'Minority community girls, 50%+ in 10th/12th', category: 'Girls + Minority' },
  { name: 'Vidyadhan Scholarship', provider: 'Sarojini Damodaran Foundation', amount: 50000, renewable: true, eligibility: 'Merit + means, income < ₹2L', category: 'Merit + Need' },
];

function fmt(n: number) {
  return `₹${n.toLocaleString('en-IN')}/yr`;
}

export default function ScholarshipsTab() {
  const { profile } = useStore();

  const relevant = SCHOLARSHIPS.filter(s => {
    if (!profile.marks_percentage) return true;
    return true; // All shown; backend would filter
  });

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 relative z-10">
      <div className="flex items-start justify-between mb-2">
        <div>
          <div className="text-[16px] font-semibold text-white flex items-center gap-2">
            <i className="ti ti-award text-brand" />
            Scholarships for You
          </div>
          {profile.marks_percentage && (
            <div className="text-[13px] text-[#8B8DB8] mt-1">
              Based on {profile.marks_percentage}% · {(profile.category || 'General').toUpperCase()} · {profile.stream || 'Science'}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 mt-4">
        {relevant.map((s, i) => (
          <div key={i} className="glass-card rounded-xl p-4 border border-white/[0.08] hover:border-[#4ECDC4]/30 transition-all">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1">
                <div className="text-[13px] font-medium text-[#4ECDC4] mb-0.5">{s.name}</div>
                <div className="text-[11px] text-[#8B8DB8] mb-2">{s.provider}</div>
                <div className="text-[12px] text-[#8B8DB8] leading-relaxed">{s.eligibility}</div>
              </div>
              <div className="text-right flex-shrink-0">
                <div className="text-[20px] font-semibold text-white">{fmt(s.amount)}</div>
                <div className="text-[10px] text-[#8B8DB8] mt-0.5">{s.renewable ? '🔄 Renewable' : 'One-time'}</div>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="px-2 py-0.5 rounded-full bg-white/[0.05] text-[10px] text-[#8B8DB8] border border-white/10">{s.category}</span>
              <button className="text-[12px] text-brand hover:text-brand-light transition-colors">Apply → </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
