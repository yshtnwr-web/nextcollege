'use client';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Navbar from '@/components/layout/Navbar';
import HeroSection from '@/components/layout/HeroSection';
import ProfileForm from '@/components/forms/ProfileForm';
import ResultsPanel from '@/components/cards/ResultsPanel';
import ChatBot from '@/components/ui/ChatBot';
import CompareDrawer from '@/components/ui/CompareDrawer';
import TimelineTab from '@/components/ui/TimelineTab';
import ScholarshipsTab from '@/components/ui/ScholarshipsTab';
import WishlistTab from '@/components/ui/WishlistTab';
import { useStore } from '@/store';

const TABS = ['home', 'wishlist', 'compare', 'timeline', 'scholarships'] as const;

export default function Home() {
  const { activeTab, setActiveTab, recommendations } = useStore();

  return (
    <div className="min-h-screen bg-[#060714] relative overflow-x-hidden">
      {/* Background orbs */}
      <div className="bg-orb w-[500px] h-[500px] bg-brand top-[-150px] left-[-150px]" style={{ animationDelay: '0s' }} />
      <div className="bg-orb w-[350px] h-[350px] bg-[#FF6B6B] bottom-[10%] right-[-80px]" style={{ animationDelay: '3s' }} />
      <div className="bg-orb w-[280px] h-[280px] bg-[#4ECDC4] top-[55%] left-[42%]" style={{ animationDelay: '5.5s' }} />

      {/* Nav */}
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} tabs={TABS} />

      <AnimatePresence mode="wait">
        {activeTab === 'home' && (
          <motion.div
            key="home"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            {!recommendations && <HeroSection onStart={() => {}} />}
            <div className="relative z-10 max-w-[1120px] mx-auto px-4 pb-24"
              style={{ display: 'grid', gridTemplateColumns: recommendations ? '380px 1fr' : '100%', gap: '1.5rem', marginTop: recommendations ? '1.5rem' : 0, alignItems: 'start' }}
            >
              <ProfileForm />
              {recommendations && <ResultsPanel />}
            </div>
          </motion.div>
        )}
        {activeTab === 'wishlist' && (
          <motion.div key="wishlist" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <WishlistTab />
          </motion.div>
        )}
        {activeTab === 'compare' && (
          <motion.div key="compare" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <CompareDrawer standalone />
          </motion.div>
        )}
        {activeTab === 'timeline' && (
          <motion.div key="timeline" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <TimelineTab />
          </motion.div>
        )}
        {activeTab === 'scholarships' && (
          <motion.div key="scholarships" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <ScholarshipsTab />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating chatbot */}
      <ChatBot />
    </div>
  );
}
