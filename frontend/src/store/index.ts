import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface StudentProfile {
  marks_percentage: number;
  board: string;
  board_id?: number;
  stream: string;
  stream_id?: number;
  category: string;
  state: string;
  state_id?: number;
  annual_budget_max: number;
  hostel_required: boolean;
  govt_preferred: boolean;
  private_ok: boolean;
  preferred_courses: number[];
  preferred_course_names: string[];
  jee_rank?: number;
  neet_score?: number;
  cuet_score?: number;
  clat_score?: number;
}

export interface College {
  college_course_id: number;
  college_id: string;
  college_name: string;
  short_name?: string;
  city: string;
  state_name: string;
  college_type: string;
  nirf_rank?: number;
  naac_grade?: string;
  hostel_available: boolean;
  annual_fees_min: number;
  annual_fees_max?: number;
  avg_package_lpa: number;
  placement_pct: number;
  avg_rating: number;
  course_name: string;
  specialization?: string;
  admission_probability: number;
  match_score: number;
  admission_category: 'dream' | 'safe' | 'backup';
  cutoff_trend: string;
  reasoning?: string;
  rank_in_list: number;
}

interface AppState {
  // Auth
  user: { id: string; email: string; name: string } | null;
  token: string | null;
  setAuth: (user: AppState['user'], token: string) => void;
  logout: () => void;

  // Profile
  profile: Partial<StudentProfile>;
  setProfile: (p: Partial<StudentProfile>) => void;
  resetProfile: () => void;

  // Recommendations
  recommendations: { dream: College[]; safe: College[]; backup: College[]; ai_insight: string } | null;
  setRecommendations: (r: AppState['recommendations']) => void;
  isLoading: boolean;
  setLoading: (v: boolean) => void;

  // Wishlist
  wishlist: College[];
  addToWishlist: (c: College) => void;
  removeFromWishlist: (id: number) => void;

  // Compare
  compareList: College[];
  addToCompare: (c: College) => void;
  removeFromCompare: (id: number) => void;
  clearCompare: () => void;

  // UI
  activeTab: string;
  setActiveTab: (t: string) => void;
  darkMode: boolean;
  toggleDarkMode: () => void;
  chatOpen: boolean;
  setChatOpen: (v: boolean) => void;
}

const DEFAULT_PROFILE: Partial<StudentProfile> = {
  marks_percentage: 0,
  board: 'CBSE',
  stream: 'Science (PCM)',
  category: 'general',
  annual_budget_max: 500000,
  hostel_required: false,
  govt_preferred: false,
  private_ok: true,
  preferred_courses: [],
  preferred_course_names: [],
};

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      // Auth
      user: null,
      token: null,
      setAuth: (user, token) => set({ user, token }),
      logout: () => set({ user: null, token: null, wishlist: [], compareList: [] }),

      // Profile
      profile: DEFAULT_PROFILE,
      setProfile: (p) => set({ profile: { ...get().profile, ...p } }),
      resetProfile: () => set({ profile: DEFAULT_PROFILE }),

      // Recommendations
      recommendations: null,
      setRecommendations: (r) => set({ recommendations: r }),
      isLoading: false,
      setLoading: (v) => set({ isLoading: v }),

      // Wishlist
      wishlist: [],
      addToWishlist: (c) => {
        const current = get().wishlist;
        if (!current.find(w => w.college_course_id === c.college_course_id)) {
          set({ wishlist: [...current, c] });
        }
      },
      removeFromWishlist: (id) => set({ wishlist: get().wishlist.filter(c => c.college_course_id !== id) }),

      // Compare
      compareList: [],
      addToCompare: (c) => {
        const current = get().compareList;
        if (current.length >= 4) return;
        if (!current.find(x => x.college_course_id === c.college_course_id)) {
          set({ compareList: [...current, c] });
        }
      },
      removeFromCompare: (id) => set({ compareList: get().compareList.filter(c => c.college_course_id !== id) }),
      clearCompare: () => set({ compareList: [] }),

      // UI
      activeTab: 'home',
      setActiveTab: (t) => set({ activeTab: t }),
      darkMode: true,
      toggleDarkMode: () => set({ darkMode: !get().darkMode }),
      chatOpen: false,
      setChatOpen: (v) => set({ chatOpen: v }),
    }),
    {
      name: 'collegeai-store',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        profile: state.profile,
        wishlist: state.wishlist,
        darkMode: state.darkMode,
      }),
    }
  )
);
