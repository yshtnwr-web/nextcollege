// WhatIfSimulator.tsx
'use client';
import { useState, useCallback } from 'react';
import { useStore } from '@/store';

export default function WhatIfSimulator() {
  const { profile, recommendations } = useStore();
  const [simMarks, setSimMarks] = useState(profile.marks_percentage || 80);

  const allColleges = recommendations
    ? [...recommendations.dream, ...recommendations.safe, ...recommendations.backup]
    : [];

  const countForMarks = useCallback((marks: number) => {
    return allColleges.filter(c => {
      const delta = marks - (profile.marks_percentage || 80);
      const adjustedProb = Math.max(1, Math.min(99, c.admission_probability + delta * 2.5));
      return adjustedProb >= 20;
    }).length;
  }, [allColleges, profile.marks_percentage]);

  const simCount = countForMarks(simMarks);
  const diff = simMarks - (profile.marks_percentage || 0);

  if (!recommendations) return null;

  return (
    <div className="bg-[#FFB347]/[0.05] border border-[#FFB347]/20 rounded-xl p-4">
      <div className="text-[13px] font-medium text-[#FFB347] mb-3 flex items-center gap-2">
        <i className="ti ti-adjustments" />
        "What if?" simulator
      </div>
      <div className="flex items-center gap-3 flex-wrap">
        <span className="text-[13px] text-[#8B8DB8]">If my marks were</span>
        <input
          type="range" min={40} max={100} step={0.5}
          value={simMarks}
          onChange={e => setSimMarks(parseFloat(e.target.value))}
          className="flex-1 min-w-[120px] max-w-[160px]"
        />
        <span className="text-[15px] font-semibold text-white w-12">{simMarks.toFixed(1)}%</span>
        <span className="text-[13px] text-[#8B8DB8]">→</span>
        <span className="font-semibold text-[#FFB347]">~{simCount} colleges</span>
        {diff !== 0 && (
          <span className={`text-[12px] px-2 py-0.5 rounded-full ${diff > 0 ? 'bg-[#4ECDC4]/15 text-[#4ECDC4]' : 'bg-[#FF6B6B]/15 text-[#FF9E9E]'}`}>
            {diff > 0 ? `+${diff.toFixed(1)}%` : `${diff.toFixed(1)}%`} vs your actual
          </span>
        )}
      </div>
    </div>
  );
}
