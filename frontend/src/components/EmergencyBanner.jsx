import React from 'react';
import { AlertOctagon, PhoneCall, ArrowUpRight, Radio } from 'lucide-react';

export default function EmergencyBanner({
  awasVolcanoes = [],
  selectedVolcanoId,
  onSelectVolcano,
}) {
  if (!awasVolcanoes || awasVolcanoes.length === 0) return null;

  const primary = awasVolcanoes[0];
  const isViewingPrimary = selectedVolcanoId === primary.id;

  return (
    <div
      role="alert"
      data-testid="emergency-banner"
      className="relative overflow-hidden border-b border-[#EF4444]/60 bg-[#EF4444]/15 text-[#F8FAFC]"
    >
      {/* Subtle animated red pulse rail */}
      <div className="absolute inset-y-0 left-0 w-1 bg-[#EF4444] animate-pulse" aria-hidden="true" />

      <div className="max-w-[1920px] mx-auto px-4 lg:px-6 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <span className="relative flex h-3 w-3 shrink-0 mt-1 sm:mt-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#EF4444] opacity-80" />
            <span className="relative inline-flex rounded-full h-3 w-3 bg-[#EF4444]" />
          </span>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
              <span className="inline-flex items-center gap-1 rounded bg-[#EF4444] px-1.5 py-0.5 font-telemetry text-[11px] font-bold text-white">
                <AlertOctagon className="w-3 h-3" />
                AWAS • LEVEL IV
              </span>
              <span className="font-semibold text-white truncate">
                {primary.name} ({primary.province})
              </span>
              <span className="text-slate-300 text-xs hidden md:inline">
                — Radius bahaya {primary.hazardRadiusKm} km wajib dikosongkan segera.
              </span>
              {awasVolcanoes.length > 1 && (
                <span className="text-xs font-telemetry text-red-300">
                  +{awasVolcanoes.length - 1} gunung lain berstatus Awas
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!isViewingPrimary && onSelectVolcano && (
            <button
              type="button"
              onClick={() => onSelectVolcano(primary.id)}
              className="inline-flex items-center gap-1 rounded border border-[#EF4444]/60 bg-[#0F172A]/80 px-2.5 py-1 text-xs font-semibold text-red-200 hover:bg-[#EF4444]/25 transition-colors cursor-pointer"
            >
              <span>Fokuskan 3D</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}

          <a
            href="tel:117"
            className="inline-flex items-center gap-1.5 rounded bg-[#EF4444] px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-600 transition-colors"
          >
            <PhoneCall className="w-3.5 h-3.5" />
            <span>Pusdalops BPBD 117</span>
          </a>

          <a
            href="tel:115"
            className="inline-flex items-center gap-1.5 rounded border border-slate-600 bg-[#0F172A]/90 px-2.5 py-1 text-xs font-semibold text-slate-100 hover:border-red-400 transition-colors"
          >
            <Radio className="w-3.5 h-3.5 text-[#EF4444]" />
            <span>SAR 115</span>
          </a>
        </div>
      </div>
    </div>
  );
}
