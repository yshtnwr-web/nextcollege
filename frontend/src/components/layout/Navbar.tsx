'use client';
import { motion } from 'framer-motion';
import { useStore } from '@/store';
import { BookmarkIcon, GitCompareIcon, CalendarIcon, AwardIcon, HomeIcon, MoonIcon, SunIcon, UserIcon } from 'lucide-react';
import { useState } from 'react';
import AuthModal from '@/components/ui/AuthModal';

const TAB_ICONS: Record<string, React.ReactNode> = {
  home: <HomeIcon size={14} />,
  wishlist: <BookmarkIcon size={14} />,
  compare: <GitCompareIcon size={14} />,
  timeline: <CalendarIcon size={14} />,
  scholarships: <AwardIcon size={14} />,
};

const TAB_LABELS: Record<string, string> = {
  home: 'Home',
  wishlist: 'Saved',
  compare: 'Compare',
  timeline: 'Timeline',
  scholarships: 'Scholarships',
};

interface NavbarProps {
  activeTab: string;
  setActiveTab: (t: string) => void;
  tabs: readonly string[];
}

export default function Navbar({ activeTab, setActiveTab, tabs }: NavbarProps) {
  const { user, darkMode, toggleDarkMode, compareList, wishlist } = useStore();
  const [showAuth, setShowAuth] = useState(false);

  return (
    <>
      <nav className="relative z-50 flex items-center justify-between px-6 py-3 border-b border-white/[0.08] bg-[rgba(6,7,20,0.7)] backdrop-blur-xl sticky top-0">
        {/* Logo */}
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand to-purple-600 flex items-center justify-center">
            <i className="ti ti-building-community text-white text-sm" />
          </div>
          <span className="font-semibold text-[15px] text-white tracking-tight">CollegeAI</span>
          <span className="ml-1 px-2 py-0.5 rounded-full bg-brand/20 border border-brand/30 text-[10px] text-brand-light font-medium">2025</span>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 bg-white/[0.04] rounded-xl p-1">
          {tabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium transition-all ${
                activeTab === tab
                  ? 'text-white'
                  : 'text-[#8B8DB8] hover:text-white'
              }`}
            >
              {activeTab === tab && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute inset-0 rounded-lg bg-brand/25 border border-brand/30"
                  transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
                />
              )}
              <span className="relative z-10 flex items-center gap-1.5">
                {TAB_ICONS[tab]}
                {TAB_LABELS[tab]}
                {tab === 'wishlist' && wishlist.length > 0 && (
                  <span className="w-4 h-4 rounded-full bg-brand text-white text-[10px] flex items-center justify-center">
                    {wishlist.length}
                  </span>
                )}
                {tab === 'compare' && compareList.length > 0 && (
                  <span className="w-4 h-4 rounded-full bg-[#4ECDC4] text-white text-[10px] flex items-center justify-center">
                    {compareList.length}
                  </span>
                )}
              </span>
            </button>
          ))}
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={toggleDarkMode}
            className="w-8 h-8 rounded-lg border border-white/10 flex items-center justify-center text-[#8B8DB8] hover:text-white hover:bg-white/5 transition-all"
          >
            {darkMode ? <SunIcon size={14} /> : <MoonIcon size={14} />}
          </button>
          {user ? (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-white/10 bg-white/5">
              <div className="w-5 h-5 rounded-full bg-brand/30 flex items-center justify-center">
                <UserIcon size={11} className="text-brand-light" />
              </div>
              <span className="text-[12px] text-white">{user.name?.split(' ')[0]}</span>
            </div>
          ) : (
            <button
              onClick={() => setShowAuth(true)}
              className="px-4 py-1.5 rounded-lg bg-brand/20 border border-brand/30 text-brand-light text-[12px] font-medium hover:bg-brand/30 transition-all"
            >
              Sign in
            </button>
          )}
        </div>
      </nav>

      {showAuth && <AuthModal onClose={() => setShowAuth(false)} />}
    </>
  );
}
