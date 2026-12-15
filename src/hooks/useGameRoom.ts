import { useCallback, useEffect, useRef, useState } from 'react';

import {
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  updateDoc,
} from 'firebase/firestore';

import { db, ensureAnonymousAuth, isFirebaseConfigured } from '@/lib/firebase';
import {
  AVATAR_COLORS,
  countExactMatches,
  drawFiveCards,
  drawReplacementCard,
  generateBotGuessOrder,
  generateRoomCode,
  shuffleArray,
} from '@/lib/gameEngine';
import type {
  Player,
  PlayerGuess,
  PlayerProfile,
  RoomConfig,
  RoomState,
  RoundHistoryEntry,
  RoundState,
} from '@/types/game';

const DEFAULT_CONFIG: RoomConfig = {
  decks: ['classico', 'quebra_gelo', 'polemico', 'comidas_roles'],
  customCards: [],
  scoringMode: 'coop',
  maxRounds: 0, // 0 = 1 rodada por jogador
  timerSeconds: 0,
};

const BOT_NAMES = [
  'Mariana',
  'Lucas',
  'Bia',
  'Thiago',
  'Júlia',
  'Pedro',
  'Camila',
  'Rafael',
];

function getTotalRounds(room: RoomState): number {
  if (room.config.maxRounds > 0) {
    return room.config.maxRounds;
  }
  return Math.max(room.players.length, 2);
}

function normalizeProfile(
  input: PlayerProfile | string,
  fallbackName: string,
  fallbackColor: string,
): { name: string; avatarColor: string; avatarEmoji?: string } {
  if (typeof input === 'string') {
    return {
      name: input.trim() || fallbackName,
      avatarColor: fallbackColor,
    };
  }
  return {
    name: input.name.trim() || fallbackName,
    avatarColor: input.avatarColor || fallbackColor,
    ...(input.avatarEmoji ? { avatarEmoji: input.avatarEmoji } : {}),
  };
}

export function useGameRoom() {
  const [room, setRoom] = useState<RoomState | null>(null);
  const [playerId, setPlayerId] = useState<string>('');
  const [isDemoMode, setIsDemoMode] = useState<boolean>(!isFirebaseConfigured);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [passwordRequired, setPasswordRequired] = useState<boolean>(false);

  const unsubRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      unsubRef.current?.();
    };
  }, []);

  const isLocalRoom = Boolean(isDemoMode || room?.isPassAndPlay);

  const persistRoom = useCallback(
    async (next: RoomState) => {
      const safeNext: RoomState = {
        ...next,
        updatedAt: Math.max(Date.now(), next.createdAt, next.updatedAt),
      };
      if (isDemoMode || safeNext.isPassAndPlay || !db) {
        setRoom(safeNext);
        return;
      }
      const ref = doc(db, 'rooms', safeNext.code);
      await setDoc(ref, safeNext);
    },
    [isDemoMode],
  );

  const subscribeToRoom = useCallback((code: string) => {
    if (!db) return;
    unsubRef.current?.();
    const ref = doc(db, 'rooms', code);
    unsubRef.current = onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          setRoom(snap.data() as RoomState);
        } else {
          unsubRef.current?.();
          unsubRef.current = null;
          setRoom(null);
          setError('A sala foi encerrada pelo Host.');
        }
      },
      (err) => {
        console.error(err);
        setError('Erro ao sincronizar com o Firebase.');
      },
    );
  }, []);

  // Criar sala (Online ou Demo Local)
  const createRoom = useCallback(
    async (
      profileInput: PlayerProfile | string,
      forceDemo = false,
      password = '',
    ) => {
      setError(null);
      setPasswordRequired(false);
      setLoading(true);
      const useDemo = forceDemo || !isFirebaseConfigured;
      setIsDemoMode(useDemo);

      try {
        const uid = useDemo
          ? `local-${Math.random().toString(36).slice(2, 9)}`
          : await ensureAnonymousAuth();
        setPlayerId(uid);

        const code = generateRoomCode();
        const now = Date.now();
        const profile = normalizeProfile(
          profileInput,
          'Jogador 1',
          AVATAR_COLORS[0],
        );

        const hostPlayer: Player = {
          id: uid,
          name: profile.name,
          score: 0,
          isHost: true,
          avatarColor: profile.avatarColor,
          ...(profile.avatarEmoji ? { avatarEmoji: profile.avatarEmoji } : {}),
          joinedAt: now,
        };

        const initialPlayers: Player[] = [hostPlayer];

        if (useDemo) {
          for (let i = 0; i < 3; i++) {
            initialPlayers.push({
              id: `bot-${i + 1}`,
              name: BOT_NAMES[i],
              score: 0,
              isHost: false,
              isBot: true,
              avatarColor: AVATAR_COLORS[(i + 1) % AVATAR_COLORS.length],
              joinedAt: now + i + 1,
            });
          }
        }

        const cleanPassword = password.trim().slice(0, 32);
        const newRoom: RoomState = {
          code,
          ...(cleanPassword ? { password: cleanPassword } : {}),
          phase: 'lobby',
          hostId: uid,
          config: { ...DEFAULT_CONFIG },
          players: initialPlayers,
          usedCardIds: [],
          teamScore: 0,
          teamMaxScore: 0,
          currentRound: null,
          history: [],
          createdAt: now,
          updatedAt: now,
        };

        if (useDemo) {
          setRoom(newRoom);
        } else {
          await setDoc(doc(db!, 'rooms', code), newRoom);
          subscribeToRoom(code);
        }
      } catch (err) {
        console.error(err);
        const code =
          err && typeof err === 'object' && 'code' in err
            ? String((err as { code: unknown }).code)
            : '';
        setError(
          code
            ? `Não foi possível criar a sala (${code}). Verifique sua conexão.`
            : 'Não foi possível criar a sala. Verifique sua conexão.',
        );
      } finally {
        setLoading(false);
      }
    },
    [subscribeToRoom],
  );

  // Criar sala Presencial ("Passa o Celular" — 1 dispositivo só)
  const createPassAndPlayRoom = useCallback(
    async (profileInput: PlayerProfile | string) => {
      setError(null);
      setPasswordRequired(false);
      setIsDemoMode(true);

      const uid = `local-${Math.random().toString(36).slice(2, 9)}`;
      setPlayerId(uid);

      const now = Date.now();
      const profile = normalizeProfile(
        profileInput,
        'Jogador 1',
        AVATAR_COLORS[0],
      );

      const initialPlayers: Player[] = [
        {
          id: uid,
          name: profile.name,
          score: 0,
          isHost: true,
          avatarColor: profile.avatarColor,
          ...(profile.avatarEmoji ? { avatarEmoji: profile.avatarEmoji } : {}),
          joinedAt: now,
        },
        {
          id: `local-p2-${now}`,
          name: 'Jogador 2',
          score: 0,
          isHost: false,
          avatarColor: AVATAR_COLORS[1],
          joinedAt: now + 1,
        },
      ];

      const newRoom: RoomState = {
        code: 'LOCAL',
        isPassAndPlay: true,
        phase: 'lobby',
        hostId: uid,
        config: {
          ...DEFAULT_CONFIG,
          scoringMode: 'coop',
        },
        players: initialPlayers,
        usedCardIds: [],
        teamScore: 0,
        teamMaxScore: 0,
        currentRound: null,
        history: [],
        createdAt: now,
        updatedAt: now,
      };

      setRoom(newRoom);
    },
    [],
  );

  // Entrar em uma sala existente via código
  const joinRoom = useCallback(
    async (
      roomCode: string,
      profileInput: PlayerProfile | string,
      password = '',
    ) => {
      setError(null);
      setPasswordRequired(false);
      if (!isFirebaseConfigured || !db) {
        setError(
          'Firebase não configurado. Use o Modo Demo ou Presencial para jogar agora.',
        );
        return;
      }

      const code = roomCode.trim().toUpperCase();
      if (!code || code.length < 4) {
        setError('Digite um código de sala válido.');
        return;
      }

      setLoading(true);
      setIsDemoMode(false);
      try {
        const uid = await ensureAnonymousAuth();
        setPlayerId(uid);

        const ref = doc(db, 'rooms', code);
        const snap = await getDoc(ref);

        if (!snap.exists()) {
          setError(`Sala "${code}" não encontrada.`);
          return;
        }

        const data = snap.data() as RoomState;

        if (data.password && data.password !== password.trim()) {
          setPasswordRequired(true);
          setError(
            password.trim()
              ? 'Senha incorreta. Tente novamente.'
              : 'Esta sala é protegida por senha.',
          );
          return;
        }

        const alreadyIn = data.players.some((p) => p.id === uid);
        if (!alreadyIn) {
          if (data.phase !== 'lobby') {
            setError('A partida já começou nesta sala.');
            return;
          }
          if (data.players.length >= 10) {
            setError('A sala já atingiu o limite máximo de 10 jogadores.');
            return;
          }

          const profile = normalizeProfile(
            profileInput,
            `Jogador ${data.players.length + 1}`,
            AVATAR_COLORS[data.players.length % AVATAR_COLORS.length],
          );

          const newPlayer: Player = {
            id: uid,
            name: profile.name,
            score: 0,
            isHost: false,
            avatarColor: profile.avatarColor,
            ...(profile.avatarEmoji
              ? { avatarEmoji: profile.avatarEmoji }
              : {}),
            joinedAt: Date.now(),
          };

          await updateDoc(ref, {
            players: [...data.players, newPlayer],
            updatedAt: Math.max(Date.now(), data.createdAt, data.updatedAt),
          });
        }

        subscribeToRoom(code);
      } catch (err) {
        console.error(err);
        const errCode =
          err && typeof err === 'object' && 'code' in err
            ? String((err as { code: unknown }).code)
            : '';
        setError(
          errCode
            ? `Erro ao entrar na sala (${errCode}). Tente novamente.`
            : 'Erro ao entrar na sala. Tente novamente.',
        );
      } finally {
        setLoading(false);
      }
    },
    [subscribeToRoom],
  );

  const leaveRoom = useCallback(async () => {
    unsubRef.current?.();
    unsubRef.current = null;

    if (room && !isLocalRoom && db && playerId) {
      try {
        const remaining = room.players.filter((p) => p.id !== playerId);
        if (remaining.length === 0 && room.hostId === playerId) {
          await deleteDoc(doc(db, 'rooms', room.code));
        } else if (remaining.length !== room.players.length) {
          const nextHostId =
            room.hostId === playerId
              ? (remaining.find((p) => !p.isBot)?.id ?? remaining[0].id)
              : room.hostId;
          const updatedRemaining = remaining.map((p) => ({
            ...p,
            isHost: p.id === nextHostId,
          }));
          await updateDoc(doc(db, 'rooms', room.code), {
            hostId: nextHostId,
            players: updatedRemaining,
            updatedAt: Math.max(Date.now(), room.createdAt, room.updatedAt),
          });
        }
      } catch (err) {
        console.error(err);
      }
    }

    setRoom(null);
    setError(null);
    setPasswordRequired(false);
  }, [room, isLocalRoom, playerId]);

  const deleteRoom = useCallback(async () => {
    unsubRef.current?.();
    unsubRef.current = null;

    if (room && !isLocalRoom && db && room.hostId === playerId) {
      try {
        await deleteDoc(doc(db, 'rooms', room.code));
      } catch (err) {
        console.error(err);
      }
    }

    setRoom(null);
    setError(null);
    setPasswordRequired(false);
  }, [room, isLocalRoom, playerId]);

  const addBot = useCallback(async () => {
    if (!room || !isDemoMode || room.isPassAndPlay || room.players.length >= 10)
      return;
    const usedNames = new Set(room.players.map((p) => p.name));
    const nextName =
      BOT_NAMES.find((n) => !usedNames.has(n)) ??
      `Bot ${room.players.length + 1}`;
    const newBot: Player = {
      id: `bot-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name: nextName,
      score: 0,
      isHost: false,
      isBot: true,
      avatarColor: AVATAR_COLORS[room.players.length % AVATAR_COLORS.length],
      joinedAt: Date.now(),
    };
    await persistRoom({
      ...room,
      players: [...room.players, newBot],
      updatedAt: Date.now(),
    });
  }, [room, isDemoMode, persistRoom]);

  const addLocalPlayer = useCallback(
    async (name: string) => {
      if (!room || !room.isPassAndPlay || room.players.length >= 10) return;
      const cleanName = name.trim().slice(0, 18);
      if (!cleanName) return;
      const newPlayer: Player = {
        id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        name: cleanName,
        score: 0,
        isHost: false,
        avatarColor: AVATAR_COLORS[room.players.length % AVATAR_COLORS.length],
        joinedAt: Date.now(),
      };
      await persistRoom({
        ...room,
        players: [...room.players, newPlayer],
        updatedAt: Date.now(),
      });
    },
    [room, persistRoom],
  );

  // Remove bot ou expulsa jogador (Host)
  const kickPlayer = useCallback(
    async (targetId: string) => {
      if (!room || targetId === room.hostId) return;
      const nextPlayers = room.players.filter((p) => p.id !== targetId);
      if (nextPlayers.length === room.players.length) return;
      await persistRoom({
        ...room,
        players: nextPlayers,
        updatedAt: Date.now(),
      });
    },
    [room, persistRoom],
  );

  // Embaralhar ordem dos jogadores no Lobby (define quem ranqueia primeiro)
  const shufflePlayersOrder = useCallback(async () => {
    if (!room || room.phase !== 'lobby' || room.players.length < 2) return;
    await persistRoom({
      ...room,
      players: shuffleArray(room.players),
      updatedAt: Date.now(),
    });
  }, [room, persistRoom]);

  // Transferir coroa de Host para outro jogador humano
  const transferHost = useCallback(
    async (newHostId: string) => {
      if (!room || room.hostId !== playerId || newHostId === playerId) return;
      const target = room.players.find((p) => p.id === newHostId && !p.isBot);
      if (!target) return;
      await persistRoom({
        ...room,
        hostId: newHostId,
        players: room.players.map((p) => ({
          ...p,
          isHost: p.id === newHostId,
        })),
        updatedAt: Date.now(),
      });
    },
    [room, playerId, persistRoom],
  );

  // Atualizar cor/emoji do próprio jogador na mesa
  const updateMyProfile = useCallback(
    async (partial: { avatarColor?: string; avatarEmoji?: string }) => {
      if (!room || !playerId) return;
      const nextPlayers = room.players.map((p) => {
        if (p.id !== playerId) return p;
        const nextEmoji =
          partial.avatarEmoji !== undefined
            ? partial.avatarEmoji
            : p.avatarEmoji;
        const base: Player = {
          ...p,
          avatarColor: partial.avatarColor ?? p.avatarColor,
        };
        if (nextEmoji) {
          base.avatarEmoji = nextEmoji;
        } else {
          delete base.avatarEmoji;
        }
        return base;
      });
      await persistRoom({
        ...room,
        players: nextPlayers,
        updatedAt: Date.now(),
      });
    },
    [room, playerId, persistRoom],
  );

  const updateConfig = useCallback(
    async (partial: Partial<RoomConfig>) => {
      if (!room) return;
      const nextConfig: RoomConfig = { ...room.config, ...partial };
      if (
        nextConfig.decks.length === 0 &&
        (nextConfig.customCards?.length ?? 0) < 5
      ) {
        nextConfig.decks = ['classico'];
      }
      await persistRoom({
        ...room,
        config: nextConfig,
        updatedAt: Date.now(),
      });
    },
    [room, persistRoom],
  );

  // Inicia próxima rodada (ou finaliza se atingiu o total de rodadas)
  const startNextRound = useCallback(async () => {
    if (!room || room.players.length < 2) return;

    const totalRounds = getTotalRounds(room);
    const nextRoundNumber = (room.currentRound?.number ?? 0) + 1;

    if (room.phase !== 'lobby' && nextRoundNumber > totalRounds) {
      await persistRoom({
        ...room,
        phase: 'finished',
        updatedAt: Date.now(),
      });
      return;
    }

    const { cards, resetUsed } = drawFiveCards(
      room.config.decks,
      room.usedCardIds,
      room.config.customCards,
    );
    const rankerIndex = (nextRoundNumber - 1) % room.players.length;
    const ranker = room.players[rankerIndex];

    const nextUsed = resetUsed
      ? cards.map((c) => c.id)
      : [...room.usedCardIds, ...cards.map((c) => c.id)];

    const nextRound: RoundState = {
      number: nextRoundNumber,
      rankerId: ranker.id,
      cards,
      secretOrder: [],
      groupGuess: cards.map((c) => c.id),
      guesses: {},
      revealedPositions: [],
      mulliganUsed: false,
      scored: false,
      roundHits: 0,
      startedAt: Date.now(),
    };

    await persistRoom({
      ...room,
      phase: 'ranking',
      usedCardIds: nextUsed,
      currentRound: nextRound,
      updatedAt: Date.now(),
    });
  }, [room, persistRoom]);

  // Mulligan do Ranqueador: trocar 1 carta da rodada por outra inédita
  const replaceThemeCard = useCallback(
    async (cardIdToReplace: string) => {
      if (
        !room ||
        !room.currentRound ||
        room.phase !== 'ranking' ||
        room.currentRound.mulliganUsed
      ) {
        return;
      }

      const currentIds = room.currentRound.cards.map((c) => c.id);
      if (!currentIds.includes(cardIdToReplace)) return;

      const replacement = drawReplacementCard(
        room.config.decks,
        room.usedCardIds,
        currentIds,
        room.config.customCards,
      );
      if (!replacement) return;

      const nextCards = room.currentRound.cards.map((c) =>
        c.id === cardIdToReplace ? replacement : c,
      );

      await persistRoom({
        ...room,
        usedCardIds: [...room.usedCardIds, replacement.id],
        currentRound: {
          ...room.currentRound,
          cards: nextCards,
          groupGuess: nextCards.map((c) => c.id),
          mulliganUsed: true,
        },
        updatedAt: Date.now(),
      });
    },
    [room, persistRoom],
  );

  // Pular a vez do Ranqueador atual (caso caia da call ou fique AFK)
  const skipCurrentRanker = useCallback(async () => {
    if (!room || !room.currentRound || room.phase !== 'ranking') return;
    if (room.players.length < 2) return;

    const currentIdx = room.players.findIndex(
      (p) => p.id === room.currentRound?.rankerId,
    );
    const nextRanker = room.players[(currentIdx + 1) % room.players.length];

    const { cards, resetUsed } = drawFiveCards(
      room.config.decks,
      room.usedCardIds,
      room.config.customCards,
    );
    const nextUsed = resetUsed
      ? cards.map((c) => c.id)
      : [...room.usedCardIds, ...cards.map((c) => c.id)];

    await persistRoom({
      ...room,
      usedCardIds: nextUsed,
      currentRound: {
        ...room.currentRound,
        rankerId: nextRanker.id,
        cards,
        secretOrder: [],
        groupGuess: cards.map((c) => c.id),
        guesses: {},
        mulliganUsed: false,
        startedAt: Date.now(),
      },
      updatedAt: Date.now(),
    });
  }, [room, persistRoom]);

  // Ranqueador confirma sua ordem secreta (1º ao 5º)
  const submitSecretRanking = useCallback(
    async (secretOrder: string[]) => {
      if (!room || !room.currentRound || secretOrder.length !== 5) return;

      const now = Date.now();
      const updatedRound: RoundState = {
        ...room.currentRound,
        secretOrder,
        groupGuess: shuffleArray(room.currentRound.cards.map((c) => c.id)),
        guesses: {},
        guessingStartedAt: now,
      };

      // Em Modo Demo (não presencial) + Competitivo, os bots já enviam seus palpites
      if (
        isDemoMode &&
        !room.isPassAndPlay &&
        room.config.scoringMode === 'competitive'
      ) {
        const botGuesses: Record<string, PlayerGuess> = {};
        for (const p of room.players) {
          if (p.isBot && p.id !== room.currentRound.rankerId) {
            botGuesses[p.id] = {
              playerId: p.id,
              order: generateBotGuessOrder(secretOrder),
              submittedAt: now,
            };
          }
        }
        updatedRound.guesses = botGuesses;
      }

      // Em Modo Demo (não presencial) + Cooperativo, se o humano for o Ranqueador, bots montam o palpite
      if (
        isDemoMode &&
        !room.isPassAndPlay &&
        room.config.scoringMode === 'coop' &&
        room.currentRound.rankerId === playerId
      ) {
        updatedRound.groupGuess = generateBotGuessOrder(secretOrder);
      }

      const nextRoom: RoomState = {
        ...room,
        phase: 'guessing',
        currentRound: updatedRound,
        updatedAt: now,
      };

      await persistRoom(nextRoom);
    },
    [room, isDemoMode, playerId, persistRoom],
  );

  // Atualiza palpite colaborativo do grupo em tempo real (Modo Cooperativo)
  const updateGroupGuess = useCallback(
    async (groupGuess: string[]) => {
      if (
        !room ||
        !room.currentRound ||
        room.phase !== 'guessing' ||
        groupGuess.length !== 5
      ) {
        return;
      }

      const nextRound: RoundState = {
        ...room.currentRound,
        groupGuess,
      };

      if (isLocalRoom || !db) {
        setRoom({
          ...room,
          currentRound: nextRound,
          updatedAt: Date.now(),
        });
        return;
      }

      await updateDoc(doc(db, 'rooms', room.code), {
        currentRound: nextRound,
        updatedAt: Date.now(),
      });
    },
    [room, isLocalRoom],
  );

  // Envia palpite individual (Modo Competitivo)
  const submitCompetitiveGuess = useCallback(
    async (order: string[]) => {
      if (
        !room ||
        !room.currentRound ||
        room.phase !== 'guessing' ||
        !playerId ||
        order.length !== 5
      ) {
        return;
      }

      const guess: PlayerGuess = {
        playerId,
        order,
        submittedAt: Date.now(),
      };

      const nextRound: RoundState = {
        ...room.currentRound,
        guesses: {
          ...room.currentRound.guesses,
          [playerId]: guess,
        },
      };

      if (isLocalRoom || !db) {
        setRoom({
          ...room,
          currentRound: nextRound,
          updatedAt: Date.now(),
        });
        return;
      }

      await updateDoc(doc(db, 'rooms', room.code), {
        currentRound: nextRound,
        updatedAt: Date.now(),
      });
    },
    [room, isLocalRoom, playerId],
  );

  // Inicia fase de revelação (trava palpites)
  const startReveal = useCallback(async () => {
    if (!room || !room.currentRound || room.phase !== 'guessing') return;

    await persistRoom({
      ...room,
      phase: 'revealing',
      currentRound: {
        ...room.currentRound,
        revealedPositions: [],
      },
      updatedAt: Date.now(),
    });
  }, [room, persistRoom]);

  // Helper interno que aplica pontuação quando todas as 5 posições forem reveladas
  const finalizeRoundScoringIfComplete = useCallback(
    (baseRoom: RoomState, nextRevealed: number[]): RoomState => {
      const round = baseRoom.currentRound;
      if (!round || round.scored || nextRevealed.length < 5) {
        return {
          ...baseRoom,
          currentRound: round
            ? { ...round, revealedPositions: nextRevealed }
            : null,
          updatedAt: Date.now(),
        };
      }

      const ranker = baseRoom.players.find((p) => p.id === round.rankerId);
      let updatedPlayers = baseRoom.players;
      let roundHits: number;
      let nextTeamScore = baseRoom.teamScore;
      let nextTeamMaxScore = baseRoom.teamMaxScore;
      const playerHits: Record<string, number> = {};

      if (baseRoom.config.scoringMode === 'coop') {
        roundHits = countExactMatches(round.secretOrder, round.groupGuess);
        nextTeamScore += roundHits;
        nextTeamMaxScore += 5;
      } else {
        let bestHits = 0;
        updatedPlayers = baseRoom.players.map((p) => {
          if (p.id === round.rankerId) return p;
          const guess = round.guesses[p.id];
          if (!guess) return p;
          const hits = countExactMatches(round.secretOrder, guess.order);
          playerHits[p.id] = hits;
          if (hits > bestHits) bestHits = hits;
          const bonus = hits === 5 ? 2 : 0;
          return { ...p, score: p.score + hits + bonus };
        });
        roundHits = bestHits;
      }

      const historyEntry: RoundHistoryEntry = {
        roundNumber: round.number,
        rankerId: round.rankerId,
        rankerName: ranker?.name ?? 'Ranqueador',
        cards: round.cards,
        secretOrder: round.secretOrder,
        groupGuess: round.groupGuess,
        ...(Object.keys(playerHits).length > 0 ? { playerHits } : {}),
        hits: roundHits,
        maxHits: 5,
      };

      return {
        ...baseRoom,
        players: updatedPlayers,
        teamScore: nextTeamScore,
        teamMaxScore: nextTeamMaxScore,
        currentRound: {
          ...round,
          revealedPositions: nextRevealed,
          scored: true,
          roundHits,
        },
        history: [...baseRoom.history, historyEntry],
        updatedAt: Date.now(),
      };
    },
    [],
  );

  // Revela uma posição específica (ou a próxima de 5º -> 1º)
  const revealPosition = useCallback(
    async (positionIndex: number) => {
      if (!room || !room.currentRound || room.phase !== 'revealing') return;
      if (room.currentRound.revealedPositions.includes(positionIndex)) return;

      const nextRevealed = [
        ...room.currentRound.revealedPositions,
        positionIndex,
      ];
      const nextRoom = finalizeRoundScoringIfComplete(room, nextRevealed);
      await persistRoom(nextRoom);
    },
    [room, finalizeRoundScoringIfComplete, persistRoom],
  );

  // Revela todas as 5 posições de uma vez
  const revealAllPositions = useCallback(async () => {
    if (!room || !room.currentRound || room.phase !== 'revealing') return;
    const all = [4, 3, 2, 1, 0];
    const nextRoom = finalizeRoundScoringIfComplete(room, all);
    await persistRoom(nextRoom);
  }, [room, finalizeRoundScoringIfComplete, persistRoom]);

  // Reinicia partida mantendo jogadores e histórico de cartas usadas (evita repetição)
  const restartGame = useCallback(async () => {
    if (!room) return;
    await persistRoom({
      ...room,
      phase: 'lobby',
      players: room.players.map((p) => ({ ...p, score: 0 })),
      teamScore: 0,
      teamMaxScore: 0,
      currentRound: null,
      history: [],
      updatedAt: Date.now(),
    });
  }, [room, persistRoom]);

  // No Modo Demo (não presencial), se o Ranqueador for um Bot, ele ordena secretamente após 1.5s
  useEffect(() => {
    if (
      !isDemoMode ||
      room?.isPassAndPlay ||
      !room ||
      room.phase !== 'ranking' ||
      !room.currentRound
    ) {
      return;
    }
    const ranker = room.players.find(
      (p) => p.id === room.currentRound?.rankerId,
    );
    if (!ranker?.isBot) return;

    const timer = window.setTimeout(() => {
      const botSecretOrder = shuffleArray(
        room.currentRound!.cards.map((c) => c.id),
      );
      void submitSecretRanking(botSecretOrder);
    }, 1500);

    return () => window.clearTimeout(timer);
  }, [isDemoMode, room, submitSecretRanking]);

  const isHost = Boolean(room && playerId && room.hostId === playerId);
  const isRanker = Boolean(
    room?.currentRound &&
    (room.isPassAndPlay ||
      (playerId && room.currentRound.rankerId === playerId)),
  );
  const totalRounds = room ? getTotalRounds(room) : 0;

  return {
    room,
    playerId,
    isHost,
    isRanker,
    isDemoMode,
    isFirebaseConfigured,
    totalRounds,
    loading,
    error,
    passwordRequired,
    createRoom,
    createPassAndPlayRoom,
    joinRoom,
    leaveRoom,
    deleteRoom,
    addBot,
    addLocalPlayer,
    removeBot: kickPlayer,
    kickPlayer,
    shufflePlayersOrder,
    transferHost,
    updateMyProfile,
    updateConfig,
    startNextRound,
    replaceThemeCard,
    skipCurrentRanker,
    submitSecretRanking,
    updateGroupGuess,
    submitCompetitiveGuess,
    startReveal,
    revealPosition,
    revealAllPositions,
    restartGame,
  };
}
