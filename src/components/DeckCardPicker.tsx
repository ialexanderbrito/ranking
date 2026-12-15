import type React from 'react';
import { useState } from 'react';

import { ArrowRight01Icon, SparklesIcon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { motion } from 'motion/react';

import { PODIUM_META } from '@/data/decks';
import type { ThemeCard } from '@/types/game';

import { RankingLogo } from './RankingLogo';

interface DeckCardPickerProps {
  cards: ThemeCard[];
  roundNumber: number;
  rankerName?: string;
  isPassAndPlay?: boolean;
  onCardTap?: () => void;
  onComplete: () => void;
}

const DECK_SLOTS = [
  { id: 0, tilt: '-rotate-2' },
  { id: 1, tilt: 'rotate-1' },
  { id: 2, tilt: 'rotate-2' },
  { id: 3, tilt: 'rotate-1' },
  { id: 4, tilt: '-rotate-1' },
  { id: 5, tilt: '-rotate-2' },
  { id: 6, tilt: '-rotate-1' },
  { id: 7, tilt: 'rotate-2' },
  { id: 8, tilt: '-rotate-2' },
];

export const DeckCardPicker: React.FC<DeckCardPickerProps> = ({
  cards,
  roundNumber,
  rankerName,
  isPassAndPlay,
  onCardTap,
  onComplete,
}) => {
  // Maps deck slot index (0..8) -> picked order index (0..4)
  const [pickedSlots, setPickedSlots] = useState<Record<number, number>>({});

  const pickedCount = Object.keys(pickedSlots).length;
  const totalToPick = cards.length;
  const isDone = pickedCount >= totalToPick;

  const handlePickSlot = (slotIndex: number) => {
    if (isDone || pickedSlots[slotIndex] !== undefined) return;
    onCardTap?.();
    setPickedSlots((prev) => {
      const nextIdx = Object.keys(prev).length;
      if (nextIdx >= totalToPick || prev[slotIndex] !== undefined) return prev;
      return { ...prev, [slotIndex]: nextIdx };
    });
  };

  const handlePickRemaining = () => {
    if (isDone) return;
    onCardTap?.();
    setPickedSlots((prev) => {
      const next = { ...prev };
      let cursor = Object.keys(next).length;
      for (const slot of DECK_SLOTS) {
        if (cursor >= totalToPick) break;
        if (next[slot.id] === undefined) {
          next[slot.id] = cursor;
          cursor += 1;
        }
      }
      return next;
    });
  };

  return (
    <div className="ranking-panel rounded-3xl p-5 sm:p-7">
      <div className="mb-5 text-center">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="inline-block rounded-full border-2 border-[#0F3554] bg-[#FACB3D] px-3.5 py-1 font-display text-xs font-bold text-[#0F3554]">
            {isPassAndPlay
              ? `VEZ DE ${(rankerName ?? 'RANQUEADOR').toUpperCase()} • RODADA ${roundNumber}`
              : `BARALHO DA RODADA ${roundNumber}`}
          </span>
          <span className="inline-block rounded-full border-2 border-[#0F3554] bg-[#DFF5FD] px-3 py-1 font-display text-xs font-bold text-[#0F3554] tabular-nums">
            {pickedCount}/{totalToPick} cartas
          </span>
        </div>

        <h2 className="mt-3 font-display text-2xl font-bold text-[#0F3554] sm:text-3xl">
          {isDone
            ? 'Suas 5 cartas estão na mão!'
            : `Escolha ${totalToPick - pickedCount} ${totalToPick - pickedCount === 1 ? 'carta' : 'cartas'} do baralho`}
        </h2>
        <p className="mt-1 text-xs font-semibold text-[#1D4E78]/85 sm:text-sm">
          {isDone
            ? 'Agora partiu ordenar do que mais ama ao que mais odeia!'
            : 'Toque nas cartas viradas para puxar os temas desta rodada.'}
        </p>
      </div>

      {/* 3x3 Tabletop Face-Down Deck Spread */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
        {DECK_SLOTS.map((slot) => {
          const pickedOrder = pickedSlots[slot.id];
          const isPicked = pickedOrder !== undefined;
          const revealedCard = isPicked ? cards[pickedOrder] : undefined;
          const badgeSlot = isPicked
            ? PODIUM_META[pickedOrder % PODIUM_META.length]
            : undefined;

          if (isPicked && revealedCard && badgeSlot) {
            const isWarm = revealedCard.tone === 'warm';
            return (
              <motion.div
                key={slot.id}
                initial={{ scale: 0.86, rotateY: 90, opacity: 0.4 }}
                animate={{ scale: 1, rotateY: 0, opacity: 1 }}
                transition={{
                  type: 'spring',
                  stiffness: 420,
                  damping: 26,
                }}
                className={`relative flex min-h-28 flex-col items-center justify-center rounded-2xl p-2.5 text-center sm:min-h-32 sm:p-3 ${
                  isWarm ? 'theme-card-warm' : 'theme-card-cool'
                }`}
              >
                <span
                  style={{
                    backgroundColor: badgeSlot.bg,
                    color: badgeSlot.textOnBg,
                  }}
                  className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#0F3554] font-display text-[11px] font-bold shadow-[0_2px_0_#0F3554]"
                >
                  {pickedOrder + 1}
                </span>
                <p
                  className={`font-display text-xs leading-snug font-bold italic sm:text-sm ${
                    isWarm ? 'text-[#8C2B4B]' : 'text-[#123962]'
                  }`}
                >
                  {revealedCard.text}
                </p>
              </motion.div>
            );
          }

          return (
            <motion.button
              key={slot.id}
              type="button"
              disabled={isDone}
              onClick={() => handlePickSlot(slot.id)}
              whileHover={isDone ? undefined : { y: -4, scale: 1.03 }}
              whileTap={isDone ? undefined : { scale: 0.95 }}
              aria-label={`Puxar carta ${slot.id + 1} do baralho`}
              className={`ranking-card-back flex min-h-28 cursor-pointer flex-col items-center justify-center rounded-2xl p-2 transition-opacity sm:min-h-32 ${slot.tilt} ${
                isDone
                  ? 'cursor-default opacity-30 grayscale-[0.4]'
                  : 'hover:ring-3 hover:ring-[#F06EAA]/60'
              }`}
            >
              <RankingLogo size="xs" />
              <span className="mt-1.5 rounded-full bg-[#0F3554]/8 px-2 py-0.5 font-display text-[10px] font-bold text-[#1D4E78]">
                Puxar
              </span>
            </motion.button>
          );
        })}
      </div>

      {/* Progress Dots + Action Footer */}
      <div className="mt-5 flex flex-col gap-3">
        <div className="flex items-center justify-center gap-1.5">
          {PODIUM_META.map((slot, idx) => {
            const filled = idx < pickedCount;
            return (
              <span
                key={slot.rank}
                style={filled ? { backgroundColor: slot.bg } : undefined}
                className={`h-2.5 flex-1 rounded-full border-2 border-[#0F3554] transition-all ${
                  filled ? 'opacity-100' : 'bg-[#FCE4EC]/60 opacity-45'
                }`}
              />
            );
          })}
        </div>

        {isDone ? (
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onComplete}
            className="btn-party-primary flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl py-4 font-display text-base font-bold sm:text-lg"
          >
            Ordenar minhas 5 cartas!
            <HugeiconsIcon
              icon={ArrowRight01Icon}
              size={20}
              strokeWidth={2.5}
            />
          </motion.button>
        ) : (
          <button
            type="button"
            onClick={handlePickRemaining}
            className="btn-party-white inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-2xl py-3 font-display text-xs font-bold sm:text-sm"
          >
            <HugeiconsIcon icon={SparklesIcon} size={16} strokeWidth={2.4} />
            Puxar todas de uma vez
          </button>
        )}
      </div>
    </div>
  );
};
