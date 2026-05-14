// WishlistTab.tsx
'use client';
import { useStore } from '@/store';
import { BookmarkXIcon, MapPinIcon } from 'lucide-react';
import toast from 'react-hot-toast';

function fmtFees(n: number) {
  if (!n) return '—';
  return n >= 100000 ? `₹${(n / 100000).toFixed(1)} L/yr` : `₹${(n / 1000).toFixed(0)}K/yr`;
}

export default function WishlistTab() {
  const { wishlist, removeFromWishlist } = useStore();

  if (wishlist.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-6 pt-20 text-center relative z-10">
        <div className="text-5xl mb-4">🔖</div>
        <div className="text-[16px] font-medium text-white mb-2">No saved colleges yet</div>
        <div className="text-[14px] text-[#8B8DB8]">Click the bookmark icon on any college card to save it here for quick reference.</div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 relative z-10">
      <div className="text-[16px] font-semibold text-white mb-4 flex items-center gap-2">
        <i className="ti ti-bookmark text-brand" />
        Saved Colleges ({wishlist.length})
      </div>
      <div className="flex flex-col gap-3">
        {wishlist.map(c => (
          <div key={c.college_course_id} className="glass-card rounded-xl p-4 border border-white/[0.08] flex items-center gap-4">
            <div className="flex-1 min-w-0">
              <div className="text-[14px] font-medium text-white truncate">{c.college_name}</div>
              <div className="flex items-center gap-1 text-[12px] text-[#8B8DB8] mt-0.5">
                <MapPinIcon size={10} />
                {c.city} · {c.course_name}
              </div>
              <div className="flex gap-3 mt-2 text-[12px] text-[#8B8DB8]">
                <span>Fees: <span className="text-white">{fmtFees(c.annual_fees_min)}</span></span>
                <span>Pkg: <span className="text-white">{c.avg_package_lpa ? `${c.avg_package_lpa} LPA` : '—'}</span></span>
                <span className={`font-medium ${
                  c.admission_category === 'dream' ? 'text-[#FF9E9E]' :
                  c.admission_category === 'safe' ? 'text-[#4ECDC4]' : 'text-[#FFB347]'
                }`}>{c.admission_probability}% chance</span>
              </div>
            </div>
            <button
              onClick={() => { removeFromWishlist(c.college_course_id); toast.success('Removed'); }}
              className="text-[#8B8DB8] hover:text-[#FF9E9E] transition-colors p-1.5"
            >
              <BookmarkXIcon size={16} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
