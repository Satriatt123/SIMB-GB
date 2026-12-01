import React, { useEffect, useState } from 'react';
import { Check, RotateCcw, Backpack } from 'lucide-react';

const STORAGE_KEY = 'simbgb_safety_kit_v1';

const DEFAULT_ITEMS = [
  {
    id: 'masker-n95',
    label: 'Masker N95 / KN95 (min. 5 pcs)',
    detail: 'Melindungi saluran napas dari abu silika halus.',
    priority: 'Wajib',
  },
  {
    id: 'air-bersih',
    label: 'Air minum kemasan (3 liter/orang)',
    detail: 'Cadangan hidrasi 72 jam saat sumber air tercemar abu.',
    priority: 'Wajib',
  },
  {
    id: 'dokumen-penting',
    label: 'Dokumen penting dalam map kedap air',
    detail: 'KTP, KK, akta, BPJS, plus salinan digital di cloud.',
    priority: 'Wajib',
  },
  {
    id: 'p3k',
    label: 'Kotak P3K, obat pribadi & tetes mata',
    detail: 'Antiseptik, perban, obat rutin, dan cairan irigasi mata.',
    priority: 'Medis',
  },
  {
    id: 'radio-fm',
    label: 'Radio FM portabel + baterai cadangan',
    detail: 'Tetap menerima siaran BNPB/PVMBG jika menara seluler padam.',
    priority: 'Komunikasi',
  },
  {
    id: 'kacamata-senter',
    label: 'Kacamata pelindung (goggles) & senter',
    detail: 'Mencegah iritasi kornea dan navigasi saat listrik padam.',
    priority: 'Perlindungan',
  },
  {
    id: 'powerbank-tunai',
    label: 'Powerbank penuh & uang tunai secukupnya',
    detail: 'Transaksi darurat ketika jaringan pembayaran non-tunai terganggu.',
    priority: 'Logistik',
  },
];

export default function SafetyChecklist() {
  const [checkedIds, setCheckedIds] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(checkedIds));
    } catch {
      // Ignore storage quota issues
    }
  }, [checkedIds]);

  const toggleItem = (id) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const resetChecklist = () => {
    setCheckedIds([]);
  };

  const total = DEFAULT_ITEMS.length;
  const doneCount = checkedIds.filter((id) => DEFAULT_ITEMS.some((i) => i.id === id)).length;
  const percent = Math.round((doneCount / total) * 100);
  const isReady = doneCount === total;

  return (
    <div className="space-y-3" data-testid="safety-checklist">
      <div className="rounded-lg border border-slate-700/70 bg-[#0F172A]/85 p-3">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <Backpack className={`w-4 h-4 ${isReady ? 'text-[#10B981]' : 'text-[#F59E0B]'}`} />
            <div>
              <h3 className="text-xs font-semibold text-white">Tas Siaga Bencana</h3>
              <p className="text-[11px] text-slate-400">
                Tersimpan otomatis di perangkat ini
              </p>
            </div>
          </div>
          <div className="text-right">
            <span
              data-testid="checklist-progress-text"
              className={`font-telemetry text-sm font-bold ${
                isReady ? 'text-[#10B981]' : 'text-[#F8FAFC]'
              }`}
            >
              {doneCount}/{total} ({percent}%)
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
          <div
            data-testid="checklist-progress-bar"
            className={`h-full transition-all duration-300 ${
              isReady ? 'bg-[#10B981]' : percent >= 50 ? 'bg-[#F59E0B]' : 'bg-[#EF4444]'
            }`}
            style={{ width: `${percent}%` }}
          />
        </div>

        <div className="mt-2 flex items-center justify-between text-[11px]">
          <span className={isReady ? 'text-[#34D399] font-medium' : 'text-slate-400'}>
            {isReady
              ? 'Tas siaga lengkap dan siap dibawa evakuasi.'
              : `Tambahkan ${total - doneCount} perlengkapan lagi untuk kesiapan penuh.`}
          </span>
          {doneCount > 0 && (
            <button
              type="button"
              onClick={resetChecklist}
              className="inline-flex items-center gap-1 text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Checklist Items */}
      <ul className="space-y-1.5" role="list">
        {DEFAULT_ITEMS.map((item) => {
          const checked = checkedIds.includes(item.id);
          return (
            <li key={item.id}>
              <button
                type="button"
                role="checkbox"
                aria-checked={checked}
                data-testid={`checklist-item-${item.id}`}
                onClick={() => toggleItem(item.id)}
                className={`w-full text-left rounded-lg border p-2.5 flex items-start gap-2.5 transition-colors cursor-pointer ${
                  checked
                    ? 'border-[#10B981]/45 bg-[#10B981]/10'
                    : 'border-slate-700/70 bg-[#0F172A]/60 hover:border-slate-600'
                }`}
              >
                <span
                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                    checked
                      ? 'border-[#10B981] bg-[#10B981] text-[#0F172A]'
                      : 'border-slate-500 bg-transparent'
                  }`}
                >
                  {checked && <Check className="w-3 h-3 stroke-[3]" />}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-xs font-semibold leading-snug ${
                        checked ? 'text-slate-300 line-through decoration-[#10B981]/70' : 'text-slate-100'
                      }`}
                    >
                      {item.label}
                    </span>
                    <span className="font-telemetry text-[10px] text-slate-400 shrink-0">
                      {item.priority}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-400 leading-snug">
                    {item.detail}
                  </p>
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
