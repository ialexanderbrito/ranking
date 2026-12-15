import type React from 'react';
import { useState } from 'react';

import {
  AddCircleIcon,
  Cancel01Icon,
  HelpCircleIcon,
  LockPasswordIcon,
  Login01Icon,
  SparklesIcon,
  UserGroupIcon,
} from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { AnimatePresence, motion } from 'motion/react';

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
  { rank: '4º', bg: '#F48C42', text: '#FFFFFF', height: 'h-14 sm:h-16' },
  { rank: '2º', bg: '#B8D959', text: '#0F3554', height: 'h-24 sm:h-28' },
  { rank: '1º', bg: '#F06EAA', text: '#FFFFFF', height: 'h-32 sm:h-36' },
  { rank: '3º', bg: '#5EC4E8', text: '#0F3554', height: 'h-20 sm:h-24' },
  { rank: '5º', bg: '#FACB3D', text: '#0F3554', height: 'h-12 sm:h-14' },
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

  return (
    <div className="safe-screen mx-auto flex w-full max-w-6xl items-center justify-center px-4 py-8 sm:px-6 lg:py-12">
      <div className="grid w-full grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
        {/* LEFT COLUMN: Official Box-Art Tabletop Showcase */}
        <motion.section
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.35, ease: [0.23, 1, 0.32, 1] }}
          className="flex flex-col items-center text-center lg:col-span-7 lg:items-start lg:text-left"
        >
          <RankingLogo size="lg" />

          <div className="mt-3 flex flex-col items-center gap-2 lg:items-start">
            <p className="font-display text-sm font-bold tracking-wider text-[#0F3554] uppercase sm:text-base">
              Um jogador ordena 5 temas
            </p>
            <div className="callout-secret inline-block -rotate-1 rounded-2xl px-4 py-2 text-xs font-extrabold tracking-wide text-white uppercase sm:text-sm">
              Em segredo,{' '}
              <span className="text-[#C7E46C]">do que mais ama</span> ao{' '}
              <span className="text-[#FACB3D]">que mais odeia</span>
            </div>
          </div>

          {/* Visual Podium & Iridescent Theme Cards Stage (inspired by Images 1, 2 & 3) */}
          <div className="relative mt-7 w-full max-w-lg rounded-3xl border-2 border-white/90 bg-white/60 p-4 shadow-[0_14px_34px_-14px_rgba(15,53,84,0.16)] backdrop-blur-sm sm:p-5">
            {/* Floating sample theme cards */}
            <div className="mb-3 grid grid-cols-3 gap-2">
              <div className="theme-card-cool -rotate-2 rounded-xl px-2 py-2 text-center">
                <p className="font-display text-[11px] leading-tight font-bold text-[#123962] italic sm:text-xs">
                  Ver um filme no cinema
                </p>
              </div>
              <div className="theme-card-warm translate-y-1 rounded-xl px-2 py-2 text-center">
                <p className="font-display text-[11px] leading-tight font-bold text-[#8C2B4B] italic sm:text-xs">
                  Açaí na tigela
                </p>
              </div>
              <div className="theme-card-cool rotate-2 rounded-xl px-2 py-2 text-center">
                <p className="font-display text-[11px] leading-tight font-bold text-[#123962] italic sm:text-xs">
                  Praia lotada
                </p>
              </div>
            </div>

            {/* 5 Stepped Trapezoid Podium Pillars (4º, 2º, 1º, 3º, 5º like box art) */}
            <div className="flex items-end justify-center gap-1.5 pt-2 sm:gap-2.5">
              {SHOWCASE_PODIUM.map((pillar, idx) => (
                <motion.div
                  key={pillar.rank}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    delay: 0.08 + idx * 0.06,
                    type: 'spring',
                    stiffness: 380,
                    damping: 26,
                  }}
                  className="flex flex-1 flex-col items-center"
                >
                  <div
                    style={{ backgroundColor: pillar.bg, color: pillar.text }}
                    className={`podium-trapezoid flex w-full items-start justify-center pt-2.5 font-display text-lg font-bold sm:text-2xl ${pillar.height}`}
                  >
                    {pillar.rank}
                  </div>
                </motion.div>
              ))}
            </div>
            <div className="h-2 w-full rounded-full bg-[#0F3554]" />
          </div>

          {/* Info Strip + Rules Button */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 lg:justify-start">
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#0F3554] bg-white px-3.5 py-1.5 font-display text-xs font-bold text-[#0F3554] shadow-[0_2px_0_#0F3554]">
              185 cartas
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#0F3554] bg-[#DFF5FD] px-3.5 py-1.5 font-display text-xs font-bold text-[#0F3554] shadow-[0_2px_0_#0F3554]">
              <HugeiconsIcon icon={UserGroupIcon} size={14} strokeWidth={2.4} />
              2 a 10 jogadores
            </span>
            <button
              type="button"
              onClick={() => setShowRules(true)}
              className="btn-party-white inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 font-display text-xs font-bold"
            >
              <HugeiconsIcon
                icon={HelpCircleIcon}
                size={15}
                strokeWidth={2.4}
              />
              Como jogar
            </button>
          </div>
        </motion.section>

        {/* RIGHT COLUMN: Tabbed Action Deck (Distinct from Segue o Fluxo's single stacked card) */}
        <motion.section
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.35, ease: [0.23, 1, 0.32, 1] }}
          className="mx-auto w-full max-w-md space-y-3.5 lg:col-span-5 lg:max-w-none"
        >
          <div className="ranking-panel rounded-3xl p-5 sm:p-6">
            {/* Mode Tabs: Criar Sala vs Entrar */}
            <div className="mb-5 grid grid-cols-2 gap-2 rounded-2xl border-2 border-[#0F3554]/12 bg-[#FCE4EC]/55 p-1.5">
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
                <HugeiconsIcon icon={Login01Icon} size={16} strokeWidth={2.4} />
                Entrar com Código
              </button>
            </div>

            {/* Shared Nickname Field */}
            <div className="mb-4">
              <label
                htmlFor="player-name"
                className="mb-1.5 block text-xs font-extrabold tracking-wider text-[#1D4E78] uppercase"
              >
                Seu Apelido na Mesa
              </label>
              <input
                id="player-name"
                type="text"
                maxLength={18}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Alex, Mari, Dani..."
                className="w-full rounded-2xl border-2 border-[#0F3554]/20 bg-[#FFF8F9] px-4 py-3 text-sm font-bold text-[#0F3554] transition-colors placeholder:text-[#0F3554]/40 focus:border-[#F06EAA] focus:bg-white focus:outline-none sm:text-base"
              />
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
                  className="btn-party-primary flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-5 py-3.5 font-display text-base font-bold disabled:cursor-not-allowed disabled:opacity-55 sm:text-lg"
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
                    className="mb-1.5 block text-xs font-extrabold tracking-wider text-[#1D4E78] uppercase"
                  >
                    Código da Sala
                  </label>
                  <input
                    id="room-code"
                    type="text"
                    maxLength={6}
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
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
                  className="btn-party-sky flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-5 py-3.5 font-display text-base font-bold disabled:cursor-not-allowed disabled:opacity-55 sm:text-lg"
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

          {/* Separate Quick-Play Demo Strip */}
          <div className="ranking-panel flex flex-col items-center justify-between gap-3 rounded-3xl p-4 sm:flex-row sm:px-5">
            <div className="text-center sm:text-left">
              <p className="font-display text-sm font-bold text-[#0F3554]">
                Quer experimentar agora?
              </p>
              <p className="text-xs font-semibold text-[#1D4E78]/80">
                Jogue solo contra bots sem precisar de sala.
              </p>
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={() => onCreateRoom(name.trim() || 'Você', true)}
              className="btn-party-lime inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-2xl px-4 py-2.5 font-display text-sm font-bold"
            >
              <HugeiconsIcon icon={SparklesIcon} size={17} strokeWidth={2.3} />
              Modo Demo
            </button>
          </div>
        </motion.section>
      </div>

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
