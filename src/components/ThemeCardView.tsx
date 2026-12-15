import type React from 'react';

import type { ThemeCard } from '@/types/game';

interface ThemeCardViewProps {
  card: ThemeCard;
  compact?: boolean;
  className?: string;
}

export const ThemeCardView: React.FC<ThemeCardViewProps> = ({
  card,
  compact = false,
  className = '',
}) => {
  const isCool = card.tone === 'cool';

  return (
    <div
      className={`relative overflow-hidden rounded-2xl ${
        isCool ? 'theme-card-cool' : 'theme-card-warm'
      } ${compact ? 'px-3 py-2.5' : 'px-4 py-4'} ${className}`}
    >
      <div
        className={`pointer-events-none absolute inset-0 ${
          isCool ? 'theme-card-inner-cool' : 'theme-card-inner-warm'
        }`}
      />
      <p
        className={`relative z-10 px-1 text-center font-display leading-snug font-bold italic ${
          isCool ? 'text-[#123962]' : 'text-[#8C2B4B]'
        } ${compact ? 'text-xs sm:text-sm' : 'text-sm sm:text-base'}`}
      >
        {card.text}
      </p>
    </div>
  );
};
