import React from 'react';

const LEVEL_STYLES = {
  1: {
    code: 'Level I',
    label: 'Normal',
    bg: 'bg-[#10B981]/12',
    border: 'border-[#10B981]/40',
    text: 'text-[#34D399]',
    dot: 'bg-[#10B981]',
    ring: 'ring-[#10B981]/30',
  },
  2: {
    code: 'Level II',
    label: 'Waspada',
    bg: 'bg-[#F59E0B]/10',
    border: 'border-[#F59E0B]/40',
    text: 'text-[#FBBF24]',
    dot: 'bg-[#F59E0B]',
    ring: 'ring-[#F59E0B]/30',
  },
  3: {
    code: 'Level III',
    label: 'Siaga',
    bg: 'bg-[#F59E0B]/18',
    border: 'border-[#F59E0B]/60',
    text: 'text-[#F59E0B]',
    dot: 'bg-[#F59E0B]',
    ring: 'ring-[#F59E0B]/40',
  },
  4: {
    code: 'Level IV',
    label: 'Awas',
    bg: 'bg-[#EF4444]/16',
    border: 'border-[#EF4444]/70',
    text: 'text-[#F87171]',
    dot: 'bg-[#EF4444]',
    ring: 'ring-[#EF4444]/50',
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
        ? 'px-3.5 py-1.5 text-sm gap-2'
        : 'px-2.5 py-1 text-xs gap-2';

  return (
    <span
      data-testid="status-badge"
      data-level={num}
      className={`inline-flex items-center rounded border font-medium tracking-tight ${style.bg} ${style.border} ${style.text} ${sizeClasses} ${className}`}
    >
      <span className="relative flex h-2 w-2 shrink-0">
        {num === 4 && (
          <span
            className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${style.dot}`}
          />
        )}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${style.dot}`} />
      </span>
      <span className="font-semibold">{style.label}</span>
      {showCode && (
        <span className="font-telemetry opacity-80 border-l border-current/25 pl-1.5">
          {style.code}
        </span>
      )}
    </span>
  );
}
