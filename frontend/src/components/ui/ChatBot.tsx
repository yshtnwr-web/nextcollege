'use client';
import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SendIcon, XIcon, MessageCircleIcon } from 'lucide-react';
import { useStore } from '@/store';
import { chatAPI } from '@/lib/api';

interface Message { role: 'user' | 'assistant'; content: string; }

const SUGGESTIONS = [
  "What are JEE cutoffs for NIT Trichy CSE?",
  "Is VIT better than Manipal?",
  "NEET cutoff for government MBBS?",
  "How does JoSAA counselling work?",
  "Which scholarships suit me?",
];

export default function ChatBot() {
  const { chatOpen, setChatOpen, profile } = useStore();
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: "Hi! I'm Aria, your college counselor 👋 Ask me anything about admissions, cutoffs, or career paths. I'm here to help you through this!" }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | undefined>();
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = async (text?: string) => {
    const msg = (text || input).trim();
    if (!msg || loading) return;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: msg }]);
    setLoading(true);

    try {
      const { data } = await chatAPI.message(
        msg,
        sessionId,
        messages.slice(-8),
        profile.marks_percentage ? {
          marks: profile.marks_percentage,
          category: profile.category,
          stream: profile.stream,
          budget: profile.annual_budget_max,
        } : undefined
      );
      setMessages(prev => [...prev, { role: 'assistant', content: data.reply }]);
      if (data.session_id) setSessionId(data.session_id);
    } catch {
      // Fallback to direct Claude API call
      try {
        const res = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: 'claude-haiku-4-5-20251001',
            max_tokens: 400,
            system: `You are Aria, an expert Indian college admission counselor. Help students who just got their 12th results. Be warm, specific, and concise (under 120 words). Know about JEE, NEET, CUET, CLAT, NID entrance exams, and colleges across India.${profile.marks_percentage ? ` Student context: ${profile.marks_percentage}% marks, ${profile.category} category, ${profile.stream}.` : ''}`,
            messages: [
              ...messages.slice(-6).map(m => ({ role: m.role, content: m.content })),
              { role: 'user', content: msg }
            ],
          }),
        });
        const d = await res.json();
        const reply = d.content?.[0]?.text || "I'm having trouble connecting. Please try again in a moment.";
        setMessages(prev => [...prev, { role: 'assistant', content: reply }]);
      } catch {
        setMessages(prev => [...prev, { role: 'assistant', content: "I'm experiencing connectivity issues. Try: 'What are DU cutoffs?' or 'Is CSE better than ECE?'" }]);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* FAB */}
      <motion.button
        whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.95 }}
        onClick={() => setChatOpen(!chatOpen)}
        className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-gradient-to-br from-brand to-purple-600 flex items-center justify-center text-white shadow-xl shadow-brand/40"
      >
        <AnimatePresence mode="wait">
          {chatOpen
            ? <motion.div key="x" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }}><XIcon size={20} /></motion.div>
            : <motion.div key="chat" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.5, opacity: 0 }}><MessageCircleIcon size={20} /></motion.div>
          }
        </AnimatePresence>
      </motion.button>

      {/* Panel */}
      <AnimatePresence>
        {chatOpen && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-24 right-6 z-50 w-[340px] flex flex-col glass-card rounded-2xl shadow-2xl border border-white/10 overflow-hidden"
            style={{ maxHeight: '480px' }}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.08] bg-brand/10">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand to-purple-600 flex items-center justify-center">
                  <i className="ti ti-robot text-white text-sm" />
                </div>
                <div>
                  <div className="text-[13px] font-medium text-white">Aria</div>
                  <div className="flex items-center gap-1 text-[10px] text-[#4ECDC4]">
                    <div className="w-1.5 h-1.5 rounded-full bg-[#4ECDC4]" />
                    AI Counselor · Online
                  </div>
                </div>
              </div>
              <button onClick={() => setChatOpen(false)} className="text-[#8B8DB8] hover:text-white transition-colors">
                <XIcon size={16} />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2" style={{ minHeight: 0 }}>
              {messages.map((m, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                  className={`max-w-[88%] px-3 py-2 rounded-xl text-[13px] leading-relaxed chat-msg-enter ${
                    m.role === 'user'
                      ? 'ml-auto bg-brand text-white'
                      : 'bg-white/[0.07] text-[#D0D0F0]'
                  }`}
                >
                  {m.content}
                </motion.div>
              ))}
              {loading && (
                <div className="bg-white/[0.07] rounded-xl px-3 py-2 flex gap-1 w-fit">
                  {[0, 1, 2].map(i => (
                    <motion.div key={i} className="w-1.5 h-1.5 rounded-full bg-[#8B8DB8]"
                      animate={{ y: [0, -5, 0] }} transition={{ repeat: Infinity, delay: i * 0.15, duration: 0.6 }} />
                  ))}
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Suggestions */}
            {messages.length === 1 && (
              <div className="px-3 pb-2 flex gap-1.5 overflow-x-auto">
                {SUGGESTIONS.map(s => (
                  <button key={s} onClick={() => send(s)}
                    className="flex-shrink-0 px-2.5 py-1 rounded-lg bg-white/[0.05] border border-white/10 text-[10px] text-[#8B8DB8] hover:text-white hover:border-brand/40 transition-all whitespace-nowrap"
                  >{s}</button>
                ))}
              </div>
            )}

            {/* Input */}
            <div className="px-3 pb-3 flex gap-2">
              <input
                className="flex-1 bg-white/[0.05] border border-white/10 rounded-xl px-3 py-2 text-[13px] text-white placeholder-[#8B8DB8] outline-none focus:border-brand/40"
                placeholder="Ask me anything…"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && send()}
              />
              <button
                onClick={() => send()}
                disabled={!input.trim() || loading}
                className="w-9 h-9 rounded-xl bg-brand flex items-center justify-center text-white disabled:opacity-40 transition-all hover:bg-brand/80"
              >
                <SendIcon size={14} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
