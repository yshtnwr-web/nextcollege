'use client';
import { useStore } from '@/store';
import { XIcon } from 'lucide-react';

function fmtFees(n: number) {
  if (!n) return '—';
  return n >= 100000 ? `₹${(n / 100000).toFixed(1)} L/yr` : `₹${(n / 1000).toFixed(0)}K/yr`;
}

const COMPARE_ROWS = [
  { key: 'college_type', label: 'Type', fmt: (v: string) => v?.charAt(0).toUpperCase() + v?.slice(1) },
  { key: 'city', label: 'City', fmt: (v: string) => v },
  { key: 'nirf_rank', label: 'NIRF Rank', fmt: (v: number) => v ? `#${v}` : 'Not ranked' },
  { key: 'annual_fees_min', label: 'Annual fees', fmt: fmtFees },
  { key: 'avg_package_lpa', label: 'Avg package', fmt: (v: number) => v ? `${v} LPA` : '—' },
  { key: 'placement_pct', label: 'Placement %', fmt: (v: number) => v ? `${v}%` : '—' },
  { key: 'avg_rating', label: 'Rating', fmt: (v: number) => v ? `${parseFloat(v.toString()).toFixed(1)} / 5` : '—' },
  { key: 'hostel_available', label: 'Hostel', fmt: (v: boolean) => v ? '✅ Available' : '❌ Not available' },
  { key: 'admission_probability', label: 'Your chance', fmt: (v: number) => `${v}%` },
];

export default function CompareDrawer({ standalone }: { standalone?: boolean }) {
  const { compareList, removeFromCompare } = useStore();

  if (compareList.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-6 pt-16 text-center">
        <div className="text-5xl mb-4">⚖️</div>
        <div className="text-[16px] font-medium text-white mb-2">No colleges to compare yet</div>
        <div className="text-[14px] text-[#8B8DB8]">Save colleges from your recommendations and click "Compare" on up to 4 colleges.</div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 relative z-10">
      <div className="text-[16px] font-semibold text-white mb-6 flex items-center gap-2">
        <i className="ti ti-arrows-diff text-brand" />
        Compare colleges ({compareList.length})
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <td className="text-[11px] text-[#8B8DB8] uppercase tracking-wide p-3 w-32" />
              {compareList.map(c => (
                <th key={c.college_course_id} className="text-left p-3 min-w-[200px]">
                  <div className="glass-card rounded-xl p-3 relative">
                    <button
                      onClick={() => removeFromCompare(c.college_course_id)}
                      className="absolute top-2 right-2 text-[#8B8DB8] hover:text-white"
                    >
                      <XIcon size={12} />
                    </button>
                    <div className="text-[13px] font-medium text-white leading-snug pr-4">{c.college_name}</div>
                    <div className="text-[11px] text-[#8B8DB8] mt-1">{c.course_name}</div>
                    <span className={`mt-2 inline-block px-2 py-0.5 rounded-full text-[10px] font-medium ${
                      c.admission_category === 'dream' ? 'bg-[#FF6B6B]/15 text-[#FF9E9E]'
                      : c.admission_category === 'safe' ? 'bg-[#4ECDC4]/15 text-[#4ECDC4]'
                      : 'bg-[#FFB347]/15 text-[#FFB347]'
                    }`}>{c.admission_category}</span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {COMPARE_ROWS.map((row, ri) => (
              <tr key={row.key} className={ri % 2 === 0 ? 'bg-white/[0.02]' : ''}>
                <td className="text-[12px] text-[#8B8DB8] p-3 font-medium">{row.label}</td>
                {compareList.map(c => (
                  <td key={c.college_course_id} className="p-3 text-[13px] text-white">
                    {row.fmt((c as any)[row.key])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
