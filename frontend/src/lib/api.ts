import axios from 'axios';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach token from localStorage
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    try {
      const stored = JSON.parse(localStorage.getItem('collegeai-store') || '{}');
      const token = stored?.state?.token;
      if (token) config.headers.Authorization = `Bearer ${token}`;
    } catch {}
  }
  return config;
});

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authAPI = {
  register: (data: { email: string; password: string; name: string; phone?: string }) =>
    api.post('/auth/register', data),
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  me: () => api.get('/auth/me'),
};

// ─── Recommendations ──────────────────────────────────────────────────────────
export const recommendAPI = {
  get: (profile: Record<string, unknown>) =>
    api.post('/recommendations', profile),
  simulate: (hypothetical_pct: number, profile: Record<string, unknown>) =>
    api.post('/recommendations/simulate', { hypothetical_pct, profile }),
  careerRoadmap: (course: string, college_type: string, interests?: string) =>
    api.post('/recommendations/career-roadmap', { course, college_type, interests }),
  strategy: (profile: Record<string, unknown>, top_colleges: unknown[]) =>
    api.post('/recommendations/strategy', { profile, top_colleges }),
};

// ─── Colleges ─────────────────────────────────────────────────────────────────
export const collegesAPI = {
  list: (params: Record<string, unknown>) => api.get('/colleges', { params }),
  detail: (id: string) => api.get(`/colleges/${id}`),
  cutoffs: (id: string, params?: Record<string, unknown>) =>
    api.get(`/colleges/${id}/cutoffs`, { params }),
  compare: (ids: string[]) => api.post('/colleges/compare', { college_ids: ids }),
};

// ─── Chat ─────────────────────────────────────────────────────────────────────
export const chatAPI = {
  message: (message: string, sessionId?: string, history?: unknown[], context?: unknown) =>
    api.post('/chat/message', { message, session_id: sessionId, history, student_context: context }),
  history: (sessionId: string) => api.get(`/chat/history/${sessionId}`),
  suggestions: () => api.get('/chat/suggestions'),
};

// ─── Scholarships ─────────────────────────────────────────────────────────────
export const scholarshipsAPI = {
  list: (params: { marks_pct?: number; category?: string; gender?: string }) =>
    api.get('/scholarships', { params }),
};

// ─── Wishlist ─────────────────────────────────────────────────────────────────
export const wishlistAPI = {
  get: () => api.get('/wishlist'),
  add: (college_course_id: number, notes?: string) =>
    api.post('/wishlist', { college_course_id, notes }),
  remove: (id: number) => api.delete(`/wishlist/${id}`),
};

// ─── Profile ──────────────────────────────────────────────────────────────────
export const profileAPI = {
  get: () => api.get('/profile'),
  save: (data: Record<string, unknown>) => api.post('/profile', data),
};

// ─── Timeline ─────────────────────────────────────────────────────────────────
export const timelineAPI = {
  get: () => api.get('/timeline'),
};

// ─── Report ───────────────────────────────────────────────────────────────────
export const reportAPI = {
  generate: (data: { profile: unknown; recommendations: unknown[]; scholarships: unknown[] }) =>
    api.post('/report/pdf', data, { responseType: 'text' }),
};

// ─── Search ───────────────────────────────────────────────────────────────────
export const searchAPI = {
  colleges: (q: string) => api.get('/search', { params: { q } }),
};

export default api;
