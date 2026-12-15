import type React from 'react';
import { useRef, useState } from 'react';

import {
  ArrowDown01Icon,
  ArrowUp01Icon,
  DragDropVerticalIcon,
} from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  motion,
  Reorder,
  useDragControls,
  useReducedMotion,
} from 'motion/react';

import { PODIUM_META } from '@/data/decks';
import type { ThemeCard } from '@/types/game';

interface RankingOrderBuilderProps {
  cards: ThemeCard[];
  order: string[];
  disabled?: boolean;
  onChange: (nextOrder: string[]) => void;
  onCardTap?: () => void;
}

interface SortableCardRowProps {
  card: ThemeCard;
  idx: number;
  total: number;
  disabled: boolean;
  isSelected: boolean;
  isDragging: boolean;
  reducedMotion: boolean;
  onDragStart: () => void;
  onDragEnd: () => void;
  onSelect: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}

const SortableCardRow: React.FC<SortableCardRowProps> = ({
  card,
  idx,
  total,
  disabled,
  isSelected,
  isDragging,
  reducedMotion,
  onDragStart,
  onDragEnd,
  onSelect,
  onMoveUp,
  onMoveDown,
}) => {
  const dragControls = useDragControls();
  const pointerDraggedRef = useRef(false);
  const isCool = card.tone === 'cool';

  const springTransition = reducedMotion
    ? { duration: 0.12 }
    : {
        layout: {
          type: 'spring' as const,
          stiffness: 520,
          damping: 38,
          mass: 0.85,
        },
      };

  const handleCardPointerDown = (e: React.PointerEvent<HTMLLIElement>) => {
    if (disabled) return;
    pointerDraggedRef.current = false;
    if (e.pointerType === 'mouse') {
      dragControls.start(e);
    }
  };

  const handleGripPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled) return;
    e.stopPropagation();
    pointerDraggedRef.current = false;
    dragControls.start(e);
  };

  let cardStateClass = '';
  if (isDragging) {
    cardStateClass = 'z-40 cursor-grabbing ring-4 ring-[#F06EAA]/35';
  } else if (isSelected) {
    cardStateClass = 'ring-4 ring-[#F06EAA]/45';
  }

  return (
    <Reorder.Item
      value={card.id}
      dragListener={false}
      dragControls={dragControls}
      layout="position"
      transition={springTransition}
      onDragStart={() => {
        pointerDraggedRef.current = true;
        onDragStart();
      }}
      onDragEnd={() => {
        onDragEnd();
        window.setTimeout(() => {
          pointerDraggedRef.current = false;
        }, 50);
      }}
      whileDrag={
        reducedMotion
          ? undefined
          : {
              scale: 1.03,
              zIndex: 40,
              boxShadow:
                '0 20px 36px -10px rgba(15, 53, 84, 0.28), 0 6px 14px -4px rgba(15, 53, 84, 0.14)',
            }
      }
      style={{ position: 'relative' }}
      className={`group relative flex h-[68px] items-center gap-2 overflow-hidden rounded-2xl px-2.5 select-none sm:h-[72px] sm:gap-3 sm:px-3 ${
        isCool ? 'theme-card-cool' : 'theme-card-warm'
      } ${cardStateClass} ${disabled ? 'cursor-default' : 'cursor-grab'}`}
      onPointerDown={handleCardPointerDown}
      onClick={() => {
        if (disabled || pointerDraggedRef.current) return;
        onSelect();
      }}
    >
      {/* Subtle radial glow matching official theme cards */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 ${
          isCool ? 'theme-card-inner-cool' : 'theme-card-inner-warm'
        }`}
      />

      {/* Mobile & Desktop Drag Handle */}
      {!disabled && (
        <button
          type="button"
          tabIndex={-1}
          aria-label={`Arrastar ${card.text}`}
          onPointerDown={handleGripPointerDown}
          onClick={(e) => e.stopPropagation()}
          className="relative z-10 flex h-10 w-7 shrink-0 cursor-grab touch-none items-center justify-center rounded-xl text-[#0F3554]/45 transition-colors hover:bg-[#0F3554]/8 hover:text-[#0F3554] active:cursor-grabbing"
        >
          <HugeiconsIcon
            icon={DragDropVerticalIcon}
            size={18}
            strokeWidth={2.4}
          />
        </button>
      )}

      {/* Theme Card Text */}
      <div
        className={`relative z-10 flex min-w-0 flex-1 items-center ${disabled ? 'justify-center px-2' : ''}`}
      >
        <p
          className={`line-clamp-2 font-display text-sm leading-snug font-bold italic sm:text-base ${
            isCool ? 'text-[#123962]' : 'text-[#8C2B4B]'
          }`}
        >
          {card.text}
        </p>
      </div>

      {/* Quick Up / Down Controls */}
      {!disabled && (
        <div
          className="relative z-10 flex shrink-0 items-center gap-1"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            disabled={idx === 0}
            onClick={onMoveUp}
            aria-label={`Subir ${card.text} para ${idx}º`}
            className="press-tactile flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border-2 border-[#0F3554]/20 bg-white/90 text-[#0F3554] hover:border-[#0F3554] hover:bg-[#FCE4EC] disabled:cursor-not-allowed disabled:opacity-30"
          >
            <HugeiconsIcon icon={ArrowUp01Icon} size={15} strokeWidth={2.6} />
          </button>
          <button
            type="button"
            disabled={idx === total - 1}
            onClick={onMoveDown}
            aria-label={`Descer ${card.text} para ${idx + 2}º`}
            className="press-tactile flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border-2 border-[#0F3554]/20 bg-white/90 text-[#0F3554] hover:border-[#0F3554] hover:bg-[#FCE4EC] disabled:cursor-not-allowed disabled:opacity-30"
          >
            <HugeiconsIcon icon={ArrowDown01Icon} size={15} strokeWidth={2.6} />
          </button>
        </div>
      )}
    </Reorder.Item>
  );
};

export const RankingOrderBuilder: React.FC<RankingOrderBuilderProps> = ({
  cards,
  order,
  disabled = false,
  onChange,
  onCardTap,
}) => {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const reducedMotion = useReducedMotion() ?? false;

  const cardMap = new Map(cards.map((c) => [c.id, c]));
  const draggingIndex = draggingId ? order.indexOf(draggingId) : -1;

  const swapPositions = (fromIdx: number, toIdx: number) => {
    if (disabled || fromIdx === toIdx) return;
    if (toIdx < 0 || toIdx >= order.length) return;
    const next = [...order];
    [next[fromIdx], next[toIdx]] = [next[toIdx], next[fromIdx]];
    onCardTap?.();
    onChange(next);
  };

  const handleReorder = (nextOrder: string[]) => {
    if (disabled) return;
    const changed = nextOrder.some((id, idx) => id !== order[idx]);
    if (changed) {
      onCardTap?.();
      onChange(nextOrder);
    }
  };

  const handleRowSelect = (idx: number) => {
    if (disabled) return;
    if (selectedIndex === null) {
      setSelectedIndex(idx);
      onCardTap?.();
      return;
    }
    if (selectedIndex === idx) {
      setSelectedIndex(null);
      return;
    }
    swapPositions(selectedIndex, idx);
    setSelectedIndex(null);
  };

  return (
    <div className="space-y-3">
      {!disabled && (
        <p className="text-center text-xs font-bold text-[#1D4E78]/85">
          Arraste as cartas na ordem desejada, use as setas ou toque em duas
          para trocar
        </p>
      )}

      <div className="flex items-stretch gap-2.5 sm:gap-3">
        {/* Fixed Left Podium Rail (1º -> 5º stays anchored while cards glide!) */}
        <div className="flex w-16 shrink-0 flex-col gap-2.5 sm:w-20">
          {PODIUM_META.slice(0, order.length).map((slot, idx) => {
            const isHighlighted =
              draggingIndex === idx || selectedIndex === idx;
            return (
              <motion.div
                key={slot.rank}
                animate={
                  reducedMotion
                    ? undefined
                    : {
                        scale: isHighlighted ? 1.06 : 1,
                      }
                }
                transition={{
                  type: 'spring',
                  stiffness: 500,
                  damping: 32,
                }}
                style={{ backgroundColor: slot.bg, color: slot.textOnBg }}
                className={`flex h-[68px] flex-col items-center justify-center rounded-2xl border-2 border-[#0F3554] px-1 text-center shadow-[0_3px_0_#0F3554] sm:h-[72px] ${
                  isHighlighted ? 'ring-4 ring-[#0F3554]/20' : ''
                }`}
              >
                <span className="font-display text-lg leading-none font-bold tabular-nums sm:text-xl">
                  {slot.rank}
                </span>
                <span className="mt-1 text-[9px] leading-none font-extrabold tracking-tight uppercase opacity-90 sm:text-[10px]">
                  {slot.vibe}
                </span>
              </motion.div>
            );
          })}
        </div>

        {/* Smooth Reorderable Official Theme Cards */}
        <Reorder.Group
          axis="y"
          values={order}
          onReorder={handleReorder}
          className="flex min-w-0 flex-1 flex-col gap-2.5"
        >
          {order.map((cardId, idx) => {
            const card = cardMap.get(cardId);
            if (!card) return null;

            return (
              <SortableCardRow
                key={card.id}
                card={card}
                idx={idx}
                total={order.length}
                disabled={disabled}
                isSelected={selectedIndex === idx}
                isDragging={draggingId === card.id}
                reducedMotion={reducedMotion}
                onDragStart={() => {
                  setSelectedIndex(null);
                  setDraggingId(card.id);
                }}
                onDragEnd={() => {
                  setDraggingId(null);
                }}
                onSelect={() => handleRowSelect(idx)}
                onMoveUp={() => {
                  setSelectedIndex(null);
                  swapPositions(idx, idx - 1);
                }}
                onMoveDown={() => {
                  setSelectedIndex(null);
                  swapPositions(idx, idx + 1);
                }}
              />
            );
          })}
        </Reorder.Group>
      </div>
    </div>
  );
};
