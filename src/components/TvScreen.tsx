import type React from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';

import {
  ArrowRight01Icon,
  CancelCircleIcon,
  ChampionIcon,
  CheckmarkCircle02Icon,
  Copy01Icon,
  CrownIcon,
  Delete02Icon,
  FireIcon,
  FlashIcon,
  FullScreenIcon,
  Logout01Icon,
  PlayIcon,
  RefreshIcon,
  Search01Icon,
  SparklesIcon,
  Target01Icon,
  Tick02Icon,
  Tv01Icon,
  UserGroupIcon,
  VolumeHighIcon,
  VolumeOffIcon,
} from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import confetti from 'canvas-confetti';
import { AnimatePresence, motion } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';

import { ALL_THEME_CARDS, DECK_META, PODIUM_META } from '@/data/decks';
import type { AffinityIconKey } from '@/lib/gameEngine';
import {
  computeMatchAwards,
  countExactMatches,
  getAffinityBadge,
} from '@/lib/gameEngine';
import { loadPlayerPrefs, savePlayerPrefs } from '@/lib/playerPrefs';
import { gameSounds } from '@/lib/soundEffects';
import type {
  DeckId,
  RoomConfig,
  RoomState,
  ScoringMode,
  ThemeCard,
} from '@/types/game';

import { RankingLogo } from './RankingLogo';

const CONFETTI_COLORS = ['#F06EAA', '#B8D959', '#5EC4E8', '#F48C42', '#FACB3D'];

const AFFINITY_ICON_MAP = {
  telepathy: SparklesIcon,
  gold: ChampionIcon,
  almost: Target01Icon,
  chaos: FlashIcon,
  mystery: Search01Icon,
} as const satisfies Record<AffinityIconKey, typeof SparklesIcon>;

const ROUND_PRESETS = [
  { label: 'Por jogador', value: 0 },
  { label: '4', value: 4 },
  { label: '6', value: 6 },
  { label: '8', value: 8 },
  { label: '10', value: 10 },
];

interface TvScreenProps {
  room: RoomState;
  totalRounds: number;
  onUpdateConfig: (partial: Partial<RoomConfig>) => void;
  onKickPlayer: (targetId: string) => void;
  onStartGame: () => void;
  onSkipCurrentRanker: () => void;
  onStartReveal: () => void;
  onRevealPosition: (positionIndex: number) => void;
  onRevealAllPositions: () => void;
  onNextRound: () => void;
  onRestart: () => void;
  onLeave: () => void;
}

const BigThemeCard: React.FC<{ card: ThemeCard; className?: string }> = ({
  card,
  className = '',
}) => {
  const isCool = card.tone === 'cool';
  return (
    <div
      className={`relative flex min-h-36 flex-col items-center justify-center overflow-hidden rounded-3xl px-4 py-6 text-center lg:min-h-48 lg:px-6 lg:py-8 ${
        isCool ? 'theme-card-cool' : 'theme-card-warm'
      } ${className}`}
    >
      <div
        className={`pointer-events-none absolute inset-0 ${
          isCool ? 'theme-card-inner-cool' : 'theme-card-inner-warm'
        }`}
      />
      <p
        className={`relative z-10 font-display text-base leading-snug font-bold italic sm:text-lg lg:text-2xl ${
          isCool ? 'text-[#123962]' : 'text-[#8C2B4B]'
        }`}
      >
        {card.text}
      </p>
    </div>
  );
};

const rankerAvatar = (
  ranker: RoomState['players'][number] | undefined,
  sizeClass = 'h-16 w-16 text-2xl',
  textClass = '',
) => (
  <div
    style={{ backgroundColor: ranker?.avatarColor ?? '#F06EAA' }}
    className={`flex items-center justify-center rounded-2xl border-[2.5px] border-[#0F3554] font-display font-bold text-white shadow-[0_4px_0_#0F3554] ${sizeClass} ${textClass}`}
  >
    {ranker?.avatarEmoji || ranker?.name.slice(0, 1).toUpperCase() || '?'}
  </div>
);

export const TvScreen: React.FC<TvScreenProps> = ({
  room,
  totalRounds,
  onUpdateConfig,
  onKickPlayer,
  onStartGame,
  onSkipCurrentRanker,
  onStartReveal,
  onRevealPosition,
  onRevealAllPositions,
  onNextRound,
  onRestart,
  onLeave,
}) => {
  const [muted, setMuted] = useState(() => loadPlayerPrefs().muted);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [copied, setCopied] = useState(false);

  const prevRevealedCountRef = useRef(0);
  const victoryCelebratedRef = useRef(false);

  const round = room.currentRound;
  const isCoop = room.config.scoringMode === 'coop';
  const isLobby = room.phase === 'lobby';
  const inviteUrl = `${window.location.origin}/r/${room.code}`;

  const toggleMuted = () => {
    setMuted((prev) => {
      const next = !prev;
      savePlayerPrefs({ muted: next });
      return next;
    });
  };

  const toggleFullscreen = () => {
    if (typeof document === 'undefined') return;
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    } else {
      void document.documentElement.requestFullscreen().catch(() => {});
    }
  };

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  const isTimerActive = Boolean(
    room.phase === 'guessing' &&
    round &&
    room.config.timerSeconds &&
    room.config.timerSeconds > 0,
  );

  useEffect(() => {
    if (!isTimerActive) return;
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 500);
    return () => window.clearInterval(interval);
  }, [isTimerActive]);

  const remainingSeconds = useMemo(() => {
    if (!isTimerActive || !round || !room.config.timerSeconds) return null;
    const startTs = round.guessingStartedAt ?? round.startedAt;
    const elapsed = Math.max(0, Math.floor((nowMs - startTs) / 1000));
    return Math.max(0, room.config.timerSeconds - elapsed);
  }, [isTimerActive, round, nowMs, room.config.timerSeconds]);

  const ranker = useMemo(
    () => room.players.find((p) => p.id === round?.rankerId),
    [room.players, round?.rankerId],
  );

  const cardMap = useMemo(
    () => new Map((round?.cards ?? []).map((c) => [c.id, c])),
    [round?.cards],
  );

  const guessers = useMemo(
    () => room.players.filter((p) => p.id !== round?.rankerId),
    [room.players, round?.rankerId],
  );

  const sortedPlayersByScore = useMemo(
    () => [...room.players].sort((a, b) => b.score - a.score),
    [room.players],
  );

  const matchAwards = useMemo(() => computeMatchAwards(room), [room]);

  // Efeitos sonoros e confetti durante a revelação
  useEffect(() => {
    if (!round || room.phase !== 'revealing') {
      prevRevealedCountRef.current = 0;
      return;
    }

    const revealed = round.revealedPositions;
    if (revealed.length > prevRevealedCountRef.current) {
      const latestPos = revealed[revealed.length - 1];
      if (isCoop) {
        const matched =
          round.secretOrder[latestPos] === round.groupGuess[latestPos];
        if (matched) {
          gameSounds.playRevealMatch(muted);
        } else {
          gameSounds.playRevealMiss(muted);
        }
      } else {
        gameSounds.playRevealMatch(muted);
      }

      if (revealed.length === 5) {
        const hits = isCoop
          ? countExactMatches(round.secretOrder, round.groupGuess)
          : round.roundHits;
        if (hits >= 4) {
          gameSounds.playPerfectRound(muted);
          void confetti({
            particleCount: hits === 5 ? 140 : 80,
            spread: 85,
            origin: { y: 0.6 },
            colors: CONFETTI_COLORS,
          });
        }
      }
    }
    prevRevealedCountRef.current = revealed.length;
  }, [round, room.phase, isCoop, muted]);

  // Fanfarra na tela final
  useEffect(() => {
    if (room.phase === 'finished' && !victoryCelebratedRef.current) {
      victoryCelebratedRef.current = true;
      gameSounds.playVictoryFanfare(muted);
      void confetti({
        particleCount: 160,
        spread: 105,
        origin: { y: 0.55 },
        colors: CONFETTI_COLORS,
      });
    } else if (room.phase !== 'finished') {
      victoryCelebratedRef.current = false;
    }
  }, [room.phase, muted]);

  const formatTimer = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const deckCounts = useMemo(() => {
    const map = new Map<DeckId, number>();
    for (const deck of DECK_META) {
      map.set(
        deck.id,
        ALL_THEME_CARDS.filter((card) => card.deck === deck.id).length,
      );
    }
    return map;
  }, []);

  const toggleDeck = (deckId: DeckId) => {
    const exists = room.config.decks.includes(deckId);
    const customCount = room.config.customCards?.length ?? 0;
    if (exists && room.config.decks.length === 1 && customCount < 5) return;
    const nextDecks = exists
      ? room.config.decks.filter((d) => d !== deckId)
      : [...room.config.decks, deckId];
    onUpdateConfig({ decks: nextDecks });
  };

  const setScoringMode = (scoringMode: ScoringMode) => {
    onUpdateConfig({ scoringMode });
  };

  const nextRevealPosition = useMemo(() => {
    if (!round) return null;
    const order = [4, 3, 2, 1, 0];
    return order.find((pos) => !round.revealedPositions.includes(pos)) ?? null;
  }, [round]);

  const canStart = room.players.length >= 2;

  // ==================== LOBBY ====================
  if (isLobby) {
    return (
      <div className="safe-screen mx-auto flex min-h-dvh w-full max-w-7xl flex-col px-4 pt-4 pb-6 sm:px-8 sm:pt-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <RankingLogo size="sm" />
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#0F3554] bg-[#5EC4E8] px-3 py-1 font-display text-xs font-bold text-[#0F3554] shadow-[0_2px_0_#0F3554]">
              <HugeiconsIcon icon={Tv01Icon} size={14} strokeWidth={2.5} />
              MODO TELÃO
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleMuted}
              aria-label={muted ? 'Ativar sons' : 'Silenciar sons'}
              className="press-tactile flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border-2 border-[#0F3554]/20 bg-white text-[#0F3554] hover:border-[#0F3554]"
            >
              <HugeiconsIcon
                icon={muted ? VolumeOffIcon : VolumeHighIcon}
                size={18}
                strokeWidth={2.3}
              />
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              className="btn-party-white inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl px-3 font-display text-xs font-bold"
            >
              <HugeiconsIcon
                icon={FullScreenIcon}
                size={16}
                strokeWidth={2.4}
              />
              Tela Cheia
            </button>
            <button
              type="button"
              onClick={onLeave}
              className="press-tactile inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border-2 border-[#F06EAA]/40 bg-[#FDE3F0] px-3 text-xs font-extrabold text-[#9E245E] hover:bg-[#F06EAA] hover:text-white"
            >
              <HugeiconsIcon icon={Logout01Icon} size={15} strokeWidth={2.3} />
              Fechar Telão
            </button>
          </div>
        </header>

        <main className="my-auto grid w-full grid-cols-1 items-start gap-5 py-5 lg:grid-cols-12 lg:gap-6">
          {/* QR Code + Room Code Hero */}
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
            className="ranking-panel overflow-hidden rounded-[2rem] lg:col-span-7"
          >
            <div className="flex h-2 w-full">
              {PODIUM_META.map((slot) => (
                <span
                  key={slot.rank}
                  style={{ backgroundColor: slot.bg }}
                  className="flex-1"
                />
              ))}
            </div>
            <div className="grid items-center gap-6 p-6 sm:p-8 md:grid-cols-[auto_1fr] lg:gap-10">
              <div className="mx-auto flex flex-col items-center rounded-3xl border-4 border-[#5EC4E8] bg-white p-4 shadow-[0_6px_0_#0F3554] sm:p-5">
                <QRCodeSVG
                  value={inviteUrl}
                  size={232}
                  fgColor="#0F3554"
                  bgColor="#FFFFFF"
                  level="M"
                />
                <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#DFF5FD] px-3 py-1 font-display text-[11px] font-bold text-[#0F3554] uppercase">
                  <HugeiconsIcon
                    icon={UserGroupIcon}
                    size={13}
                    strokeWidth={2.5}
                  />
                  Aponte a câmera ou digite o código
                </span>
              </div>

              <div className="text-center md:text-left">
                <p className="font-display text-sm font-bold tracking-wider text-[#C94483] uppercase">
                  Código da sala
                </p>
                <p className="mt-1 font-display text-6xl leading-none font-bold tracking-[0.16em] text-[#0F3554] tabular-nums sm:text-7xl xl:text-8xl">
                  {room.code}
                </p>
                <p className="mt-4 text-sm font-semibold text-[#1D4E78]/85 sm:text-base">
                  Acesse em qualquer aparelho (celular, tablet ou PC){' '}
                  <span className="font-extrabold text-[#0F3554]">
                    {window.location.host}/r/{room.code}
                  </span>{' '}
                  ou digite o código no app.
                </p>
                <button
                  type="button"
                  onClick={() => void handleCopyInvite()}
                  className="btn-party-sky mt-4 inline-flex cursor-pointer items-center gap-2 rounded-2xl px-5 py-3 font-display text-sm font-bold"
                >
                  <HugeiconsIcon
                    icon={copied ? CheckmarkCircle02Icon : Copy01Icon}
                    size={17}
                    strokeWidth={2.4}
                  />
                  {copied ? 'Link copiado!' : 'Copiar link da sala'}
                </button>
              </div>
            </div>
          </motion.section>

          {/* Players + Settings */}
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.3,
              delay: 0.05,
              ease: [0.23, 1, 0.32, 1],
            }}
            className="ranking-panel flex flex-col overflow-hidden rounded-[2rem] lg:col-span-5"
          >
            <div className="flex items-center justify-between gap-2 border-b-2 border-[#0F3554]/8 bg-[#FFF8EA]/80 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    canStart ? 'bg-[#7A9B1E]' : 'animate-pulse bg-[#F48C42]'
                  }`}
                />
                <h2 className="font-display text-base font-bold text-[#0F3554]">
                  {canStart
                    ? 'Mesa pronta para começar'
                    : 'Aguardando jogadores'}
                </h2>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border-2 border-[#0F3554] bg-[#DFF5FD] px-2.5 py-0.5 font-display text-xs font-bold text-[#0F3554] tabular-nums">
                <HugeiconsIcon
                  icon={UserGroupIcon}
                  size={13}
                  strokeWidth={2.5}
                />
                {room.players.length}
              </span>
            </div>

            <div className="p-5 sm:p-6">
              {room.players.length === 0 ? (
                <div className="rounded-2xl border-2 border-dashed border-[#0F3554]/20 bg-[#FFF8F9] p-6 text-center">
                  <p className="font-display text-lg font-bold text-[#0F3554]">
                    Ninguém entrou ainda
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#1D4E78]/80">
                    Peça para a galera escanear o QR Code ao lado. Cada jogador
                    entra pelo próprio aparelho (celular, tablet, PC...) — o
                    telão não joga.
                  </p>
                </div>
              ) : (
                <div className="flex flex-wrap gap-3">
                  {room.players.map((player, idx) => {
                    const slot = PODIUM_META[idx % PODIUM_META.length];
                    return (
                      <div
                        key={player.id}
                        className="relative flex w-20 flex-col items-center"
                      >
                        <div
                          style={{ backgroundColor: player.avatarColor }}
                          className="flex h-14 w-14 items-center justify-center rounded-2xl border-[2.5px] border-[#0F3554] font-display text-xl font-bold text-white shadow-[0_4px_0_#0F3554]"
                        >
                          {player.avatarEmoji ||
                            player.name.slice(0, 1).toUpperCase()}
                        </div>
                        <span
                          style={{
                            backgroundColor: slot.bg,
                            color: slot.textOnBg,
                          }}
                          className="absolute -bottom-1.5 -left-1.5 flex h-6 min-w-6 items-center justify-center rounded-lg border-2 border-[#0F3554] px-1 font-display text-[10px] font-bold shadow-[0_2px_0_#0F3554]"
                        >
                          {idx + 1}º
                        </span>
                        <button
                          type="button"
                          onClick={() => onKickPlayer(player.id)}
                          aria-label={`Remover ${player.name}`}
                          title={`Remover ${player.name} da sala`}
                          className="press-tactile absolute -top-2 -right-1 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border-2 border-[#0F3554] bg-white text-[#0F3554] shadow-[0_2px_0_#0F3554] hover:bg-[#F06EAA] hover:text-white"
                        >
                          <HugeiconsIcon
                            icon={Delete02Icon}
                            size={12}
                            strokeWidth={2.5}
                          />
                        </button>
                        <span className="mt-2.5 max-w-full truncate text-center text-xs font-extrabold text-[#0F3554]">
                          {player.name}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Compact TV Settings */}
              <div className="mt-6 space-y-4 border-t-2 border-dashed border-[#0F3554]/12 pt-4">
                <div>
                  <p className="mb-1.5 font-display text-xs font-bold tracking-wide text-[#0F3554] uppercase">
                    Modo de pontuação
                  </p>
                  <div className="grid grid-cols-2 gap-1.5 rounded-2xl border-2 border-[#0F3554]/12 bg-[#FCE4EC]/50 p-1">
                    <button
                      type="button"
                      onClick={() => setScoringMode('coop')}
                      className={`press-tactile cursor-pointer rounded-xl py-2 font-display text-xs font-bold ${
                        isCoop
                          ? 'border-2 border-[#0F3554] bg-[#B8D959] text-[#0F3554] shadow-[0_2px_0_#0F3554]'
                          : 'text-[#0F3554]/70 hover:text-[#0F3554]'
                      }`}
                    >
                      Cooperativo
                    </button>
                    <button
                      type="button"
                      onClick={() => setScoringMode('competitive')}
                      className={`press-tactile cursor-pointer rounded-xl py-2 font-display text-xs font-bold ${
                        !isCoop
                          ? 'border-2 border-[#0F3554] bg-[#F06EAA] text-white shadow-[0_2px_0_#0F3554]'
                          : 'text-[#0F3554]/70 hover:text-[#0F3554]'
                      }`}
                    >
                      Competitivo
                    </button>
                  </div>
                </div>

                <div>
                  <p className="mb-1.5 font-display text-xs font-bold tracking-wide text-[#0F3554] uppercase">
                    Baralhos
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {DECK_META.map((deck) => {
                      const selected = room.config.decks.includes(deck.id);
                      return (
                        <button
                          key={deck.id}
                          type="button"
                          onClick={() => toggleDeck(deck.id)}
                          aria-pressed={selected}
                          className={`press-tactile inline-flex cursor-pointer items-center gap-1.5 rounded-full border-2 px-3 py-1.5 font-display text-[11px] font-bold ${
                            selected
                              ? 'border-[#0F3554] text-[#0F3554] shadow-[0_2px_0_#0F3554]'
                              : 'border-[#0F3554]/15 bg-white text-[#0F3554]/55 hover:border-[#0F3554]/50'
                          }`}
                          style={
                            selected
                              ? { backgroundColor: deck.badgeBg }
                              : undefined
                          }
                        >
                          {deck.name}
                          <span className="tabular-nums opacity-65">
                            {deckCounts.get(deck.id) ?? 0}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <p className="mb-1.5 font-display text-xs font-bold tracking-wide text-[#0F3554] uppercase">
                      Rodadas
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {ROUND_PRESETS.map((preset) => {
                        const active = room.config.maxRounds === preset.value;
                        return (
                          <button
                            key={preset.value}
                            type="button"
                            onClick={() =>
                              onUpdateConfig({ maxRounds: preset.value })
                            }
                            className={`press-tactile cursor-pointer rounded-xl border-2 px-2.5 py-1.5 font-display text-[11px] font-bold ${
                              active
                                ? 'border-[#0F3554] bg-[#FACB3D] text-[#0F3554] shadow-[0_2px_0_#0F3554]'
                                : 'border-[#0F3554]/15 bg-white text-[#0F3554]/65 hover:border-[#0F3554]/50'
                            }`}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <p className="mb-1.5 font-display text-xs font-bold tracking-wide text-[#0F3554] uppercase">
                      Sorteio das cartas
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => onUpdateConfig({ drawMode: 'deck' })}
                        className={`press-tactile cursor-pointer rounded-xl border-2 px-2.5 py-1.5 font-display text-[11px] font-bold ${
                          room.config.drawMode === 'deck'
                            ? 'border-[#0F3554] bg-[#B8D959] text-[#0F3554] shadow-[0_2px_0_#0F3554]'
                            : 'border-[#0F3554]/15 bg-white text-[#0F3554]/65 hover:border-[#0F3554]/50'
                        }`}
                      >
                        Puxar do Baralho
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateConfig({ drawMode: 'auto' })}
                        className={`press-tactile cursor-pointer rounded-xl border-2 px-2.5 py-1.5 font-display text-[11px] font-bold ${
                          room.config.drawMode === 'auto'
                            ? 'border-[#0F3554] bg-white text-[#0F3554] shadow-[0_2px_0_#0F3554]'
                            : 'border-[#0F3554]/15 bg-white text-[#0F3554]/65 hover:border-[#0F3554]/50'
                        }`}
                      >
                        Automático
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.section>
        </main>

        <footer className="sticky bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 mt-auto w-full pt-2">
          <div className="flex flex-col items-center gap-2 rounded-[1.75rem] border-[2.5px] border-[#0F3554] bg-white/95 px-4 py-3 shadow-[0_16px_36px_-10px_rgba(15,53,84,0.28),0_4px_0_#0F3554] backdrop-blur-md sm:flex-row sm:gap-3">
            <div className="hidden flex-1 text-xs font-extrabold text-[#1D4E78]/80 sm:block">
              {room.config.drawMode === 'deck'
                ? 'O Ranqueador puxa as 5 cartas no aparelho dele — só depois elas aparecem no telão.'
                : 'As 5 cartas da rodada aparecem direto no aparelho do Ranqueador e no telão.'}
            </div>
            <button
              type="button"
              disabled={!canStart}
              onClick={onStartGame}
              className="btn-party-primary flex h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-8 font-display text-base font-bold disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:min-w-64 sm:text-lg"
            >
              <HugeiconsIcon icon={PlayIcon} size={22} strokeWidth={2.4} />
              {canStart
                ? 'Começar Partida!'
                : `Aguardando jogadores (${room.players.length}/2)`}
            </button>
          </div>
        </footer>
      </div>
    );
  }

  // ==================== GAME PHASES ====================
  let phaseLabel = 'Pódio final';
  if (room.phase === 'ranking') {
    phaseLabel = 'Ranqueador em ação';
  } else if (room.phase === 'guessing') {
    phaseLabel = isCoop ? 'Debate em grupo' : 'Palpites secretos';
  } else if (room.phase === 'revealing') {
    phaseLabel = 'Revelação do ranking';
  }

  return (
    <div className="safe-screen mx-auto flex min-h-dvh w-full max-w-7xl flex-col px-4 pt-4 pb-6 sm:px-8 sm:pt-6">
      <header className="ranking-panel mb-5 flex flex-wrap items-center justify-between gap-3 rounded-3xl px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-2.5">
          <RankingLogo size="sm" />
          <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#0F3554] bg-[#5EC4E8] px-3 py-1 font-display text-xs font-bold text-[#0F3554] shadow-[0_2px_0_#0F3554]">
            <HugeiconsIcon icon={Tv01Icon} size={14} strokeWidth={2.5} />
            TELÃO
          </span>
          {round && room.phase !== 'finished' && (
            <span className="rounded-full border-2 border-[#0F3554] bg-[#FFF8EA] px-3 py-1 font-display text-xs font-bold text-[#0F3554] tabular-nums shadow-[0_2px_0_#0F3554]">
              Rodada {round.number}/{totalRounds}
            </span>
          )}
          <span className="rounded-full border-2 border-[#0F3554]/15 bg-white px-3 py-1 font-display text-xs font-bold text-[#1D4E78]">
            {phaseLabel}
          </span>
          {isCoop && room.teamMaxScore > 0 && room.phase !== 'finished' && (
            <span className="rounded-full border-2 border-[#0F3554] bg-[#B8D959] px-3 py-1 font-display text-xs font-bold text-[#0F3554] tabular-nums shadow-[0_2px_0_#0F3554]">
              Sintonia: {room.teamScore}/{room.teamMaxScore}
            </span>
          )}
          {remainingSeconds !== null && room.phase === 'guessing' && (
            <span
              className={`rounded-full border-2 border-[#0F3554] px-3 py-1 font-display text-xs font-bold tabular-nums shadow-[0_2px_0_#0F3554] ${
                remainingSeconds <= 10
                  ? 'animate-pulse bg-[#F06EAA] text-white'
                  : 'bg-[#DFF5FD] text-[#0F3554]'
              }`}
            >
              {remainingSeconds === 0
                ? 'Tempo esgotado!'
                : `⏱ ${formatTimer(remainingSeconds)}`}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleMuted}
            aria-label={muted ? 'Ativar sons' : 'Silenciar sons'}
            className="press-tactile flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border-2 border-[#0F3554]/20 bg-white text-[#0F3554] hover:border-[#0F3554]"
          >
            <HugeiconsIcon
              icon={muted ? VolumeOffIcon : VolumeHighIcon}
              size={17}
              strokeWidth={2.3}
            />
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label="Alternar tela cheia"
            className="press-tactile flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border-2 border-[#0F3554]/20 bg-white text-[#0F3554] hover:border-[#0F3554]"
          >
            <HugeiconsIcon icon={FullScreenIcon} size={17} strokeWidth={2.3} />
          </button>
          <button
            type="button"
            onClick={onLeave}
            className="press-tactile inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border-2 border-[#F06EAA]/40 bg-[#FDE3F0] px-3 text-xs font-extrabold text-[#9E245E] hover:bg-[#F06EAA] hover:text-white"
          >
            <HugeiconsIcon icon={Logout01Icon} size={15} strokeWidth={2.3} />
            Fechar
          </button>
        </div>
      </header>

      {/* ==================== PHASE: RANKING ==================== */}
      {room.phase === 'ranking' && round && (
        <motion.main
          key={`ranking-${round.number}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
          className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center"
        >
          {round.cardsPicked === false ? (
            <section className="ranking-panel rounded-[2rem] p-6 text-center sm:p-10">
              <span className="inline-block rounded-full border-2 border-[#0F3554] bg-[#FACB3D] px-4 py-1.5 font-display text-xs font-bold text-[#0F3554] sm:text-sm">
                BARALHO DA RODADA {round.number}
              </span>
              <div className="mt-5 flex flex-col items-center gap-3">
                {rankerAvatar(ranker, 'h-18 w-18 text-3xl', '')}
                <h2 className="font-display text-2xl font-bold text-[#0F3554] sm:text-4xl">
                  {ranker?.name} está puxando as cartas do baralho...
                </h2>
                <p className="max-w-2xl text-sm font-semibold text-[#1D4E78]/85 sm:text-base">
                  Os 5 temas desta rodada aparecem no telão assim que{' '}
                  <strong className="text-[#C94483]">{ranker?.name}</strong>{' '}
                  terminar de puxar. Ninguém espiando antes!
                </p>
              </div>

              <div className="mx-auto mt-8 grid max-w-4xl grid-cols-3 gap-3 sm:grid-cols-5 sm:gap-4">
                {PODIUM_META.map((slot, idx) => (
                  <motion.div
                    key={slot.rank}
                    animate={{ y: [0, -6, 0] }}
                    transition={{
                      duration: 1.4,
                      repeat: Infinity,
                      delay: idx * 0.09,
                      ease: 'easeInOut',
                    }}
                    className="ranking-card-back flex h-32 flex-col items-center justify-center gap-2 rounded-2xl px-2 sm:h-44 lg:h-52"
                  >
                    <RankingLogo size="sm" />
                    <span className="rounded-full bg-white/85 px-2.5 py-0.5 font-display text-xs font-bold text-[#0F3554]">
                      {slot.rank}
                    </span>
                  </motion.div>
                ))}
              </div>

              <button
                type="button"
                onClick={onSkipCurrentRanker}
                className="mt-8 cursor-pointer text-xs font-extrabold text-[#1D4E78]/80 underline-offset-2 hover:text-[#0F3554] hover:underline sm:text-sm"
              >
                {ranker?.name} caiu da call? Pular vez do Ranqueador
              </button>
            </section>
          ) : (
            <section className="ranking-panel rounded-[2rem] p-5 sm:p-8">
              <div className="mb-6 flex flex-col items-center gap-3 text-center">
                <div className="flex items-center gap-3">
                  {rankerAvatar(ranker, 'h-14 w-14 text-2xl')}
                  <div className="text-left">
                    <span className="inline-block rounded-full border-2 border-[#0F3554] bg-[#FACB3D] px-3 py-0.5 font-display text-[11px] font-bold text-[#0F3554] uppercase">
                      Vez do Ranqueador
                    </span>
                    <h2 className="font-display text-xl leading-tight font-bold text-[#0F3554] sm:text-3xl">
                      {ranker?.name} está montando o ranking secreto...
                    </h2>
                  </div>
                </div>
                <p className="max-w-2xl text-sm font-semibold text-[#1D4E78]/85 sm:text-base">
                  Estes são os 5 temas da rodada. A ordem é segredo: só{' '}
                  {ranker?.name} sabe quem fica em{' '}
                  <strong className="text-[#C94483]">1º</strong> e em{' '}
                  <strong className="text-[#B88700]">5º</strong>.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-6 lg:gap-4">
                {round.cards.map((card, idx) => {
                  const colClassByIndex = [
                    'sm:col-span-2',
                    'sm:col-span-2',
                    'sm:col-span-2',
                    'sm:col-span-2 sm:col-start-2',
                    'sm:col-span-2 sm:col-start-4',
                  ];
                  return (
                    <motion.div
                      key={card.id}
                      initial={{ opacity: 0, scale: 0.95, y: 8 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      transition={{
                        delay: idx * 0.05,
                        duration: 0.25,
                        ease: [0.23, 1, 0.32, 1],
                      }}
                      className={colClassByIndex[idx] ?? 'sm:col-span-2'}
                    >
                      <BigThemeCard card={card} />
                    </motion.div>
                  );
                })}
              </div>

              <div className="mt-7 flex flex-col items-center gap-3">
                <div className="inline-flex items-center gap-2 rounded-full bg-[#FDE3F0] px-4 py-2 text-xs font-extrabold text-[#9E245E] sm:text-sm">
                  <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#F06EAA]" />
                  Aguardando {ranker?.name} confirmar a ordem secreta...
                </div>
                <button
                  type="button"
                  onClick={onSkipCurrentRanker}
                  className="cursor-pointer text-xs font-extrabold text-[#1D4E78]/80 underline-offset-2 hover:text-[#0F3554] hover:underline"
                >
                  {ranker?.name} caiu da call? Pular vez do Ranqueador
                </button>
              </div>
            </section>
          )}
        </motion.main>
      )}

      {/* ==================== PHASE: GUESSING ==================== */}
      {room.phase === 'guessing' && round && (
        <motion.main
          key={`guessing-${round.number}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
          className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center gap-5"
        >
          <section className="ranking-panel rounded-[2rem] p-5 sm:p-7">
            <div className="mb-5 text-center">
              <span className="inline-block rounded-full border-2 border-[#0F3554] bg-[#5EC4E8] px-4 py-1 font-display text-xs font-bold text-[#0F3554] sm:text-sm">
                {isCoop
                  ? 'PALPITE EM GRUPO (AO VIVO)'
                  : 'AGORA A GALERA ADIVINHA'}
              </span>
              <h2 className="mt-2 font-display text-2xl font-bold text-[#0F3554] sm:text-4xl">
                Como <span className="text-[#C94483]">{ranker?.name}</span>{' '}
                ordenou os temas?
              </h2>
              <p className="mt-1 text-sm font-semibold text-[#1D4E78]/85 sm:text-base">
                {isCoop
                  ? 'A mesa debate no aparelho e monta o palpite junto — o telão acompanha ao vivo.'
                  : 'Cada jogador envia o próprio palpite secreto pelo aparelho.'}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-5 lg:gap-4">
              {round.cards.map((card) => (
                <BigThemeCard key={card.id} card={card} />
              ))}
            </div>
          </section>

          <section className="ranking-panel rounded-[2rem] p-5 sm:p-7">
            {isCoop ? (
              <>
                <p className="mb-3 text-center font-display text-xs font-bold tracking-wider text-[#C94483] uppercase sm:text-sm">
                  Palpite atual da mesa (ao vivo)
                </p>
                <div className="mx-auto grid max-w-4xl grid-cols-1 gap-2 sm:grid-cols-5">
                  {PODIUM_META.map((slot, idx) => {
                    const card = cardMap.get(round.groupGuess[idx]);
                    return (
                      <motion.div
                        key={slot.rank}
                        layout="position"
                        transition={{
                          type: 'spring',
                          stiffness: 480,
                          damping: 36,
                        }}
                        className="flex items-center gap-2.5 rounded-2xl border-2 border-[#0F3554]/12 bg-white px-3 py-2.5"
                      >
                        <span
                          style={{
                            backgroundColor: slot.bg,
                            color: slot.textOnBg,
                          }}
                          className="flex h-8 w-10 shrink-0 items-center justify-center rounded-lg border-2 border-[#0F3554] font-display text-xs font-bold tabular-nums sm:h-9 sm:w-11 sm:text-sm"
                        >
                          {slot.rank}
                        </span>
                        <span className="font-display text-sm leading-snug font-bold text-[#0F3554] sm:text-base">
                          {card?.text ?? '—'}
                        </span>
                      </motion.div>
                    );
                  })}
                </div>
              </>
            ) : (
              <>
                <p className="mb-3 text-center font-display text-xs font-bold tracking-wider text-[#C94483] uppercase sm:text-sm">
                  Palpites enviados ({Object.keys(round.guesses).length}/
                  {guessers.length})
                </p>
                <div className="flex flex-wrap justify-center gap-2.5">
                  {guessers.map((player) => {
                    const done = Boolean(round.guesses[player.id]);
                    return (
                      <div
                        key={player.id}
                        className={`inline-flex items-center gap-2 rounded-full border-2 px-4 py-2 text-sm font-extrabold ${
                          done
                            ? 'border-[#0F3554] bg-[#F0F9D4] text-[#0F3554]'
                            : 'border-[#0F3554]/15 bg-white text-[#0F3554]/60'
                        }`}
                      >
                        <span
                          style={{ backgroundColor: player.avatarColor }}
                          className="flex h-6 w-6 items-center justify-center rounded-full border border-[#0F3554] text-[11px] font-bold text-white"
                        >
                          {player.avatarEmoji ||
                            player.name.slice(0, 1).toUpperCase()}
                        </span>
                        <span>{player.name}</span>
                        {done ? (
                          <HugeiconsIcon
                            icon={Tick02Icon}
                            size={16}
                            strokeWidth={2.8}
                          />
                        ) : (
                          <span className="text-xs opacity-60">...</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            <div className="mt-6 flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={onStartReveal}
                className="btn-party-primary inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl px-7 py-3.5 font-display text-base font-bold sm:text-lg"
              >
                <HugeiconsIcon
                  icon={SparklesIcon}
                  size={21}
                  strokeWidth={2.3}
                />
                {isCoop ? 'Fechar Consenso e Revelar!' : 'Hora da Revelação!'}
              </button>
              <p className="text-center text-xs font-semibold text-[#1D4E78]/70">
                A ordem secreta de {ranker?.name} só aparece na revelação.
              </p>
            </div>
          </section>
        </motion.main>
      )}

      {/* ==================== PHASE: REVEALING ==================== */}
      {room.phase === 'revealing' && round && (
        <motion.main
          key={`revealing-${round.number}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
          className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center"
        >
          <section className="ranking-panel rounded-[2rem] p-5 sm:p-7">
            <div className="mb-5 flex flex-col items-center justify-between gap-3 sm:flex-row">
              <div className="flex items-center gap-3 text-center sm:text-left">
                {rankerAvatar(ranker, 'h-12 w-12 text-xl')}
                <div>
                  <span className="inline-block rounded-full border-2 border-[#0F3554] bg-[#F06EAA] px-3 py-0.5 font-display text-xs font-bold text-white">
                    REVELAÇÃO DO RANKING
                  </span>
                  <h2 className="mt-1 font-display text-xl leading-tight font-bold text-[#0F3554] sm:text-3xl">
                    O Ranking oficial de{' '}
                    <span className="text-[#C94483]">{ranker?.name}</span>
                  </h2>
                </div>
              </div>

              {round.revealedPositions.length < 5 && (
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {nextRevealPosition !== null && (
                    <button
                      type="button"
                      onClick={() => onRevealPosition(nextRevealPosition)}
                      className="btn-party-primary inline-flex cursor-pointer items-center gap-2 rounded-2xl px-4 py-2.5 font-display text-sm font-bold"
                    >
                      <HugeiconsIcon
                        icon={SparklesIcon}
                        size={18}
                        strokeWidth={2.3}
                      />
                      Revelar {PODIUM_META[nextRevealPosition].rank} Lugar
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onRevealAllPositions}
                    className="btn-party-sky inline-flex cursor-pointer items-center gap-1.5 rounded-2xl px-4 py-2.5 font-display text-sm font-bold"
                  >
                    Revelar Tudo
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {PODIUM_META.map((slot, posIdx) => {
                const isRevealed = round.revealedPositions.includes(posIdx);
                const secretCardId = round.secretOrder[posIdx];
                const secretCard = cardMap.get(secretCardId);
                const coopMatched =
                  isCoop && secretCardId === round.groupGuess[posIdx];
                const groupPlacedSecretAt = isCoop
                  ? round.groupGuess.indexOf(secretCardId)
                  : -1;
                const competitiveWinners = !isCoop
                  ? guessers.filter(
                      (g) =>
                        round.guesses[g.id]?.order[posIdx] === secretCardId,
                    )
                  : [];

                return (
                  <motion.div
                    key={slot.rank}
                    layout="position"
                    onClick={() => {
                      if (!isRevealed) onRevealPosition(posIdx);
                    }}
                    style={{ borderColor: slot.bg }}
                    className={`podium-card-sunburst flex flex-col justify-between overflow-hidden rounded-3xl border-[3px] bg-white shadow-[0_8px_20px_-8px_rgba(15,53,84,0.18)] transition-transform duration-150 ${
                      !isRevealed ? 'cursor-pointer hover:-translate-y-1' : ''
                    }`}
                  >
                    <div className="px-3 pt-4 text-center">
                      <p
                        style={{ color: slot.deep }}
                        className="font-display text-lg font-bold italic sm:text-xl"
                      >
                        {slot.label}
                      </p>
                      <div className="mx-auto mt-1.5 w-28">
                        <div
                          style={{
                            backgroundColor: slot.bg,
                            color: slot.textOnBg,
                          }}
                          className="podium-trapezoid flex h-12 items-center justify-center font-display text-2xl font-bold tabular-nums sm:text-3xl"
                        >
                          {slot.rank}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-4">
                      {isRevealed && secretCard ? (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.94, y: 6 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          transition={{
                            type: 'spring',
                            stiffness: 400,
                            damping: 28,
                          }}
                          className="flex flex-1 flex-col justify-between gap-3"
                        >
                          <BigThemeCard card={secretCard} />

                          {isCoop ? (
                            <div
                              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2.5 text-center text-xs font-extrabold sm:text-sm ${
                                coopMatched
                                  ? 'bg-[#F0F9D4] text-[#4C6B0F]'
                                  : 'bg-[#FEE9D9] text-[#A2490F]'
                              }`}
                            >
                              <HugeiconsIcon
                                icon={
                                  coopMatched
                                    ? CheckmarkCircle02Icon
                                    : CancelCircleIcon
                                }
                                size={16}
                                strokeWidth={2.4}
                                className="shrink-0"
                              />
                              <span>
                                {coopMatched
                                  ? 'Acertaram!'
                                  : `Grupo pôs em ${groupPlacedSecretAt + 1}º`}
                              </span>
                            </div>
                          ) : (
                            <div className="rounded-xl bg-[#FFF8F9] p-2.5 text-center">
                              <p className="text-[10px] font-extrabold tracking-wider text-[#1D4E78]/70 uppercase">
                                Acertaram (+1 pt)
                              </p>
                              {competitiveWinners.length > 0 ? (
                                <div className="mt-1.5 flex flex-wrap justify-center gap-1">
                                  {competitiveWinners.map((winner) => (
                                    <span
                                      key={winner.id}
                                      style={{
                                        backgroundColor: winner.avatarColor,
                                      }}
                                      className="rounded-full px-2 py-0.5 text-[11px] font-extrabold text-white"
                                    >
                                      {winner.name}
                                    </span>
                                  ))}
                                </div>
                              ) : (
                                <p className="mt-1 text-xs font-bold text-[#0F3554]/50">
                                  Ninguém acertou
                                </p>
                              )}
                            </div>
                          )}
                        </motion.div>
                      ) : (
                        <div className="ranking-card-back flex min-h-44 flex-col items-center justify-center rounded-2xl p-4 text-center">
                          <RankingLogo size="sm" />
                          <p className="mt-2 text-xs font-extrabold text-[#1D4E78]/75 sm:text-sm">
                            Clique para revelar
                          </p>
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {round.revealedPositions.length === 5 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
                className="mt-6 rounded-3xl border-2 border-[#0F3554] bg-[#FFF8EA] p-5 text-center sm:p-6"
              >
                {isCoop ? (
                  <>
                    <p className="inline-flex items-center justify-center gap-2 font-display text-2xl font-bold text-[#0F3554] sm:text-3xl">
                      {round.roundHits === 5 && (
                        <HugeiconsIcon
                          icon={FireIcon}
                          size={28}
                          strokeWidth={2.4}
                          className="text-[#F06EAA]"
                        />
                      )}
                      {round.roundHits === 5
                        ? 'SINTONIA PERFEITA! 5/5 ACERTOS!'
                        : `Vocês acertaram ${round.roundHits} de 5 posições!`}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-[#1D4E78] sm:text-base">
                      Placar acumulado do grupo: {room.teamScore} de{' '}
                      {room.teamMaxScore} pontos possíveis.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="font-display text-2xl font-bold text-[#0F3554]">
                      Placar Atualizado
                    </p>
                    <div className="mt-3 flex flex-wrap justify-center gap-2">
                      {sortedPlayersByScore.map((player, idx) => (
                        <div
                          key={player.id}
                          className="flex items-center gap-2 rounded-2xl border-2 border-[#0F3554] bg-white px-4 py-2 shadow-[0_2px_0_#0F3554]"
                        >
                          <span className="font-display text-sm font-bold text-[#C94483] tabular-nums">
                            #{idx + 1}
                          </span>
                          <span className="text-base font-extrabold text-[#0F3554]">
                            {player.name}
                          </span>
                          <span className="rounded-full bg-[#FACB3D] px-2 py-0.5 font-display text-sm font-bold text-[#0F3554] tabular-nums">
                            {player.score} pts
                          </span>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                <button
                  type="button"
                  onClick={onNextRound}
                  className="btn-party-primary mt-5 inline-flex cursor-pointer items-center gap-2 rounded-2xl px-8 py-4 font-display text-base font-bold sm:text-lg"
                >
                  {round.number >= totalRounds
                    ? 'Ver Resultado Final'
                    : 'Próxima Rodada'}
                  <HugeiconsIcon
                    icon={ArrowRight01Icon}
                    size={21}
                    strokeWidth={2.4}
                  />
                </button>
              </motion.div>
            )}
          </section>
        </motion.main>
      )}

      {/* ==================== PHASE: FINISHED ==================== */}
      {room.phase === 'finished' && (
        <motion.main
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
          className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 pb-4"
        >
          <section className="ranking-panel overflow-hidden rounded-[2rem]">
            <div className="flex h-2 w-full">
              {PODIUM_META.map((slot) => (
                <span
                  key={slot.rank}
                  style={{ backgroundColor: slot.bg }}
                  className="flex-1"
                />
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#0F3554]/8 bg-[#FFF8EA]/80 px-5 py-3 sm:px-7">
              <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#0F3554] bg-[#FACB3D] px-3.5 py-1 font-display text-xs font-bold text-[#0F3554] shadow-[0_2px_0_#0F3554]">
                <HugeiconsIcon icon={CrownIcon} size={14} strokeWidth={2.5} />
                FIM DE JOGO
              </span>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold text-[#1D4E78]">
                <span className="rounded-full border border-[#0F3554]/20 bg-white px-2.5 py-0.5 tabular-nums">
                  {room.players.length} jogadores
                </span>
                <span className="rounded-full border border-[#0F3554]/20 bg-white px-2.5 py-0.5 tabular-nums">
                  {room.history.length}{' '}
                  {room.history.length === 1 ? 'rodada' : 'rodadas'}
                </span>
                <span className="rounded-full border border-[#0F3554]/20 bg-[#FDE3F0] px-2.5 py-0.5 text-[#9E245E]">
                  {isCoop ? 'Cooperativo' : 'Competitivo'}
                </span>
              </div>
            </div>

            <div className="px-5 pt-7 pb-6 text-center sm:px-8 sm:pt-9">
              {isCoop ? (
                (() => {
                  const pct =
                    room.teamMaxScore > 0
                      ? Math.round((room.teamScore / room.teamMaxScore) * 100)
                      : 0;
                  const badge = getAffinityBadge(pct);
                  const AffinityIcon = AFFINITY_ICON_MAP[badge.iconKey];
                  return (
                    <div>
                      <div
                        style={{
                          backgroundColor: badge.softBg,
                          color: badge.accent,
                        }}
                        className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl border-2 border-[#0F3554] shadow-[0_4px_0_#0F3554]"
                      >
                        <HugeiconsIcon
                          icon={AffinityIcon}
                          size={38}
                          strokeWidth={2.3}
                        />
                      </div>
                      <div className="callout-secret mx-auto mt-4 inline-block -rotate-1 rounded-2xl px-5 py-2 font-display text-xl font-bold tracking-wide text-white uppercase sm:text-3xl">
                        {badge.title}
                      </div>
                      <p className="mt-2 text-sm font-semibold text-[#1D4E78] sm:text-base">
                        {badge.subtitle}
                      </p>
                      <div className="mx-auto mt-5 inline-flex flex-col items-center rounded-3xl border-2 border-[#0F3554] bg-[#FFF8EA] px-10 py-5 shadow-[0_4px_0_#0F3554]">
                        <span className="font-display text-6xl font-bold text-[#C94483] tabular-nums sm:text-7xl">
                          {pct}%
                        </span>
                        <span className="mt-1 text-xs font-extrabold text-[#0F3554] tabular-nums sm:text-sm">
                          {room.teamScore} de {room.teamMaxScore} posições
                          exatas
                        </span>
                      </div>
                      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                        {room.players.map((player) => (
                          <div
                            key={player.id}
                            className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#0F3554]/15 bg-white py-1 pr-3 pl-1"
                          >
                            <span
                              style={{ backgroundColor: player.avatarColor }}
                              className="flex h-7 w-7 items-center justify-center rounded-full border border-[#0F3554] font-display text-xs font-bold text-white"
                            >
                              {player.avatarEmoji ||
                                player.name.slice(0, 1).toUpperCase()}
                            </span>
                            <span className="text-sm font-extrabold text-[#0F3554]">
                              {player.name}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()
              ) : (
                <div>
                  <h2 className="font-display text-3xl font-bold text-[#0F3554] sm:text-5xl">
                    Pódio Final!
                  </h2>
                  <p className="mt-1 text-sm font-semibold text-[#1D4E78] sm:text-base">
                    Quem melhor leu a mente da galera?
                  </p>

                  <div className="mx-auto mt-8 flex max-w-2xl items-end justify-center gap-3 sm:gap-5">
                    {[
                      {
                        player: sortedPlayersByScore[1],
                        rank: '2º',
                        bg: '#B8D959',
                        text: '#0F3554',
                        height: 'h-28 sm:h-36',
                      },
                      {
                        player: sortedPlayersByScore[0],
                        rank: '1º',
                        bg: '#F06EAA',
                        text: '#FFFFFF',
                        height: 'h-40 sm:h-48',
                      },
                      {
                        player: sortedPlayersByScore[2],
                        rank: '3º',
                        bg: '#5EC4E8',
                        text: '#0F3554',
                        height: 'h-24 sm:h-30',
                      },
                    ]
                      .filter((item) => Boolean(item.player))
                      .map((item, idx) => {
                        const player = item.player!;
                        const isChamp = item.rank === '1º';
                        return (
                          <motion.div
                            key={player.id}
                            initial={{ opacity: 0, y: 18 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                              delay: 0.08 + idx * 0.07,
                              type: 'spring',
                              stiffness: 360,
                              damping: 26,
                            }}
                            className="flex flex-1 flex-col items-center"
                          >
                            <div className="relative mb-2">
                              {isChamp && (
                                <span className="absolute -top-4 left-1/2 flex h-7 w-7 -translate-x-1/2 items-center justify-center rounded-full border-2 border-[#0F3554] bg-[#FACB3D] text-[#0F3554] shadow-[0_2px_0_#0F3554]">
                                  <HugeiconsIcon
                                    icon={CrownIcon}
                                    size={14}
                                    strokeWidth={2.5}
                                  />
                                </span>
                              )}
                              <div
                                style={{ backgroundColor: player.avatarColor }}
                                className={`flex items-center justify-center rounded-2xl border-[2.5px] border-[#0F3554] font-display font-bold text-white shadow-[0_4px_0_#0F3554] ${
                                  isChamp
                                    ? 'h-18 w-18 text-2xl sm:h-24 sm:w-24 sm:text-4xl'
                                    : 'h-14 w-14 text-xl sm:h-18 sm:w-18 sm:text-2xl'
                                }`}
                              >
                                {player.avatarEmoji ||
                                  player.name.slice(0, 1).toUpperCase()}
                              </div>
                            </div>
                            <span className="mb-2 max-w-[140px] truncate text-xs font-extrabold text-[#0F3554] sm:text-base">
                              {player.name}
                            </span>
                            <div
                              style={{
                                backgroundColor: item.bg,
                                color: item.text,
                              }}
                              className={`podium-trapezoid flex w-full flex-col items-center justify-start pt-3 font-display ${item.height}`}
                            >
                              <span className="text-2xl leading-none font-bold sm:text-3xl">
                                {item.rank}
                              </span>
                              <span className="mt-1.5 rounded-full bg-white/85 px-3 py-0.5 text-xs font-extrabold text-[#0F3554] tabular-nums sm:text-sm">
                                {player.score} pts
                              </span>
                            </div>
                          </motion.div>
                        );
                      })}
                  </div>

                  {sortedPlayersByScore.length > 3 && (
                    <div className="mx-auto mt-5 flex max-w-2xl flex-wrap justify-center gap-2">
                      {sortedPlayersByScore.slice(3).map((player, idx) => (
                        <div
                          key={player.id}
                          className="inline-flex items-center gap-2 rounded-full border-2 border-[#0F3554]/15 bg-[#FFF8F9] px-3 py-1.5 text-xs font-extrabold text-[#0F3554] sm:text-sm"
                        >
                          <span className="font-display text-[#C94483] tabular-nums">
                            {idx + 4}º
                          </span>
                          <span>{player.name}</span>
                          <span className="rounded-full bg-[#FACB3D] px-2 py-0.5 font-display text-[11px] tabular-nums">
                            {player.score} pts
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="h-2 w-full bg-[#0F3554]" />
          </section>

          {matchAwards.length > 0 && (
            <section className="ranking-panel rounded-[2rem] p-5 sm:p-6">
              <h3 className="mb-3 font-display text-sm font-bold tracking-wide text-[#0F3554] uppercase">
                Destaques da Partida
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {matchAwards.map((award) => (
                  <div
                    key={award.id}
                    style={{ backgroundColor: award.softBg }}
                    className="flex flex-col justify-between rounded-2xl border-2 border-[#0F3554] p-4 text-left shadow-[0_3px_0_#0F3554]"
                  >
                    <span
                      style={{ color: award.accent }}
                      className="text-[10px] font-extrabold tracking-wider uppercase"
                    >
                      {award.label}
                    </span>
                    <p className="mt-1 font-display text-lg leading-snug font-bold text-[#0F3554]">
                      {award.winner}
                    </p>
                    <p className="mt-1 text-xs font-bold text-[#1D4E78]/85">
                      {award.detail}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <footer className="sticky bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 w-full pt-1">
            <div className="flex flex-col gap-2 rounded-[1.75rem] border-[2.5px] border-[#0F3554] bg-white/95 px-3 py-3 shadow-[0_16px_36px_-10px_rgba(15,53,84,0.28),0_4px_0_#0F3554] backdrop-blur-md sm:flex-row sm:items-center sm:gap-3">
              <button
                type="button"
                onClick={onRestart}
                className="btn-party-primary inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl px-5 font-display text-sm font-bold sm:flex-1 sm:text-base"
              >
                <HugeiconsIcon icon={RefreshIcon} size={19} strokeWidth={2.4} />
                Jogar Novamente
              </button>
              <button
                type="button"
                onClick={onLeave}
                className="btn-party-white inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl px-5 font-display text-sm font-bold sm:text-base"
              >
                <HugeiconsIcon
                  icon={Logout01Icon}
                  size={17}
                  strokeWidth={2.4}
                />
                Encerrar Telão
              </button>
            </div>
          </footer>
        </motion.main>
      )}

      <AnimatePresence>
        {copied && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full border-2 border-[#0F3554] bg-[#F0F9D4] px-4 py-2 font-display text-xs font-bold text-[#0F3554] shadow-[0_3px_0_#0F3554]"
          >
            Link da sala copiado!
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
