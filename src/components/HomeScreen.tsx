import type React from 'react';
import { useState } from 'react';

import {
  AddCircleIcon,
  Cancel01Icon,
  HelpCircleIcon,
  LockPasswordIcon,
  Login01Icon,
  RefreshIcon,
  SparklesIcon,
  UserGroupIcon,
} from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { AnimatePresence, motion } from 'motion/react';

import { ALL_THEME_CARDS, PODIUM_META } from '@/data/decks';

import { RankingLogo } from './RankingLogo';

interface HomeScreenProps {
  isFirebaseConfigured: boolean;
  loading: boolean;
  error: string | null;
  passwordRequired: boolean;
  onCreateRoom: (name: string, forceDemo?: boolean, password?: string) => void;
  onJoinRoom: (code: string, name: string, password?: string) => void;
}

const SHOWCASE_PODIUM = [
  { rank: '4º', bg: '#F48C42', text: '#FFFFFF', height: 'h-12 sm:h-14' },
  { rank: '2º', bg: '#B8D959', text: '#0F3554', height: 'h-20 sm:h-24' },
  { rank: '1º', bg: '#F06EAA', text: '#FFFFFF', height: 'h-28 sm:h-32' },
  { rank: '3º', bg: '#5EC4E8', text: '#0F3554', height: 'h-16 sm:h-20' },
  { rank: '5º', bg: '#FACB3D', text: '#0F3554', height: 'h-10 sm:h-12' },
];

interface ShowcaseSample {
  deckLabel: string;
  love: string;
  mid: string;
  hate: string;
}

const SHOWCASE_SAMPLES: ShowcaseSample[] = [
  {
    deckLabel: 'Clássico',
    love: 'Pizza no domingo à noite',
    mid: 'Ver um filme no cinema',
    hate: 'Praia lotada',
  },
  {
    deckLabel: 'Trabalho & Calls',
    love: 'Home office de pijama',
    mid: 'Cafezinho da firma',
    hate: 'Reunião que podia ser e-mail',
  },
  {
    deckLabel: 'Polêmicos',
    love: 'Dormir de meia no frio',
    mid: 'Ketchup na pizza',
    hate: 'Uva passa no arroz',
  },
];

export const HomeScreen: React.FC<HomeScreenProps> = ({
  isFirebaseConfigured,
  loading,
  error,
  passwordRequired,
  onCreateRoom,
  onJoinRoom,
}) => {
  const [activeTab, setActiveTab] = useState<'create' | 'join'>('create');
  const [name, setName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [useCreatePassword, setUseCreatePassword] = useState(false);
  const [createPassword, setCreatePassword] = useState('');
  const [joinPassword, setJoinPassword] = useState('');
  const [showRules, setShowRules] = useState(false);
  const [sampleIndex, setSampleIndex] = useState(0);

  const currentSample = SHOWCASE_SAMPLES[sampleIndex];
  const avatarInitial = (name.trim() || 'J').slice(0, 1).toUpperCase();

  const handleCreateOnline = (e: React.FormEvent) => {
    e.preventDefault();
    onCreateRoom(
      name.trim() || 'Jogador 1',
      false,
      useCreatePassword ? createPassword : '',
    );
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    onJoinRoom(joinCode, name.trim() || 'Jogador', joinPassword);
  };

  const cycleSample = () => {
    setSampleIndex((prev) => (prev + 1) % SHOWCASE_SAMPLES.length);
  };

  return (
    <div className="safe-screen mx-auto flex min-h-dvh w-full max-w-5xl flex-col px-4 pt-4 pb-6 sm:px-6 sm:pt-6">
      {/* Floating Minimal Top Bar (Matches Lobby Visual DNA) */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#0F3554] bg-white px-3 py-1 font-display text-xs font-bold text-[#0F3554] tabular-nums shadow-[0_2px_0_#0F3554]">
            {ALL_THEME_CARDS.length} cartas
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#0F3554] bg-[#DFF5FD] px-3 py-1 font-display text-xs font-bold text-[#0F3554] shadow-[0_2px_0_#0F3554]">
            <HugeiconsIcon icon={UserGroupIcon} size={13} strokeWidth={2.5} />2
            a 10 jogadores
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowRules(true)}
          className="btn-party-white inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 font-display text-xs font-bold"
        >
          <HugeiconsIcon icon={HelpCircleIcon} size={15} strokeWidth={2.4} />
          Como jogar
        </button>
      </header>

      {/* Main Centered Composition */}
      <main className="my-auto flex flex-col gap-6 py-5 sm:gap-7 sm:py-6">
        {/* Centered Brand Hero */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
          className="flex flex-col items-center text-center"
        >
          <RankingLogo size="md" />
          <p className="mt-2 font-display text-sm font-bold tracking-wider text-[#0F3554] uppercase sm:text-base">
            Um jogador ordena 5 temas — a mesa tenta adivinhar
          </p>
          <div className="callout-secret mt-2 inline-block -rotate-1 rounded-2xl px-4 py-1.5 text-xs font-extrabold tracking-wide text-white uppercase sm:text-sm">
            Em segredo, <span className="text-[#C7E46C]">do que mais ama</span>{' '}
            ao <span className="text-[#FACB3D]">que mais odeia</span>
          </div>
        </motion.section>

        {/* Equal-Height Aligned 2-Card Stage */}
        <div className="grid w-full grid-cols-1 items-stretch gap-5 lg:grid-cols-12 lg:gap-6">
          {/* LEFT CARD: Interactive Tabletop Podium Stage */}
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.3,
              delay: 0.04,
              ease: [0.23, 1, 0.32, 1],
            }}
            className="ranking-panel flex flex-col overflow-hidden rounded-[2rem] lg:col-span-7"
          >
            {/* Mini Stage Header with Deck Label + Shuffle Button */}
            <div className="flex items-center justify-between gap-2 border-b-2 border-[#0F3554]/8 bg-[#FFF8EA]/80 px-5 py-3">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#F06EAA]" />
                <span className="font-display text-xs font-bold text-[#0F3554]">
                  Exemplo do baralho:{' '}
                  <span className="text-[#C94483]">
                    {currentSample.deckLabel}
                  </span>
                </span>
              </div>
              <button
                type="button"
                onClick={cycleSample}
                className="press-tactile inline-flex cursor-pointer items-center gap-1 rounded-full border-2 border-[#0F3554]/20 bg-white px-2.5 py-1 font-display text-[11px] font-bold text-[#0F3554] hover:border-[#0F3554]"
              >
                <HugeiconsIcon icon={RefreshIcon} size={12} strokeWidth={2.5} />
                Trocar
              </button>
            </div>

            <div className="flex flex-1 flex-col justify-between px-4 pt-5 pb-0 sm:px-6 sm:pt-6">
              {/* 3 Highlighted Theme Cards (1º Ama / 3º Meio / 5º Odeia) */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={sampleIndex}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                  className="mb-5 grid grid-cols-3 gap-2 sm:gap-3"
                >
                  <div className="theme-card-warm flex -rotate-2 flex-col items-center justify-between rounded-2xl px-2 py-3 text-center sm:px-3">
                    <span className="mb-1.5 rounded-full border border-[#0F3554] bg-[#F06EAA] px-2 py-0.5 font-display text-[9px] font-bold text-white uppercase sm:text-[10px]">
                      1º Ama
                    </span>
                    <p className="font-display text-[11px] leading-tight font-bold text-[#8C2B4B] italic sm:text-xs">
                      {currentSample.love}
                    </p>
                  </div>

                  <div className="theme-card-cool flex translate-y-1 flex-col items-center justify-between rounded-2xl px-2 py-3 text-center sm:px-3">
                    <span className="mb-1.5 rounded-full border border-[#0F3554] bg-[#5EC4E8] px-2 py-0.5 font-display text-[9px] font-bold text-[#0F3554] uppercase sm:text-[10px]">
                      3º Meio
                    </span>
                    <p className="font-display text-[11px] leading-tight font-bold text-[#123962] italic sm:text-xs">
                      {currentSample.mid}
                    </p>
                  </div>

                  <div className="theme-card-warm flex rotate-2 flex-col items-center justify-between rounded-2xl px-2 py-3 text-center sm:px-3">
                    <span className="mb-1.5 rounded-full border border-[#0F3554] bg-[#FACB3D] px-2 py-0.5 font-display text-[9px] font-bold text-[#0F3554] uppercase sm:text-[10px]">
                      5º Odeia
                    </span>
                    <p className="font-display text-[11px] leading-tight font-bold text-[#8C2B4B] italic sm:text-xs">
                      {currentSample.hate}
                    </p>
                  </div>
                </motion.div>
              </AnimatePresence>

              {/* 5 Stepped Trapezoid Podium Pillars */}
              <div className="mt-auto flex items-end justify-center gap-1.5 pt-2 sm:gap-2.5">
                {SHOWCASE_PODIUM.map((pillar, idx) => (
                  <motion.div
                    key={pillar.rank}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      delay: 0.06 + idx * 0.05,
                      type: 'spring',
                      stiffness: 380,
                      damping: 26,
                    }}
                    className="flex flex-1 flex-col items-center"
                  >
                    <div
                      style={{
                        backgroundColor: pillar.bg,
                        color: pillar.text,
                      }}
                      className={`podium-trapezoid flex w-full items-start justify-center pt-2 font-display text-base font-bold sm:text-xl ${pillar.height}`}
                    >
                      {pillar.rank}
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>

            <div className="h-2 w-full bg-[#0F3554]" />
          </motion.section>

          {/* RIGHT CARD: Unified Tactile Play Card */}
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.3,
              delay: 0.07,
              ease: [0.23, 1, 0.32, 1],
            }}
            className="ranking-panel flex flex-col overflow-hidden rounded-[2rem] lg:col-span-5"
          >
            {/* Signature 5-color Podium Top Stripe */}
            <div className="flex h-2 w-full shrink-0">
              {PODIUM_META.map((slot) => (
                <span
                  key={slot.rank}
                  style={{ backgroundColor: slot.bg }}
                  className="flex-1"
                />
              ))}
            </div>

            <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
              {/* Mode Tabs: Criar Sala vs Entrar */}
              <div className="mb-5 grid grid-cols-2 gap-1.5 rounded-2xl border-2 border-[#0F3554]/12 bg-[#FCE4EC]/55 p-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('create')}
                  className={`press-tactile flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2.5 font-display text-sm font-bold ${
                    activeTab === 'create'
                      ? 'border-2 border-[#0F3554] bg-[#F06EAA] text-white shadow-[0_2px_0_#0F3554]'
                      : 'text-[#0F3554]/70 hover:text-[#0F3554]'
                  }`}
                >
                  <HugeiconsIcon
                    icon={AddCircleIcon}
                    size={16}
                    strokeWidth={2.4}
                  />
                  Criar Sala
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('join')}
                  className={`press-tactile flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2.5 font-display text-sm font-bold ${
                    activeTab === 'join'
                      ? 'border-2 border-[#0F3554] bg-[#5EC4E8] text-[#0F3554] shadow-[0_2px_0_#0F3554]'
                      : 'text-[#0F3554]/70 hover:text-[#0F3554]'
                  }`}
                >
                  <HugeiconsIcon
                    icon={Login01Icon}
                    size={16}
                    strokeWidth={2.4}
                  />
                  Entrar
                </button>
              </div>

              {/* Shared Nickname Field with Live Avatar Tile Preview */}
              <div className="mb-4">
                <label
                  htmlFor="player-name"
                  className="mb-1.5 block text-[11px] font-extrabold tracking-wider text-[#1D4E78] uppercase"
                >
                  Seu Apelido na Mesa
                </label>
                <div className="flex items-center gap-2.5">
                  <div
                    aria-hidden="true"
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-[#0F3554] bg-[#F06EAA] font-display text-lg font-bold text-white shadow-[0_3px_0_#0F3554]"
                  >
                    {avatarInitial}
                  </div>
                  <input
                    id="player-name"
                    type="text"
                    maxLength={18}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex: Alex, Mari, Dani..."
                    className="h-12 w-full rounded-2xl border-2 border-[#0F3554]/20 bg-[#FFF8F9] px-4 text-sm font-bold text-[#0F3554] transition-colors placeholder:text-[#0F3554]/40 focus:border-[#F06EAA] focus:bg-white focus:outline-none sm:text-base"
                  />
                </div>
              </div>

              {error && (
                <div className="mb-4 rounded-2xl border-2 border-[#F06EAA]/40 bg-[#FDE3F0] p-3 text-xs font-bold text-[#9E245E] sm:text-sm">
                  {error}
                </div>
              )}

              {activeTab === 'create' ? (
                <form onSubmit={handleCreateOnline} className="space-y-3">
                  <button
                    type="button"
                    onClick={() => {
                      setUseCreatePassword((prev) => !prev);
                      if (useCreatePassword) setCreatePassword('');
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-extrabold text-[#1D4E78] transition-colors hover:text-[#0F3554]"
                  >
                    <HugeiconsIcon
                      icon={LockPasswordIcon}
                      size={14}
                      strokeWidth={2.3}
                    />
                    {useCreatePassword
                      ? 'Remover senha da sala'
                      : 'Proteger sala com senha (opcional)'}
                  </button>

                  {useCreatePassword && (
                    <input
                      type="password"
                      maxLength={32}
                      value={createPassword}
                      onChange={(e) => setCreatePassword(e.target.value)}
                      placeholder="Digite uma senha para a sala..."
                      className="w-full rounded-2xl border-2 border-[#0F3554]/20 bg-[#FFF8F9] px-4 py-2.5 text-sm font-bold text-[#0F3554] transition-colors placeholder:text-[#0F3554]/40 focus:border-[#F06EAA] focus:bg-white focus:outline-none"
                    />
                  )}

                  <button
                    type="submit"
                    disabled={loading || !isFirebaseConfigured}
                    className="btn-party-primary flex h-13 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-5 font-display text-base font-bold disabled:cursor-not-allowed disabled:opacity-55 sm:text-lg"
                  >
                    <HugeiconsIcon
                      icon={AddCircleIcon}
                      size={20}
                      strokeWidth={2.3}
                    />
                    {loading ? 'Criando sala...' : 'Criar Sala Online'}
                  </button>

                  {!isFirebaseConfigured && (
                    <p className="text-center text-[11px] font-bold text-[#1D4E78]/80">
                      Configure o Firebase no <code>.env.local</code> para
                      habilitar salas online em tempo real.
                    </p>
                  )}
                </form>
              ) : (
                <form onSubmit={handleJoin} className="space-y-3">
                  <div>
                    <label
                      htmlFor="room-code"
                      className="mb-1.5 block text-[11px] font-extrabold tracking-wider text-[#1D4E78] uppercase"
                    >
                      Código da Sala
                    </label>
                    <input
                      id="room-code"
                      type="text"
                      maxLength={6}
                      value={joinCode}
                      onChange={(e) =>
                        setJoinCode(e.target.value.toUpperCase())
                      }
                      placeholder="EX: K9P4M"
                      className="w-full rounded-2xl border-2 border-[#0F3554]/20 bg-[#FFF8F9] px-4 py-3 text-center font-display text-lg font-bold tracking-[0.24em] text-[#0F3554] uppercase transition-colors placeholder:tracking-normal placeholder:text-[#0F3554]/35 focus:border-[#5EC4E8] focus:bg-white focus:outline-none"
                    />
                  </div>

                  {passwordRequired && (
                    <input
                      type="password"
                      maxLength={32}
                      value={joinPassword}
                      onChange={(e) => setJoinPassword(e.target.value)}
                      placeholder="Senha da sala..."
                      className="w-full rounded-2xl border-2 border-[#0F3554]/20 bg-[#FFF8F9] px-4 py-2.5 text-sm font-bold text-[#0F3554] transition-colors placeholder:text-[#0F3554]/40 focus:border-[#5EC4E8] focus:bg-white focus:outline-none"
                    />
                  )}

                  <button
                    type="submit"
                    disabled={
                      loading || !joinCode.trim() || !isFirebaseConfigured
                    }
                    className="btn-party-sky flex h-13 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-5 font-display text-base font-bold disabled:cursor-not-allowed disabled:opacity-55 sm:text-lg"
                  >
                    <HugeiconsIcon
                      icon={Login01Icon}
                      size={20}
                      strokeWidth={2.3}
                    />
                    {loading ? 'Entrando...' : 'Entrar na Mesa'}
                  </button>
                </form>
              )}
            </div>

            {/* Integrated Quick-Play Demo Footer */}
            <div className="mt-auto flex flex-col items-center justify-between gap-3 border-t-2 border-dashed border-[#0F3554]/12 bg-[#FFF8EA]/80 px-5 py-4 sm:flex-row sm:px-6">
              <div className="text-center sm:text-left">
                <p className="font-display text-sm font-bold text-[#0F3554]">
                  Quer testar em 10 segundos?
                </p>
                <p className="text-xs font-semibold text-[#1D4E78]/80">
                  Jogue solo contra bots sem criar sala.
                </p>
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={() => onCreateRoom(name.trim() || 'Você', true)}
                className="btn-party-lime inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-2xl px-4 font-display text-sm font-bold"
              >
                <HugeiconsIcon
                  icon={SparklesIcon}
                  size={16}
                  strokeWidth={2.4}
                />
                Modo Demo
              </button>
            </div>
          </motion.section>
        </div>
      </main>

      {/* Rules Modal */}
      <AnimatePresence>
        {showRules && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setShowRules(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F3554]/45 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="ranking-panel relative w-full max-w-md rounded-3xl p-6"
            >
              <button
                type="button"
                onClick={() => setShowRules(false)}
                aria-label="Fechar regras"
                className="press-tactile absolute top-4 right-4 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#FCE4EC] text-[#0F3554] hover:bg-[#F06EAA] hover:text-white"
              >
                <HugeiconsIcon
                  icon={Cancel01Icon}
                  size={18}
                  strokeWidth={2.4}
                />
              </button>

              <h2 className="font-display text-2xl font-bold text-[#0F3554]">
                Como Jogar
              </h2>
              <p className="mt-1 text-xs font-bold text-[#C94483] uppercase">
                Regras em 30 segundos
              </p>

              <ol className="mt-4 space-y-3 text-sm font-semibold text-[#0F3554]/90">
                <li className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border-2 border-[#0F3554] bg-[#F06EAA] font-display text-xs font-bold text-white">
                    1º
                  </span>
                  <span>
                    A cada rodada, um jogador é o <strong>Ranqueador</strong> e
                    5 cartas de temas aparecem na mesa.
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border-2 border-[#0F3554] bg-[#B8D959] font-display text-xs font-bold text-[#0F3554]">
                    2º
                  </span>
                  <span>
                    Em segredo, o Ranqueador ordena os 5 temas do{' '}
                    <strong>1º lugar (que mais ama)</strong> ao{' '}
                    <strong>5º lugar (que mais odeia)</strong>.
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border-2 border-[#0F3554] bg-[#5EC4E8] font-display text-xs font-bold text-[#0F3554]">
                    3º
                  </span>
                  <span>
                    Os outros jogadores debatem (na call ou ao vivo) e tentam
                    adivinhar a ordem exata — <strong>juntos</strong> no modo
                    Cooperativo ou <strong>cada um por si</strong> no
                    Competitivo.
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border-2 border-[#0F3554] bg-[#FACB3D] font-display text-xs font-bold text-[#0F3554]">
                    4º
                  </span>
                  <span>
                    Na revelação, cada posição certa soma pontos e gera boas
                    risadas descobrindo os gostos da galera.
                  </span>
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowRules(false)}
                className="btn-party-primary mt-6 w-full cursor-pointer rounded-2xl py-3 font-display text-base font-bold"
              >
                Entendi, bora jogar!
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
