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

function MetricTile({ icon: Icon, label, value, unit, subtext, indicatorColor }) {
  return (
    <div className="rounded-lg border border-slate-800 bg-[#0F172A]/85 p-3">
      <div className="flex items-center justify-between gap-2 text-slate-400 text-xs mb-1.5">
        <span className="truncate">{label}</span>
        <div className="flex items-center gap-1.5 shrink-0">
          {indicatorColor && (
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: indicatorColor }} />
          )}
          <Icon className="w-3.5 h-3.5 text-slate-500" />
        </div>
      </div>
      <div className="flex items-baseline gap-1.5">
        <span className="font-telemetry text-xl font-bold tracking-tight text-slate-50">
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
            <div key={k} className="h-20 rounded-lg bg-slate-800/60 border border-slate-800" />
          ))}
        </div>
        <div className="h-44 rounded-lg bg-slate-800/60 border border-slate-800" />
      </div>
    );
  }

  if (!telemetry) return null;

  const { seismic, deformation, crater, windAsh, history24h, level } = telemetry;
  const statusAccent =
    level >= 4 ? '#EF4444' : level === 3 ? '#F59E0B' : level === 2 ? '#EAB308' : '#10B981';

  return (
    <div className="space-y-3" data-testid="telemetry-card">
      {/* Primary Metrics Grid — Calm Neutral Slate Surfaces */}
      <div className="grid grid-cols-2 gap-2.5">
        <MetricTile
          icon={Activity}
          label="Gempa Vulkanik (VA / VB)"
          value={`${seismic.vaCount} / ${seismic.vbCount}`}
          unit="kejadian"
          subtext={`Tremor ${seismic.tremorAmplitudeMm} mm • ${seismic.statusTrend}`}
          indicatorColor={statusAccent}
        />
        <MetricTile
          icon={Thermometer}
          label="Suhu Kawah"
          value={crater.temperatureC}
          unit="°C"
          subtext={`Fluks SO₂ ${crater.gasFluxSo2TonDay} ton/hari`}
          indicatorColor={crater.temperatureC >= 600 ? '#EF4444' : crater.temperatureC >= 400 ? '#F59E0B' : undefined}
        />
        <MetricTile
          icon={Gauge}
          label="Deformasi Tiltmeter"
          value={deformation.tiltmeterRadialMicrorad}
          unit="µrad"
          subtext={deformation.inflationRate}
        />
        <MetricTile
          icon={Flame}
          label="Kolom Asap Kawah"
          value={crater.plumeHeightM}
          unit="m"
          subtext={crater.plumeColor}
        />
      </div>

      {/* 24-Hour Seismic VA/VB Micro-Chart */}
      <div className="rounded-lg border border-slate-800 bg-[#0F172A]/85 p-3">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h3 className="text-xs font-semibold text-slate-200">
              Tren Kegempaan 24 Jam (VA & VB)
            </h3>
            <p className="text-[11px] text-slate-400">
              VA (Vulkanik Dalam) vs VB (Vulkanik Dangkal)
            </p>
          </div>
          <span className="font-telemetry text-[11px] text-slate-500">24j terakhir</span>
        </div>

        <div className="h-36 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={history24h} margin={{ top: 6, right: 6, left: -22, bottom: 0 }}>
              <defs>
                <linearGradient id="gradVb" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={statusAccent} stopOpacity={0.28} />
                  <stop offset="95%" stopColor={statusAccent} stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="gradVa" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#64748B" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#64748B" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" vertical={false} />
              <XAxis
                dataKey="time"
                tick={{ fill: '#64748B', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                interval={2}
              />
              <YAxis
                tick={{ fill: '#64748B', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<TelemetryTooltip />} />
              <Area
                type="monotone"
                dataKey="vb"
                name="Gempa VB"
                stroke={statusAccent}
                strokeWidth={1.8}
                fillOpacity={1}
                fill="url(#gradVb)"
              />
              <Area
                type="monotone"
                dataKey="va"
                name="Gempa VA"
                stroke="#94A3B8"
                strokeWidth={1.5}
                fillOpacity={1}
                fill="url(#gradVa)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Crater Temperature Micro-Chart */}
      <div className="rounded-lg border border-slate-800 bg-[#0F172A]/85 p-3">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-semibold text-slate-200">
            Fluktuasi Termal Kawah (°C)
          </h3>
          <span className="font-telemetry text-[11px] text-slate-300">
            Puncak {crater.temperatureC}°C
          </span>
        </div>
        <div className="h-24 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={history24h} margin={{ top: 4, right: 6, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="gradTemp" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.26} />
                  <stop offset="95%" stopColor="#F59E0B" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <XAxis dataKey="time" hide />
              <YAxis
                domain={['auto', 'auto']}
                tick={{ fill: '#64748B', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<TelemetryTooltip />} />
              <Area
                type="monotone"
                dataKey="craterTempC"
                name="Suhu (°C)"
                stroke="#F59E0B"
                strokeWidth={1.6}
                fill="url(#gradTemp)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* BMKG Volcanic Ash & Wind Vector Block */}
      <div className="rounded-lg border border-slate-800 bg-[#0F172A]/85 p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Wind className="w-4 h-4 text-slate-400" />
            <h3 className="text-xs font-semibold text-slate-200">
              Sebaran Abu & Angin BMKG
            </h3>
          </div>
          <span className="font-telemetry text-[10px] font-semibold px-2 py-0.5 rounded border border-slate-700 bg-slate-900 text-slate-300 inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: statusAccent }} />
            <span>{advisory?.vonaColorCode ? `VONA ${advisory.vonaColorCode}` : windAsh.ashAdvisoryLevel.split(' - ')[0]}</span>
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="rounded border border-slate-800 bg-[#162032]/70 px-2.5 py-2">
            <p className="text-[11px] text-slate-400">Arah Sebaran Abu</p>
            <div className="mt-0.5 flex items-center gap-1.5 font-telemetry text-sm font-semibold text-slate-100">
              <Compass
                className="w-3.5 h-3.5 text-slate-400"
                style={{ transform: `rotate(${windAsh.ashSpreadDeg}deg)` }}
              />
              <span>{windAsh.ashSpreadDirectionCompass}</span>
              <span className="text-slate-400 text-xs">({windAsh.ashSpreadDeg}°)</span>
            </div>
          </div>

          <div className="rounded border border-slate-800 bg-[#162032]/70 px-2.5 py-2">
            <p className="text-[11px] text-slate-400">Kecepatan Angin</p>
            <p className="mt-0.5 font-telemetry text-sm font-semibold text-slate-100">
              {windAsh.windSpeedKmh} <span className="text-xs text-slate-400 font-normal">km/jam</span>
            </p>
          </div>
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          {advisory?.advisorySummary ||
            `Sektor ${windAsh.bmkgSector}: abu vulkanik terdorong angin ke arah ${windAsh.ashSpreadDirectionCompass}.`}
        </p>
      </div>
    </div>
  );
}
