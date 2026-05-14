'use client';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { XIcon } from 'lucide-react';
import { useStore } from '@/store';
import { authAPI } from '@/lib/api';
import toast from 'react-hot-toast';

interface Props { onClose: () => void; }

export default function AuthModal({ onClose }: Props) {
  const { setAuth } = useStore();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!email || !password) { toast.error('Please fill all fields'); return; }
    setLoading(true);
    try {
      let data;
      if (mode === 'login') {
        ({ data } = await authAPI.login(email, password));
      } else {
        if (!name) { toast.error('Name required'); setLoading(false); return; }
        ({ data } = await authAPI.register({ email, password, name }));
      }
      setAuth(data.user, data.token);
      toast.success(`Welcome${data.user.name ? ', ' + data.user.name.split(' ')[0] : ''}!`);
      onClose();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="relative glass-card rounded-2xl p-6 w-full max-w-sm border border-white/10"
      >
        <button onClick={onClose} className="absolute top-4 right-4 text-[#8B8DB8] hover:text-white">
          <XIcon size={16} />
        </button>
        <div className="text-[16px] font-semibold text-white mb-1">
          {mode === 'login' ? 'Welcome back' : 'Create account'}
        </div>
        <div className="text-[13px] text-[#8B8DB8] mb-5">
          {mode === 'login' ? 'Sign in to save your results and wishlist' : 'Save your profile and get personalised insights'}
        </div>

        <div className="flex flex-col gap-3">
          {mode === 'register' && (
            <input className="form-input" placeholder="Your name" value={name} onChange={e => setName(e.target.value)} />
          )}
          <input className="form-input" type="email" placeholder="Email address" value={email} onChange={e => setEmail(e.target.value)} />
          <input className="form-input" type="password" placeholder="Password (min 8 chars)" value={password} onChange={e => setPassword(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSubmit()} />
          <button onClick={handleSubmit} disabled={loading} className="btn-primary w-full justify-center flex items-center gap-2">
            {loading && <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
            {mode === 'login' ? 'Sign in' : 'Create account'}
          </button>
        </div>

        <div className="mt-4 text-center text-[13px] text-[#8B8DB8]">
          {mode === 'login' ? "Don't have an account? " : 'Already have one? '}
          <button onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
            className="text-brand hover:text-brand-light transition-colors">
            {mode === 'login' ? 'Sign up' : 'Sign in'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
