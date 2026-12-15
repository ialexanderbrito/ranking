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
  generateBotGuessOrder,
  generateRoomCode,
  shuffleArray,
} from '@/lib/gameEngine';
import type {
  Player,
  PlayerGuess,
  RoomConfig,
  RoomState,
  RoundHistoryEntry,
  RoundState,
} from '@/types/game';

const DEFAULT_CONFIG: RoomConfig = {
  decks: ['classico', 'quebra_gelo'],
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

  const persistRoom = useCallback(
    async (next: RoomState) => {
      if (isDemoMode || !db) {
        setRoom(next);
        return;
      }
      const ref = doc(db, 'rooms', next.code);
      await setDoc(ref, next);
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
    async (playerName: string, forceDemo = false, password = '') => {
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
        const hostPlayer: Player = {
          id: uid,
          name: playerName.trim() || 'Jogador 1',
          score: 0,
          isHost: true,
          avatarColor: AVATAR_COLORS[0],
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
        setError('Não foi possível criar a sala. Verifique sua conexão.');
      } finally {
        setLoading(false);
      }
    },
    [subscribeToRoom],
  );

  // Entrar em uma sala existente via código
  const joinRoom = useCallback(
    async (roomCode: string, playerName: string, password = '') => {
      setError(null);
      setPasswordRequired(false);
      if (!isFirebaseConfigured || !db) {
        setError(
          'Firebase não configurado. Use o Modo Demo Local para jogar agora.',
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

          const newPlayer: Player = {
            id: uid,
            name: playerName.trim() || `Jogador ${data.players.length + 1}`,
            score: 0,
            isHost: false,
            avatarColor:
              AVATAR_COLORS[data.players.length % AVATAR_COLORS.length],
            joinedAt: Date.now(),
          };

          await updateDoc(ref, {
            players: [...data.players, newPlayer],
            updatedAt: Date.now(),
          });
        }

        subscribeToRoom(code);
      } catch (err) {
        console.error(err);
        setError('Erro ao entrar na sala. Tente novamente.');
      } finally {
        setLoading(false);
      }
    },
    [subscribeToRoom],
  );

  const leaveRoom = useCallback(async () => {
    unsubRef.current?.();
    unsubRef.current = null;

    if (room && !isDemoMode && db && playerId) {
      try {
        const remaining = room.players.filter((p) => p.id !== playerId);
        if (remaining.length === 0 && room.hostId === playerId) {
          await deleteDoc(doc(db, 'rooms', room.code));
        } else if (remaining.length !== room.players.length) {
          await updateDoc(doc(db, 'rooms', room.code), {
            players: remaining,
            updatedAt: Date.now(),
          });
        }
      } catch (err) {
        console.error(err);
      }
    }

    setRoom(null);
    setError(null);
    setPasswordRequired(false);
  }, [room, isDemoMode, playerId]);

  const deleteRoom = useCallback(async () => {
    unsubRef.current?.();
    unsubRef.current = null;

    if (room && !isDemoMode && db && room.hostId === playerId) {
      try {
        await deleteDoc(doc(db, 'rooms', room.code));
      } catch (err) {
        console.error(err);
      }
    }

    setRoom(null);
    setError(null);
    setPasswordRequired(false);
  }, [room, isDemoMode, playerId]);

  const addBot = useCallback(async () => {
    if (!room || !isDemoMode || room.players.length >= 10) return;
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

  const removeBot = useCallback(
    async (botId: string) => {
      if (!room || !isDemoMode) return;
      await persistRoom({
        ...room,
        players: room.players.filter((p) => p.id !== botId),
        updatedAt: Date.now(),
      });
    },
    [room, isDemoMode, persistRoom],
  );

  const updateConfig = useCallback(
    async (partial: Partial<RoomConfig>) => {
      if (!room) return;
      const nextConfig: RoomConfig = { ...room.config, ...partial };
      if (nextConfig.decks.length === 0) {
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

  // Ranqueador confirma sua ordem secreta (1º ao 5º)
  const submitSecretRanking = useCallback(
    async (secretOrder: string[]) => {
      if (!room || !room.currentRound || secretOrder.length !== 5) return;

      const updatedRound: RoundState = {
        ...room.currentRound,
        secretOrder,
        groupGuess: shuffleArray(room.currentRound.cards.map((c) => c.id)),
        guesses: {},
      };

      // Em Modo Demo + Competitivo, os bots já enviam seus palpites
      if (isDemoMode && room.config.scoringMode === 'competitive') {
        const botGuesses: Record<string, PlayerGuess> = {};
        for (const p of room.players) {
          if (p.isBot && p.id !== room.currentRound.rankerId) {
            botGuesses[p.id] = {
              playerId: p.id,
              order: generateBotGuessOrder(secretOrder),
              submittedAt: Date.now(),
            };
          }
        }
        updatedRound.guesses = botGuesses;
      }

      // Em Modo Demo + Cooperativo, se o jogador humano for o Ranqueador, bots montam o palpite do grupo
      if (
        isDemoMode &&
        room.config.scoringMode === 'coop' &&
        room.currentRound.rankerId === playerId
      ) {
        updatedRound.groupGuess = generateBotGuessOrder(secretOrder);
      }

      const nextRoom: RoomState = {
        ...room,
        phase: 'guessing',
        currentRound: updatedRound,
        updatedAt: Date.now(),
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

      if (isDemoMode || !db) {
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
    [room, isDemoMode],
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

      if (isDemoMode || !db) {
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
    [room, isDemoMode, playerId],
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

  // Reinicia partida mantendo jogadores na sala
  const restartGame = useCallback(async () => {
    if (!room) return;
    await persistRoom({
      ...room,
      phase: 'lobby',
      players: room.players.map((p) => ({ ...p, score: 0 })),
      usedCardIds: [],
      teamScore: 0,
      teamMaxScore: 0,
      currentRound: null,
      history: [],
      updatedAt: Date.now(),
    });
  }, [room, persistRoom]);

  // No Modo Demo, se o Ranqueador for um Bot, ele ordena secretamente após 1.6s
  useEffect(() => {
    if (
      !isDemoMode ||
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
    room?.currentRound && playerId && room.currentRound.rankerId === playerId,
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
    joinRoom,
    leaveRoom,
    deleteRoom,
    addBot,
    removeBot,
    updateConfig,
    startNextRound,
    submitSecretRanking,
    updateGroupGuess,
    submitCompetitiveGuess,
    startReveal,
    revealPosition,
    revealAllPositions,
    restartGame,
  };
}
