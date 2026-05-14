// TimelineTab.tsx
'use client';
import { useState, useEffect } from 'react';
import { timelineAPI } from '@/lib/api';

const STATIC_TIMELINE = [
  { id:1, date:'May 10, 2025', title:'CBSE Class 12 results', desc:'cbseresults.nic.in', status:'done' },
  { id:2, date:'May 15, 2025', title:'ICSE / ISC results', desc:'cisce.org', status:'done' },
  { id:3, date:'Jun 1 – Jul 15, 2025', title:'CUET-UG counselling', desc:'Central universities, DU, BHU, JNU', status:'upcoming' },
  { id:4, date:'Jun 15 – Aug 10, 2025', title:'JoSAA counselling (JEE)', desc:'IITs, NITs, IIITs, GFTIs', status:'upcoming' },
  { id:5, date:'Jun 20 – Aug 31, 2025', title:'NEET UG counselling', desc:'MCC + state quota medical seats', status:'upcoming' },
  { id:6, date:'Jul 1 – Sep 15, 2025', title:'Private college direct admissions', desc:'Deadlines vary — apply early', status:'upcoming' },
  { id:7, date:'Jul 10 – Aug 31, 2025', title:'State engineering counselling', desc:'MHT CET, KCET, EAMCET, etc.', status:'upcoming' },
  { id:8, date:'Aug 1 – Sep 30, 2025', title:'CLAT counselling', desc:'National law universities', status:'upcoming' },
  { id:9, date:'Sep 1 – Oct 31, 2025', title:'Management / BBA admissions', desc:'SET, NPAT, Christ, Symbiosis', status:'future' },
  { id:10, date:'Oct 1 – Nov 30, 2025', title:'Spot rounds & vacant seat allotments', desc:'Last chance for unsold seats', status:'future' },
];

export function TimelineTab() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-6 relative z-10">
      <div className="text-[16px] font-semibold text-white mb-6 flex items-center gap-2">
        <i className="ti ti-calendar-event text-brand" />
        Admission Timeline 2025
      </div>
      <div className="glass-card rounded-2xl p-5">
        {STATIC_TIMELINE.map((item, i) => (
          <div key={item.id} className="flex gap-4 relative pb-5">
            {i < STATIC_TIMELINE.length - 1 && (
              <div className="absolute left-[9px] top-5 bottom-0 w-px bg-[#3A3C6E]" />
            )}
            <div className={`w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center border-2 z-10 ${
              item.status === 'done' ? 'bg-brand border-brand' :
              item.status === 'upcoming' ? 'bg-[#060714] border-brand' :
              'bg-[#060714] border-[#3A3C6E]'
            }`}>
              {item.status === 'done' && <i className="ti ti-check text-white" style={{ fontSize: 10 }} />}
            </div>
            <div className="flex-1 pt-0.5">
              <div className={`text-[11px] font-medium mb-0.5 ${
                item.status === 'done' ? 'text-brand' :
                item.status === 'upcoming' ? 'text-[#FFB347]' : 'text-[#8B8DB8]'
              }`}>{item.date}</div>
              <div className="text-[14px] text-white font-medium">{item.title}</div>
              <div className="text-[12px] text-[#8B8DB8] mt-0.5">{item.desc}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default TimelineTab;
