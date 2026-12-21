import type React from 'react';
import { useEffect, useMemo, useState } from 'react';

import {
  Add01Icon,
  Award01Icon,
  Cancel01Icon,
  CheckmarkCircle02Icon,
  Copy01Icon,
  CrownIcon,
  Delete02Icon,
  EyeIcon,
  FireIcon,
  Logout01Icon,
  PlayIcon,
  QrCodeIcon,
  RefreshIcon,
  SparklesIcon,
  Tick02Icon,
  UserGroupIcon,
  ViewOffIcon,
} from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { AnimatePresence, motion } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';

import { ALL_THEME_CARDS, DECK_META, PODIUM_META } from '@/data/decks';
import { loadPlayerPrefs, savePlayerPrefs } from '@/lib/playerPrefs';
import type {
  CardDrawMode,
  DeckId,
  RoomConfig,
  RoomState,
  ScoringMode,
} from '@/types/game';

import { RankingLogo } from './RankingLogo';

interface LobbyScreenProps {
  room: RoomState;
  playerId: string;
  isHost: boolean;
  isDemoMode: boolean;
  onUpdateConfig: (partial: Partial<RoomConfig>) => void;
  onAddBot: () => void;
  onAddLocalPlayer: (name: string) => void;
  onKickPlayer: (targetId: string) => void;
  onShufflePlayers: () => void;
  onTransferHost: (newHostId: string) => void;
  onStartGame: () => void;
  onLeave: () => void;
  onDeleteRoom: () => void;
}

const ROUND_OPTIONS = [
  { value: 0, label: '1 por pessoa' },
  { value: 4, label: '4' },
  { value: 6, label: '6' },
  { value: 8, label: '8' },
  { value: 10, label: '10' },
];

const TIMER_OPTIONS = [
  { value: 0, label: 'Sem timer' },
  { value: 60, label: '60s' },
  { value: 90, label: '90s' },
  { value: 120, label: '120s' },
];

const STAGE_PODIUM_ACCENT = [
  { rank: '4º', bg: '#F48C42', height: 'h-3' },
  { rank: '2º', bg: '#B8D959', height: 'h-5' },
  { rank: '1º', bg: '#F06EAA', height: 'h-7' },
  { rank: '3º', bg: '#5EC4E8', height: 'h-4' },
  { rank: '5º', bg: '#FACB3D', height: 'h-2.5' },
];

const PRESET_ROUND_VALUES = new Set(ROUND_OPTIONS.map((opt) => opt.value));
const MIN_CUSTOM_ROUNDS = 1;
const MAX_CUSTOM_ROUNDS = 30;
const MAX_CUSTOM_CARDS = 25;

export const LobbyScreen: React.FC<LobbyScreenProps> = ({
  room,
  playerId,
  isHost,
  isDemoMode,
  onUpdateConfig,
  onAddBot,
  onAddLocalPlayer,
  onKickPlayer,
  onShufflePlayers,
  onTransferHost,
  onStartGame,
  onLeave,
  onDeleteRoom,
}) => {
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);

  useEffect(() => {
    if (!showQr) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowQr(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showQr]);
  const [streamerMode, setStreamerMode] = useState(
    () => loadPlayerPrefs().streamerMode,
  );
  const drawMode: CardDrawMode = room.config.drawMode ?? 'deck';
  const [localPlayerName, setLocalPlayerName] = useState('');

  const toggleStreamerMode = () => {
    setStreamerMode((prev) => {
      const next = !prev;
      savePlayerPrefs({ streamerMode: next });
      return next;
    });
  };
  const [customCardInput, setCustomCardInput] = useState('');
  const [customOpen, setCustomOpen] = useState(
    () => !PRESET_ROUND_VALUES.has(room.config.maxRounds),
  );

  const isPassAndPlay = Boolean(room.isPassAndPlay);
  const isTvMode = room.mode === 'tv';
  const isLocalOnly = isDemoMode || isPassAndPlay;
  const canAddPlayer = !isLocalOnly || room.players.length < 10;
  const customCards = useMemo(
    () => room.config.customCards ?? [],
    [room.config.customCards],
  );

  const isCustomRounds =
    customOpen || !PRESET_ROUND_VALUES.has(room.config.maxRounds);

  const regularDecks = useMemo(() => DECK_META.filter((d) => !d.isAdult), []);
  const adultDeck = useMemo(() => DECK_META.find((d) => d.isAdult), []);

  const deckStats = useMemo(() => {
    const map = new Map<DeckId, { count: number; sample: string }>();
    for (const deck of DECK_META) {
      const cards = ALL_THEME_CARDS.filter((c) => c.deck === deck.id);
      map.set(deck.id, {
        count: cards.length,
        sample: cards[0]?.text ?? '',
      });
    }
    return map;
  }, []);

  const totalSelectedCards = useMemo(() => {
    const deckTotal = room.config.decks.reduce(
      (sum, id) => sum + (deckStats.get(id)?.count ?? 0),
      0,
    );
    return deckTotal + customCards.length;
  }, [deckStats, room.config.decks, customCards.length]);

  const effectiveRounds =
    room.config.maxRounds === 0
      ? Math.max(room.players.length, 2)
      : room.config.maxRounds;

  const hostPlayer =
    room.players.find((p) => p.id === room.hostId) ??
    room.players.find((p) => p.isHost);
  const inviteUrl = `${window.location.origin}/r/${room.code}`;
  const canStart = room.players.length >= 2;

  const setClampedCustomRounds = (nextValue: number) => {
    if (!isHost || Number.isNaN(nextValue)) return;
    const clamped = Math.min(
      MAX_CUSTOM_ROUNDS,
      Math.max(MIN_CUSTOM_ROUNDS, Math.round(nextValue)),
    );
    onUpdateConfig({ maxRounds: clamped });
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

  const toggleDeck = (deckId: DeckId) => {
    if (!isHost) return;
    const exists = room.config.decks.includes(deckId);
    if (exists && room.config.decks.length === 1 && customCards.length < 5) {
      return;
    }
    const nextDecks = exists
      ? room.config.decks.filter((d) => d !== deckId)
      : [...room.config.decks, deckId];
    onUpdateConfig({ decks: nextDecks });
  };

  const setScoringMode = (scoringMode: ScoringMode) => {
    if (!isHost || isPassAndPlay) return;
    onUpdateConfig({ scoringMode });
  };

  const handleAddLocalPlayerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = localPlayerName.trim();
    if (!clean || (isLocalOnly && room.players.length >= 10)) return;
    onAddLocalPlayer(clean);
    setLocalPlayerName('');
  };

  const handleAddCustomCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isHost) return;
    const clean = customCardInput.trim().slice(0, 70);
    if (!clean || customCards.length >= MAX_CUSTOM_CARDS) return;
    if (customCards.some((c) => c.toLowerCase() === clean.toLowerCase())) {
      setCustomCardInput('');
      return;
    }
    onUpdateConfig({ customCards: [...customCards, clean] });
    setCustomCardInput('');
  };

  const handleRemoveCustomCard = (index: number) => {
    if (!isHost) return;
    const next = customCards.filter((_, idx) => idx !== index);
    onUpdateConfig({ customCards: next });
  };

  let emptySeatToneClass =
    'border-[#0F3554]/25 bg-white/70 text-[#0F3554]/55 group-hover:border-[#0F3554] group-hover:bg-white group-hover:text-[#0F3554]';
  if (!canStart) {
    emptySeatToneClass =
      'border-[#F06EAA] bg-[#FDE3F0]/60 text-[#C94483] group-hover:bg-[#FDE3F0]';
  } else if (isDemoMode && !isPassAndPlay) {
    emptySeatToneClass =
      'border-[#7A9B1E]/60 bg-[#F0F9D4]/65 text-[#6E8F18] group-hover:border-[#0F3554] group-hover:bg-[#F0F9D4]';
  }

  let emptySeatLabel = 'Convidar';
  if (isDemoMode && !isPassAndPlay) {
    emptySeatLabel = 'Add Bot';
  } else if (copied) {
    emptySeatLabel = 'Copiado!';
  }

  let modeSubtitle = 'A ordem dos avatares define quem ranqueia primeiro';
  if (isPassAndPlay) {
    modeSubtitle = 'Modo presencial — 1 aparelho passando pela mesa';
  } else if (isTvMode) {
    modeSubtitle =
      'Modo Telão — o host configura e conduz a partida pelo aparelho dele';
  } else if (isDemoMode) {
    modeSubtitle = 'Teste o ritmo do jogo com bots na mesa';
  }

  let scoringModeDescription =
    'Cada pessoa envia seu palpite secreto e disputa pontos no placar.';
  if (isPassAndPlay) {
    scoringModeDescription =
      'No modo Passa o Celular, todos debatem juntos no mesmo aparelho.';
  } else if (room.config.scoringMode === 'coop') {
    scoringModeDescription =
      'Todos debatem e montam juntos o ranking do Ranqueador.';
  }

  const adultSelected = adultDeck
    ? room.config.decks.includes(adultDeck.id)
    : false;
  const adultCount = adultDeck ? (deckStats.get(adultDeck.id)?.count ?? 0) : 0;

  return (
    <div className="safe-screen mx-auto flex min-h-dvh w-full max-w-4xl flex-col px-4 pt-4 pb-6 sm:px-6 sm:pt-6">
      {/* Floating Minimal Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <RankingLogo size="sm" />
          {isPassAndPlay && (
            <span className="inline-flex items-center gap-1 rounded-full border-2 border-[#0F3554] bg-[#FACB3D] px-2.5 py-0.5 font-display text-[11px] font-bold text-[#0F3554] shadow-[0_2px_0_#0F3554]">
              <HugeiconsIcon icon={UserGroupIcon} size={12} strokeWidth={2.5} />
              PASSA O CELULAR
            </span>
          )}
          {isTvMode && !isPassAndPlay && (
            <span className="inline-flex items-center gap-1 rounded-full border-2 border-[#0F3554] bg-[#F06EAA] px-2.5 py-0.5 font-display text-[11px] font-bold text-white shadow-[0_2px_0_#0F3554]">
              TELÃO
            </span>
          )}
          {isDemoMode && !isPassAndPlay && (
            <span className="inline-flex items-center gap-1 rounded-full border-2 border-[#0F3554] bg-[#B8D959] px-2.5 py-0.5 font-display text-[11px] font-bold text-[#0F3554] shadow-[0_2px_0_#0F3554]">
              <HugeiconsIcon icon={SparklesIcon} size={12} strokeWidth={2.5} />
              DEMO
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleStreamerMode}
            aria-pressed={streamerMode}
            title={
              streamerMode
                ? 'Modo Streamer ativo: código e respostas secretas ocultos na tela'
                : 'Ativar Modo Streamer para compartilhar tela sem dar spoiler'
            }
            className={`press-tactile inline-flex cursor-pointer items-center gap-1.5 rounded-full border-2 px-3 py-1.5 font-display text-xs font-bold shadow-[0_2px_0_#0F3554] ${
              streamerMode
                ? 'border-[#0F3554] bg-[#C83EA3] text-white'
                : 'border-[#0F3554]/25 bg-white text-[#0F3554] hover:border-[#0F3554]'
            }`}
          >
            <HugeiconsIcon
              icon={streamerMode ? ViewOffIcon : EyeIcon}
              size={14}
              strokeWidth={2.4}
            />
            <span>Streamer</span>
          </button>

          <button
            type="button"
            onClick={onLeave}
            className="btn-party-white inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold"
          >
            <HugeiconsIcon icon={Logout01Icon} size={14} strokeWidth={2.4} />
            Sair
          </button>

          {isHost && !isLocalOnly && (
            <button
              type="button"
              onClick={onDeleteRoom}
              className="press-tactile inline-flex cursor-pointer items-center gap-1.5 rounded-full border-2 border-[#0F3554] bg-[#FDE3F0] px-3.5 py-1.5 text-xs font-extrabold text-[#9E245E] shadow-[0_2px_0_#0F3554] hover:bg-[#F06EAA] hover:text-white"
            >
              <HugeiconsIcon icon={Delete02Icon} size={14} strokeWidth={2.4} />
              Encerrar
            </button>
          )}
        </div>
      </header>

      {/* Main Centered Stage Flow */}
      <main className="my-auto flex flex-col gap-4 py-4 sm:gap-5 sm:py-6">
        {/* HERO: Central Spatial Podium Stage */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
          className="ranking-panel relative overflow-hidden rounded-[2rem]"
        >
          {/* Stage Top Bar: Room Code Pill, Shuffle Order & Live Count */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#0F3554]/8 bg-[#FFF8EA]/75 px-5 py-3.5 sm:px-7">
            <div className="flex items-center gap-2.5">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  canStart ? 'bg-[#7A9B1E]' : 'animate-pulse bg-[#F48C42]'
                }`}
              />
              <div>
                <h1 className="font-display text-base leading-tight font-bold text-[#0F3554] sm:text-lg">
                  {canStart
                    ? 'Mesa pronta para ranquear'
                    : 'Esperando a galera'}
                </h1>
                <p className="text-[11px] font-bold text-[#1D4E78]/75">
                  {modeSubtitle}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isHost && room.players.length >= 2 && (
                <button
                  type="button"
                  onClick={onShufflePlayers}
                  title="Embaralhar a ordem de quem ranqueia primeiro"
                  className="press-tactile inline-flex cursor-pointer items-center gap-1 rounded-full border-2 border-[#0F3554]/20 bg-white px-3 py-1.5 font-display text-xs font-bold text-[#0F3554] hover:border-[#0F3554]"
                >
                  <HugeiconsIcon
                    icon={RefreshIcon}
                    size={13}
                    strokeWidth={2.4}
                  />
                  Embaralhar
                </button>
              )}

              {!isLocalOnly && (
                <button
                  type="button"
                  onClick={handleCopyInvite}
                  title="Clique para copiar o link da sala"
                  className="press-tactile inline-flex cursor-pointer items-center gap-2 rounded-full border-2 border-[#0F3554] bg-white px-3.5 py-1.5 shadow-[0_2px_0_#0F3554] hover:bg-[#FFF8FB]"
                >
                  <span className="text-[10px] font-extrabold tracking-widest text-[#C94483] uppercase">
                    Sala
                  </span>
                  <span className="font-display text-sm font-bold tracking-[0.18em] text-[#0F3554] tabular-nums">
                    {streamerMode ? '•••••' : room.code}
                  </span>
                  <HugeiconsIcon
                    icon={copied ? CheckmarkCircle02Icon : Copy01Icon}
                    size={14}
                    strokeWidth={2.4}
                    className={copied ? 'text-[#7A9B1E]' : 'text-[#0F3554]/60'}
                  />
                </button>
              )}

              <span className="inline-flex items-center gap-1 rounded-full border-2 border-[#0F3554] bg-[#DFF5FD] px-3 py-1.5 font-display text-xs font-bold text-[#0F3554] tabular-nums shadow-[0_2px_0_#0F3554]">
                <HugeiconsIcon
                  icon={UserGroupIcon}
                  size={13}
                  strokeWidth={2.5}
                />
                {room.players.length}
                {isLocalOnly ? '/10' : ''}
              </span>
            </div>
          </div>

          {/* Open Spatial Avatar Stage */}
          <div className="relative px-5 pt-6 pb-5 sm:px-8 sm:pt-7 sm:pb-6">
            <div className="flex flex-wrap items-start justify-center gap-x-4 gap-y-4 sm:gap-x-6 sm:gap-y-5">
              {room.players.map((player, idx) => {
                const podiumSlot = PODIUM_META[idx % PODIUM_META.length];
                const canKick =
                  isHost &&
                  !player.isHost &&
                  player.id !== playerId &&
                  (!isLocalOnly || room.players.length > 2);
                const canTransferCrown =
                  isHost &&
                  !isLocalOnly &&
                  !player.isHost &&
                  !player.isBot &&
                  player.id !== playerId;

                return (
                  <motion.div
                    key={player.id}
                    layout="position"
                    initial={{ opacity: 0, scale: 0.88, y: 8 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    transition={{
                      duration: 0.24,
                      ease: [0.23, 1, 0.32, 1],
                    }}
                    className="group relative flex w-20 flex-col items-center sm:w-24"
                  >
                    {/* Avatar Tile with Floating Turn Badge & Host Controls */}
                    <div className="relative">
                      <div
                        style={{ backgroundColor: player.avatarColor }}
                        className="flex h-14 w-14 items-center justify-center rounded-2xl border-[2.5px] border-[#0F3554] font-display text-xl font-bold text-white shadow-[0_4px_0_#0F3554] sm:h-16 sm:w-16 sm:text-2xl"
                      >
                        {player.avatarEmoji ||
                          player.name.slice(0, 1).toUpperCase()}
                      </div>

                      {/* Turn-order Podium Pill */}
                      <span
                        style={{
                          backgroundColor: podiumSlot.bg,
                          color: podiumSlot.textOnBg,
                        }}
                        className="absolute -bottom-1.5 -left-2 flex h-6 min-w-6 items-center justify-center rounded-lg border-2 border-[#0F3554] px-1 font-display text-[10px] font-bold shadow-[0_2px_0_#0F3554]"
                      >
                        {idx + 1}º
                      </span>

                      {/* Host Crown */}
                      {player.isHost && (
                        <span
                          title="Host da sala"
                          className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#0F3554] bg-[#FACB3D] text-[#0F3554] shadow-[0_2px_0_#0F3554]"
                        >
                          <HugeiconsIcon
                            icon={CrownIcon}
                            size={12}
                            strokeWidth={2.5}
                          />
                        </span>
                      )}

                      {/* Kick / Remove Button (Host) */}
                      {canKick && (
                        <button
                          type="button"
                          onClick={() => onKickPlayer(player.id)}
                          aria-label={`Remover ${player.name}`}
                          title={`Remover ${player.name} da mesa`}
                          className="press-tactile absolute -top-2 -right-2 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border-2 border-[#0F3554] bg-white text-[#0F3554] shadow-[0_2px_0_#0F3554] hover:bg-[#F06EAA] hover:text-white"
                        >
                          <HugeiconsIcon
                            icon={Cancel01Icon}
                            size={12}
                            strokeWidth={2.6}
                          />
                        </button>
                      )}

                      {/* Transfer Host Crown Button (Online) */}
                      {canTransferCrown && (
                        <button
                          type="button"
                          onClick={() => onTransferHost(player.id)}
                          aria-label={`Passar coroa de Host para ${player.name}`}
                          title={`Passar Host para ${player.name}`}
                          className="press-tactile absolute -top-2 -left-2 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border-2 border-[#0F3554] bg-[#FEF5D1] text-[#8A6500] opacity-100 shadow-[0_2px_0_#0F3554] transition-opacity hover:bg-[#FACB3D] hover:text-[#0F3554] sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                        >
                          <HugeiconsIcon
                            icon={CrownIcon}
                            size={11}
                            strokeWidth={2.5}
                          />
                        </button>
                      )}
                    </div>

                    {/* Player Name & Role Micro-Tag */}
                    <span className="mt-2.5 max-w-full truncate text-center text-xs font-extrabold text-[#0F3554] sm:text-sm">
                      {player.name}
                    </span>

                    {idx === 0 && (
                      <span className="mt-0.5 rounded-full bg-[#FDE3F0] px-2 py-0.5 text-[10px] font-extrabold text-[#C94483]">
                        Ranqueia 1º
                      </span>
                    )}
                    {idx !== 0 && player.isBot && (
                      <span className="mt-0.5 rounded-full bg-[#DFF5FD] px-2 py-0.5 text-[10px] font-extrabold text-[#2486AB]">
                        BOT
                      </span>
                    )}
                  </motion.div>
                );
              })}

              {/* Interactive Empty Seat on Stage (+ Convidar or + Bot) */}
              {!isPassAndPlay && canAddPlayer && (
                <button
                  type="button"
                  onClick={isDemoMode ? onAddBot : handleCopyInvite}
                  className="press-tactile group flex w-20 cursor-pointer flex-col items-center sm:w-24"
                >
                  <div
                    className={`flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-dashed transition-colors sm:h-16 sm:w-16 ${emptySeatToneClass}`}
                  >
                    <HugeiconsIcon
                      icon={
                        !isDemoMode && copied
                          ? CheckmarkCircle02Icon
                          : Add01Icon
                      }
                      size={22}
                      strokeWidth={2.4}
                    />
                  </div>
                  <span className="mt-2.5 text-center text-xs font-extrabold text-[#1D4E78]">
                    {emptySeatLabel}
                  </span>
                  {!canStart && (
                    <span className="mt-0.5 rounded-full bg-[#FEF5D1] px-2 py-0.5 text-[10px] font-extrabold text-[#8A6500]">
                      Falta +1
                    </span>
                  )}
                </button>
              )}
            </div>

            {/* Pass-and-Play Local Player Adder */}
            {isPassAndPlay && room.players.length < 10 && (
              <form
                onSubmit={handleAddLocalPlayerSubmit}
                className="mx-auto mt-5 flex max-w-sm items-center gap-2"
              >
                <input
                  type="text"
                  maxLength={18}
                  value={localPlayerName}
                  onChange={(e) => setLocalPlayerName(e.target.value)}
                  placeholder="Adicionar jogador na mesa..."
                  className="h-10 flex-1 rounded-xl border-2 border-[#0F3554]/20 bg-[#FFF8F9] px-3.5 text-xs font-bold text-[#0F3554] placeholder:text-[#0F3554]/40 focus:border-[#F06EAA] focus:bg-white focus:outline-none sm:text-sm"
                />
                <button
                  type="submit"
                  disabled={!localPlayerName.trim()}
                  className="btn-party-lime inline-flex h-10 shrink-0 cursor-pointer items-center gap-1 rounded-xl px-3.5 font-display text-xs font-bold disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <HugeiconsIcon icon={Add01Icon} size={15} strokeWidth={2.5} />
                  Adicionar
                </button>
              </form>
            )}
          </div>

          {/* Signature 5-Step Mini Podium Base Anchoring the Stage */}
          <div
            aria-hidden="true"
            className="mx-auto flex w-full max-w-sm items-end justify-center gap-1.5 px-6 pt-1"
          >
            {STAGE_PODIUM_ACCENT.map((pillar) => (
              <div
                key={pillar.rank}
                style={{ backgroundColor: pillar.bg }}
                className={`podium-trapezoid flex-1 opacity-85 ${pillar.height}`}
              />
            ))}
          </div>
          <div className="h-1.5 w-full bg-[#0F3554]" />
        </motion.section>

        {/* ALWAYS-VISIBLE INLINE CONFIG BENTO */}
        <section
          aria-label="Configurações da partida"
          className="flex flex-col gap-3.5"
        >
          {/* Row 1: Physical Deck Cards (6 Thematic Decks + Adult +18 + Custom Cards) */}
          <div className="ranking-panel rounded-3xl p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-sm font-bold tracking-wide text-[#0F3554] uppercase sm:text-base">
                Baralhos no Monte
              </h2>
              <span className="rounded-full border-2 border-[#0F3554] bg-[#FDE3F0] px-2.5 py-0.5 font-display text-[11px] font-bold text-[#9E245E] tabular-nums">
                {totalSelectedCards} cartas ativas
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {regularDecks.map((deck, idx) => {
                const selected = room.config.decks.includes(deck.id);
                const stats = deckStats.get(deck.id);
                const isCool = idx % 2 === 0;

                return (
                  <div key={deck.id} className="relative pt-1">
                    {selected && (
                      <div
                        aria-hidden="true"
                        className="ranking-card-back pointer-events-none absolute inset-x-2 top-0 bottom-2 -rotate-2 rounded-2xl opacity-75"
                      />
                    )}
                    <button
                      type="button"
                      disabled={!isHost}
                      onClick={() => toggleDeck(deck.id)}
                      aria-pressed={selected}
                      className={`press-tactile relative flex h-full w-full cursor-pointer flex-col justify-between overflow-hidden rounded-2xl p-3.5 text-left disabled:cursor-default ${
                        isCool ? 'theme-card-cool' : 'theme-card-warm'
                      } ${
                        selected
                          ? 'ring-3 ring-[#0F3554]'
                          : 'opacity-55 grayscale-[0.3] hover:opacity-85'
                      }`}
                    >
                      <div
                        className={`pointer-events-none absolute inset-0 ${
                          isCool
                            ? 'theme-card-inner-cool'
                            : 'theme-card-inner-warm'
                        }`}
                      />
                      <div className="relative z-10">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            style={
                              selected
                                ? { backgroundColor: deck.accent }
                                : undefined
                            }
                            className={`flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#0F3554] ${
                              selected ? 'text-white' : 'bg-white/80'
                            }`}
                          >
                            {selected && (
                              <HugeiconsIcon
                                icon={Tick02Icon}
                                size={11}
                                strokeWidth={3}
                              />
                            )}
                          </span>
                          <span
                            style={{ backgroundColor: deck.badgeBg }}
                            className="rounded-full border border-[#0F3554]/20 px-2 py-0.5 font-display text-[10px] font-bold text-[#0F3554] tabular-nums"
                          >
                            {stats?.count ?? 0} cartas
                          </span>
                        </div>
                        <h3 className="mt-2 font-display text-sm font-bold text-[#0F3554] italic">
                          {deck.name}
                        </h3>
                        <p className="mt-0.5 text-[11px] leading-snug font-semibold text-[#0F3554]/75">
                          {deck.description}
                        </p>
                      </div>

                      {stats?.sample && (
                        <div className="relative z-10 mt-2.5 rounded-xl border border-[#0F3554]/12 bg-white/85 px-2.5 py-1">
                          <p className="truncate font-display text-[11px] font-bold text-[#123962] italic">
                            “{stats.sample}”
                          </p>
                        </div>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Opt-in Adult +18 Deck Toggle Strip */}
            {adultDeck && (
              <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#E5486D]/30 bg-[#FFE2E9]/55 px-4 py-2.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-[#0F3554] bg-[#E5486D] text-white shadow-[0_2px_0_#0F3554]">
                    <HugeiconsIcon
                      icon={FireIcon}
                      size={16}
                      strokeWidth={2.4}
                    />
                  </span>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-display text-sm font-bold text-[#0F3554]">
                        {adultDeck.name}
                      </span>
                      <span className="rounded-full bg-[#E5486D] px-2 py-0.5 text-[10px] font-extrabold text-white">
                        {adultCount} cartas
                      </span>
                    </div>
                    <p className="text-[11px] font-semibold text-[#8C2B4B]">
                      {adultDeck.description}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!isHost}
                  onClick={() => toggleDeck(adultDeck.id)}
                  aria-pressed={adultSelected}
                  className={`press-tactile cursor-pointer rounded-xl border-2 px-3.5 py-1.5 font-display text-xs font-bold disabled:cursor-default ${
                    adultSelected
                      ? 'border-[#0F3554] bg-[#E5486D] text-white shadow-[0_2px_0_#0F3554]'
                      : 'border-[#0F3554]/25 bg-white text-[#0F3554] hover:border-[#0F3554]'
                  }`}
                >
                  {adultSelected ? 'Ativado (+18)' : 'Ativar +18'}
                </button>
              </div>
            )}

            {/* Custom "Piadas Internas" Deck Creator */}
            <div className="mt-3.5 rounded-2xl border-2 border-dashed border-[#0F3554]/18 bg-[#FFF8EA]/75 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-xs font-bold tracking-wide text-[#0F3554] uppercase">
                    Baralho da Galera (Cartas Personalizadas)
                  </h3>
                  <p className="text-[11px] font-semibold text-[#1D4E78]/80">
                    Adicione piadas internas, nomes ou situações do seu grupo ao
                    monte.
                  </p>
                </div>
                {customCards.length > 0 && (
                  <span className="rounded-full bg-[#FACB3D] px-2.5 py-0.5 font-display text-[11px] font-bold text-[#0F3554] tabular-nums">
                    +{customCards.length} próprias
                  </span>
                )}
              </div>

              {isHost && customCards.length < MAX_CUSTOM_CARDS && (
                <form
                  onSubmit={handleAddCustomCard}
                  className="mt-2.5 flex items-center gap-2"
                >
                  <input
                    type="text"
                    maxLength={70}
                    value={customCardInput}
                    onChange={(e) => setCustomCardInput(e.target.value)}
                    placeholder="Ex: Aquele churrasco na casa do João..."
                    className="h-9 flex-1 rounded-xl border-2 border-[#0F3554]/20 bg-white px-3 text-xs font-bold text-[#0F3554] placeholder:text-[#0F3554]/40 focus:border-[#F06EAA] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!customCardInput.trim()}
                    className="btn-party-white inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-xl px-3 font-display text-xs font-bold disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <HugeiconsIcon
                      icon={Add01Icon}
                      size={14}
                      strokeWidth={2.5}
                    />
                    Incluir
                  </button>
                </form>
              )}

              {customCards.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {customCards.map((text, idx) => (
                    <span
                      key={`${text}-${idx}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#0F3554]/20 bg-white px-2.5 py-1 text-[11px] font-bold text-[#0F3554]"
                    >
                      <span>“{text}”</span>
                      {isHost && (
                        <button
                          type="button"
                          onClick={() => handleRemoveCustomCard(idx)}
                          aria-label={`Remover carta ${text}`}
                          className="cursor-pointer text-[#0F3554]/45 hover:text-[#C94483]"
                        >
                          <HugeiconsIcon
                            icon={Cancel01Icon}
                            size={12}
                            strokeWidth={2.6}
                          />
                        </button>
                      )}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Row 2: Compact Bento Split — Mode Switch + Rounds & Timer */}
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-12">
            {/* Mode Segmented Tile + Timer */}
            <div className="ranking-panel flex flex-col justify-between gap-4 rounded-3xl p-4 sm:p-5 md:col-span-5">
              <div>
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <h2 className="font-display text-sm font-bold tracking-wide text-[#0F3554] uppercase">
                    Modo de Jogo
                  </h2>
                  <span className="rounded-full bg-[#FFF8EA] px-2 py-0.5 text-[10px] font-extrabold text-[#1D4E78]">
                    {room.config.scoringMode === 'coop' ? 'Clássico' : 'Placar'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5 rounded-2xl border-2 border-[#0F3554]/12 bg-[#FCE4EC]/50 p-1">
                  <button
                    type="button"
                    disabled={!isHost || isPassAndPlay}
                    onClick={() => setScoringMode('coop')}
                    className={`press-tactile flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2 font-display text-xs font-bold disabled:cursor-default ${
                      room.config.scoringMode === 'coop'
                        ? 'border-2 border-[#0F3554] bg-[#F06EAA] text-white shadow-[0_2px_0_#0F3554]'
                        : 'text-[#0F3554]/70 hover:text-[#0F3554]'
                    }`}
                  >
                    <HugeiconsIcon
                      icon={UserGroupIcon}
                      size={15}
                      strokeWidth={2.4}
                    />
                    Cooperativo
                  </button>
                  <button
                    type="button"
                    disabled={!isHost || isPassAndPlay}
                    onClick={() => setScoringMode('competitive')}
                    className={`press-tactile flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2 font-display text-xs font-bold disabled:cursor-default disabled:opacity-45 ${
                      room.config.scoringMode === 'competitive'
                        ? 'border-2 border-[#0F3554] bg-[#5EC4E8] text-[#0F3554] shadow-[0_2px_0_#0F3554]'
                        : 'text-[#0F3554]/70 hover:text-[#0F3554]'
                    }`}
                  >
                    <HugeiconsIcon
                      icon={Award01Icon}
                      size={15}
                      strokeWidth={2.4}
                    />
                    Competitivo
                  </button>
                </div>

                <p className="mt-2 text-xs leading-snug font-semibold text-[#1D4E78]/85">
                  {scoringModeDescription}
                </p>
              </div>

              {/* Timer Selector */}
              <div className="border-t-2 border-[#0F3554]/8 pt-3.5">
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-display text-xs font-bold tracking-wide text-[#0F3554] uppercase">
                    Timer do Debate
                  </span>
                  <span className="text-[11px] font-extrabold text-[#1D4E78]/75">
                    {room.config.timerSeconds > 0
                      ? `${room.config.timerSeconds}s por rodada`
                      : 'Livre'}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {TIMER_OPTIONS.map((opt) => {
                    const active = room.config.timerSeconds === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        disabled={!isHost}
                        onClick={() =>
                          onUpdateConfig({ timerSeconds: opt.value })
                        }
                        className={`press-tactile cursor-pointer rounded-xl border-2 px-2 py-1.5 text-center font-display text-[11px] font-bold disabled:cursor-default ${
                          active
                            ? 'border-[#0F3554] bg-[#DFF5FD] text-[#0F3554] shadow-[0_2px_0_#0F3554]'
                            : 'border-[#0F3554]/15 bg-white text-[#0F3554]/75 hover:border-[#0F3554]/40'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Duration / Rounds Tile */}
            <div className="ranking-panel flex flex-col justify-between rounded-3xl p-4 sm:p-5 md:col-span-7">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <h2 className="font-display text-sm font-bold tracking-wide text-[#0F3554] uppercase">
                  Duração da Partida
                </h2>
                <span className="rounded-full border-2 border-[#0F3554] bg-[#FEF5D1] px-2.5 py-0.5 font-display text-[11px] font-bold text-[#8A6500] tabular-nums">
                  {effectiveRounds}{' '}
                  {effectiveRounds === 1 ? 'rodada' : 'rodadas'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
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
                      className={`press-tactile cursor-pointer rounded-xl border-2 px-3 py-2 text-center font-display text-xs font-bold disabled:cursor-default ${
                        active
                          ? 'border-[#0F3554] bg-[#FACB3D] text-[#0F3554] shadow-[0_2px_0_#0F3554]'
                          : 'border-[#0F3554]/15 bg-white text-[#0F3554]/75 hover:border-[#0F3554]/40'
                      }`}
                    >
                      {opt.value === 0 ? opt.label : `${opt.label} rodadas`}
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
                  className={`press-tactile cursor-pointer rounded-xl border-2 px-3 py-2 text-center font-display text-xs font-bold disabled:cursor-default ${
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
                <div className="mt-3 flex items-center gap-2 rounded-2xl border-2 border-[#0F3554]/15 bg-[#FFF8EA] px-3 py-1.5">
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
                      className="press-tactile flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border-2 border-[#0F3554] bg-white font-display text-sm font-bold text-[#0F3554] shadow-[0_2px_0_#0F3554] disabled:cursor-not-allowed disabled:opacity-35"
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
                      className="h-7 w-12 rounded-lg border-2 border-[#0F3554]/25 bg-white text-center font-display text-xs font-bold text-[#0F3554] tabular-nums focus:border-[#F06EAA] focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={room.config.maxRounds >= MAX_CUSTOM_ROUNDS}
                      onClick={() =>
                        setClampedCustomRounds(room.config.maxRounds + 1)
                      }
                      aria-label="Aumentar rodadas"
                      className="press-tactile flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border-2 border-[#0F3554] bg-white font-display text-sm font-bold text-[#0F3554] shadow-[0_2px_0_#0F3554] disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      +
                    </button>
                  </div>
                </div>
              )}

              {/* Card Draw Style Selector (Auto vs Tabletop Deck Picker) */}
              <div className="mt-4 border-t-2 border-[#0F3554]/8 pt-3.5">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="font-display text-xs font-bold tracking-wide text-[#0F3554] uppercase">
                    Sorteio das Cartas
                  </span>
                  <span className="text-[11px] font-extrabold text-[#1D4E78]/75">
                    {drawMode === 'deck'
                      ? 'Puxar 5 do baralho'
                      : 'Direto na mão'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 rounded-2xl border-2 border-[#0F3554]/12 bg-[#FCE4EC]/50 p-1">
                  <button
                    type="button"
                    disabled={!isHost}
                    onClick={() => onUpdateConfig({ drawMode: 'deck' })}
                    className={`press-tactile flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2 font-display text-xs font-bold disabled:cursor-default ${
                      drawMode === 'deck'
                        ? 'border-2 border-[#0F3554] bg-[#B8D959] text-[#0F3554] shadow-[0_2px_0_#0F3554]'
                        : 'text-[#0F3554]/70 hover:text-[#0F3554]'
                    }`}
                  >
                    <HugeiconsIcon
                      icon={SparklesIcon}
                      size={14}
                      strokeWidth={2.4}
                    />
                    Puxar do Baralho
                  </button>
                  <button
                    type="button"
                    disabled={!isHost}
                    onClick={() => onUpdateConfig({ drawMode: 'auto' })}
                    className={`press-tactile flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2 font-display text-xs font-bold disabled:cursor-default ${
                      drawMode === 'auto'
                        ? 'border-2 border-[#0F3554] bg-white text-[#0F3554] shadow-[0_2px_0_#0F3554]'
                        : 'text-[#0F3554]/70 hover:text-[#0F3554]'
                    }`}
                  >
                    Automático
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* FLOATING SPATIAL BOTTOM DOCK */}
      <footer className="sticky bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 mt-auto w-full pt-2">
        <div className="flex flex-col gap-2 rounded-[1.75rem] border-[2.5px] border-[#0F3554] bg-white/95 px-2.5 pt-2.5 pb-3.5 shadow-[0_16px_36px_-10px_rgba(15,53,84,0.28),0_4px_0_#0F3554] backdrop-blur-md sm:flex-row sm:flex-nowrap sm:items-center sm:gap-3 sm:px-3">
          {!isLocalOnly && (
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={handleCopyInvite}
                className="btn-party-sky inline-flex h-12 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-2xl px-4 font-display text-xs font-bold whitespace-nowrap sm:flex-none sm:px-5 sm:text-sm"
              >
                <HugeiconsIcon
                  icon={copied ? CheckmarkCircle02Icon : Copy01Icon}
                  size={16}
                  strokeWidth={2.4}
                  className="shrink-0"
                />
                <span>{copied ? 'Copiado!' : 'Copiar Link'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowQr(true)}
                aria-label="Mostrar QR Code da sala"
                className="btn-party-white inline-flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-2xl"
              >
                <HugeiconsIcon icon={QrCodeIcon} size={18} strokeWidth={2.3} />
              </button>
            </div>
          )}

          {isDemoMode && !isPassAndPlay && room.players.length < 10 && (
            <button
              type="button"
              onClick={onAddBot}
              className="btn-party-lime inline-flex h-12 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-2xl px-5 font-display text-xs font-bold whitespace-nowrap sm:text-sm"
            >
              <HugeiconsIcon icon={Add01Icon} size={16} strokeWidth={2.5} />
              Adicionar Bot
            </button>
          )}

          {isHost ? (
            <button
              type="button"
              disabled={!canStart}
              onClick={onStartGame}
              className="btn-party-primary flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-5 font-display text-sm font-bold whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50 sm:flex-1 sm:text-base"
            >
              <HugeiconsIcon
                icon={PlayIcon}
                size={19}
                strokeWidth={2.4}
                className="shrink-0"
              />
              {canStart ? 'Começar Partida!' : 'Falta +1 jogador'}
            </button>
          ) : (
            <div className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#FDE3F0] px-4 font-display text-xs font-bold text-[#9E245E] sm:flex-1 sm:text-sm">
              <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-[#F06EAA]" />
              <span className="truncate">
                Aguardando{' '}
                {hostPlayer?.name ?? (isTvMode ? 'o Telão' : 'o Host')}{' '}
                iniciar...
              </span>
            </div>
          )}
        </div>
      </footer>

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
              role="dialog"
              aria-modal="true"
              aria-labelledby="qr-modal-title"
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
              <h3
                id="qr-modal-title"
                className="font-display text-lg font-bold text-[#0F3554]"
              >
                {streamerMode
                  ? 'Protegido pelo Modo Streamer'
                  : 'Escaneie para entrar'}
              </h3>
              {streamerMode ? (
                <div className="mt-4 space-y-3">
                  <p className="text-xs font-semibold text-[#1D4E78]">
                    O código e o QR Code estão ocultos para não vazar na tela
                    compartilhada.
                  </p>
                  <button
                    type="button"
                    onClick={handleCopyInvite}
                    className="btn-party-sky inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-2xl py-2.5 font-display text-xs font-bold"
                  >
                    <HugeiconsIcon
                      icon={copied ? CheckmarkCircle02Icon : Copy01Icon}
                      size={15}
                      strokeWidth={2.4}
                    />
                    {copied ? 'Link Copiado!' : 'Copiar Link com Segurança'}
                  </button>
                </div>
              ) : (
                <>
                  <p className="mt-1 font-display text-xl font-bold tracking-[0.2em] text-[#F06EAA] tabular-nums">
                    {room.code}
                  </p>
                  <div className="mx-auto mt-4 inline-block rounded-2xl border-2 border-[#0F3554]/15 bg-white p-4">
                    <QRCodeSVG value={inviteUrl} size={184} fgColor="#0F3554" />
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
