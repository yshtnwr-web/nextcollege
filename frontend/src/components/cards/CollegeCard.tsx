'use client';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { BookmarkIcon, GitCompareIcon, ChevronDownIcon, ChevronUpIcon, MapPinIcon, StarIcon } from 'lucide-react';
import { useStore, College } from '@/store';
import toast from 'react-hot-toast';

interface Props { college: College; }

const CAT_CONFIG = {
  dream:  { label: 'Dream',  color: '#FF6B6B', bg: 'bg-[#FF6B6B]/15', border: 'border-[#FF6B6B]/30', text: 'text-[#FF9E9E]', bar: 'chance-bar-dream',  borderLeft: 'border-dream' },
  safe:   { label: 'Safe',   color: '#4ECDC4', bg: 'bg-[#4ECDC4]/15', border: 'border-[#4ECDC4]/30', text: 'text-[#4ECDC4]', bar: 'chance-bar-safe',   borderLeft: 'border-safe' },
  backup: { label: 'Backup', color: '#FFB347', bg: 'bg-[#FFB347]/15', border: 'border-[#FFB347]/30', text: 'text-[#FFB347]', bar: 'chance-bar-backup', borderLeft: 'border-backup' },
};

function fmtFees(n: number) {
  if (!n) return '—';
  return n >= 100000 ? `₹${(n / 100000).toFixed(1)} L/yr` : `₹${(n / 1000).toFixed(0)}K/yr`;
}

export default function CollegeCard({ college }: Props) {
  const { addToWishlist, removeFromWishlist, wishlist, addToCompare, compareList } = useStore();
  const [expanded, setExpanded] = useState(false);
  const cfg = CAT_CONFIG[college.admission_category];
  const isSaved = wishlist.some(w => w.college_course_id === college.college_course_id);
  const isInCompare = compareList.some(c => c.college_course_id === college.college_course_id);

  const handleSave = () => {
    if (isSaved) {
      removeFromWishlist(college.college_course_id);
      toast.success('Removed from saved');
    } else {
      addToWishlist(college);
      toast.success('Saved to wishlist!');
    }
  };

  const handleCompare = () => {
    if (isInCompare) {
      toast('Already in compare list');
      return;
    }
    if (compareList.length >= 4) {
      toast.error('Max 4 colleges can be compared');
      return;
    }
    addToCompare(college);
    toast.success('Added to compare!');
  };

  return (
    <div
      className={`glass-card rounded-xl border college-card-hover ${cfg.borderLeft}`}
      onClick={() => setExpanded(!expanded)}
    >
      <div className="p-4">
        {/* Top row */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex-1 min-w-0">
            <div className="text-[14px] font-medium text-white leading-snug mb-1 truncate">
              {college.college_name}
            </div>
            <div className="flex items-center gap-1 text-[11px] text-[#8B8DB8]">
              <MapPinIcon size={10} />
              {college.city}
              {college.nirf_rank && (
                <span className="ml-2 px-1.5 py-0.5 rounded bg-white/5 text-[10px]">
                  NIRF #{college.nirf_rank}
                </span>
              )}
              {college.college_type === 'government' && (
                <span className="px-1.5 py-0.5 rounded bg-[#4ECDC4]/10 text-[#4ECDC4] text-[10px] border border-[#4ECDC4]/20">Govt</span>
              )}
            </div>
          </div>
          <span className={`flex-shrink-0 px-2.5 py-1 rounded-full text-[11px] font-medium border ${cfg.bg} ${cfg.border} ${cfg.text}`}>
            {cfg.label}
          </span>
        </div>

        {/* Admission chance bar */}
        <div className="mb-3">
          <div className="flex justify-between text-[11px] mb-1">
            <span className="text-[#8B8DB8]">Admission chance</span>
            <span className={`font-semibold ${cfg.text}`}>{college.admission_probability}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${college.admission_probability}%` }}
              transition={{ duration: 0.9, ease: 'easeOut' }}
              className={`h-full rounded-full ${cfg.bar}`}
            />
          </div>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-4 gap-2 py-2.5 border-t border-b border-white/[0.06] mb-3">
          {[
            { val: fmtFees(college.annual_fees_min), key: 'Annual fees' },
            { val: college.avg_package_lpa ? `${college.avg_package_lpa} LPA` : '—', key: 'Avg package' },
            { val: college.avg_rating ? college.avg_rating.toFixed(1) : '—', key: 'Rating', star: true },
            { val: college.placement_pct ? `${college.placement_pct}%` : '—', key: 'Placed' },
          ].map(s => (
            <div key={s.key} className="text-center">
              <div className="text-[13px] font-medium text-white flex items-center justify-center gap-0.5">
                {s.val}
                {s.star && s.val !== '—' && <StarIcon size={9} className="text-yellow-400 fill-yellow-400" />}
              </div>
              <div className="text-[10px] text-[#8B8DB8] mt-0.5">{s.key}</div>
            </div>
          ))}
        </div>

        {/* Tags + Actions */}
        <div className="flex items-center justify-between">
          <div className="flex gap-1.5 flex-wrap">
            {college.hostel_available && (
              <span className="px-2 py-0.5 rounded bg-white/[0.05] text-[10px] text-[#8B8DB8]">🏠 Hostel</span>
            )}
            {college.naac_grade && (
              <span className="px-2 py-0.5 rounded bg-white/[0.05] text-[10px] text-[#8B8DB8]">NAAC {college.naac_grade}</span>
            )}
            {college.cutoff_trend && college.cutoff_trend !== 'stable' && (
              <span className={`px-2 py-0.5 rounded text-[10px] ${college.cutoff_trend === 'falling' ? 'bg-[#4ECDC4]/10 text-[#4ECDC4]' : 'bg-[#FF6B6B]/10 text-[#FF9E9E]'}`}>
                {college.cutoff_trend === 'falling' ? '↓ Cutoff falling' : '↑ Cutoff rising'}
              </span>
            )}
          </div>
          <div className="flex gap-1.5" onClick={e => e.stopPropagation()}>
            <button
              onClick={handleSave}
              className={`p-1.5 rounded-lg border text-[11px] transition-all flex items-center gap-1 ${
                isSaved
                  ? 'bg-brand/20 border-brand/40 text-brand-light'
                  : 'border-white/10 text-[#8B8DB8] hover:border-brand/40 hover:text-white'
              }`}
            >
              <BookmarkIcon size={11} className={isSaved ? 'fill-brand-light' : ''} />
              <span>{isSaved ? 'Saved' : 'Save'}</span>
            </button>
            <button
              onClick={handleCompare}
              className={`p-1.5 rounded-lg border text-[11px] transition-all flex items-center gap-1 ${
                isInCompare
                  ? 'bg-[#4ECDC4]/20 border-[#4ECDC4]/40 text-[#4ECDC4]'
                  : 'border-white/10 text-[#8B8DB8] hover:border-[#4ECDC4]/40 hover:text-white'
              }`}
            >
              <GitCompareIcon size={11} />
              <span>Compare</span>
            </button>
            <button className="p-1.5 rounded-lg border border-white/10 text-[#8B8DB8] hover:text-white hover:border-brand/40 transition-all">
              {expanded ? <ChevronUpIcon size={11} /> : <ChevronDownIcon size={11} />}
            </button>
          </div>
        </div>
      </div>

      {/* Expanded detail */}
      {expanded && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          className="border-t border-white/[0.06] px-4 py-3"
          onClick={e => e.stopPropagation()}
        >
          {college.reasoning && (
            <div className="text-[12px] text-[#8B8DB8] mb-3 flex gap-2">
              <i className="ti ti-info-circle text-brand flex-shrink-0 mt-0.5" />
              {college.reasoning}
            </div>
          )}
          <div className="text-[12px] text-[#8B8DB8] mb-2 font-medium text-white">Course</div>
          <div className="text-[13px] text-[#8B8DB8] mb-3">
            {college.course_name}
            {college.specialization && ` — ${college.specialization}`}
          </div>
          <a
            href="#"
            onClick={e => e.preventDefault()}
            className="text-[12px] text-brand hover:text-brand-light transition-colors"
          >
            View full college profile →
          </a>
        </motion.div>
      )}
    </div>
  );
}
