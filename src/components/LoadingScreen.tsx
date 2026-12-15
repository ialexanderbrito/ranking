import type React from 'react';

import { motion } from 'motion/react';

import { PODIUM_META } from '@/data/decks';

interface LoadingScreenProps {
  message?: string;
  subtitle?: string;
  overlay?: boolean;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  message = 'Embaralhando os temas...',
  subtitle = 'Conectando à sala em tempo real',
  overlay = false,
}) => {
  return (
    <div
      className={
        overlay
          ? 'fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#FCE4EC]/88 p-6 backdrop-blur-md'
          : 'safe-screen flex flex-col items-center justify-center p-6'
      }
    >
      <div className="mb-5 flex items-end gap-2">
        {PODIUM_META.map((slot, idx) => (
          <motion.div
            key={slot.rank}
            animate={{ y: [0, -10, 0] }}
            transition={{
              duration: 0.78,
              repeat: Infinity,
              delay: idx * 0.1,
              ease: [0.23, 1, 0.32, 1],
            }}
            style={{ backgroundColor: slot.bg, color: slot.textOnBg }}
            className="flex h-11 w-9 items-center justify-center rounded-xl border-2 border-[#0F3554] font-display text-sm font-bold shadow-[0_3px_0_#0F3554]"
          >
            {slot.rank}
          </motion.div>
        ))}
      </div>

      <p className="font-display text-xl font-bold text-[#0F3554]">{message}</p>
      <p className="mt-1 text-sm font-semibold text-[#1D4E78]/80">{subtitle}</p>
    </div>
  );
};
