import type React from 'react';
import { useEffect, useState } from 'react';

import {
  AddCircleIcon,
  Cancel01Icon,
  GlobalIcon,
  HelpCircleIcon,
  LockPasswordIcon,
  Login01Icon,
  RefreshIcon,
  SparklesIcon,
  Tv01Icon,
  UserGroupIcon,
} from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { AnimatePresence, motion } from 'motion/react';

import { ALL_THEME_CARDS, PODIUM_META } from '@/data/decks';
import { AVATAR_COLORS } from '@/lib/gameEngine';
import {
  AVATAR_EMOJIS,
  loadPlayerPrefs,
  savePlayerPrefs,
} from '@/lib/playerPrefs';
import type { PlayerProfile } from '@/types/game';

import { RankingLogo } from './RankingLogo';

interface HomeScreenProps {
  isFirebaseConfigured: boolean;
  loading: boolean;
  error: string | null;
  passwordRequired: boolean;
  onCreateRoom: (
    profile: PlayerProfile,
    forceDemo?: boolean,
    password?: string,
  ) => void;
  onCreateTvRoom: (password?: string) => void;
  onCreatePassAndPlay: (profile: PlayerProfile) => void;
  onJoinRoom: (code: string, profile: PlayerProfile, password?: string) => void;
  onOpenTvHome?: () => void;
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
  {
    deckLabel: 'Nostalgia 90/2000',
    love: 'Assistir TV Globinho cedo',
    mid: 'Alugar DVD na sexta',
    hate: 'Internet discada caindo',
  },
];

export const HomeScreen: React.FC<HomeScreenProps> = ({
  isFirebaseConfigured,
  loading,
  error,
  passwordRequired,
  onCreateRoom,
  onCreateTvRoom,
  onCreatePassAndPlay,
  onJoinRoom,
  onOpenTvHome,
}) => {
  const initialPrefs = loadPlayerPrefs();
  const [activeTab, setActiveTab] = useState<'create' | 'join'>('create');
  const [createMode, setCreateMode] = useState<'online' | 'tv'>('online');
  const [name, setName] = useState(initialPrefs.name);
  const [avatarColor, setAvatarColor] = useState(initialPrefs.avatarColor);
  const [avatarEmoji, setAvatarEmoji] = useState(initialPrefs.avatarEmoji);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [useCreatePassword, setUseCreatePassword] = useState(false);
  const [createPassword, setCreatePassword] = useState('');
  const [joinPassword, setJoinPassword] = useState('');
  const [showRules, setShowRules] = useState(false);
  const [rulesTab, setRulesTab] = useState<'online' | 'tv' | 'pass'>('online');
  const [sampleIndex, setSampleIndex] = useState(0);

  useEffect(() => {
    if (!showRules) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowRules(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showRules]);

  const currentSample = SHOWCASE_SAMPLES[sampleIndex];
  const avatarInitial = (name.trim() || 'J').slice(0, 1).toUpperCase();
  let createButtonLabel =
    createMode === 'tv' ? 'Criar Sala no Telão' : 'Criar Sala Online';
  if (loading) {
    createButtonLabel =
      createMode === 'tv' ? 'Preparando telão...' : 'Criando sala...';
  }

  const buildProfile = (fallbackName: string): PlayerProfile => {
    const cleanName = name.trim() || fallbackName;
    savePlayerPrefs({ name: name.trim(), avatarColor, avatarEmoji });
    return {
      name: cleanName,
      avatarColor,
      avatarEmoji: avatarEmoji || undefined,
    };
  };

  const handleNameChange = (value: string) => {
    setName(value);
    savePlayerPrefs({ name: value });
  };

  const handleColorPick = (color: string) => {
    setAvatarColor(color);
    savePlayerPrefs({ avatarColor: color });
  };

  const handleEmojiPick = (emoji: string) => {
    setAvatarEmoji(emoji);
    savePlayerPrefs({ avatarEmoji: emoji });
  };

  const handleCreateOnline = (e: React.FormEvent) => {
    e.preventDefault();
    if (createMode === 'tv') {
      onCreateTvRoom(useCreatePassword ? createPassword : '');
      return;
    }
    onCreateRoom(
      buildProfile('Jogador 1'),
      false,
      useCreatePassword ? createPassword : '',
    );
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    onJoinRoom(joinCode, buildProfile('Jogador'), joinPassword);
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
            {ALL_THEME_CARDS.length} cartas · 7 baralhos
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#0F3554] bg-[#DFF5FD] px-3 py-1 font-display text-xs font-bold text-[#0F3554] shadow-[0_2px_0_#0F3554]">
            <HugeiconsIcon icon={UserGroupIcon} size={13} strokeWidth={2.5} />
            2+ jogadores
          </span>
        </div>

        <div className="flex items-center gap-2">
          {onOpenTvHome && (
            <button
              type="button"
              onClick={onOpenTvHome}
              className="btn-party-sky inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 font-display text-xs font-bold"
            >
              <HugeiconsIcon icon={Tv01Icon} size={15} strokeWidth={2.4} />
              Modo TV
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowRules(true)}
            className="btn-party-white inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 font-display text-xs font-bold"
          >
            <HugeiconsIcon icon={HelpCircleIcon} size={15} strokeWidth={2.4} />
            Como jogar
          </button>
        </div>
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
              <div>
                {/* Mode Tabs: Criar Sala vs Entrar */}
                <div className="mb-4 grid grid-cols-2 gap-1.5 rounded-2xl border-2 border-[#0F3554]/12 bg-[#FCE4EC]/55 p-1">
                  <button
                    type="button"
                    onClick={() => setActiveTab('create')}
                    className={`press-tactile flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2 font-display text-sm font-bold ${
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
                    className={`press-tactile flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2 font-display text-sm font-bold ${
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

                {/* Shared Nickname Field with Clickable Avatar Color/Emoji Picker */}
                {!(activeTab === 'create' && createMode === 'tv') && (
                  <div className="mb-3.5">
                    <div className="mb-1.5 flex items-center justify-between">
                      <label
                        htmlFor="player-name"
                        className="text-[11px] font-extrabold tracking-wider text-[#1D4E78] uppercase"
                      >
                        Seu Apelido & Avatar
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowAvatarPicker((prev) => !prev)}
                        className="cursor-pointer text-[11px] font-extrabold text-[#C94483] hover:underline"
                      >
                        {showAvatarPicker ? 'Fechar cores' : 'Personalizar'}
                      </button>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setShowAvatarPicker((prev) => !prev)}
                        title="Clique para trocar cor ou emoji do avatar"
                        style={{ backgroundColor: avatarColor }}
                        className="press-tactile flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-2xl border-2 border-[#0F3554] font-display text-lg font-bold text-white shadow-[0_3px_0_#0F3554]"
                      >
                        {avatarEmoji || avatarInitial}
                      </button>
                      <input
                        id="player-name"
                        type="text"
                        maxLength={18}
                        value={name}
                        onChange={(e) => handleNameChange(e.target.value)}
                        placeholder="Ex: Alex, Mari, Dani..."
                        className="h-12 w-full rounded-2xl border-2 border-[#0F3554]/20 bg-[#FFF8F9] px-4 text-sm font-bold text-[#0F3554] transition-colors placeholder:text-[#0F3554]/40 focus:border-[#F06EAA] focus:bg-white focus:outline-none sm:text-base"
                      />
                    </div>

                    {/* Inline Avatar Color + Emoji Tray */}
                    <AnimatePresence initial={false}>
                      {showAvatarPicker && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.18 }}
                          className="overflow-hidden"
                        >
                          <div className="mt-2.5 space-y-2 rounded-2xl border-2 border-[#0F3554]/12 bg-[#FFF8EA] p-2.5">
                            <div className="flex flex-wrap gap-1.5">
                              {AVATAR_COLORS.slice(0, 8).map((color) => (
                                <button
                                  key={color}
                                  type="button"
                                  onClick={() => handleColorPick(color)}
                                  aria-label={`Cor ${color}`}
                                  style={{ backgroundColor: color }}
                                  className={`h-6 w-6 cursor-pointer rounded-full border-2 transition-transform ${
                                    avatarColor === color
                                      ? 'scale-110 border-[#0F3554] ring-2 ring-[#0F3554]/25'
                                      : 'border-white hover:scale-105'
                                  }`}
                                />
                              ))}
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {AVATAR_EMOJIS.map((emoji) => (
                                <button
                                  key={emoji || 'letter'}
                                  type="button"
                                  onClick={() => handleEmojiPick(emoji)}
                                  className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border text-xs font-bold ${
                                    avatarEmoji === emoji
                                      ? 'border-[#0F3554] bg-white shadow-[0_1px_0_#0F3554]'
                                      : 'border-transparent hover:bg-white/70'
                                  }`}
                                >
                                  {emoji || avatarInitial}
                                </button>
                              ))}
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}

                {error && (
                  <div className="mb-3.5 rounded-2xl border-2 border-[#F06EAA]/40 bg-[#FDE3F0] p-3 text-xs font-bold text-[#9E245E] sm:text-sm">
                    {error}
                  </div>
                )}

                {activeTab === 'create' ? (
                  <form onSubmit={handleCreateOnline} className="space-y-3">
                    <div>
                      <p className="mb-1.5 text-[11px] font-extrabold tracking-wider text-[#1D4E78] uppercase">
                        Como vai jogar?
                      </p>
                      <div className="grid grid-cols-2 gap-1.5 rounded-2xl border-2 border-[#0F3554]/12 bg-[#FCE4EC]/55 p-1">
                        <button
                          type="button"
                          onClick={() => setCreateMode('online')}
                          aria-pressed={createMode === 'online'}
                          className={`press-tactile flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2 font-display text-xs font-bold ${
                            createMode === 'online'
                              ? 'border-2 border-[#0F3554] bg-[#FACB3D] text-[#0F3554] shadow-[0_2px_0_#0F3554]'
                              : 'text-[#0F3554]/70 hover:text-[#0F3554]'
                          }`}
                        >
                          <HugeiconsIcon
                            icon={GlobalIcon}
                            size={15}
                            strokeWidth={2.3}
                          />
                          Jogar Online
                        </button>
                        <button
                          type="button"
                          onClick={() => setCreateMode('tv')}
                          aria-pressed={createMode === 'tv'}
                          className={`press-tactile flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2 font-display text-xs font-bold ${
                            createMode === 'tv'
                              ? 'border-2 border-[#0F3554] bg-[#5EC4E8] text-[#0F3554] shadow-[0_2px_0_#0F3554]'
                              : 'text-[#0F3554]/70 hover:text-[#0F3554]'
                          }`}
                        >
                          <HugeiconsIcon
                            icon={Tv01Icon}
                            size={15}
                            strokeWidth={2.3}
                          />
                          Modo Telão
                        </button>
                      </div>
                    </div>

                    {createMode === 'tv' && (
                      <div className="rounded-2xl border-2 border-dashed border-[#5EC4E8] bg-[#DFF5FD]/70 p-3 text-xs font-bold text-[#1D4E78]">
                        <p className="flex items-center gap-1.5 font-display text-sm text-[#0F3554]">
                          <HugeiconsIcon
                            icon={Tv01Icon}
                            size={16}
                            strokeWidth={2.4}
                          />
                          Este aparelho será só o telão
                        </p>
                        <p className="mt-1 leading-snug font-semibold">
                          Ele cria a sala e exibe código/QR, cartas, debate e
                          pódio em tela grande. Todos os jogadores entram pelo
                          próprio aparelho (celular, tablet, PC...) — inclusive
                          você, se for jogar.
                        </p>
                      </div>
                    )}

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
                      className="btn-party-primary flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-5 font-display text-base font-bold disabled:cursor-not-allowed disabled:opacity-55"
                    >
                      <HugeiconsIcon
                        icon={createMode === 'tv' ? Tv01Icon : AddCircleIcon}
                        size={20}
                        strokeWidth={2.3}
                      />
                      {createButtonLabel}
                    </button>

                    {!isFirebaseConfigured && (
                      <p className="text-center text-[11px] font-bold text-[#1D4E78]/80">
                        Configure o Firebase no <code>.env.local</code> para
                        salas online e o Modo Telão.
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
                        className="w-full rounded-2xl border-2 border-[#0F3554]/20 bg-[#FFF8F9] px-4 py-2.5 text-center font-display text-lg font-bold tracking-[0.24em] text-[#0F3554] uppercase transition-colors placeholder:tracking-normal placeholder:text-[#0F3554]/35 focus:border-[#5EC4E8] focus:bg-white focus:outline-none"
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
                      className="btn-party-sky flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-5 font-display text-base font-bold disabled:cursor-not-allowed disabled:opacity-55"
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
            </div>

            {/* Integrated Quick-Play Offline Modes Footer (Passa o Celular + Modo Demo) */}
            <div className="mt-auto border-t-2 border-dashed border-[#0F3554]/12 bg-[#FFF8EA]/80 px-5 py-3.5 sm:px-6">
              <p className="mb-2 text-center text-[11px] font-extrabold tracking-wider text-[#1D4E78] uppercase sm:text-left">
                Jogar sem sala online
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => onCreatePassAndPlay(buildProfile('Jogador 1'))}
                  className="btn-party-white inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 font-display text-xs font-bold"
                >
                  <HugeiconsIcon
                    icon={UserGroupIcon}
                    size={15}
                    strokeWidth={2.4}
                  />
                  Passa o Celular
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => onCreateRoom(buildProfile('Você'), true)}
                  className="btn-party-lime inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 font-display text-xs font-bold"
                >
                  <HugeiconsIcon
                    icon={SparklesIcon}
                    size={15}
                    strokeWidth={2.4}
                  />
                  Modo Demo
                </button>
              </div>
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
              role="dialog"
              aria-modal="true"
              aria-labelledby="rules-modal-title"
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

              <h2
                id="rules-modal-title"
                className="font-display text-2xl font-bold text-[#0F3554]"
              >
                Como Jogar
              </h2>
              <p className="mt-1 text-xs font-bold text-[#C94483] uppercase">
                Regras em 30 segundos
              </p>

              {/* Rules Mode Switcher: Online vs Telão vs Passa o Celular */}
              <div className="mt-4 grid grid-cols-3 gap-1.5 rounded-2xl border-2 border-[#0F3554]/12 bg-[#FCE4EC]/55 p-1">
                <button
                  type="button"
                  onClick={() => setRulesTab('online')}
                  className={`press-tactile cursor-pointer rounded-xl py-2 font-display text-[11px] font-bold sm:text-xs ${
                    rulesTab === 'online'
                      ? 'border-2 border-[#0F3554] bg-[#F06EAA] text-white shadow-[0_2px_0_#0F3554]'
                      : 'text-[#0F3554]/70 hover:text-[#0F3554]'
                  }`}
                >
                  Online
                </button>
                <button
                  type="button"
                  onClick={() => setRulesTab('tv')}
                  className={`press-tactile cursor-pointer rounded-xl py-2 font-display text-[11px] font-bold sm:text-xs ${
                    rulesTab === 'tv'
                      ? 'border-2 border-[#0F3554] bg-[#5EC4E8] text-[#0F3554] shadow-[0_2px_0_#0F3554]'
                      : 'text-[#0F3554]/70 hover:text-[#0F3554]'
                  }`}
                >
                  Modo Telão
                </button>
                <button
                  type="button"
                  onClick={() => setRulesTab('pass')}
                  className={`press-tactile cursor-pointer rounded-xl py-2 font-display text-[11px] font-bold sm:text-xs ${
                    rulesTab === 'pass'
                      ? 'border-2 border-[#0F3554] bg-[#FACB3D] text-[#0F3554] shadow-[0_2px_0_#0F3554]'
                      : 'text-[#0F3554]/70 hover:text-[#0F3554]'
                  }`}
                >
                  Passa o Celular
                </button>
              </div>

              {rulesTab === 'online' && (
                <ol className="mt-4 space-y-3 text-sm font-semibold text-[#0F3554]/90">
                  <li className="flex gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border-2 border-[#0F3554] bg-[#F06EAA] font-display text-xs font-bold text-white">
                      1º
                    </span>
                    <span>
                      Crie uma sala, mande o link (ou QR Code) para a galera na
                      call e escolha os baralhos e o modo de jogo.
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border-2 border-[#0F3554] bg-[#B8D959] font-display text-xs font-bold text-[#0F3554]">
                      2º
                    </span>
                    <span>
                      Em segredo, o <strong>Ranqueador</strong> da rodada ordena
                      5 temas do <strong>1º (mais ama)</strong> ao{' '}
                      <strong>5º (mais odeia)</strong>. Se estiver
                      compartilhando tela, ative o{' '}
                      <strong>Modo Streamer</strong> e digite as letras{' '}
                      <strong>A–E</strong> no teclado sem mostrar!
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border-2 border-[#0F3554] bg-[#5EC4E8] font-display text-xs font-bold text-[#0F3554]">
                      3º
                    </span>
                    <span>
                      Os outros jogadores debatem e tentam adivinhar a ordem
                      exata — <strong>juntos</strong> no Cooperativo ou{' '}
                      <strong>cada um por si</strong> no Competitivo.
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border-2 border-[#0F3554] bg-[#FACB3D] font-display text-xs font-bold text-[#0F3554]">
                      4º
                    </span>
                    <span>
                      Na revelação (5º ao 1º), cada posição certa soma pontos e
                      no final vocês podem baixar o{' '}
                      <strong>Card do Pódio</strong>.
                    </span>
                  </li>
                </ol>
              )}

              {rulesTab === 'tv' && (
                <ol className="mt-4 space-y-3 text-sm font-semibold text-[#0F3554]/90">
                  <li className="flex gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border-2 border-[#0F3554] bg-[#5EC4E8] font-display text-xs font-bold text-[#0F3554]">
                      1º
                    </span>
                    <span>
                      Abra o jogo no <strong>notebook/TV</strong> e escolha{' '}
                      <strong>Modo Telão</strong>. Esse aparelho vira apenas o
                      telão da festa — ele não entra como jogador.
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border-2 border-[#0F3554] bg-[#B8D959] font-display text-xs font-bold text-[#0F3554]">
                      2º
                    </span>
                    <span>
                      O telão mostra o <strong>QR Code</strong> e o{' '}
                      <strong>código da sala</strong> em tamanho gigante. Cada
                      pessoa entra pelo próprio aparelho (celular, tablet ou PC)
                      apontando a câmera ou digitando o código.
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border-2 border-[#0F3554] bg-[#F06EAA] font-display text-xs font-bold text-white">
                      3º
                    </span>
                    <span>
                      O primeiro jogador que entrar vira o <strong>host</strong>{' '}
                      e configura/inicia a partida pelo próprio aparelho. O
                      telão só exibe quem é o Ranqueador, os temas, o debate ao
                      vivo e a revelação — sem dar spoiler da ordem secreta.
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border-2 border-[#0F3554] bg-[#FACB3D] font-display text-xs font-bold text-[#0F3554]">
                      4º
                    </span>
                    <span>
                      Na revelação, o telão mostra cada posição e o pódio final.
                      Os botões de começar, revelar e próxima rodada ficam no
                      aparelho do host.
                    </span>
                  </li>
                </ol>
              )}

              {rulesTab === 'pass' && (
                <ol className="mt-4 space-y-3 text-sm font-semibold text-[#0F3554]/90">
                  <li className="flex gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border-2 border-[#0F3554] bg-[#F06EAA] font-display text-xs font-bold text-white">
                      1º
                    </span>
                    <span>
                      Perfeito para jogar <strong>presencialmente</strong> com{' '}
                      <strong>1 único celular</strong> passando de mão em mão —
                      sem precisar de internet nem criar sala.
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border-2 border-[#0F3554] bg-[#B8D959] font-display text-xs font-bold text-[#0F3554]">
                      2º
                    </span>
                    <span>
                      Adicione o nome de todo mundo no lobby e escolha os
                      baralhos (inclusive cartas personalizadas da galera!).
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border-2 border-[#0F3554] bg-[#5EC4E8] font-display text-xs font-bold text-[#0F3554]">
                      3º
                    </span>
                    <span>
                      A tela de privacidade avisa para entregar o aparelho ao{' '}
                      <strong>Ranqueador</strong>. Ele ordena em segredo e trava
                      o ranking.
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border-2 border-[#0F3554] bg-[#FACB3D] font-display text-xs font-bold text-[#0F3554]">
                      4º
                    </span>
                    <span>
                      Depois o celular volta para a mesa: todos debatem ao vivo,
                      montam juntos o palpite e revelam do 5º ao 1º!
                    </span>
                  </li>
                </ol>
              )}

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
