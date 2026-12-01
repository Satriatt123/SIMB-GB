import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Activity, Thermometer, Wind, Compass, Gauge, Flame } from 'lucide-react';

function MetricTile({ icon: Icon, label, value, unit, subtext, tone = 'neutral' }) {
  const toneBorder =
    tone === 'danger'
      ? 'border-[#EF4444]/40 bg-[#EF4444]/5'
      : tone === 'warn'
        ? 'border-[#F59E0B]/35 bg-[#F59E0B]/5'
        : 'border-slate-700/70 bg-[#0F172A]/70';

  const toneValue =
    tone === 'danger'
      ? 'text-[#F87171]'
      : tone === 'warn'
        ? 'text-[#FBBF24]'
        : 'text-[#F8FAFC]';

  return (
    <div className={`rounded-lg border p-3 ${toneBorder}`}>
      <div className="flex items-center justify-between gap-2 text-slate-400 text-xs mb-1.5">
        <span className="truncate">{label}</span>
        <Icon className="w-3.5 h-3.5 shrink-0 opacity-80" />
      </div>
      <div className="flex items-baseline gap-1.5">
        <span className={`font-telemetry text-xl font-bold tracking-tight ${toneValue}`}>
          {value}
        </span>
        {unit && <span className="font-telemetry text-xs text-slate-400">{unit}</span>}
      </div>
      {subtext && <p className="mt-1 text-[11px] text-slate-400 leading-snug">{subtext}</p>}
    </div>
  );
}

function TelemetryTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded border border-slate-700 bg-[#0F172A] px-2.5 py-2 text-xs shadow-lg">
      <p className="font-telemetry font-semibold text-slate-200 mb-1">{label} WIB</p>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="flex items-center justify-between gap-3 font-telemetry">
          <span style={{ color: entry.color }}>{entry.name}</span>
          <span className="font-semibold text-white">{entry.value}</span>
        </div>
      ))}
    </div>
  );
}

export default function TelemetryCard({ telemetry, advisory, loading }) {
  if (loading && !telemetry) {
    return (
      <div className="space-y-3 animate-pulse" data-testid="telemetry-loading">
        <div className="grid grid-cols-2 gap-2.5">
          {[1, 2, 3, 4].map((k) => (
            <div key={k} className="h-20 rounded-lg bg-slate-800/70 border border-slate-700/50" />
          ))}
        </div>
        <div className="h-44 rounded-lg bg-slate-800/70 border border-slate-700/50" />
      </div>
    );
  }

  if (!telemetry) return null;

  const { seismic, deformation, crater, windAsh, history24h, level } = telemetry;
  const isCritical = level >= 4;
  const isElevated = level === 3;

  const tone = isCritical ? 'danger' : isElevated ? 'warn' : 'neutral';

  return (
    <div className="space-y-3.5" data-testid="telemetry-card">
      {/* Primary Metrics Grid */}
      <div className="grid grid-cols-2 gap-2.5">
        <MetricTile
          icon={Activity}
          label="Gempa Vulkanik (VA / VB)"
          value={`${seismic.vaCount} / ${seismic.vbCount}`}
          unit="kejadian"
          subtext={`Tremor ${seismic.tremorAmplitudeMm} mm • ${seismic.statusTrend}`}
          tone={tone}
        />
        <MetricTile
          icon={Thermometer}
          label="Suhu Kawah"
          value={crater.temperatureC}
          unit="°C"
          subtext={`Fluks SO₂ ${crater.gasFluxSo2TonDay} ton/hari`}
          tone={crater.temperatureC >= 600 ? 'danger' : crater.temperatureC >= 400 ? 'warn' : 'neutral'}
        />
        <MetricTile
          icon={Gauge}
          label="Deformasi Tiltmeter"
          value={deformation.tiltmeterRadialMicrorad}
          unit="µrad"
          subtext={deformation.inflationRate}
          tone={isCritical ? 'danger' : isElevated ? 'warn' : 'neutral'}
        />
        <MetricTile
          icon={Flame}
          label="Kolom Asap Kawah"
          value={crater.plumeHeightM}
          unit="m"
          subtext={crater.plumeColor}
          tone={crater.plumeHeightM >= 1500 ? 'danger' : 'neutral'}
        />
      </div>

      {/* 24-Hour Seismic VA/VB Micro-Chart */}
      <div className="rounded-lg border border-slate-700/70 bg-[#0F172A]/80 p-3">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h3 className="text-xs font-semibold text-slate-200">
              Tren Kegempaan 24 Jam (VA & VB)
            </h3>
            <p className="text-[11px] text-slate-400">
              VA (Vulkanik Dalam) vs VB (Vulkanik Dangkal)
            </p>
          </div>
          <span className="font-telemetry text-[11px] text-slate-400">
            24j terakhir
          </span>
        </div>

        <div className="h-36 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={history24h} margin={{ top: 6, right: 6, left: -22, bottom: 0 }}>
              <defs>
                <linearGradient id="gradVb" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={isCritical ? '#EF4444' : '#F59E0B'} stopOpacity={0.35} />
                  <stop offset="95%" stopColor={isCritical ? '#EF4444' : '#F59E0B'} stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="gradVa" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#38BDF8" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#38BDF8" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
              <XAxis
                dataKey="time"
                tick={{ fill: '#94A3B8', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                interval={2}
              />
              <YAxis
                tick={{ fill: '#94A3B8', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<TelemetryTooltip />} />
              <Area
                type="monotone"
                dataKey="vb"
                name="Gempa VB"
                stroke={isCritical ? '#EF4444' : '#F59E0B'}
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#gradVb)"
              />
              <Area
                type="monotone"
                dataKey="va"
                name="Gempa VA"
                stroke="#38BDF8"
                strokeWidth={1.75}
                fillOpacity={1}
                fill="url(#gradVa)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Crater Temperature Micro-Chart */}
      <div className="rounded-lg border border-slate-700/70 bg-[#0F172A]/80 p-3">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-semibold text-slate-200">
            Fluktuasi Termal Kawah (°C)
          </h3>
          <span className="font-telemetry text-[11px] text-[#F59E0B]">
            Puncak {crater.temperatureC}°C
          </span>
        </div>
        <div className="h-24 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={history24h} margin={{ top: 4, right: 6, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="gradTemp" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#EF4444" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#EF4444" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <XAxis dataKey="time" hide />
              <YAxis
                domain={['auto', 'auto']}
                tick={{ fill: '#94A3B8', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<TelemetryTooltip />} />
              <Area
                type="monotone"
                dataKey="craterTempC"
                name="Suhu (°C)"
                stroke="#EF4444"
                strokeWidth={1.75}
                fill="url(#gradTemp)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* BMKG Volcanic Ash & Wind Vector Block */}
      <div className="rounded-lg border border-slate-700/70 bg-[#0F172A]/80 p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Wind className="w-4 h-4 text-[#F59E0B]" />
            <h3 className="text-xs font-semibold text-slate-100">
              Sebaran Abu & Angin BMKG
            </h3>
          </div>
          <span
            className={`font-telemetry text-[10px] font-bold px-2 py-0.5 rounded border ${
              isCritical
                ? 'border-[#EF4444]/60 bg-[#EF4444]/15 text-[#F87171]'
                : isElevated
                  ? 'border-[#F59E0B]/60 bg-[#F59E0B]/15 text-[#FBBF24]'
                  : 'border-[#10B981]/50 bg-[#10B981]/10 text-[#34D399]'
            }`}
          >
            {advisory?.vonaColorCode ? `VONA ${advisory.vonaColorCode}` : windAsh.ashAdvisoryLevel.split(' - ')[0]}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <div className="rounded border border-slate-800 bg-[#1E293B]/60 px-2.5 py-2">
            <p className="text-[11px] text-slate-400">Arah Sebaran Abu</p>
            <div className="mt-0.5 flex items-center gap-1.5 font-telemetry text-sm font-semibold text-white">
              <Compass
                className="w-3.5 h-3.5 text-[#F59E0B]"
                style={{ transform: `rotate(${windAsh.ashSpreadDeg}deg)` }}
              />
              <span>{windAsh.ashSpreadDirectionCompass}</span>
              <span className="text-slate-400 text-xs">({windAsh.ashSpreadDeg}°)</span>
            </div>
          </div>

          <div className="rounded border border-slate-800 bg-[#1E293B]/60 px-2.5 py-2">
            <p className="text-[11px] text-slate-400">Kecepatan Angin</p>
            <p className="mt-0.5 font-telemetry text-sm font-semibold text-white">
              {windAsh.windSpeedKmh} <span className="text-xs text-slate-400 font-normal">km/jam</span>
            </p>
          </div>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">
          {advisory?.advisorySummary ||
            `Sektor ${windAsh.bmkgSector}: abu vulkanik terdorong angin ke arah ${windAsh.ashSpreadDirectionCompass}.`}
        </p>
      </div>
    </div>
  );
}
