import type React from 'react';
import { useEffect, useRef, useState } from 'react';

import {
  Cancel01Icon,
  CrownIcon,
  FullScreenIcon,
  GlobalIcon,
  HelpCircleIcon,
  QrCodeIcon,
  Tv01Icon,
  UserGroupIcon,
} from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { AnimatePresence, motion } from 'motion/react';

import { ALL_THEME_CARDS, PODIUM_META } from '@/data/decks';

import { RankingLogo } from './RankingLogo';

interface TvHomeScreenProps {
  isDetectedTv: boolean;
  isFirebaseConfigured: boolean;
  loading: boolean;
  error: string | null;
  onCreateTvRoom: () => void;
  onSwitchToStandard: () => void;
}

const TV_STEPS = [
  {
    rank: '1º',
    bg: '#F06EAA',
    text: '#FFFFFF',
    icon: Tv01Icon,
    title: 'Crie a sala aqui na TV',
    description: 'Um toque no controle e o telão já abre pronto para a galera.',
  },
  {
    rank: '2º',
    bg: '#5EC4E8',
    text: '#0F3554',
    icon: QrCodeIcon,
    title: 'Entre pelo celular',
    description:
      'Cada jogador aponta a câmera para o QR Code ou digita o código.',
  },
  {
    rank: '3º',
    bg: '#B8D959',
    text: '#0F3554',
    icon: CrownIcon,
    title: 'Controle pelo celular',
    description:
      'Quem entrar primeiro vira o Host, escolhe os baralhos e inicia.',
  },
];

export const TvHomeScreen: React.FC<TvHomeScreenProps> = ({
  isDetectedTv,
  isFirebaseConfigured,
  loading,
  error,
  onCreateTvRoom,
  onSwitchToStandard,
}) => {
  const [showRules, setShowRules] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(
    () =>
      typeof document !== 'undefined' && Boolean(document.fullscreenElement),
  );

  const primaryButtonRef = useRef<HTMLButtonElement | null>(null);
  const closeRulesButtonRef = useRef<HTMLButtonElement | null>(null);
  const secondaryButtonsRef = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    if (showRules) {
      closeRulesButtonRef.current?.focus();
    } else {
      primaryButtonRef.current?.focus();
    }
  }, [showRules]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const legacyCode = (e as KeyboardEvent & { keyCode?: number }).keyCode;
      const isBackKey =
        e.key === 'Escape' ||
        e.key === 'Backspace' ||
        e.key === 'GoBack' ||
        legacyCode === 10009;

      if (showRules) {
        if (isBackKey) {
          e.preventDefault();
          setShowRules(false);
        }
        return;
      }

      const active = document.activeElement;
      const secondaryButtons = secondaryButtonsRef.current.filter(
        (btn): btn is HTMLButtonElement => Boolean(btn),
      );
      const secondaryIndex = secondaryButtons.indexOf(
        active as HTMLButtonElement,
      );

      if (e.key === 'ArrowDown' && active === primaryButtonRef.current) {
        e.preventDefault();
        secondaryButtons[0]?.focus();
      } else if (e.key === 'ArrowUp' && secondaryIndex !== -1) {
        e.preventDefault();
        primaryButtonRef.current?.focus();
      } else if (e.key === 'ArrowRight' && secondaryIndex !== -1) {
        e.preventDefault();
        const nextIdx = (secondaryIndex + 1) % secondaryButtons.length;
        secondaryButtons[nextIdx]?.focus();
      } else if (e.key === 'ArrowLeft' && secondaryIndex !== -1) {
        e.preventDefault();
        const prevIdx =
          (secondaryIndex - 1 + secondaryButtons.length) %
          secondaryButtons.length;
        secondaryButtons[prevIdx]?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showRules]);

  const toggleFullscreen = () => {
    if (typeof document === 'undefined') return;
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    } else {
      void document.documentElement.requestFullscreen().catch(() => {});
    }
  };

  return (
    <div className="safe-screen mx-auto flex min-h-dvh w-full max-w-[90rem] flex-col justify-between gap-6">
      {/* Top Status Strip */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border-2 border-[#0F3554] bg-[#5EC4E8] px-4 py-1.5 font-display text-sm font-bold text-[#0F3554] shadow-[0_3px_0_#0F3554]">
            <HugeiconsIcon icon={Tv01Icon} size={18} strokeWidth={2.5} />
            {isDetectedTv ? 'TV DETECTADA · MODO TELÃO' : 'MODO TV'}
          </span>
          <span className="inline-flex items-center gap-2 rounded-full border-2 border-[#0F3554] bg-white px-4 py-1.5 font-display text-sm font-bold text-[#0F3554] tabular-nums shadow-[0_3px_0_#0F3554]">
            {ALL_THEME_CARDS.length} cartas · 7 baralhos
          </span>
          <span className="inline-flex items-center gap-2 rounded-full border-2 border-[#0F3554] bg-[#FFF8EA] px-4 py-1.5 font-display text-sm font-bold text-[#0F3554] shadow-[0_3px_0_#0F3554]">
            <HugeiconsIcon icon={UserGroupIcon} size={17} strokeWidth={2.5} />
            2+ jogadores
          </span>
        </div>
      </header>

      {/* Main Centered One-Click TV Hero */}
      <main className="my-auto flex flex-col items-center gap-6">
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
          className="ranking-panel w-full overflow-hidden rounded-[2.25rem]"
        >
          {/* Signature 5-color Podium Top Stripe */}
          <div className="flex h-2.5 w-full">
            {PODIUM_META.map((slot) => (
              <span
                key={slot.rank}
                style={{ backgroundColor: slot.bg }}
                className="flex-1"
              />
            ))}
          </div>

          <div className="flex flex-col items-center px-6 py-8 text-center sm:px-10 sm:py-10">
            <RankingLogo size="lg" />

            <h1 className="mt-4 max-w-3xl font-display text-2xl leading-tight font-bold text-[#0F3554] sm:text-4xl">
              Jogue na TV com a galera usando o celular
            </h1>

            <div className="callout-secret mt-3 inline-block -rotate-1 rounded-2xl px-5 py-2 text-sm font-extrabold tracking-wide text-white uppercase sm:text-base">
              Em segredo,{' '}
              <span className="text-[#C7E46C]">do que mais ama</span> ao{' '}
              <span className="text-[#FACB3D]">que mais odeia</span>
            </div>

            {error && (
              <div className="mt-5 w-full max-w-2xl rounded-2xl border-2 border-[#F06EAA]/50 bg-[#FDE3F0] px-5 py-3.5 text-base font-bold text-[#9E245E]">
                {error}
              </div>
            )}

            {/* Giant Primary CTA — Auto-focused for 1-click remote start */}
            <div className="mt-7 flex w-full max-w-xl flex-col items-center gap-3">
              <button
                ref={primaryButtonRef}
                type="button"
                disabled={loading || !isFirebaseConfigured}
                onClick={onCreateTvRoom}
                className="btn-party-primary flex h-20 w-full cursor-pointer items-center justify-center gap-3.5 rounded-[1.5rem] px-8 font-display text-2xl font-bold disabled:cursor-not-allowed disabled:opacity-55 sm:h-22 sm:text-3xl"
              >
                <HugeiconsIcon icon={Tv01Icon} size={32} strokeWidth={2.4} />
                {loading ? 'Preparando telão...' : 'Criar Sala na TV'}
              </button>

              <p className="text-sm font-bold text-[#1D4E78]/85 sm:text-base">
                {isFirebaseConfigured
                  ? 'Aperte OK / Enter no controle para criar a sala na hora'
                  : 'Configure o Firebase para criar salas no Modo Telão.'}
              </p>
            </div>

            {/* 3 Simple Visual Steps */}
            <div className="mt-8 grid w-full grid-cols-1 gap-4 text-left md:grid-cols-3">
              {TV_STEPS.map((step) => (
                <div
                  key={step.rank}
                  className="flex items-start gap-4 rounded-3xl border-2 border-[#0F3554]/15 bg-[#FFF8EA]/85 p-5"
                >
                  <div
                    style={{ backgroundColor: step.bg, color: step.text }}
                    className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl border-2 border-[#0F3554] font-display text-lg font-bold shadow-[0_3px_0_#0F3554]"
                  >
                    <HugeiconsIcon
                      icon={step.icon}
                      size={26}
                      strokeWidth={2.3}
                    />
                  </div>
                  <div>
                    <p className="font-display text-lg leading-snug font-bold text-[#0F3554]">
                      {step.title}
                    </p>
                    <p className="mt-1 text-sm leading-snug font-semibold text-[#1D4E78]/85">
                      {step.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.section>
      </main>

      {/* Bottom Remote-Friendly Secondary Actions */}
      <footer className="flex flex-wrap items-center justify-center gap-3">
        <button
          ref={(el) => {
            secondaryButtonsRef.current[0] = el;
          }}
          type="button"
          onClick={toggleFullscreen}
          className="btn-party-white inline-flex h-13 cursor-pointer items-center gap-2 rounded-2xl px-6 font-display text-base font-bold"
        >
          <HugeiconsIcon icon={FullScreenIcon} size={20} strokeWidth={2.4} />
          {isFullscreen ? 'Sair da Tela Cheia' : 'Tela Cheia'}
        </button>

        <button
          ref={(el) => {
            secondaryButtonsRef.current[1] = el;
          }}
          type="button"
          onClick={() => setShowRules(true)}
          className="btn-party-sky inline-flex h-13 cursor-pointer items-center gap-2 rounded-2xl px-6 font-display text-base font-bold"
        >
          <HugeiconsIcon icon={HelpCircleIcon} size={20} strokeWidth={2.4} />
          Como jogar na TV
        </button>

        <button
          ref={(el) => {
            secondaryButtonsRef.current[2] = el;
          }}
          type="button"
          onClick={onSwitchToStandard}
          className="btn-party-white inline-flex h-13 cursor-pointer items-center gap-2 rounded-2xl px-6 font-display text-base font-bold"
        >
          <HugeiconsIcon icon={GlobalIcon} size={20} strokeWidth={2.3} />
          Usar versão normal
        </button>
      </footer>

      {/* TV-Friendly Rules Modal */}
      <AnimatePresence>
        {showRules && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setShowRules(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F3554]/55 p-6 backdrop-blur-sm"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="tv-rules-title"
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="ranking-panel relative w-full max-w-2xl rounded-[2rem] p-8"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#0F3554] bg-[#5EC4E8] px-3.5 py-1 font-display text-xs font-bold text-[#0F3554]">
                    <HugeiconsIcon
                      icon={Tv01Icon}
                      size={15}
                      strokeWidth={2.5}
                    />
                    MODO TELÃO
                  </span>
                  <h2
                    id="tv-rules-title"
                    className="mt-3 font-display text-3xl font-bold text-[#0F3554]"
                  >
                    Como jogar na TV
                  </h2>
                </div>
                <button
                  ref={closeRulesButtonRef}
                  type="button"
                  onClick={() => setShowRules(false)}
                  aria-label="Fechar regras"
                  className="btn-party-white flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-2xl"
                >
                  <HugeiconsIcon
                    icon={Cancel01Icon}
                    size={22}
                    strokeWidth={2.5}
                  />
                </button>
              </div>

              <ol className="mt-6 space-y-4 text-base font-semibold text-[#0F3554]/90 sm:text-lg">
                <li className="flex gap-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#0F3554] bg-[#F06EAA] font-display text-sm font-bold text-white">
                    1º
                  </span>
                  <span>
                    Clique em <strong>Criar Sala na TV</strong>. A televisão
                    vira o telão da festa e mostra um QR Code grande e o código
                    da sala.
                  </span>
                </li>
                <li className="flex gap-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#0F3554] bg-[#5EC4E8] font-display text-sm font-bold text-[#0F3554]">
                    2º
                  </span>
                  <span>
                    Todos os jogadores entram pelo próprio celular. Quem entrar
                    primeiro vira o <strong>Host</strong> para escolher os
                    baralhos e iniciar a partida.
                  </span>
                </li>
                <li className="flex gap-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#0F3554] bg-[#B8D959] font-display text-sm font-bold text-[#0F3554]">
                    3º
                  </span>
                  <span>
                    A cada rodada, um jogador ordena 5 temas em segredo no
                    celular, do <strong>1º (mais ama)</strong> ao{' '}
                    <strong>5º (mais odeia)</strong>, enquanto a TV mostra as
                    cartas e a revelação em tela grande!
                  </span>
                </li>
              </ol>

              <div className="mt-7 flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowRules(false)}
                  className="btn-party-primary inline-flex h-13 cursor-pointer items-center justify-center rounded-2xl px-8 font-display text-lg font-bold"
                >
                  Entendi, bora jogar!
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
