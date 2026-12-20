import type React from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';

import {
  ArrowRight01Icon,
  Cancel01Icon,
  CancelCircleIcon,
  ChampionIcon,
  CheckmarkCircle02Icon,
  Copy01Icon,
  CrownIcon,
  Delete02Icon,
  EyeIcon,
  FireIcon,
  FlashIcon,
  Logout01Icon,
  RefreshIcon,
  Search01Icon,
  SparklesIcon,
  Target01Icon,
  Tick02Icon,
  ViewOffIcon,
  VolumeHighIcon,
  VolumeOffIcon,
} from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import confetti from 'canvas-confetti';
import { AnimatePresence, motion } from 'motion/react';

import { PODIUM_META } from '@/data/decks';
import type { AffinityIconKey } from '@/lib/gameEngine';
import {
  computeMatchAwards,
  countExactMatches,
  getAffinityBadge,
} from '@/lib/gameEngine';
import { loadPlayerPrefs, savePlayerPrefs } from '@/lib/playerPrefs';
import {
  buildShareCaption,
  copyResultCardImage,
  downloadResultCard,
  getResultCardDataUrl,
  shareResultCardNative,
} from '@/lib/shareCard';
import { gameSounds } from '@/lib/soundEffects';
import type { RoomState } from '@/types/game';

import { DeckCardPicker } from './DeckCardPicker';
import { RankingLogo } from './RankingLogo';
import { RankingOrderBuilder } from './RankingOrderBuilder';
import { StreamerSecretInput } from './StreamerSecretInput';
import { ThemeCardView } from './ThemeCardView';

const CONFETTI_COLORS = ['#F06EAA', '#B8D959', '#5EC4E8', '#F48C42', '#FACB3D'];

const AFFINITY_ICON_MAP = {
  telepathy: SparklesIcon,
  gold: ChampionIcon,
  almost: Target01Icon,
  chaos: FlashIcon,
  mystery: Search01Icon,
} as const satisfies Record<AffinityIconKey, typeof SparklesIcon>;

interface GameTableProps {
  room: RoomState;
  playerId: string;
  isHost: boolean;
  isRanker: boolean;
  totalRounds: number;
  onReplaceThemeCard: (cardId: string) => void;
  onCompleteDeckPick: () => void;
  onSkipCurrentRanker: () => void;
  onSubmitSecretRanking: (order: string[]) => void;
  onUpdateGroupGuess: (order: string[]) => void;
  onSubmitCompetitiveGuess: (order: string[]) => void;
  onStartReveal: () => void;
  onRevealPosition: (positionIndex: number) => void;
  onRevealAllPositions: () => void;
  onNextRound: () => void;
  onRestart: () => void;
  onLeave: () => void;
  onDeleteRoom: () => void;
}

export const GameTable: React.FC<GameTableProps> = ({
  room,
  playerId,
  isHost,
  isRanker,
  totalRounds,
  onReplaceThemeCard,
  onCompleteDeckPick,
  onSkipCurrentRanker,
  onSubmitSecretRanking,
  onUpdateGroupGuess,
  onSubmitCompetitiveGuess,
  onStartReveal,
  onRevealPosition,
  onRevealAllPositions,
  onNextRound,
  onRestart,
  onLeave,
  onDeleteRoom,
}) => {
  const [muted, setMuted] = useState(() => loadPlayerPrefs().muted);
  const [streamerMode, setStreamerMode] = useState(
    () => loadPlayerPrefs().streamerMode,
  );
  const drawMode = room.config.drawMode ?? 'deck';
  const [streamerPeekKey, setStreamerPeekKey] = useState('');
  const [showSecretPreview, setShowSecretPreview] = useState(false);
  const [showMulliganPicker, setShowMulliganPicker] = useState(false);
  const [sharePreviewUrl, setSharePreviewUrl] = useState<string | null>(null);
  const [captionCopied, setCaptionCopied] = useState(false);
  const [imageCopied, setImageCopied] = useState(false);
  const [passCurtainDismissedKey, setPassCurtainDismissedKey] = useState('');
  const [deckPickedRoundKey, setDeckPickedRoundKey] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());

  const isPassAndPlay = Boolean(room.isPassAndPlay);
  const round = room.currentRound;
  const roundKey = round ? `${round.number}-${round.startedAt}` : 'none';
  const cardsKey = round ? round.cards.map((c) => c.id).join('|') : '';

  const [localOrder, setLocalOrder] = useState<string[]>(() =>
    round ? round.cards.map((c) => c.id) : [],
  );
  const [lastSyncedRoundKey, setLastSyncedRoundKey] = useState(roundKey);
  const [lastSyncedCardsKey, setLastSyncedCardsKey] = useState(cardsKey);

  if (round && roundKey !== lastSyncedRoundKey) {
    setLastSyncedRoundKey(roundKey);
    setLastSyncedCardsKey(cardsKey);
    setLocalOrder(round.cards.map((c) => c.id));
    setShowSecretPreview(false);
    setShowMulliganPicker(false);
  } else if (round && cardsKey !== lastSyncedCardsKey) {
    // Preserve ranker's ordering when 1 card is swapped via Mulligan
    setLastSyncedCardsKey(cardsKey);
    const validIds = new Set(round.cards.map((c) => c.id));
    const newId = round.cards.find((c) => !localOrder.includes(c.id))?.id;
    if (newId) {
      setLocalOrder((prev) =>
        prev.map((id) => (validIds.has(id) ? id : newId)),
      );
    } else {
      setLocalOrder(round.cards.map((c) => c.id));
    }
    setShowMulliganPicker(false);
  }

  const toggleMuted = () => {
    setMuted((prev) => {
      const next = !prev;
      savePlayerPrefs({ muted: next });
      return next;
    });
  };

  const toggleStreamerMode = () => {
    setStreamerMode((prev) => {
      const next = !prev;
      savePlayerPrefs({ streamerMode: next });
      if (next) {
        setShowSecretPreview(false);
        setStreamerPeekKey('');
      }
      return next;
    });
  };

  const currentStreamerScopeKey = round
    ? `${room.phase}-${round.number}-${round.startedAt}`
    : '';
  const isStreamerShielded = Boolean(
    streamerMode &&
    !isPassAndPlay &&
    currentStreamerScopeKey &&
    streamerPeekKey !== currentStreamerScopeKey,
  );

  // Debate Countdown Timer (during guessing phase when timerSeconds > 0)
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
    if (!isTimerActive || !round) return null;
    const startTs = round.guessingStartedAt ?? round.startedAt;
    const elapsed = Math.max(0, Math.floor((nowMs - startTs) / 1000));
    return Math.max(0, room.config.timerSeconds - elapsed);
  }, [isTimerActive, round, nowMs, room.config.timerSeconds]);

  const currentPassCurtainKey =
    isPassAndPlay &&
    round &&
    (room.phase === 'ranking' || room.phase === 'guessing')
      ? `${room.phase}-${round.number}-${round.startedAt}`
      : '';
  const showPassCurtain = Boolean(
    currentPassCurtainKey && passCurtainDismissedKey !== currentPassCurtainKey,
  );
  const showDeckPicker = Boolean(
    room.phase === 'ranking' &&
    round &&
    !showPassCurtain &&
    isRanker &&
    drawMode === 'deck' &&
    round.cardsPicked === false &&
    deckPickedRoundKey !== roundKey,
  );

  const prevRevealedCountRef = useRef(0);
  const victoryCelebratedRef = useRef(false);

  const ranker = useMemo(
    () => room.players.find((p) => p.id === round?.rankerId),
    [room.players, round?.rankerId],
  );

  const cardMap = useMemo(
    () => new Map((round?.cards ?? []).map((c) => [c.id, c])),
    [round?.cards],
  );

  const isCoop = room.config.scoringMode === 'coop';
  const myCompetitiveGuess = round ? round.guesses[playerId] : undefined;
  const guessers = useMemo(
    () => room.players.filter((p) => p.id !== round?.rankerId),
    [room.players, round?.rankerId],
  );
  const submittedCount = round ? Object.keys(round.guesses).length : 0;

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
            particleCount: hits === 5 ? 110 : 65,
            spread: 75,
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
        particleCount: 130,
        spread: 95,
        origin: { y: 0.55 },
        colors: CONFETTI_COLORS,
      });
    } else if (room.phase !== 'finished') {
      victoryCelebratedRef.current = false;
    }
  }, [room.phase, muted]);

  const handleLockSecret = () => {
    if (localOrder.length !== 5) return;
    gameSounds.playLockIn(muted);
    setStreamerPeekKey('');
    onSubmitSecretRanking(localOrder);
  };

  const handleSendCompetitiveGuess = () => {
    if (localOrder.length !== 5) return;
    gameSounds.playLockIn(muted);
    setStreamerPeekKey('');
    onSubmitCompetitiveGuess(localOrder);
  };

  // Próxima posição a revelar (ordem dramática: 5º -> 4º -> 3º -> 2º -> 1º)
  const nextRevealPosition = useMemo(() => {
    if (!round) return null;
    const order = [4, 3, 2, 1, 0];
    return order.find((pos) => !round.revealedPositions.includes(pos)) ?? null;
  }, [round]);

  const sortedPlayersByScore = useMemo(
    () => [...room.players].sort((a, b) => b.score - a.score),
    [room.players],
  );

  const matchAwards = useMemo(() => computeMatchAwards(room), [room]);

  const finalAffinityBadge = useMemo(() => {
    const pct =
      room.teamMaxScore > 0
        ? Math.round((room.teamScore / room.teamMaxScore) * 100)
        : 80;
    return getAffinityBadge(pct);
  }, [room.teamScore, room.teamMaxScore]);

  // Fechar modal de compartilhamento com Escape
  useEffect(() => {
    if (!sharePreviewUrl) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSharePreviewUrl(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [sharePreviewUrl]);

  const handleOpenShareModal = () => {
    const url = getResultCardDataUrl(room, finalAffinityBadge, matchAwards);
    setSharePreviewUrl(url);
  };

  const handleNativeShare = async () => {
    const shared = await shareResultCardNative(
      room,
      finalAffinityBadge,
      matchAwards,
    );
    if (!shared) {
      downloadResultCard(room, finalAffinityBadge, matchAwards);
    }
  };

  const handleCopyShareImage = async () => {
    const copied = await copyResultCardImage(
      room,
      finalAffinityBadge,
      matchAwards,
    );
    if (copied) {
      setImageCopied(true);
      window.setTimeout(() => setImageCopied(false), 2200);
    } else {
      downloadResultCard(room, finalAffinityBadge, matchAwards);
    }
  };

  const handleCopyShareCaption = async () => {
    try {
      const caption = buildShareCaption(room, finalAffinityBadge, matchAwards);
      await navigator.clipboard.writeText(caption);
      setCaptionCopied(true);
      window.setTimeout(() => setCaptionCopied(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  const openSocialShare = (network: 'whatsapp' | 'x') => {
    const caption = buildShareCaption(room, finalAffinityBadge, matchAwards);
    const encoded = encodeURIComponent(caption);
    const url =
      network === 'whatsapp'
        ? `https://wa.me/?text=${encoded}`
        : `https://twitter.com/intent/tweet?text=${encoded}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const formatTimer = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  return (
    <div className="safe-screen mx-auto flex w-full max-w-5xl flex-col px-3 py-4 sm:px-6 sm:py-6">
      {/* Floating Tabletop Header Pill */}
      <header className="ranking-panel mb-5 flex flex-wrap items-center justify-between gap-2.5 rounded-3xl px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <RankingLogo size="sm" />
          {round && room.phase !== 'finished' && (
            <span className="rounded-full border-2 border-[#0F3554] bg-[#FFF8EA] px-3 py-1 font-display text-xs font-bold text-[#0F3554] tabular-nums shadow-[0_2px_0_#0F3554]">
              Rodada {round.number}/{totalRounds}
            </span>
          )}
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
          {!isPassAndPlay && (
            <button
              type="button"
              onClick={toggleStreamerMode}
              aria-pressed={streamerMode}
              title={
                streamerMode
                  ? 'Modo Streamer ativo: suas respostas secretas ficam ocultas'
                  : 'Ativar Modo Streamer para compartilhar tela sem dar spoiler'
              }
              className={`press-tactile inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border-2 px-2.5 font-display text-xs font-bold ${
                streamerMode
                  ? 'border-[#0F3554] bg-[#C83EA3] text-white shadow-[0_2px_0_#0F3554]'
                  : 'border-[#0F3554]/20 bg-white text-[#0F3554] hover:border-[#0F3554]'
              }`}
            >
              <HugeiconsIcon
                icon={streamerMode ? ViewOffIcon : EyeIcon}
                size={15}
                strokeWidth={2.4}
              />
              <span className="hidden sm:inline">Streamer</span>
            </button>
          )}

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
            onClick={onLeave}
            className="press-tactile inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border-2 border-[#0F3554]/20 bg-white px-3 text-xs font-extrabold text-[#0F3554] hover:border-[#0F3554]"
          >
            <HugeiconsIcon icon={Logout01Icon} size={15} strokeWidth={2.3} />
            Sair
          </button>

          {isHost && (
            <button
              type="button"
              onClick={onDeleteRoom}
              aria-label="Encerrar sala"
              className="press-tactile inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-xl border-2 border-[#F06EAA]/40 bg-[#FDE3F0] px-2.5 text-xs font-extrabold text-[#9E245E] hover:bg-[#F06EAA] hover:text-white sm:px-3"
            >
              <HugeiconsIcon icon={Delete02Icon} size={15} strokeWidth={2.3} />
              <span className="hidden sm:inline">Encerrar</span>
            </button>
          )}
        </div>
      </header>

      {/* ==================== PHASE: RANKING ==================== */}
      {room.phase === 'ranking' && round && (
        <motion.main
          key={`ranking-${round.number}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
          className="mx-auto w-full max-w-2xl"
        >
          {showPassCurtain && (
            <div className="ranking-panel rounded-3xl p-7 text-center sm:p-10">
              <span className="inline-block rounded-full border-2 border-[#0F3554] bg-[#FACB3D] px-3.5 py-1 font-display text-xs font-bold text-[#0F3554]">
                PASSA O CELULAR • RODADA {round.number}
              </span>
              <div
                style={{ backgroundColor: ranker?.avatarColor ?? '#F06EAA' }}
                className="mx-auto mt-5 flex h-18 w-18 items-center justify-center rounded-2xl border-[2.5px] border-[#0F3554] font-display text-3xl font-bold text-white shadow-[0_4px_0_#0F3554]"
              >
                {ranker?.avatarEmoji ||
                  ranker?.name.slice(0, 1).toUpperCase() ||
                  '?'}
              </div>
              <h2 className="mt-4 font-display text-2xl font-bold text-[#0F3554] sm:text-3xl">
                Passe o celular para {ranker?.name}
              </h2>
              <p className="mt-2 text-sm font-semibold text-[#1D4E78]/85">
                Ninguém pode espiar! Só {ranker?.name} pode ver e ordenar as 5
                cartas agora.
              </p>
              <button
                type="button"
                onClick={() =>
                  setPassCurtainDismissedKey(currentPassCurtainKey)
                }
                className="btn-party-primary mt-6 inline-flex cursor-pointer items-center gap-2 rounded-2xl px-7 py-4 font-display text-base font-bold sm:text-lg"
              >
                <HugeiconsIcon icon={EyeIcon} size={20} strokeWidth={2.4} />
                Sou {ranker?.name}, ver cartas!
              </button>
            </div>
          )}

          {showDeckPicker && (
            <DeckCardPicker
              key={`deck-${roundKey}`}
              cards={round.cards}
              roundNumber={round.number}
              rankerName={ranker?.name}
              isPassAndPlay={isPassAndPlay}
              onCardTap={() => gameSounds.playCardTap(muted)}
              onComplete={() => {
                setDeckPickedRoundKey(roundKey);
                onCompleteDeckPick();
              }}
            />
          )}

          {!showPassCurtain &&
            !showDeckPicker &&
            isRanker &&
            isStreamerShielded && (
              <StreamerSecretInput
                cards={round.cards}
                title="Sua vez de ranquear sem spoiler!"
                subtitle="A galera vê as cartas A–E na tela compartilhada, mas só você sabe a ordem que está digitando no teclado."
                submitLabel="Confirmar Meu Ranking Secreto"
                canMulligan={!round.mulliganUsed}
                onReplaceThemeCard={onReplaceThemeCard}
                onCardTap={() => gameSounds.playCardTap(muted)}
                onOpenVisual={() => setStreamerPeekKey(currentStreamerScopeKey)}
                onSubmit={(secretOrder) => {
                  gameSounds.playLockIn(muted);
                  setStreamerPeekKey('');
                  onSubmitSecretRanking(secretOrder);
                }}
              />
            )}

          {!showPassCurtain &&
            !showDeckPicker &&
            isRanker &&
            !isStreamerShielded && (
              <div className="ranking-panel rounded-3xl p-5 sm:p-7">
                <div className="mb-5 text-center">
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <span className="inline-block rounded-full border-2 border-[#0F3554] bg-[#FACB3D] px-3.5 py-1 font-display text-xs font-bold text-[#0F3554]">
                      {isPassAndPlay
                        ? `VEZ DE ${(ranker?.name ?? 'RANQUEADOR').toUpperCase()}`
                        : 'SUA VEZ DE SER O RANQUEADOR'}
                    </span>
                    {streamerMode && !isPassAndPlay && (
                      <button
                        type="button"
                        onClick={() => setStreamerPeekKey('')}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border-2 border-[#0F3554] bg-[#C83EA3] px-3 py-1 font-display text-[11px] font-bold text-white"
                      >
                        <HugeiconsIcon
                          icon={ViewOffIcon}
                          size={12}
                          strokeWidth={2.5}
                        />
                        Ocultar tela
                      </button>
                    )}
                  </div>
                  <div className="callout-secret mx-auto mt-3 inline-block -rotate-1 rounded-2xl px-4 py-2 text-xs font-extrabold tracking-wide text-white uppercase sm:text-sm">
                    Ordene em segredo,{' '}
                    <span className="text-[#C7E46C]">do que mais ama</span> ao{' '}
                    <span className="text-[#FACB3D]">que mais odeia</span>
                  </div>
                </div>

                <RankingOrderBuilder
                  cards={round.cards}
                  order={localOrder}
                  onChange={setLocalOrder}
                  onCardTap={() => gameSounds.playCardTap(muted)}
                />

                {/* Mulligan (Swap 1 Card, 1x per round) */}
                {!round.mulliganUsed && (
                  <div className="mt-4 rounded-2xl border-2 border-dashed border-[#0F3554]/18 bg-[#FFF8EA]/80 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[#1D4E78]">
                        Não conhece algum tema? Você pode trocar 1 carta.
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowMulliganPicker((prev) => !prev)}
                        className="press-tactile inline-flex cursor-pointer items-center gap-1 rounded-xl border-2 border-[#0F3554] bg-white px-3 py-1 font-display text-xs font-bold text-[#0F3554] shadow-[0_2px_0_#0F3554]"
                      >
                        <HugeiconsIcon
                          icon={RefreshIcon}
                          size={13}
                          strokeWidth={2.5}
                        />
                        {showMulliganPicker ? 'Cancelar' : 'Trocar 1 carta'}
                      </button>
                    </div>

                    {showMulliganPicker && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {round.cards.map((card) => (
                          <button
                            key={card.id}
                            type="button"
                            onClick={() => onReplaceThemeCard(card.id)}
                            className="press-tactile cursor-pointer rounded-xl border border-[#0F3554]/25 bg-white px-2.5 py-1.5 text-left text-xs font-bold text-[#0F3554] hover:border-[#F06EAA] hover:bg-[#FDE3F0]"
                          >
                            ↻ {card.text}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleLockSecret}
                  className="btn-party-primary mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl py-4 font-display text-base font-bold sm:text-lg"
                >
                  <HugeiconsIcon
                    icon={CheckmarkCircle02Icon}
                    size={22}
                    strokeWidth={2.4}
                  />
                  Confirmar Meu Ranking Secreto
                </button>
              </div>
            )}

          {!showPassCurtain && !isRanker && (
            <div className="ranking-panel rounded-3xl p-5 text-center sm:p-7">
              <div
                className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#0F3554] font-display text-2xl font-bold text-white shadow-[0_3px_0_#0F3554]"
                style={{ backgroundColor: ranker?.avatarColor ?? '#F06EAA' }}
              >
                {ranker?.avatarEmoji ||
                  ranker?.name.slice(0, 1).toUpperCase() ||
                  '?'}
              </div>

              <h2 className="font-display text-2xl font-bold text-[#0F3554]">
                {round.cardsPicked === false
                  ? `${ranker?.name} está puxando as cartas do baralho...`
                  : `${ranker?.name} está montando o ranking...`}
              </h2>
              <p className="mt-1 text-sm font-semibold text-[#1D4E78]/85">
                {round.cardsPicked === false ? (
                  <>
                    Os 5 temas desta rodada aparecem aqui assim que{' '}
                    <strong className="text-[#C94483]">{ranker?.name}</strong>{' '}
                    terminar de puxar o baralho.
                  </>
                ) : (
                  <>
                    Já vão debatendo os 5 temas desta rodada. Qual será o{' '}
                    <strong className="text-[#C94483]">1º lugar</strong> e o{' '}
                    <strong className="text-[#B88700]">5º lugar</strong>?
                  </>
                )}
              </p>

              {round.cardsPicked === false ? (
                <div className="mt-6 grid grid-cols-3 gap-2.5 sm:grid-cols-5">
                  {PODIUM_META.map((slot, idx) => (
                    <motion.div
                      key={slot.rank}
                      animate={{ y: [0, -4, 0] }}
                      transition={{
                        duration: 1.4,
                        repeat: Infinity,
                        delay: idx * 0.08,
                        ease: 'easeInOut',
                      }}
                      className="ranking-card-back flex h-24 flex-col items-center justify-center gap-1.5 rounded-xl px-1.5 sm:h-28"
                    >
                      <RankingLogo size="xs" />
                      <span className="rounded-full bg-white/80 px-2 py-0.5 font-display text-[10px] font-bold text-[#0F3554]">
                        {slot.rank}
                      </span>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <>
                  {/* 5 Secret Face-Down Cards Row (matching Image 2 top strip) */}
                  <div className="mt-5 hidden grid-cols-5 gap-2.5 rounded-2xl bg-[#FCE4EC]/65 p-3 sm:grid">
                    {PODIUM_META.map((slot) => (
                      <div
                        key={slot.rank}
                        className="ranking-card-back flex h-20 items-center justify-center rounded-xl px-1.5"
                      >
                        <RankingLogo size="xs" />
                      </div>
                    ))}
                  </div>

                  {/* 5 Theme Cards in official 3 + 2 tabletop layout (matching Image 2) */}
                  <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-6">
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
                          <ThemeCardView card={card} />
                        </motion.div>
                      );
                    })}
                  </div>
                </>
              )}

              <div className="mt-6 flex flex-col items-center gap-3">
                <div className="inline-flex items-center gap-2 rounded-full bg-[#FDE3F0] px-4 py-2 text-xs font-extrabold text-[#9E245E]">
                  <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#F06EAA]" />
                  Aguardando {ranker?.name} confirmar a ordem secreta...
                </div>

                {isHost && (
                  <button
                    type="button"
                    onClick={onSkipCurrentRanker}
                    className="cursor-pointer text-xs font-extrabold text-[#1D4E78]/80 underline-offset-2 hover:text-[#0F3554] hover:underline"
                  >
                    {ranker?.name} caiu da call? Pular vez do Ranqueador
                  </button>
                )}
              </div>
            </div>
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
          className="mx-auto w-full max-w-2xl"
        >
          {showPassCurtain && (
            <div className="ranking-panel rounded-3xl p-7 text-center sm:p-10">
              <span className="inline-block rounded-full border-2 border-[#0F3554] bg-[#5EC4E8] px-3.5 py-1 font-display text-xs font-bold text-[#0F3554]">
                RANKING SECRETO TRAVADO!
              </span>
              <h2 className="mt-4 font-display text-2xl font-bold text-[#0F3554] sm:text-3xl">
                Passe o celular para a mesa debater
              </h2>
              <p className="mt-2 text-sm font-semibold text-[#1D4E78]/85">
                {ranker?.name}, nada de dar spoiler! Agora a galera monta junto
                o palpite da ordem de 1º a 5º.
              </p>
              <button
                type="button"
                onClick={() =>
                  setPassCurtainDismissedKey(currentPassCurtainKey)
                }
                className="btn-party-sky mt-6 inline-flex cursor-pointer items-center gap-2 rounded-2xl px-7 py-4 font-display text-base font-bold sm:text-lg"
              >
                Mesa pronta, montar palpite!
                <HugeiconsIcon
                  icon={ArrowRight01Icon}
                  size={20}
                  strokeWidth={2.4}
                />
              </button>
            </div>
          )}

          {!showPassCurtain &&
            (isRanker && !isPassAndPlay ? (
              <div className="ranking-panel rounded-3xl p-5 sm:p-7">
                <div className="mb-5 text-center">
                  <span className="inline-block rounded-full border-2 border-[#0F3554] bg-[#5EC4E8] px-3.5 py-1 font-display text-xs font-bold text-[#0F3554]">
                    AGORA É A VEZ DA GALERA ADIVINHAR
                  </span>
                  <h2 className="mt-2 font-display text-2xl font-bold text-[#0F3554]">
                    {isCoop
                      ? 'Acompanhe o debate do grupo'
                      : 'Os jogadores estão enviando seus palpites'}
                  </h2>
                  <p className="mt-1 text-sm font-semibold text-[#1D4E78]/85">
                    {isCoop
                      ? 'Não dê spoiler! Quando o grupo chegar em um consenso, clique em Revelar.'
                      : `${submittedCount} de ${guessers.length} jogadores já enviaram seus palpites.`}
                  </p>
                </div>

                {/* Live view of group consensus in Coop mode */}
                {isCoop && (
                  <div className="mb-5 rounded-2xl border-2 border-[#0F3554]/10 bg-[#FFF8F9] p-4">
                    <p className="mb-3 text-center text-xs font-extrabold tracking-wider text-[#C94483] uppercase">
                      Palpite atual da mesa (ao vivo)
                    </p>
                    <div className="space-y-2">
                      {round.groupGuess.map((cardId, idx) => {
                        const card = cardMap.get(cardId);
                        const slot = PODIUM_META[idx];
                        if (!card || !slot) return null;
                        return (
                          <motion.div
                            key={cardId}
                            layout="position"
                            transition={{
                              type: 'spring',
                              stiffness: 480,
                              damping: 36,
                            }}
                            className="flex items-center gap-2.5 rounded-xl border border-[#0F3554]/12 bg-white px-3 py-2"
                          >
                            <span
                              style={{
                                backgroundColor: slot.bg,
                                color: slot.textOnBg,
                              }}
                              className="flex h-7 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-[#0F3554] font-display text-xs font-bold tabular-nums"
                            >
                              {slot.rank}
                            </span>
                            <span className="font-display text-sm font-bold text-[#0F3554]">
                              {card.text}
                            </span>
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Competitive guessers progress */}
                {!isCoop && (
                  <div className="mb-5 flex flex-wrap justify-center gap-2">
                    {guessers.map((p) => {
                      const done = Boolean(round.guesses[p.id]);
                      return (
                        <div
                          key={p.id}
                          className={`inline-flex items-center gap-2 rounded-full border-2 px-3 py-1.5 text-xs font-extrabold ${
                            done
                              ? 'border-[#0F3554] bg-[#F0F9D4] text-[#0F3554]'
                              : 'border-[#0F3554]/15 bg-white text-[#0F3554]/60'
                          }`}
                        >
                          <span
                            style={{ backgroundColor: p.avatarColor }}
                            className="h-3 w-3 rounded-full"
                          />
                          <span>{p.name}</span>
                          {done ? (
                            <HugeiconsIcon
                              icon={Tick02Icon}
                              size={14}
                              strokeWidth={2.8}
                            />
                          ) : (
                            <span>...</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Toggleable Secret Order Peek (Blocked when Streamer Mode is ON) */}
                <div className="mb-5 rounded-2xl border-2 border-dashed border-[#0F3554]/20 bg-white/80 p-3.5">
                  {streamerMode ? (
                    <div className="flex items-center justify-center gap-2 text-xs font-extrabold text-[#9E245E]">
                      <HugeiconsIcon
                        icon={ViewOffIcon}
                        size={16}
                        strokeWidth={2.4}
                      />
                      Ranking secreto oculto pelo Modo Streamer (sem spoilers!)
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setShowSecretPreview((prev) => !prev)}
                        className="flex w-full cursor-pointer items-center justify-center gap-2 text-xs font-extrabold text-[#1D4E78]"
                      >
                        <HugeiconsIcon
                          icon={showSecretPreview ? ViewOffIcon : EyeIcon}
                          size={16}
                          strokeWidth={2.3}
                        />
                        {showSecretPreview
                          ? 'Esconder meu ranking secreto'
                          : 'Espiar meu ranking secreto'}
                      </button>
                      {showSecretPreview && (
                        <div className="mt-3 space-y-1.5">
                          {round.secretOrder.map((cardId, idx) => {
                            const card = cardMap.get(cardId);
                            const slot = PODIUM_META[idx];
                            if (!card || !slot) return null;
                            return (
                              <div
                                key={cardId}
                                className="flex items-center gap-2 text-xs font-bold text-[#0F3554]"
                              >
                                <span
                                  style={{
                                    backgroundColor: slot.bg,
                                    color: slot.textOnBg,
                                  }}
                                  className="inline-flex h-6 w-7 items-center justify-center rounded-md border border-[#0F3554] font-display text-[11px] tabular-nums"
                                >
                                  {slot.rank}
                                </span>
                                <span>{card.text}</span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </>
                  )}
                </div>

                <button
                  type="button"
                  onClick={onStartReveal}
                  className="btn-party-primary flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl py-4 font-display text-base font-bold sm:text-lg"
                >
                  <HugeiconsIcon
                    icon={SparklesIcon}
                    size={22}
                    strokeWidth={2.3}
                  />
                  Hora da Revelação!
                </button>
              </div>
            ) : (
              <div className="ranking-panel rounded-3xl p-5 sm:p-7">
                <div className="mb-5 text-center">
                  <span className="inline-block rounded-full border-2 border-[#0F3554] bg-[#B8D959] px-3.5 py-1 font-display text-xs font-bold text-[#0F3554]">
                    {isCoop
                      ? 'PALPITE EM GRUPO (AO VIVO)'
                      : 'SEU PALPITE SECRETO'}
                  </span>
                  <h2 className="mt-2 font-display text-2xl font-bold text-[#0F3554]">
                    Como <span className="text-[#C94483]">{ranker?.name}</span>{' '}
                    ordenou os temas?
                  </h2>
                  <p className="mt-1 text-sm font-semibold text-[#1D4E78]/85">
                    {isCoop
                      ? 'Debatam juntos e movam as cartas — todo mundo vê as mudanças em tempo real.'
                      : 'Monte a ordem que você acha que o Ranqueador escolheu.'}
                  </p>
                </div>

                {isCoop && (
                  <>
                    <RankingOrderBuilder
                      cards={round.cards}
                      order={round.groupGuess}
                      onChange={onUpdateGroupGuess}
                      onCardTap={() => gameSounds.playCardTap(muted)}
                    />

                    <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                      <button
                        type="button"
                        onClick={onStartReveal}
                        className="btn-party-primary flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl py-3.5 font-display text-base font-bold"
                      >
                        <HugeiconsIcon
                          icon={SparklesIcon}
                          size={20}
                          strokeWidth={2.3}
                        />
                        Fechar Consenso e Revelar!
                      </button>
                    </div>
                  </>
                )}

                {!isCoop && isStreamerShielded && !myCompetitiveGuess && (
                  <StreamerSecretInput
                    cards={round.cards}
                    title={`Como ${ranker?.name ?? 'o Ranqueador'} ordenou?`}
                    subtitle="Digite as letras A–E no teclado na ordem do seu palpite sem revelar na tela compartilhada."
                    submitLabel="Enviar Meu Palpite Secreto"
                    onCardTap={() => gameSounds.playCardTap(muted)}
                    onOpenVisual={() =>
                      setStreamerPeekKey(currentStreamerScopeKey)
                    }
                    onSubmit={(guessOrder) => {
                      gameSounds.playLockIn(muted);
                      setStreamerPeekKey('');
                      onSubmitCompetitiveGuess(guessOrder);
                    }}
                  />
                )}

                {!isCoop && isStreamerShielded && myCompetitiveGuess && (
                  <div className="rounded-2xl border-2 border-dashed border-[#C83EA3]/45 bg-[#FDE3F0]/55 p-6 text-center">
                    <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#0F3554] bg-[#C83EA3] px-3 py-1 font-display text-[11px] font-bold text-white">
                      <HugeiconsIcon
                        icon={ViewOffIcon}
                        size={13}
                        strokeWidth={2.4}
                      />
                      MODO STREAMER
                    </span>
                    <p className="mt-3 font-display text-base font-bold text-[#0F3554]">
                      Palpite secreto enviado ({submittedCount}/
                      {guessers.length})
                    </p>
                    <p className="mt-1 text-xs font-semibold text-[#1D4E78]/85">
                      Seu palpite está protegido até a revelação.
                    </p>
                    {isHost && (
                      <button
                        type="button"
                        onClick={onStartReveal}
                        className="btn-party-primary mt-4 inline-flex cursor-pointer items-center gap-2 rounded-xl px-5 py-2.5 font-display text-sm font-bold"
                      >
                        <HugeiconsIcon
                          icon={SparklesIcon}
                          size={18}
                          strokeWidth={2.3}
                        />
                        Revelar Agora
                      </button>
                    )}
                  </div>
                )}

                {!isCoop && !isStreamerShielded && (
                  <>
                    {streamerMode && !myCompetitiveGuess && (
                      <div className="mb-3 flex justify-end">
                        <button
                          type="button"
                          onClick={() => setStreamerPeekKey('')}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full border-2 border-[#0F3554] bg-[#C83EA3] px-3 py-1 font-display text-[11px] font-bold text-white"
                        >
                          <HugeiconsIcon
                            icon={ViewOffIcon}
                            size={12}
                            strokeWidth={2.5}
                          />
                          Ocultar tela
                        </button>
                      </div>
                    )}
                    <RankingOrderBuilder
                      cards={round.cards}
                      order={myCompetitiveGuess?.order ?? localOrder}
                      disabled={Boolean(myCompetitiveGuess)}
                      onChange={setLocalOrder}
                      onCardTap={() => gameSounds.playCardTap(muted)}
                    />

                    {myCompetitiveGuess ? (
                      <div className="mt-5 rounded-2xl border-2 border-[#0F3554] bg-[#F0F9D4] p-4 text-center">
                        <p className="font-display text-base font-bold text-[#0F3554]">
                          Palpite enviado ({submittedCount}/{guessers.length})
                        </p>
                        <p className="mt-0.5 text-xs font-semibold text-[#0F3554]/75">
                          Aguardando {ranker?.name} iniciar a revelação...
                        </p>
                        {isHost && (
                          <button
                            type="button"
                            onClick={onStartReveal}
                            className="btn-party-primary mt-3 inline-flex cursor-pointer items-center gap-2 rounded-xl px-5 py-2.5 font-display text-sm font-bold"
                          >
                            <HugeiconsIcon
                              icon={SparklesIcon}
                              size={18}
                              strokeWidth={2.3}
                            />
                            Revelar Agora
                          </button>
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={handleSendCompetitiveGuess}
                        className="btn-party-primary mt-6 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl py-4 font-display text-base font-bold sm:text-lg"
                      >
                        <HugeiconsIcon
                          icon={CheckmarkCircle02Icon}
                          size={22}
                          strokeWidth={2.4}
                        />
                        Enviar Meu Palpite
                      </button>
                    )}
                  </>
                )}
              </div>
            ))}
        </motion.main>
      )}

      {/* ==================== PHASE: REVEALING ==================== */}
      {room.phase === 'revealing' && round && (
        <motion.main
          key={`revealing-${round.number}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
          className="w-full"
        >
          <div className="ranking-panel rounded-3xl p-5 sm:p-7">
            <div className="mb-5 flex flex-col items-center justify-between gap-3 sm:flex-row">
              <div className="text-center sm:text-left">
                <span className="inline-block rounded-full border-2 border-[#0F3554] bg-[#F06EAA] px-3 py-0.5 font-display text-xs font-bold text-white">
                  REVELAÇÃO DO RANKING
                </span>
                <h2 className="mt-1 font-display text-2xl font-bold text-[#0F3554]">
                  O Ranking oficial de{' '}
                  <span className="text-[#C94483]">{ranker?.name}</span>
                </h2>
              </div>

              {(isRanker || isHost) && round.revealedPositions.length < 5 && (
                <div className="flex flex-wrap items-center gap-2">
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

            {/* 5 Official Podium Cards Grid (matching Images 2 & 3: White Sunburst + Colored Label + Trapezoid Podium) */}
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
              {PODIUM_META.map((slot, posIdx) => {
                const isRevealed = round.revealedPositions.includes(posIdx);
                const secretCardId = round.secretOrder[posIdx];
                const secretCard = cardMap.get(secretCardId);

                const groupGuessedCardId = round.groupGuess[posIdx];
                const coopMatched =
                  isCoop && secretCardId === groupGuessedCardId;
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
                      if (!isRevealed && (isRanker || isHost)) {
                        onRevealPosition(posIdx);
                      }
                    }}
                    style={{ borderColor: slot.bg }}
                    className={`podium-card-sunburst flex flex-col justify-between overflow-hidden rounded-3xl border-[3px] bg-white shadow-[0_8px_20px_-8px_rgba(15,53,84,0.18)] transition-transform duration-150 ${
                      !isRevealed && (isRanker || isHost)
                        ? 'cursor-pointer hover:-translate-y-1'
                        : ''
                    }`}
                  >
                    {/* Official Podium Card Header (Colored Title + Trapezoid Pillar) */}
                    <div className="px-3 pt-3 text-center">
                      <p
                        style={{ color: slot.deep }}
                        className="font-display text-base font-bold italic"
                      >
                        {slot.label}
                      </p>
                      <div className="mx-auto mt-1.5 w-24">
                        <div
                          style={{
                            backgroundColor: slot.bg,
                            color: slot.textOnBg,
                          }}
                          className="podium-trapezoid flex h-11 items-center justify-center font-display text-2xl font-bold tabular-nums"
                        >
                          {slot.rank}
                        </div>
                      </div>
                    </div>

                    {/* Card Body */}
                    <div className="flex flex-1 flex-col justify-between p-3.5">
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
                          <ThemeCardView card={secretCard} compact />

                          {isCoop ? (
                            <div
                              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-center text-xs font-extrabold ${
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
                                size={15}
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
                            <div className="rounded-xl bg-[#FFF8F9] p-2 text-center">
                              <p className="text-[10px] font-extrabold tracking-wider text-[#1D4E78]/70 uppercase">
                                Acertaram (+1 pt)
                              </p>
                              {competitiveWinners.length > 0 ? (
                                <div className="mt-1.5 flex flex-wrap justify-center gap-1">
                                  {competitiveWinners.map((w) => (
                                    <span
                                      key={w.id}
                                      style={{ backgroundColor: w.avatarColor }}
                                      className="rounded-full px-2 py-0.5 text-[10px] font-extrabold text-white"
                                    >
                                      {w.name}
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
                        <div className="ranking-card-back flex min-h-32 flex-col items-center justify-center rounded-2xl p-3 text-center">
                          <RankingLogo size="xs" />
                          <p className="mt-2 text-[11px] font-extrabold text-[#1D4E78]/75">
                            {isRanker || isHost
                              ? 'Clique para revelar'
                              : 'Aguardando revelação'}
                          </p>
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Round Summary & Next Action when all 5 are revealed */}
            {round.revealedPositions.length === 5 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
                className="mt-6 rounded-3xl border-2 border-[#0F3554] bg-[#FFF8EA] p-5 text-center"
              >
                {isCoop ? (
                  <>
                    <p className="inline-flex items-center justify-center gap-2 font-display text-2xl font-bold text-[#0F3554]">
                      {round.roundHits === 5 && (
                        <HugeiconsIcon
                          icon={FireIcon}
                          size={24}
                          strokeWidth={2.4}
                          className="text-[#F06EAA]"
                        />
                      )}
                      {round.roundHits === 5
                        ? 'SINTONIA PERFEITA! 5/5 ACERTOS!'
                        : `Vocês acertaram ${round.roundHits} de 5 posições!`}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-[#1D4E78]">
                      Placar acumulado do grupo: {room.teamScore} de{' '}
                      {room.teamMaxScore} pontos possíveis.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="font-display text-xl font-bold text-[#0F3554]">
                      Placar Atualizado
                    </p>
                    <div className="mt-3 flex flex-wrap justify-center gap-2">
                      {sortedPlayersByScore.map((p, idx) => (
                        <div
                          key={p.id}
                          className="flex items-center gap-2 rounded-2xl border-2 border-[#0F3554] bg-white px-3.5 py-2 shadow-[0_2px_0_#0F3554]"
                        >
                          <span className="font-display text-xs font-bold text-[#C94483] tabular-nums">
                            #{idx + 1}
                          </span>
                          <span className="text-sm font-extrabold text-[#0F3554]">
                            {p.name}
                          </span>
                          <span className="rounded-full bg-[#FACB3D] px-2 py-0.5 font-display text-xs font-bold text-[#0F3554] tabular-nums">
                            {p.score} pts
                          </span>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {isHost || isRanker ? (
                  <button
                    type="button"
                    onClick={onNextRound}
                    className="btn-party-primary mt-5 inline-flex cursor-pointer items-center gap-2 rounded-2xl px-7 py-3.5 font-display text-base font-bold sm:text-lg"
                  >
                    {round.number >= totalRounds
                      ? 'Ver Resultado Final'
                      : 'Próxima Rodada'}
                    <HugeiconsIcon
                      icon={ArrowRight01Icon}
                      size={20}
                      strokeWidth={2.4}
                    />
                  </button>
                ) : (
                  <p className="mt-4 text-xs font-extrabold text-[#1D4E78]/80">
                    Aguardando o Host iniciar a próxima rodada...
                  </p>
                )}
              </motion.div>
            )}
          </div>
        </motion.main>
      )}

      {/* ==================== PHASE: FINISHED ==================== */}
      {room.phase === 'finished' && (
        <motion.main
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
          className="mx-auto flex w-full max-w-4xl flex-col gap-5 pb-4"
        >
          {/* HERO FINALE PODIUM STAGE */}
          <section className="ranking-panel overflow-hidden rounded-[2rem]">
            {/* 5-color Podium Top Stripe */}
            <div className="flex h-2 w-full">
              {PODIUM_META.map((slot) => (
                <span
                  key={slot.rank}
                  style={{ backgroundColor: slot.bg }}
                  className="flex-1"
                />
              ))}
            </div>

            {/* Stage Top Meta Bar */}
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

            {/* Main Celebration Content */}
            <div className="px-5 pt-6 pb-0 text-center sm:px-8 sm:pt-8">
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
                        className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#0F3554] shadow-[0_4px_0_#0F3554]"
                      >
                        <HugeiconsIcon
                          icon={AffinityIcon}
                          size={32}
                          strokeWidth={2.3}
                        />
                      </div>

                      <div className="callout-secret mx-auto mt-4 inline-block -rotate-1 rounded-2xl px-5 py-2 font-display text-xl font-bold tracking-wide text-white uppercase sm:text-2xl">
                        {badge.title}
                      </div>

                      <p className="mt-2 text-sm font-semibold text-[#1D4E78]">
                        {badge.subtitle}
                      </p>

                      <div className="mx-auto mt-5 inline-flex flex-col items-center rounded-3xl border-2 border-[#0F3554] bg-[#FFF8EA] px-8 py-4 shadow-[0_4px_0_#0F3554]">
                        <span className="font-display text-5xl font-bold text-[#C94483] tabular-nums sm:text-6xl">
                          {pct}%
                        </span>
                        <span className="mt-1 text-xs font-extrabold text-[#0F3554] tabular-nums">
                          {room.teamScore} de {room.teamMaxScore} posições
                          exatas
                        </span>
                      </div>

                      {/* Team Avatar Strip */}
                      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                        {room.players.map((p) => (
                          <div
                            key={p.id}
                            className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#0F3554]/15 bg-white py-1 pr-3 pl-1"
                          >
                            <span
                              style={{ backgroundColor: p.avatarColor }}
                              className="flex h-6 w-6 items-center justify-center rounded-full border border-[#0F3554] font-display text-xs font-bold text-white"
                            >
                              {p.avatarEmoji ||
                                p.name.slice(0, 1).toUpperCase()}
                            </span>
                            <span className="text-xs font-extrabold text-[#0F3554]">
                              {p.name}
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* 5-stepped Podium Base */}
                      <div className="mx-auto mt-6 flex max-w-md items-end justify-center gap-1.5 sm:gap-2">
                        {[
                          {
                            rank: '4º',
                            bg: '#F48C42',
                            text: '#FFFFFF',
                            h: 'h-9',
                          },
                          {
                            rank: '2º',
                            bg: '#B8D959',
                            text: '#0F3554',
                            h: 'h-14',
                          },
                          {
                            rank: '1º',
                            bg: '#F06EAA',
                            text: '#FFFFFF',
                            h: 'h-20',
                          },
                          {
                            rank: '3º',
                            bg: '#5EC4E8',
                            text: '#0F3554',
                            h: 'h-12',
                          },
                          {
                            rank: '5º',
                            bg: '#FACB3D',
                            text: '#0F3554',
                            h: 'h-7',
                          },
                        ].map((pillar) => (
                          <div
                            key={pillar.rank}
                            style={{
                              backgroundColor: pillar.bg,
                              color: pillar.text,
                            }}
                            className={`podium-trapezoid flex flex-1 items-start justify-center pt-1.5 font-display text-sm font-bold ${pillar.h}`}
                          >
                            {pillar.rank}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()
              ) : (
                <div>
                  <h2 className="font-display text-3xl font-bold text-[#0F3554] sm:text-4xl">
                    Pódio Final!
                  </h2>
                  <p className="mt-1 text-sm font-semibold text-[#1D4E78]">
                    Quem melhor leu a mente da galera?
                  </p>

                  {/* Visual Stepped Competitive Podium (2º, 1º, 3º) */}
                  <div className="mx-auto mt-7 flex max-w-lg items-end justify-center gap-2.5 sm:gap-4">
                    {[
                      {
                        player: sortedPlayersByScore[1],
                        rank: '2º',
                        bg: '#B8D959',
                        text: '#0F3554',
                        height: 'h-24 sm:h-28',
                      },
                      {
                        player: sortedPlayersByScore[0],
                        rank: '1º',
                        bg: '#F06EAA',
                        text: '#FFFFFF',
                        height: 'h-32 sm:h-36',
                      },
                      {
                        player: sortedPlayersByScore[2],
                        rank: '3º',
                        bg: '#5EC4E8',
                        text: '#0F3554',
                        height: 'h-20 sm:h-24',
                      },
                    ]
                      .filter((item) => Boolean(item.player))
                      .map((item, idx) => {
                        const p = item.player!;
                        const isChamp = item.rank === '1º';
                        return (
                          <motion.div
                            key={p.id}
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
                                <span className="absolute -top-3.5 left-1/2 flex h-6 w-6 -translate-x-1/2 items-center justify-center rounded-full border-2 border-[#0F3554] bg-[#FACB3D] text-[#0F3554] shadow-[0_2px_0_#0F3554]">
                                  <HugeiconsIcon
                                    icon={CrownIcon}
                                    size={12}
                                    strokeWidth={2.5}
                                  />
                                </span>
                              )}
                              <div
                                style={{ backgroundColor: p.avatarColor }}
                                className={`flex items-center justify-center rounded-2xl border-[2.5px] border-[#0F3554] font-display font-bold text-white shadow-[0_4px_0_#0F3554] ${
                                  isChamp
                                    ? 'h-16 w-16 text-2xl sm:h-18 sm:w-18'
                                    : 'h-13 w-13 text-xl sm:h-14 sm:w-14'
                                }`}
                              >
                                {p.avatarEmoji ||
                                  p.name.slice(0, 1).toUpperCase()}
                              </div>
                            </div>
                            <span className="mb-2 max-w-[110px] truncate text-xs font-extrabold text-[#0F3554] sm:text-sm">
                              {p.name}
                            </span>
                            <div
                              style={{
                                backgroundColor: item.bg,
                                color: item.text,
                              }}
                              className={`podium-trapezoid flex w-full flex-col items-center justify-start pt-3 font-display ${item.height}`}
                            >
                              <span className="text-xl leading-none font-bold sm:text-2xl">
                                {item.rank}
                              </span>
                              <span className="mt-1 rounded-full bg-white/85 px-2.5 py-0.5 text-[11px] font-extrabold text-[#0F3554] tabular-nums">
                                {p.score} pts
                              </span>
                            </div>
                          </motion.div>
                        );
                      })}
                  </div>

                  {/* Remaining Players (4º+) */}
                  {sortedPlayersByScore.length > 3 && (
                    <div className="mx-auto mt-4 mb-5 flex max-w-lg flex-wrap justify-center gap-2">
                      {sortedPlayersByScore.slice(3).map((p, idx) => (
                        <div
                          key={p.id}
                          className="inline-flex items-center gap-2 rounded-full border-2 border-[#0F3554]/15 bg-[#FFF8F9] px-3 py-1.5 text-xs font-extrabold text-[#0F3554]"
                        >
                          <span className="font-display text-[#C94483] tabular-nums">
                            {idx + 4}º
                          </span>
                          <span>{p.name}</span>
                          <span className="rounded-full bg-[#FACB3D] px-2 py-0.5 font-display text-[11px] tabular-nums">
                            {p.score} pts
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

          {/* DESTAQUES DA PARTIDA */}
          {matchAwards.length > 0 && (
            <section className="ranking-panel rounded-3xl p-4 sm:p-5">
              <h3 className="mb-3 font-display text-sm font-bold tracking-wide text-[#0F3554] uppercase">
                Destaques da Partida
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {matchAwards.map((award) => (
                  <div
                    key={award.id}
                    style={{ backgroundColor: award.softBg }}
                    className="flex flex-col justify-between rounded-2xl border-2 border-[#0F3554] p-3.5 text-left shadow-[0_3px_0_#0F3554]"
                  >
                    <span
                      style={{ color: award.accent }}
                      className="text-[10px] font-extrabold tracking-wider uppercase"
                    >
                      {award.label}
                    </span>
                    <p className="mt-1 font-display text-base leading-snug font-bold text-[#0F3554]">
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

          {/* RESUMO DAS RODADAS */}
          {room.history.length > 0 && (
            <section className="ranking-panel rounded-3xl p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold tracking-wide text-[#0F3554] uppercase">
                  Resumo das Rodadas
                </h3>
                <span className="text-xs font-extrabold text-[#1D4E78]/75 tabular-nums">
                  {room.history.length}{' '}
                  {room.history.length === 1 ? 'rodada' : 'rodadas'}
                </span>
              </div>

              <div className="grid max-h-72 grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
                {room.history.map((entry) => {
                  const topCard = entry.cards.find(
                    (c) => c.id === entry.secretOrder[0],
                  );
                  const bottomCard = entry.cards.find(
                    (c) => c.id === entry.secretOrder[4],
                  );
                  return (
                    <div
                      key={entry.roundNumber}
                      className="rounded-2xl border-2 border-[#0F3554]/12 bg-[#FFF8F9] p-3 text-xs"
                    >
                      <div className="flex items-center justify-between font-extrabold text-[#0F3554]">
                        <span>
                          Rodada {entry.roundNumber} • {entry.rankerName}
                        </span>
                        <span className="rounded-full border border-[#0F3554]/20 bg-[#B8D959] px-2 py-0.5 font-display text-[11px] tabular-nums">
                          {entry.hits}/{entry.maxHits}
                        </span>
                      </div>
                      <div className="mt-2.5 space-y-1.5 font-semibold text-[#1D4E78]">
                        <div className="flex items-start gap-2">
                          <span className="shrink-0 rounded-md border border-[#0F3554] bg-[#F06EAA] px-1.5 py-0.5 font-display text-[10px] font-bold text-white">
                            1º
                          </span>
                          <strong className="leading-snug text-[#0F3554]">
                            {topCard?.text}
                          </strong>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="shrink-0 rounded-md border border-[#0F3554] bg-[#FACB3D] px-1.5 py-0.5 font-display text-[10px] font-bold text-[#0F3554]">
                            5º
                          </span>
                          <strong className="leading-snug text-[#0F3554]">
                            {bottomCard?.text}
                          </strong>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* FLOATING SPATIAL ACTION DOCK */}
          <footer className="sticky bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 w-full pt-1">
            <div className="grid grid-cols-[1fr_auto] items-center gap-2 rounded-[1.75rem] border-[2.5px] border-[#0F3554] bg-white/95 px-2.5 pt-2.5 pb-3.5 shadow-[0_16px_36px_-10px_rgba(15,53,84,0.28),0_4px_0_#0F3554] backdrop-blur-md sm:flex sm:flex-nowrap sm:gap-3 sm:px-3">
              {isHost && (
                <button
                  type="button"
                  onClick={onRestart}
                  className="btn-party-primary col-span-2 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-5 font-display text-sm font-bold whitespace-nowrap sm:order-2 sm:col-span-1 sm:w-auto sm:flex-1 sm:text-base"
                >
                  <HugeiconsIcon
                    icon={RefreshIcon}
                    size={19}
                    strokeWidth={2.4}
                    className="shrink-0"
                  />
                  Jogar Novamente
                </button>
              )}

              <button
                type="button"
                onClick={handleOpenShareModal}
                className="btn-party-lime inline-flex h-12 min-w-0 cursor-pointer items-center justify-center gap-2 rounded-2xl px-4 font-display text-sm font-bold whitespace-nowrap sm:order-1 sm:flex-none sm:px-5 sm:text-base"
              >
                <HugeiconsIcon
                  icon={SparklesIcon}
                  size={18}
                  strokeWidth={2.4}
                  className="shrink-0"
                />
                Compartilhar Pódio
              </button>

              <button
                type="button"
                onClick={onLeave}
                className="btn-party-sky inline-flex h-12 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-2xl px-5 font-display text-sm font-bold whitespace-nowrap sm:order-3 sm:text-base"
              >
                Início
              </button>
            </div>
          </footer>
        </motion.main>
      )}

      {/* Share Podium Card Modal */}
      <AnimatePresence>
        {sharePreviewUrl && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setSharePreviewUrl(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F3554]/55 p-4 backdrop-blur-sm"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="share-modal-title"
              initial={{ opacity: 0, scale: 0.94, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 8 }}
              transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="ranking-panel relative flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-3xl p-5"
            >
              <button
                type="button"
                onClick={() => setSharePreviewUrl(null)}
                aria-label="Fechar compartilhamento"
                className="press-tactile absolute top-3.5 right-3.5 z-10 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#FCE4EC] text-[#0F3554] hover:bg-[#F06EAA] hover:text-white"
              >
                <HugeiconsIcon
                  icon={Cancel01Icon}
                  size={16}
                  strokeWidth={2.4}
                />
              </button>

              <h3
                id="share-modal-title"
                className="font-display text-lg font-bold text-[#0F3554]"
              >
                Compartilhar Resultado
              </h3>
              <p className="text-xs font-semibold text-[#1D4E78]/85">
                Pronto para Stories, WhatsApp ou X!
              </p>

              {/* Generated Podium Card Preview */}
              <div className="mt-3 flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-2xl border-2 border-[#0F3554]/15 bg-[#FFF8EA] p-2">
                <img
                  src={sharePreviewUrl}
                  alt="Card do pódio final de O Jogo do Ranking"
                  className="max-h-[48dvh] w-auto rounded-xl object-contain shadow-md"
                />
              </div>

              {/* Primary Share & Copy Image Row */}
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => void handleNativeShare()}
                  className="btn-party-primary inline-flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-2xl px-4 font-display text-xs font-bold whitespace-nowrap sm:text-sm"
                >
                  <HugeiconsIcon
                    icon={SparklesIcon}
                    size={16}
                    strokeWidth={2.4}
                    className="shrink-0"
                  />
                  Compartilhar
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyShareImage()}
                  className="btn-party-lime inline-flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-2xl px-4 font-display text-xs font-bold whitespace-nowrap sm:text-sm"
                >
                  <HugeiconsIcon
                    icon={imageCopied ? CheckmarkCircle02Icon : Copy01Icon}
                    size={15}
                    strokeWidth={2.4}
                    className="shrink-0"
                  />
                  {imageCopied ? 'PNG Copiado!' : 'Copiar PNG'}
                </button>
              </div>

              {/* Direct Social Network & Download Buttons */}
              <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <button
                  type="button"
                  onClick={() => openSocialShare('whatsapp')}
                  className="press-tactile cursor-pointer rounded-xl border-2 border-[#0F3554] bg-[#DCF8C6] py-2 font-display text-xs font-bold text-[#0F3554] shadow-[0_2px_0_#0F3554] hover:brightness-95"
                >
                  WhatsApp
                </button>
                <button
                  type="button"
                  onClick={() => openSocialShare('x')}
                  className="press-tactile cursor-pointer rounded-xl border-2 border-[#0F3554] bg-[#0F3554] py-2 font-display text-xs font-bold text-white shadow-[0_2px_0_#0F3554] hover:brightness-110"
                >
                  Postar no X
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadResultCard(room, finalAffinityBadge, matchAwards)
                  }
                  className="btn-party-sky cursor-pointer rounded-xl py-2 font-display text-xs font-bold"
                >
                  Baixar PNG
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyShareCaption()}
                  className="btn-party-white inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl py-2 font-display text-xs font-bold"
                >
                  <HugeiconsIcon
                    icon={captionCopied ? CheckmarkCircle02Icon : Copy01Icon}
                    size={13}
                    strokeWidth={2.4}
                  />
                  {captionCopied ? 'Copiado!' : 'Texto'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
