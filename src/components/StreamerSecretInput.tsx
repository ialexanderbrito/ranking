import type React from 'react';
import { useRef, useState } from 'react';

import {
  CheckmarkCircle02Icon,
  EyeIcon,
  RefreshIcon,
  ViewOffIcon,
} from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';

import { PODIUM_META } from '@/data/decks';
import type { ThemeCard } from '@/types/game';

const LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;

interface StreamerSecretInputProps {
  cards: ThemeCard[];
  title: string;
  subtitle: string;
  submitLabel: string;
  onSubmit: (order: string[]) => void;
  onOpenVisual: () => void;
  onCardTap?: () => void;
  canMulligan?: boolean;
  onReplaceThemeCard?: (cardId: string) => void;
}

export const StreamerSecretInput: React.FC<StreamerSecretInputProps> = ({
  cards,
  title,
  subtitle,
  submitLabel,
  onSubmit,
  onOpenVisual,
  onCardTap,
  canMulligan = false,
  onReplaceThemeCard,
}) => {
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const [showMulliganPicker, setShowMulliganPicker] = useState(false);
  const [inputFocused, setInputFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const cardsKey = cards.map((c) => c.id).join('|');
  const [lastCardsKey, setLastCardsKey] = useState(cardsKey);
  if (cardsKey !== lastCardsKey) {
    setLastCardsKey(cardsKey);
    setSelectedIndices([]);
    setShowMulliganPicker(false);
  }

  const isComplete = selectedIndices.length === 5;

  let helperText =
    'Clique nesta área e digite as letras A–E no teclado sem mostrar na tela.';
  if (inputFocused && isComplete) {
    helperText = 'Pronto! Aperte Enter ou clique em Confirmar abaixo.';
  } else if (inputFocused) {
    helperText =
      'Teclado ativo — digite A, B, C, D ou E no teclado (Backspace apaga).';
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const key = e.key.toUpperCase();

    if (e.key === 'Backspace') {
      e.preventDefault();
      if (selectedIndices.length > 0) {
        setSelectedIndices((prev) => prev.slice(0, -1));
        onCardTap?.();
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      setSelectedIndices([]);
      return;
    }

    if (e.key === 'Enter' && isComplete) {
      e.preventDefault();
      const order = selectedIndices.map((idx) => cards[idx].id);
      onSubmit(order);
      return;
    }

    const letterIdx = LETTERS.indexOf(key as (typeof LETTERS)[number]);
    if (letterIdx !== -1) {
      e.preventDefault();
      if (
        letterIdx < cards.length &&
        selectedIndices.length < 5 &&
        !selectedIndices.includes(letterIdx)
      ) {
        setSelectedIndices((prev) => [...prev, letterIdx]);
        onCardTap?.();
      }
    }
  };

  const handleConfirm = () => {
    if (!isComplete) return;
    const order = selectedIndices.map((idx) => cards[idx].id);
    onSubmit(order);
  };

  return (
    <div className="ranking-panel rounded-3xl p-5 sm:p-7">
      <div className="mb-5 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#0F3554] bg-[#C83EA3] px-3.5 py-1 font-display text-xs font-bold text-white shadow-[0_2px_0_#0F3554]">
          <HugeiconsIcon icon={ViewOffIcon} size={14} strokeWidth={2.4} />
          MODO STREAMER • DIGITAÇÃO SECRETA
        </span>
        <h2 className="mt-3 font-display text-2xl font-bold text-[#0F3554]">
          {title}
        </h2>
        <p className="mt-1 text-xs font-semibold text-[#1D4E78]/85 sm:text-sm">
          {subtitle}
        </p>
      </div>

      {/* 5 Neutral Labeled Cards (A - E) visible on stream */}
      <div className="space-y-2">
        {cards.map((card, idx) => {
          const isCool = card.tone === 'cool';
          const letter = LETTERS[idx] ?? String(idx + 1);
          return (
            <div
              key={card.id}
              className={`relative flex items-center gap-3 overflow-hidden rounded-2xl px-3.5 py-3 ${
                isCool ? 'theme-card-cool' : 'theme-card-warm'
              }`}
            >
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 ${
                  isCool ? 'theme-card-inner-cool' : 'theme-card-inner-warm'
                }`}
              />
              <span className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#0F3554] bg-[#FFF8EA] font-display text-base font-bold text-[#0F3554] shadow-[0_2px_0_#0F3554]">
                {letter}
              </span>
              <p
                className={`relative z-10 font-display text-sm leading-snug font-bold sm:text-base ${
                  isCool ? 'text-[#123962]' : 'text-[#8C2B4B]'
                }`}
              >
                {card.text}
              </p>
            </div>
          );
        })}
      </div>

      {/* Masked Blind Keyboard Input Tray */}
      <div
        onClick={() => inputRef.current?.focus()}
        className={`mt-5 cursor-text rounded-3xl border-2 p-4 transition-colors ${
          inputFocused
            ? 'border-[#C83EA3] bg-[#FDE3F0]/55 ring-4 ring-[#C83EA3]/15'
            : 'border-[#0F3554]/20 bg-[#FFF8EA]/85 hover:border-[#0F3554]/45'
        }`}
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-[#0F3554]">
            Digite no teclado as letras{' '}
            <strong className="text-[#C83EA3]">A – E</strong> (do 1º ao 5º):
          </span>
          {selectedIndices.length > 0 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSelectedIndices([]);
                inputRef.current?.focus();
              }}
              className="cursor-pointer text-xs font-extrabold text-[#C94483] hover:underline"
            >
              Limpar ({selectedIndices.length}/5)
            </button>
          )}
        </div>

        {/* Hidden real password input so keyboard works reliably on desktop & mobile without showing characters */}
        <input
          ref={inputRef}
          type="password"
          inputMode="text"
          autoComplete="off"
          aria-label="Digite as letras de A a E na ordem do 1º ao 5º lugar"
          value={'•'.repeat(selectedIndices.length)}
          onChange={() => {}}
          onKeyDown={handleKeyDown}
          onFocus={() => setInputFocused(true)}
          onBlur={() => setInputFocused(false)}
          className="sr-only"
        />

        {/* 5 Masked Podium Slots */}
        <div className="grid grid-cols-5 gap-2">
          {PODIUM_META.map((slot, idx) => {
            const filled = idx < selectedIndices.length;
            const isNext = idx === selectedIndices.length;

            let slotBoxClass =
              'border-dashed border-[#0F3554]/25 bg-white/80 text-[#0F3554]/55';
            if (filled) {
              slotBoxClass = 'border-[#0F3554] shadow-[0_3px_0_#0F3554]';
            } else if (isNext && inputFocused) {
              slotBoxClass =
                'border-[#C83EA3] bg-white ring-2 ring-[#C83EA3]/25';
            }

            return (
              <div
                key={slot.rank}
                style={
                  filled
                    ? { backgroundColor: slot.bg, color: slot.textOnBg }
                    : undefined
                }
                className={`flex flex-col items-center justify-center rounded-2xl border-2 py-2.5 text-center transition-all ${slotBoxClass}`}
              >
                <span className="font-display text-xs leading-none font-bold">
                  {slot.rank}
                </span>
                <span className="mt-1.5 flex h-5 w-5 items-center justify-center">
                  {filled ? (
                    <span className="h-3 w-3 rounded-full bg-current" />
                  ) : (
                    <span className="h-2.5 w-2.5 rounded-full border-2 border-current opacity-45" />
                  )}
                </span>
                <span className="mt-1 hidden text-[9px] font-extrabold uppercase opacity-80 sm:block">
                  {slot.vibe}
                </span>
              </div>
            );
          })}
        </div>

        <p className="mt-2.5 text-center text-[11px] font-bold text-[#1D4E78]/80">
          {helperText}
        </p>
      </div>

      {/* Optional Mulligan (Swap 1 Card, 1x per round) */}
      {canMulligan && onReplaceThemeCard && (
        <div className="mt-3.5 rounded-2xl border-2 border-dashed border-[#0F3554]/18 bg-[#FFF8EA]/80 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-[#1D4E78]">
              Não conhece algum tema? Troque 1 carta.
            </span>
            <button
              type="button"
              onClick={() => setShowMulliganPicker((prev) => !prev)}
              className="press-tactile inline-flex cursor-pointer items-center gap-1 rounded-xl border-2 border-[#0F3554] bg-white px-3 py-1 font-display text-xs font-bold text-[#0F3554] shadow-[0_2px_0_#0F3554]"
            >
              <HugeiconsIcon icon={RefreshIcon} size={13} strokeWidth={2.5} />
              {showMulliganPicker ? 'Cancelar' : 'Trocar 1 carta'}
            </button>
          </div>

          {showMulliganPicker && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {cards.map((card, idx) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => onReplaceThemeCard(card.id)}
                  className="press-tactile cursor-pointer rounded-xl border border-[#0F3554]/25 bg-white px-2.5 py-1.5 text-left text-xs font-bold text-[#0F3554] hover:border-[#F06EAA] hover:bg-[#FDE3F0]"
                >
                  ↻ {LETTERS[idx]}: {card.text}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Primary Confirm CTA + Secondary Visual Mode Fallback */}
      <button
        type="button"
        disabled={!isComplete}
        onClick={handleConfirm}
        className="btn-party-primary mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl py-4 font-display text-base font-bold disabled:cursor-not-allowed disabled:opacity-45 sm:text-lg"
      >
        <HugeiconsIcon
          icon={CheckmarkCircle02Icon}
          size={22}
          strokeWidth={2.4}
        />
        {isComplete
          ? submitLabel
          : `Digite as 5 letras (${selectedIndices.length}/5)`}
      </button>

      <div className="mt-3 text-center">
        <button
          type="button"
          onClick={onOpenVisual}
          className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-extrabold text-[#1D4E78]/80 hover:text-[#0F3554] hover:underline"
        >
          <HugeiconsIcon icon={EyeIcon} size={14} strokeWidth={2.4} />
          Abrir ordenação visual (pausar compartilhamento / 2º monitor)
        </button>
      </div>
    </div>
  );
};
