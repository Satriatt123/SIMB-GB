import React from 'react';

const LEVEL_STYLES = {
  1: {
    code: 'Level I',
    label: 'Normal',
    dot: 'bg-[#10B981]',
    text: 'text-slate-200',
    border: 'border-slate-700/80',
  },
  2: {
    code: 'Level II',
    label: 'Waspada',
    dot: 'bg-[#EAB308]',
    text: 'text-slate-100',
    border: 'border-slate-700/80',
  },
  3: {
    code: 'Level III',
    label: 'Siaga',
    dot: 'bg-[#F59E0B]',
    text: 'text-slate-100',
    border: 'border-[#F59E0B]/35',
  },
  4: {
    code: 'Level IV',
    label: 'Awas',
    dot: 'bg-[#EF4444]',
    text: 'text-red-100',
    border: 'border-[#EF4444]/45',
  },
};

export function resolveLevelNumber(levelOrStatus) {
  if (typeof levelOrStatus === 'number' && levelOrStatus >= 1 && levelOrStatus <= 4) {
    return levelOrStatus;
  }
  const s = String(levelOrStatus || '').toLowerCase();
  if (s.includes('awas') || s.includes('iv') || s === '4') return 4;
  if (s.includes('siaga') || s.includes('iii') || s === '3') return 3;
  if (s.includes('waspada') || s.includes('ii') || s === '2') return 2;
  return 1;
}

export default function StatusBadge({
  level,
  size = 'md',
  showCode = true,
  className = '',
}) {
  const num = resolveLevelNumber(level);
  const style = LEVEL_STYLES[num] || LEVEL_STYLES[1];

  const sizeClasses =
    size === 'sm'
      ? 'px-2 py-0.5 text-xs gap-1.5'
      : size === 'lg'
        ? 'px-3 py-1 text-sm gap-2'
        : 'px-2.5 py-0.5 text-xs gap-2';

  return (
    <span
      data-testid="status-badge"
      data-level={num}
      className={`inline-flex items-center rounded bg-[#0F172A]/90 border font-medium tracking-tight ${style.border} ${style.text} ${sizeClasses} ${className}`}
    >
      <span className="relative flex h-2 w-2 shrink-0">
        {num === 4 && (
          <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-60 ${style.dot}`} />
        )}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${style.dot}`} />
      </span>
      <span className="font-semibold">{style.label}</span>
      {showCode && (
        <span className="font-telemetry text-slate-400 border-l border-slate-700 pl-1.5">
          {style.code}
        </span>
      )}
    </span>
  );
}
