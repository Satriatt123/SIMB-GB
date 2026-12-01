import React from 'react';
import { PhoneCall, Radio } from 'lucide-react';
import { resolveLevelNumber } from './StatusBadge.jsx';

const LEVEL_BANNER_META = {
  4: {
    rail: 'bg-[#EF4444]',
    bg: 'bg-[#EF4444]/10 border-[#EF4444]/35',
    dot: 'bg-[#EF4444]',
    codeText: 'text-red-300',
    directive: (v) => `Radius bahaya ${v.hazardRadiusKm} km wajib dikosongkan segera.`,
  },
  3: {
    rail: 'bg-[#F59E0B]',
    bg: 'bg-[#111827] border-slate-800',
    dot: 'bg-[#F59E0B]',
    codeText: 'text-amber-300',
    directive: (v) => `Siapkan evakuasi di luar radius bahaya ${v.hazardRadiusKm} km.`,
  },
  2: {
    rail: 'bg-[#EAB308]',
    bg: 'bg-[#111827] border-slate-800',
    dot: 'bg-[#EAB308]',
    codeText: 'text-yellow-300',
    directive: (v) => `Waspada kawah aktif, patuhi batas aman ${v.hazardRadiusKm} km.`,
  },
  1: {
    rail: 'bg-[#10B981]',
    bg: 'bg-[#111827] border-slate-800',
    dot: 'bg-[#10B981]',
    codeText: 'text-emerald-300',
    directive: (v) => `Aktivitas landai. Batas aman kawah ${v.hazardRadiusKm} km.`,
  },
};

export default function EmergencyBanner({ volcano }) {
  if (!volcano) return null;

  const level = resolveLevelNumber(volcano.level);
  const meta = LEVEL_BANNER_META[level] || LEVEL_BANNER_META[1];
  const isAwas = level === 4;

  return (
    <div
      role={isAwas ? 'alert' : 'status'}
      data-testid="emergency-banner"
      data-volcano-id={volcano.id}
      data-level={level}
      className={`relative border-b text-[#F8FAFC] transition-colors ${meta.bg}`}
    >
      {/* Functional left indicator rail */}
      <div
        className={`absolute inset-y-0 left-0 w-1 ${meta.rail} ${isAwas ? 'animate-pulse' : ''}`}
        aria-hidden="true"
      />

      <div className="max-w-[1920px] mx-auto px-4 lg:px-6 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            {isAwas && (
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-70 ${meta.dot}`} />
            )}
            <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${meta.dot}`} />
          </span>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs sm:text-sm min-w-0">
            <span className={`font-telemetry font-semibold tracking-tight ${meta.codeText}`}>
              {volcano.levelLabel?.toUpperCase()} • {volcano.levelCode}
            </span>
            <span className="text-slate-600 hidden sm:inline">|</span>
            <span className="font-semibold text-white truncate" data-testid="banner-volcano-name">
              Gunung {volcano.name} ({volcano.province})
            </span>
            <span className="text-slate-400 text-xs hidden md:inline truncate">
              — {meta.directive(volcano)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <a
            href="tel:117"
            className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-medium transition-colors ${
              isAwas
                ? 'border-[#EF4444]/60 bg-[#EF4444] text-white hover:bg-red-600'
                : 'border-slate-700 bg-slate-900/80 text-slate-200 hover:border-slate-500'
            }`}
          >
            <PhoneCall className="w-3.5 h-3.5" />
            <span>BPBD 117</span>
          </a>

          <a
            href="tel:115"
            className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-slate-900/80 px-2.5 py-1 text-xs font-medium text-slate-200 hover:border-slate-500 transition-colors"
          >
            <Radio className="w-3.5 h-3.5 text-slate-400" />
            <span>SAR 115</span>
          </a>
        </div>
      </div>
    </div>
  );
}
