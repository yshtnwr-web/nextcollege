'use client';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore } from '@/store';
import CollegeCard from './CollegeCard';
import WhatIfSimulator from '@/components/ui/WhatIfSimulator';
import { DownloadIcon } from 'lucide-react';
import { reportAPI } from '@/lib/api';
import toast from 'react-hot-toast';

const FILTERS = ['All', 'Dream', 'Safe', 'Backup'] as const;
const SORTS = ['Best match', 'Lowest fees', 'Highest package', 'Top rated'] as const;

export default function ResultsPanel() {
  const { recommendations, profile, wishlist } = useStore();
  const [filter, setFilter] = useState<typeof FILTERS[number]>('All');
  const [sort, setSort] = useState<typeof SORTS[number]>('Best match');
  const [exporting, setExporting] = useState(false);

  if (!recommendations) return null;

  const { dream, safe, backup, ai_insight } = recommendations;
  const allColleges = [...dream, ...safe, ...backup];

  const visible = filter === 'All' ? allColleges
    : filter === 'Dream' ? dream
    : filter === 'Safe' ? safe
    : backup;

  const sorted = [...visible].sort((a, b) => {
    if (sort === 'Lowest fees') return a.annual_fees_min - b.annual_fees_min;
    if (sort === 'Highest package') return b.avg_package_lpa - a.avg_package_lpa;
    if (sort === 'Top rated') return b.avg_rating - a.avg_rating;
    return b.match_score - a.match_score;
  });

  const handleExport = async () => {
    setExporting(true);
    try {
      const { data } = await reportAPI.generate({
        profile,
        recommendations: allColleges,
        scholarships: [],
      });
      const win = window.open('', '_blank');
      if (win) { win.document.write(data); win.document.close(); win.print(); }
      toast.success('Report opened — use Print to save as PDF');
    } catch {
      toast.error('Could not generate report');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {/* AI Insight */}
      {ai_insight && (
        <motion.div
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
          className="flex gap-3 bg-brand/[0.08] border border-brand/25 rounded-xl p-4"
        >
          <div className="w-8 h-8 rounded-lg bg-brand/20 flex items-center justify-center flex-shrink-0">
            <i className="ti ti-robot text-brand-light text-[15px]" />
          </div>
          <div className="text-[13px] text-[#8B8DB8] leading-relaxed">
            <span className="text-white font-medium">AI says: </span>
            {ai_insight}
          </div>
        </motion.div>
      )}

      {/* Probability gauges */}
      <motion.div
        initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
        className="grid grid-cols-3 gap-2"
      >
        {[
          { label: 'Dream colleges', count: dream.length, color: '#FF6B6B', bar: 'chance-bar-dream' },
          { label: 'Safe colleges', count: safe.length, color: '#4ECDC4', bar: 'chance-bar-safe' },
          { label: 'Backup colleges', count: backup.length, color: '#FFB347', bar: 'chance-bar-backup' },
        ].map(g => (
          <div key={g.label} className="glass-card rounded-xl p-3 border border-white/[0.08]">
            <div className="text-[11px] text-[#8B8DB8] mb-1.5">{g.label}</div>
            <div className="h-1.5 rounded-full bg-white/[0.08] overflow-hidden mb-2">
              <motion.div
                initial={{ width: 0 }} animate={{ width: `${Math.min(100, g.count * 15)}%` }}
                transition={{ delay: 0.3, duration: 0.8, ease: 'easeOut' }}
                className={`h-full rounded-full ${g.bar}`}
              />
            </div>
            <div className="text-[20px] font-semibold" style={{ color: g.color }}>{g.count}</div>
          </div>
        ))}
      </motion.div>

      {/* What-if simulator */}
      <WhatIfSimulator />

      {/* Filters row */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex gap-1 bg-white/[0.04] rounded-xl p-1">
          {FILTERS.map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-all ${
                filter === f ? 'bg-brand/25 text-white border border-brand/30' : 'text-[#8B8DB8] hover:text-white'
              }`}
            >
              {f} {f === 'All' ? `(${allColleges.length})` : ''}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <select
            className="bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-[12px] text-[#8B8DB8] outline-none cursor-pointer"
            value={sort} onChange={e => setSort(e.target.value as any)}
          >
            {SORTS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <button
            onClick={handleExport}
            disabled={exporting}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/10 text-[12px] text-[#8B8DB8] hover:text-white hover:border-brand/40 transition-all"
          >
            <DownloadIcon size={12} />
            {exporting ? 'Exporting…' : 'PDF'}
          </button>
        </div>
      </div>

      {/* College cards */}
      <div className="flex flex-col gap-3">
        <AnimatePresence mode="popLayout">
          {sorted.map((college, i) => (
            <motion.div
              key={college.college_course_id}
              layout
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ delay: i * 0.05, duration: 0.3 }}
            >
              <CollegeCard college={college} />
            </motion.div>
          ))}
        </AnimatePresence>
        {sorted.length === 0 && (
          <div className="text-center py-12 text-[#8B8DB8] text-[14px]">
            No colleges in this category match your filters.
          </div>
        )}
      </div>
    </div>
  );
}
