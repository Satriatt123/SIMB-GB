import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, XCircle, ChevronRight, RotateCcw } from 'lucide-react';

const FLASHCARDS = [
  {
    id: 'masker-kain',
    claim: 'Masker kain biasa atau tisu basah sudah cukup aman untuk menyaring abu vulkanik halus.',
    isMyth: true,
    verdict: 'MITOS',
    explanation:
      'Partikel abu vulkanik (<10 mikron) mengandung silika tajam yang menembus kain biasa. Gunakan masker N95/KN95 atau minimal masker medis berlapis.',
  },
  {
    id: 'awan-panas-kecepatan',
    claim: 'Awan panas guguran (wedhus gembel) bisa meluncur hingga 100+ km/jam melewati lembah sungai.',
    isMyth: false,
    verdict: 'FAKTA',
    explanation:
      'Suhu awan panas mencapai 300–700°C dengan kecepatan tinggi. Jangan pernah mencoba memotret atau berlari menyusuri lembah sungai.',
  },
  {
    id: 'hujan-lahar',
    claim: 'Setelah letusan berhenti, ancaman bahaya langsung selesai dan warga bebas melintasi sungai.',
    isMyth: true,
    verdict: 'MITOS',
    explanation:
      'Hujan deras di puncak dapat menggerus endapan abu dan batu menjadi lahar dingin (lahar hujan) yang menyapu jembatan dan pemukiman hilir.',
  },
  {
    id: 'atap-abu',
    claim: 'Tumpukan abu vulkanik setebal 10 cm terutama saat basah dapat merobohkan atap bangunan.',
    isMyth: false,
    verdict: 'FAKTA',
    explanation:
      'Abu vulkanik adalah pecahan batuan, jauh lebih berat dari debu biasa. Segera bersihkan atap secara berkala dengan alat pelindung saat kondisi aman.',
  },
  {
    id: 'gempa-vulkanik',
    claim: 'Peningkatan gempa vulkanik (VA/VB) yang terekam seismograf bisa terjadi tanpa terlihat asap di puncak.',
    isMyth: false,
    verdict: 'FAKTA',
    explanation:
      'Magma yang mendesak batuan di kedalaman memicu gempa sebelum material keluar ke kawah. Itulah alasan status Level II/III dinaikkan lebih awal.',
  },
];

export default function MythFactDeck() {
  const [index, setIndex] = useState(0);
  const [guess, setGuess] = useState(null); // 'mitos' | 'fakta' | null
  const [score, setScore] = useState(0);

  const card = FLASHCARDS[index];
  const answered = guess !== null;
  const isCorrect =
    answered && ((guess === 'mitos' && card.isMyth) || (guess === 'fakta' && !card.isMyth));

  const handleAnswer = (choice) => {
    if (answered) return;
    setGuess(choice);
    const right = (choice === 'mitos' && card.isMyth) || (choice === 'fakta' && !card.isMyth);
    if (right) setScore((s) => s + 1);
  };

  const nextCard = () => {
    setGuess(null);
    setIndex((prev) => (prev + 1) % FLASHCARDS.length);
  };

  const resetDeck = () => {
    setIndex(0);
    setGuess(null);
    setScore(0);
  };

  const handleDragEnd = (_event, info) => {
    if (info.offset.x < -70) {
      if (!answered) handleAnswer('mitos');
      else nextCard();
    } else if (info.offset.x > 70) {
      if (!answered) handleAnswer('fakta');
      else nextCard();
    }
  };

  return (
    <div className="space-y-3" data-testid="myth-fact-deck">
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>Geser kartu atau pilih Mitos / Fakta</span>
        <span className="font-telemetry text-slate-200">
          Kartu {index + 1}/{FLASHCARDS.length} • Skor {score}
        </span>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={card.id}
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.28}
          onDragEnd={handleDragEnd}
          initial={{ opacity: 0, x: 18 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -18 }}
          transition={{ duration: 0.2 }}
          className="rounded-lg border border-slate-700 bg-[#0F172A] p-4 select-none cursor-grab active:cursor-grabbing"
        >
          <p className="text-sm font-semibold text-white leading-relaxed">
            “{card.claim}”
          </p>

          {!answered ? (
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="btn-guess-mitos"
                onClick={() => handleAnswer('mitos')}
                className="rounded border border-[#EF4444]/50 bg-[#EF4444]/10 py-2 text-xs font-semibold text-[#F87171] hover:bg-[#EF4444]/20 transition-colors cursor-pointer"
              >
                ← Mitos
              </button>
              <button
                type="button"
                data-testid="btn-guess-fakta"
                onClick={() => handleAnswer('fakta')}
                className="rounded border border-[#10B981]/50 bg-[#10B981]/10 py-2 text-xs font-semibold text-[#34D399] hover:bg-[#10B981]/20 transition-colors cursor-pointer"
              >
                Fakta →
              </button>
            </div>
          ) : (
            <div
              data-testid="flashcard-feedback"
              className={`mt-3 rounded border p-3 ${
                isCorrect
                  ? 'border-[#10B981]/50 bg-[#10B981]/10'
                  : 'border-[#F59E0B]/50 bg-[#F59E0B]/10'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white">
                  {isCorrect ? (
                    <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
                  ) : (
                    <XCircle className="w-4 h-4 text-[#F59E0B]" />
                  )}
                  <span>
                    {isCorrect ? 'Tepat' : 'Kurang tepat'} — Jawaban: {card.verdict}
                  </span>
                </span>
              </div>
              <p className="text-xs text-slate-200 leading-relaxed">{card.explanation}</p>
              <div className="mt-3 flex items-center justify-between">
                <button
                  type="button"
                  onClick={resetDeck}
                  className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-white cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Ulang</span>
                </button>
                <button
                  type="button"
                  data-testid="btn-next-card"
                  onClick={nextCard}
                  className="inline-flex items-center gap-1 rounded bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  <span>Kartu berikutnya</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
