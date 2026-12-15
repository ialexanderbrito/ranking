import type React from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';

import {
  ArrowRight01Icon,
  CancelCircleIcon,
  ChampionIcon,
  CheckmarkCircle02Icon,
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
import { motion } from 'motion/react';

import { PODIUM_META } from '@/data/decks';
import type { AffinityIconKey } from '@/lib/gameEngine';
import { countExactMatches, getAffinityBadge } from '@/lib/gameEngine';
import { gameSounds } from '@/lib/soundEffects';
import type { RoomState } from '@/types/game';

import { RankingLogo } from './RankingLogo';
import { RankingOrderBuilder } from './RankingOrderBuilder';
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
  const [muted, setMuted] = useState(false);
  const [showSecretPreview, setShowSecretPreview] = useState(false);

  const round = room.currentRound;
  const roundKey = round ? `${round.number}-${round.startedAt}` : 'none';

  const [localOrder, setLocalOrder] = useState<string[]>(() =>
    round ? round.cards.map((c) => c.id) : [],
  );
  const [lastSyncedRoundKey, setLastSyncedRoundKey] = useState(roundKey);

  if (round && roundKey !== lastSyncedRoundKey) {
    setLastSyncedRoundKey(roundKey);
    setLocalOrder(round.cards.map((c) => c.id));
    setShowSecretPreview(false);
  }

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
    onSubmitSecretRanking(localOrder);
  };

  const handleSendCompetitiveGuess = () => {
    if (localOrder.length !== 5) return;
    gameSounds.playLockIn(muted);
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
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMuted((prev) => !prev)}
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
            className="press-tactile inline-flex cursor-pointer items-center gap-1.5 rounded-xl border-2 border-[#0F3554]/20 bg-white px-3 py-2 text-xs font-extrabold text-[#0F3554] hover:border-[#0F3554]"
          >
            <HugeiconsIcon icon={Logout01Icon} size={15} strokeWidth={2.3} />
            Sair
          </button>

          {isHost && (
            <button
              type="button"
              onClick={onDeleteRoom}
              aria-label="Encerrar sala"
              className="press-tactile inline-flex cursor-pointer items-center gap-1 rounded-xl border-2 border-[#F06EAA]/40 bg-[#FDE3F0] px-3 py-2 text-xs font-extrabold text-[#9E245E] hover:bg-[#F06EAA] hover:text-white"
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
          {isRanker ? (
            <div className="ranking-panel rounded-3xl p-5 sm:p-7">
              <div className="mb-5 text-center">
                <span className="inline-block rounded-full border-2 border-[#0F3554] bg-[#FACB3D] px-3.5 py-1 font-display text-xs font-bold text-[#0F3554]">
                  SUA VEZ DE SER O RANQUEADOR
                </span>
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

              <button
                type="button"
                onClick={handleLockSecret}
                className="btn-party-primary mt-6 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl py-4 font-display text-base font-bold sm:text-lg"
              >
                <HugeiconsIcon
                  icon={CheckmarkCircle02Icon}
                  size={22}
                  strokeWidth={2.4}
                />
                Confirmar Meu Ranking Secreto
              </button>
            </div>
          ) : (
            <div className="ranking-panel rounded-3xl p-5 text-center sm:p-7">
              <div
                className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#0F3554] font-display text-2xl font-bold text-white shadow-[0_3px_0_#0F3554]"
                style={{ backgroundColor: ranker?.avatarColor ?? '#F06EAA' }}
              >
                {ranker?.name.slice(0, 1).toUpperCase() ?? '?'}
              </div>

              <h2 className="font-display text-2xl font-bold text-[#0F3554]">
                {ranker?.name} está montando o ranking...
              </h2>
              <p className="mt-1 text-sm font-semibold text-[#1D4E78]/85">
                Já vão debatendo os 5 temas desta rodada. Qual será o{' '}
                <strong className="text-[#C94483]">1º lugar</strong> e o{' '}
                <strong className="text-[#B88700]">5º lugar</strong>?
              </p>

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

              <div className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#FDE3F0] px-4 py-2 text-xs font-extrabold text-[#9E245E]">
                <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#F06EAA]" />
                Aguardando {ranker?.name} confirmar a ordem secreta...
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
          {isRanker ? (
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

              {/* Toggleable Secret Order Peek */}
              <div className="mb-5 rounded-2xl border-2 border-dashed border-[#0F3554]/20 bg-white/80 p-3.5">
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
                    : 'Espiar meu ranking secreto (cuidado se estiver compartilhando tela)'}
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

              {isCoop ? (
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
              ) : (
                <>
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
          )}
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
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
          className="mx-auto w-full max-w-2xl"
        >
          <div className="ranking-panel rounded-3xl p-6 text-center sm:p-8">
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#0F3554] bg-[#FACB3D] px-4 py-1 font-display text-xs font-bold text-[#0F3554]">
              <HugeiconsIcon icon={CrownIcon} size={15} strokeWidth={2.4} />
              FIM DE JOGO
            </span>

            {isCoop ? (
              (() => {
                const pct =
                  room.teamMaxScore > 0
                    ? Math.round((room.teamScore / room.teamMaxScore) * 100)
                    : 0;
                const badge = getAffinityBadge(pct);
                const AffinityIcon = AFFINITY_ICON_MAP[badge.iconKey];
                return (
                  <div className="mt-5">
                    <div
                      style={{
                        backgroundColor: badge.softBg,
                        color: badge.accent,
                      }}
                      className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#0F3554] shadow-[0_3px_0_#0F3554]"
                    >
                      <HugeiconsIcon
                        icon={AffinityIcon}
                        size={32}
                        strokeWidth={2.3}
                      />
                    </div>
                    <h2 className="mt-3 font-display text-3xl font-bold text-[#0F3554]">
                      {badge.title}
                    </h2>
                    <p className="mt-1 text-sm font-semibold text-[#1D4E78]">
                      {badge.subtitle}
                    </p>

                    <div className="mx-auto mt-5 inline-flex flex-col items-center rounded-3xl border-2 border-[#0F3554] bg-[#FDE3F0] px-8 py-4 shadow-[0_4px_0_#0F3554]">
                      <span className="font-display text-5xl font-bold text-[#C94483] tabular-nums">
                        {pct}%
                      </span>
                      <span className="mt-1 text-xs font-extrabold text-[#0F3554] tabular-nums">
                        {room.teamScore} acertos de {room.teamMaxScore} posições
                      </span>
                    </div>
                  </div>
                );
              })()
            ) : (
              <div className="mt-5">
                <h2 className="font-display text-3xl font-bold text-[#0F3554]">
                  Pódio Final!
                </h2>
                <p className="mt-1 text-sm font-semibold text-[#1D4E78]">
                  Quem melhor leu a mente da galera?
                </p>

                <div className="mt-6 space-y-2.5 text-left">
                  {sortedPlayersByScore.map((p, idx) => {
                    const slot = PODIUM_META[Math.min(idx, 4)];
                    return (
                      <div
                        key={p.id}
                        className="flex items-center justify-between rounded-2xl border-2 border-[#0F3554] bg-white px-4 py-3 shadow-[0_3px_0_#0F3554]"
                      >
                        <div className="flex items-center gap-3">
                          <span
                            style={{
                              backgroundColor: slot.bg,
                              color: slot.textOnBg,
                            }}
                            className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#0F3554] font-display text-base font-bold tabular-nums"
                          >
                            {idx + 1}º
                          </span>
                          <span className="font-display text-lg font-bold text-[#0F3554]">
                            {p.name}
                          </span>
                        </div>
                        <span className="rounded-full border-2 border-[#0F3554] bg-[#FACB3D] px-3.5 py-1 font-display text-sm font-bold text-[#0F3554] tabular-nums">
                          {p.score} pts
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Round History Recap */}
            {room.history.length > 0 && (
              <div className="mt-6 text-left">
                <h3 className="mb-2.5 text-center font-display text-sm font-bold tracking-wider text-[#1D4E78] uppercase">
                  Resumo das Rodadas
                </h3>
                <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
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
                        className="rounded-2xl border border-[#0F3554]/15 bg-[#FFF8F9] p-3 text-xs"
                      >
                        <div className="flex items-center justify-between font-extrabold text-[#0F3554]">
                          <span>
                            Rodada {entry.roundNumber} • {entry.rankerName}
                          </span>
                          <span className="rounded-full bg-[#B8D959] px-2 py-0.5 text-[11px] tabular-nums">
                            {entry.hits}/{entry.maxHits} acertos
                          </span>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-semibold text-[#1D4E78]">
                          <span className="inline-flex items-center gap-1.5">
                            <span className="rounded-md border border-[#0F3554] bg-[#F06EAA] px-1.5 py-0.5 font-display text-[10px] font-bold text-white">
                              1º
                            </span>
                            <strong className="text-[#0F3554]">
                              {topCard?.text}
                            </strong>
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="rounded-md border border-[#0F3554] bg-[#FACB3D] px-1.5 py-0.5 font-display text-[10px] font-bold text-[#0F3554]">
                              5º
                            </span>
                            <strong className="text-[#0F3554]">
                              {bottomCard?.text}
                            </strong>
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              {isHost && (
                <button
                  type="button"
                  onClick={onRestart}
                  className="btn-party-primary inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl px-6 py-3.5 font-display text-base font-bold"
                >
                  <HugeiconsIcon
                    icon={RefreshIcon}
                    size={20}
                    strokeWidth={2.4}
                  />
                  Jogar Novamente
                </button>
              )}
              <button
                type="button"
                onClick={onLeave}
                className="btn-party-sky inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl px-6 py-3.5 font-display text-base font-bold"
              >
                Voltar ao Início
              </button>
            </div>
          </div>
        </motion.main>
      )}
    </div>
  );
};
