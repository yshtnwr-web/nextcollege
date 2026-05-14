'use client';
import { motion } from 'framer-motion';

const STATS = [
  { num: '12,400+', label: 'Colleges indexed' },
  { num: '3 years', label: 'Cutoff history' },
  { num: '94%', label: 'Prediction accuracy' },
  { num: '1.2L+', label: 'Students helped' },
];

export default function HeroSection({ onStart }: { onStart: () => void }) {
  return (
    <div className="relative z-10 text-center px-4 pt-14 pb-8 max-w-[800px] mx-auto">
      {/* Live badge */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="inline-flex items-center gap-2 bg-brand/15 border border-brand/35 px-4 py-1.5 rounded-full text-[12px] text-brand-light mb-6"
      >
        <div className="pulse-dot" />
        2025 admission season is live
      </motion.div>

      {/* Headline */}
      <motion.h1
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="text-[clamp(26px,5vw,46px)] font-semibold leading-[1.15] mb-4 tracking-tight"
      >
        Your 12th result is out.{' '}
        <br />
        <span className="gradient-text">Find colleges you actually have a chance in.</span>
      </motion.h1>

      {/* Sub */}
      <motion.p
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="text-[15px] text-[#8B8DB8] mb-8 max-w-[520px] mx-auto leading-relaxed"
      >
        AI-powered recommendations using real cutoff data, your marks, and your preferences —
        not generic lists. Dream, Safe, and Backup colleges — instantly.
      </motion.p>

      {/* CTAs */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="flex gap-3 justify-center flex-wrap mb-12"
      >
        <button
          onClick={() => document.getElementById('profile-form')?.scrollIntoView({ behavior: 'smooth' })}
          className="btn-primary flex items-center gap-2 text-[14px]"
        >
          <i className="ti ti-sparkles" />
          Get my college list
        </button>
        <button className="btn-ghost text-[14px]">
          How it works ↗
        </button>
      </motion.div>

      {/* Stats */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.55 }}
        className="flex items-center justify-center gap-8 flex-wrap"
      >
        {STATS.map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 + i * 0.08 }}
            className="text-center"
          >
            <div className="text-[20px] font-semibold text-white">{s.num}</div>
            <div className="text-[11px] text-[#8B8DB8] mt-0.5">{s.label}</div>
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
}
