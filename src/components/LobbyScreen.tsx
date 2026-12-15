import type React from 'react';
import { useState } from 'react';

import {
  Add01Icon,
  Award01Icon,
  Cancel01Icon,
  CheckmarkCircle02Icon,
  Copy01Icon,
  CrownIcon,
  Delete02Icon,
  Logout01Icon,
  PlayIcon,
  QrCodeIcon,
  UserGroupIcon,
} from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { AnimatePresence, motion } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';

import { ALL_THEME_CARDS, DECK_META } from '@/data/decks';
import type { DeckId, RoomConfig, RoomState, ScoringMode } from '@/types/game';

import { RankingLogo } from './RankingLogo';

interface LobbyScreenProps {
  room: RoomState;
  isHost: boolean;
  isDemoMode: boolean;
  onUpdateConfig: (partial: Partial<RoomConfig>) => void;
  onAddBot: () => void;
  onRemoveBot: (botId: string) => void;
  onStartGame: () => void;
  onLeave: () => void;
  onDeleteRoom: () => void;
}

const ROUND_OPTIONS = [
  { value: 0, label: '1 por pessoa' },
  { value: 4, label: '4 rodadas' },
  { value: 6, label: '6 rodadas' },
  { value: 8, label: '8 rodadas' },
  { value: 10, label: '10 rodadas' },
];

const PRESET_ROUND_VALUES = new Set(ROUND_OPTIONS.map((opt) => opt.value));
const MIN_CUSTOM_ROUNDS = 1;
const MAX_CUSTOM_ROUNDS = 30;

export const LobbyScreen: React.FC<LobbyScreenProps> = ({
  room,
  isHost,
  isDemoMode,
  onUpdateConfig,
  onAddBot,
  onRemoveBot,
  onStartGame,
  onLeave,
  onDeleteRoom,
}) => {
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [customOpen, setCustomOpen] = useState(
    () => !PRESET_ROUND_VALUES.has(room.config.maxRounds),
  );

  const isCustomRounds =
    customOpen || !PRESET_ROUND_VALUES.has(room.config.maxRounds);

  const setClampedCustomRounds = (nextValue: number) => {
    if (!isHost || Number.isNaN(nextValue)) return;
    const clamped = Math.min(
      MAX_CUSTOM_ROUNDS,
      Math.max(MIN_CUSTOM_ROUNDS, Math.round(nextValue)),
    );
    onUpdateConfig({ maxRounds: clamped });
  };

  const inviteUrl = `${window.location.origin}/r/${room.code}`;
  const canStart = room.players.length >= 2;

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  const toggleDeck = (deckId: DeckId) => {
    if (!isHost) return;
    const exists = room.config.decks.includes(deckId);
    if (exists && room.config.decks.length === 1) return;
    const nextDecks = exists
      ? room.config.decks.filter((d) => d !== deckId)
      : [...room.config.decks, deckId];
    onUpdateConfig({ decks: nextDecks });
  };

  const setScoringMode = (scoringMode: ScoringMode) => {
    if (!isHost) return;
    onUpdateConfig({ scoringMode });
  };

  return (
    <div className="safe-screen mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 py-5 sm:py-8">
      {/* Compact Header with Inline Room Code Ticket */}
      <header className="ranking-panel flex flex-wrap items-center justify-between gap-3 rounded-3xl px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-3">
          <RankingLogo size="sm" />
          <div className="flex items-center gap-2 rounded-2xl border-2 border-[#0F3554] bg-[#FFF8EA] px-3 py-1.5 shadow-[0_2px_0_#0F3554]">
            <span className="text-[10px] font-extrabold tracking-wider text-[#C94483] uppercase">
              Sala
            </span>
            <span className="font-display text-base font-bold tracking-[0.16em] text-[#0F3554] tabular-nums">
              {room.code}
            </span>
          </div>
          {isDemoMode && (
            <span className="rounded-full border-2 border-[#0F3554] bg-[#B8D959] px-3 py-1 font-display text-xs font-bold text-[#0F3554]">
              MODO DEMO
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isDemoMode && (
            <>
              <button
                type="button"
                onClick={handleCopyInvite}
                className="btn-party-sky inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 font-display text-xs font-bold"
              >
                <HugeiconsIcon
                  icon={copied ? CheckmarkCircle02Icon : Copy01Icon}
                  size={15}
                  strokeWidth={2.4}
                />
                {copied ? 'Copiado!' : 'Copiar Link'}
              </button>
              <button
                type="button"
                onClick={() => setShowQr(true)}
                className="btn-party-white inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 font-display text-xs font-bold"
              >
                <HugeiconsIcon icon={QrCodeIcon} size={15} strokeWidth={2.4} />
                QR
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onLeave}
            className="press-tactile inline-flex cursor-pointer items-center gap-1.5 rounded-xl border-2 border-[#0F3554]/20 bg-white px-3 py-2 text-xs font-extrabold text-[#0F3554] hover:border-[#0F3554]"
          >
            <HugeiconsIcon icon={Logout01Icon} size={15} strokeWidth={2.3} />
            Sair
          </button>

          {isHost && !isDemoMode && (
            <button
              type="button"
              onClick={onDeleteRoom}
              className="press-tactile inline-flex cursor-pointer items-center gap-1.5 rounded-xl border-2 border-[#F06EAA]/40 bg-[#FDE3F0] px-3 py-2 text-xs font-extrabold text-[#9E245E] hover:bg-[#F06EAA] hover:text-white"
            >
              <HugeiconsIcon icon={Delete02Icon} size={15} strokeWidth={2.3} />
              Encerrar
            </button>
          )}
        </div>
      </header>

      {/* Horizontal Tabletop Players Strip */}
      <section className="ranking-panel rounded-3xl p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HugeiconsIcon
              icon={UserGroupIcon}
              size={20}
              strokeWidth={2.3}
              className="text-[#F06EAA]"
            />
            <h2 className="font-display text-lg font-bold text-[#0F3554]">
              Mesa de Jogadores ({room.players.length}/10)
            </h2>
          </div>

          {isDemoMode && room.players.length < 10 && (
            <button
              type="button"
              onClick={onAddBot}
              className="btn-party-lime inline-flex cursor-pointer items-center gap-1 rounded-xl px-3 py-1.5 font-display text-xs font-bold"
            >
              <HugeiconsIcon icon={Add01Icon} size={14} strokeWidth={2.5} />
              Adicionar Bot
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2.5">
          {room.players.map((player) => (
            <motion.div
              key={player.id}
              layout="position"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
              className="flex items-center gap-2.5 rounded-2xl border-2 border-[#0F3554]/15 bg-[#FFF8F9] py-2 pr-3 pl-2"
            >
              <div
                style={{ backgroundColor: player.avatarColor }}
                className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#0F3554] font-display text-sm font-bold text-white shadow-[0_2px_0_#0F3554]"
              >
                {player.name.slice(0, 1).toUpperCase()}
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-sm font-extrabold text-[#0F3554]">
                  {player.name}
                </span>
                {player.isHost && (
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-[#FACB3D] px-2 py-0.5 text-[10px] font-extrabold text-[#0F3554]">
                    <HugeiconsIcon
                      icon={CrownIcon}
                      size={11}
                      strokeWidth={2.4}
                    />
                    Host
                  </span>
                )}
                {player.isBot && (
                  <span className="rounded-full bg-[#DFF5FD] px-2 py-0.5 text-[10px] font-extrabold text-[#2486AB]">
                    BOT
                  </span>
                )}
              </div>

              {isDemoMode && player.isBot && room.players.length > 2 && (
                <button
                  type="button"
                  onClick={() => onRemoveBot(player.id)}
                  aria-label={`Remover ${player.name}`}
                  className="press-tactile ml-1 flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg text-[#0F3554]/50 hover:bg-[#FDE3F0] hover:text-[#C94483]"
                >
                  <HugeiconsIcon
                    icon={Cancel01Icon}
                    size={14}
                    strokeWidth={2.5}
                  />
                </button>
              )}
            </motion.div>
          ))}
        </div>

        {room.players.length < 2 && (
          <p className="mt-3 rounded-2xl bg-[#FEF5D1] p-2.5 text-center text-xs font-bold text-[#8A6500]">
            Aguardando pelo menos 2 jogadores para começar a partida.
          </p>
        )}
      </section>

      {/* Tabletop Deck Configuration */}
      <section className="ranking-panel rounded-3xl p-5 sm:p-6">
        {/* 3 Iridescent Theme Deck Cards */}
        <div>
          <h2 className="mb-3 font-display text-base font-bold text-[#0F3554]">
            Baralhos de Temas na Mesa
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {DECK_META.map((deck, idx) => {
              const selected = room.config.decks.includes(deck.id);
              const count = ALL_THEME_CARDS.filter(
                (c) => c.deck === deck.id,
              ).length;
              const isCool = idx % 2 === 0;

              return (
                <button
                  key={deck.id}
                  type="button"
                  disabled={!isHost}
                  onClick={() => toggleDeck(deck.id)}
                  className={`press-tactile relative cursor-pointer overflow-hidden rounded-2xl p-4 text-left disabled:cursor-default ${
                    isCool ? 'theme-card-cool' : 'theme-card-warm'
                  } ${
                    selected
                      ? 'ring-4 ring-[#0F3554]/18'
                      : 'opacity-55 grayscale-[0.25] hover:opacity-90'
                  }`}
                >
                  <div
                    className={`pointer-events-none absolute inset-0 ${
                      isCool ? 'theme-card-inner-cool' : 'theme-card-inner-warm'
                    }`}
                  />
                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <span className="font-display text-base font-bold text-[#0F3554] italic">
                      {deck.name}
                    </span>
                    <span
                      style={{ backgroundColor: deck.accent }}
                      className="rounded-full border-2 border-[#0F3554] px-2.5 py-0.5 font-display text-[11px] font-bold text-white"
                    >
                      {count}
                    </span>
                  </div>
                  <p className="relative z-10 mt-1.5 text-xs leading-snug font-semibold text-[#0F3554]/80">
                    {deck.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Mode & Duration Row */}
        <div className="mt-6 grid grid-cols-1 gap-5 border-t-2 border-[#0F3554]/10 pt-5 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h2 className="mb-2.5 font-display text-base font-bold text-[#0F3554]">
              Modo de Jogo
            </h2>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                disabled={!isHost}
                onClick={() => setScoringMode('coop')}
                className={`press-tactile cursor-pointer rounded-2xl border-2 p-3.5 text-left disabled:cursor-default ${
                  room.config.scoringMode === 'coop'
                    ? 'border-[#0F3554] bg-[#FDE3F0] shadow-[0_3px_0_#0F3554]'
                    : 'border-[#0F3554]/15 bg-white hover:border-[#0F3554]/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-[#0F3554]">
                    <HugeiconsIcon
                      icon={UserGroupIcon}
                      size={16}
                      strokeWidth={2.4}
                    />
                    Cooperativo
                  </span>
                  <span className="rounded-full bg-[#F06EAA] px-2 py-0.5 text-[10px] font-extrabold text-white">
                    Clássico
                  </span>
                </div>
                <p className="mt-1 text-xs font-semibold text-[#0F3554]/75">
                  Todos debatem e montam juntos o ranking do Ranqueador.
                </p>
              </button>

              <button
                type="button"
                disabled={!isHost}
                onClick={() => setScoringMode('competitive')}
                className={`press-tactile cursor-pointer rounded-2xl border-2 p-3.5 text-left disabled:cursor-default ${
                  room.config.scoringMode === 'competitive'
                    ? 'border-[#0F3554] bg-[#DFF5FD] shadow-[0_3px_0_#0F3554]'
                    : 'border-[#0F3554]/15 bg-white hover:border-[#0F3554]/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-[#0F3554]">
                    <HugeiconsIcon
                      icon={Award01Icon}
                      size={16}
                      strokeWidth={2.4}
                    />
                    Competitivo
                  </span>
                  <span className="rounded-full bg-[#5EC4E8] px-2 py-0.5 text-[10px] font-extrabold text-[#0F3554]">
                    Placar
                  </span>
                </div>
                <p className="mt-1 text-xs font-semibold text-[#0F3554]/75">
                  Cada pessoa envia seu palpite secreto e disputa pontos.
                </p>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <h2 className="mb-2.5 font-display text-base font-bold text-[#0F3554]">
              Duração da Partida
            </h2>
            <div className="flex flex-wrap gap-2">
              {ROUND_OPTIONS.map((opt) => {
                const active =
                  !isCustomRounds && room.config.maxRounds === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={!isHost}
                    onClick={() => {
                      setCustomOpen(false);
                      onUpdateConfig({ maxRounds: opt.value });
                    }}
                    className={`press-tactile cursor-pointer rounded-xl border-2 px-3.5 py-2 font-display text-xs font-bold disabled:cursor-default ${
                      active
                        ? 'border-[#0F3554] bg-[#FACB3D] text-[#0F3554] shadow-[0_2px_0_#0F3554]'
                        : 'border-[#0F3554]/15 bg-white text-[#0F3554]/75 hover:border-[#0F3554]/40'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}

              <button
                type="button"
                disabled={!isHost}
                onClick={() => {
                  setCustomOpen(true);
                  if (PRESET_ROUND_VALUES.has(room.config.maxRounds)) {
                    const fallback =
                      room.config.maxRounds > 0 ? room.config.maxRounds : 12;
                    onUpdateConfig({ maxRounds: fallback });
                  }
                }}
                className={`press-tactile cursor-pointer rounded-xl border-2 px-3.5 py-2 font-display text-xs font-bold disabled:cursor-default ${
                  isCustomRounds
                    ? 'border-[#0F3554] bg-[#FACB3D] text-[#0F3554] shadow-[0_2px_0_#0F3554]'
                    : 'border-[#0F3554]/15 bg-white text-[#0F3554]/75 hover:border-[#0F3554]/40'
                }`}
              >
                {isCustomRounds && !isHost
                  ? `Personalizado (${room.config.maxRounds})`
                  : 'Personalizado'}
              </button>
            </div>

            {isCustomRounds && isHost && (
              <div className="mt-3 flex items-center gap-2 rounded-2xl border-2 border-[#0F3554]/15 bg-[#FFF8EA] px-3 py-2">
                <span className="text-xs font-extrabold text-[#1D4E78]">
                  Rodadas:
                </span>
                <div className="ml-auto flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={room.config.maxRounds <= MIN_CUSTOM_ROUNDS}
                    onClick={() =>
                      setClampedCustomRounds(room.config.maxRounds - 1)
                    }
                    aria-label="Diminuir rodadas"
                    className="press-tactile flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border-2 border-[#0F3554] bg-white font-display text-base font-bold text-[#0F3554] shadow-[0_2px_0_#0F3554] disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    min={MIN_CUSTOM_ROUNDS}
                    max={MAX_CUSTOM_ROUNDS}
                    value={room.config.maxRounds || MIN_CUSTOM_ROUNDS}
                    onChange={(e) =>
                      setClampedCustomRounds(Number(e.target.value))
                    }
                    aria-label="Quantidade personalizada de rodadas"
                    className="h-8 w-14 rounded-xl border-2 border-[#0F3554]/25 bg-white text-center font-display text-sm font-bold text-[#0F3554] tabular-nums focus:border-[#F06EAA] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={room.config.maxRounds >= MAX_CUSTOM_ROUNDS}
                    onClick={() =>
                      setClampedCustomRounds(room.config.maxRounds + 1)
                    }
                    aria-label="Aumentar rodadas"
                    className="press-tactile flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border-2 border-[#0F3554] bg-white font-display text-base font-bold text-[#0F3554] shadow-[0_2px_0_#0F3554] disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    +
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Launch Bar */}
        <div className="mt-6 border-t-2 border-[#0F3554]/10 pt-5">
          {isHost ? (
            <button
              type="button"
              disabled={!canStart}
              onClick={onStartGame}
              className="btn-party-primary flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl py-4 font-display text-lg font-bold disabled:cursor-not-allowed disabled:opacity-50"
            >
              <HugeiconsIcon icon={PlayIcon} size={22} strokeWidth={2.4} />
              Começar O Jogo do Ranking!
            </button>
          ) : (
            <div className="rounded-2xl bg-[#FDE3F0] py-3.5 text-center font-display text-sm font-bold text-[#9E245E]">
              Aguardando o Host iniciar a partida...
            </div>
          )}
        </div>
      </section>

      {/* QR Code Modal */}
      <AnimatePresence>
        {showQr && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setShowQr(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F3554]/45 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="ranking-panel relative w-full max-w-xs rounded-3xl p-6 text-center"
            >
              <button
                type="button"
                onClick={() => setShowQr(false)}
                aria-label="Fechar QR Code"
                className="press-tactile absolute top-3.5 right-3.5 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#FCE4EC] text-[#0F3554] hover:bg-[#F06EAA] hover:text-white"
              >
                <HugeiconsIcon
                  icon={Cancel01Icon}
                  size={16}
                  strokeWidth={2.4}
                />
              </button>
              <h3 className="font-display text-lg font-bold text-[#0F3554]">
                Escaneie para entrar
              </h3>
              <p className="mt-1 font-display text-xl font-bold tracking-[0.2em] text-[#F06EAA] tabular-nums">
                {room.code}
              </p>
              <div className="mx-auto mt-4 inline-block rounded-2xl border-2 border-[#0F3554]/15 bg-white p-4">
                <QRCodeSVG value={inviteUrl} size={184} fgColor="#0F3554" />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
