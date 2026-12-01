import React from 'react';
import { MapPin, Navigation, HeartPulse, Droplets, Phone, ShieldCheck } from 'lucide-react';

export default function EvacuationPanel({
  evacuation,
  selectedShelterId,
  onSelectShelter,
  loading,
}) {
  if (loading && !evacuation) {
    return (
      <div className="space-y-2.5 animate-pulse">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-24 rounded-lg bg-slate-800/70 border border-slate-700/50" />
        ))}
      </div>
    );
  }

  if (!evacuation) return null;

  const { shelters = [], routes = [], emergencyContacts = [], safeMinimumRadiusKm } = evacuation;

  return (
    <div className="space-y-3.5" data-testid="evacuation-panel">
      {/* Safe radius directive */}
      <div className="rounded-lg border border-[#10B981]/35 bg-[#10B981]/10 px-3 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <ShieldCheck className="w-4 h-4 text-[#10B981] shrink-0" />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white">Zona Aman Minimal</p>
            <p className="text-[11px] text-slate-300">
              Posko ditempatkan di luar KRB I ({safeMinimumRadiusKm} km)
            </p>
          </div>
        </div>
        <span className="font-telemetry text-sm font-bold text-[#34D399] shrink-0">
          &gt; {safeMinimumRadiusKm} km
        </span>
      </div>

      {/* Shelter Cards */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold text-slate-300">
          Posko Pengungsian Terdekat (klik untuk sorot di 3D)
        </h3>
        {shelters.map((shelter) => {
          const pct = Math.min(100, Math.round((shelter.occupied / shelter.capacity) * 100));
          const isSelected = selectedShelterId === shelter.id;

          return (
            <button
              key={shelter.id}
              type="button"
              onClick={() => onSelectShelter?.(shelter.id)}
              className={`w-full text-left rounded-lg border p-3 transition-colors cursor-pointer ${
                isSelected
                  ? 'border-[#10B981] bg-[#10B981]/12'
                  : 'border-slate-700/70 bg-[#0F172A]/75 hover:border-slate-500'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                    <span className="text-xs font-semibold text-white truncate">
                      {shelter.name}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    {shelter.type} • {shelter.status}
                  </p>
                </div>
                <span className="font-telemetry text-xs font-semibold text-[#34D399] shrink-0">
                  {shelter.distanceKm} km
                </span>
              </div>

              {/* Capacity Bar */}
              <div className="mt-2.5">
                <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
                  <span>Kapasitas Terisi</span>
                  <span className="font-telemetry text-slate-200">
                    {shelter.occupied}/{shelter.capacity} jiwa ({pct}%)
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full ${
                      pct >= 85 ? 'bg-[#F59E0B]' : 'bg-[#10B981]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[11px] text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <HeartPulse className="w-3 h-3 text-[#EF4444]" />
                  <span>Medis: {shelter.medicalSupplyLevel}</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <Droplets className="w-3 h-3 text-sky-400" />
                  <span>Air Bersih: {shelter.waterSupplyPercent}%</span>
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Evacuation Routes */}
      {routes.length > 0 && (
        <div className="space-y-1.5">
          <h3 className="text-xs font-semibold text-slate-300">Rute Aman Evakuasi</h3>
          {routes.map((route) => (
            <div
              key={route.id}
              className="rounded-lg border border-slate-700/70 bg-[#0F172A]/60 px-3 py-2 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <Navigation className="w-3 h-3 text-[#10B981] shrink-0" />
                  <p className="text-xs font-medium text-white truncate">{route.name}</p>
                </div>
                <p className="text-[11px] text-slate-400 truncate">
                  {route.fromArea} → {route.toShelterName} • {route.condition}
                </p>
              </div>
              <span className="font-telemetry text-xs text-slate-200 shrink-0">
                ~{route.estimatedMinutes} mnt
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Emergency Contacts */}
      {emergencyContacts.length > 0 && (
        <div className="rounded-lg border border-slate-700/70 bg-[#0F172A]/85 p-3 space-y-2">
          <h3 className="text-xs font-semibold text-slate-200">Kontak Darurat Terhubung</h3>
          <div className="grid grid-cols-2 gap-2">
            {emergencyContacts.map((c) => (
              <a
                key={c.id}
                href={c.phoneHref}
                className="rounded border border-slate-700 bg-[#1E293B]/70 px-2.5 py-2 hover:border-[#EF4444]/60 transition-colors flex items-center justify-between gap-1.5"
              >
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-white truncate">{c.label}</p>
                  <p className="font-telemetry text-[11px] text-slate-400 truncate">{c.number}</p>
                </div>
                <Phone className="w-3.5 h-3.5 text-[#EF4444] shrink-0" />
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
