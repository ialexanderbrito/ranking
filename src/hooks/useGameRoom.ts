import { useCallback, useEffect, useRef, useState } from 'react';

import {
  child,
  get,
  onValue,
  ref,
  remove,
  runTransaction,
  set,
  update,
} from 'firebase/database';

import {
  ensureAnonymousAuth,
  isFirebaseConfigured,
  realtimeDb,
} from '@/lib/firebase';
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
  drawMode: 'deck',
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

interface StoredPlayer extends Player {
  order: number;
}

type StoredRoundState = Omit<RoundState, 'groupGuess' | 'guesses'>;

type StoredRoomState = Omit<
  RoomState,
  'currentRound' | 'history' | 'players' | 'usedCardIds'
> & {
  currentRound?: StoredRoundState;
  history?: RoundHistoryEntry[];
  usedCardIds?: string[];
};

interface StoredRoom {
  state: StoredRoomState;
  players?: Record<string, StoredPlayer>;
  activity?: {
    groupGuess?: string[];
    guesses?: Record<string, PlayerGuess>;
  };
}

function toStoredRoom(room: RoomState): StoredRoom {
  const { players, currentRound, usedCardIds, history, ...state } = room;
  const storedState: StoredRoomState = {
    ...state,
    ...(usedCardIds.length > 0 ? { usedCardIds } : {}),
    ...(history.length > 0 ? { history } : {}),
    ...(currentRound
      ? {
          currentRound: (({
            groupGuess: _groupGuess,
            guesses: _guesses,
            ...round
          }) => round)(currentRound),
        }
      : {}),
  };

  const config =
    storedState.config.customCards?.length === 0
      ? (({ customCards: _customCards, ...rest }) => rest)(storedState.config)
      : storedState.config;

  return {
    state: { ...storedState, config },
    players: Object.fromEntries(
      players.map((player, order) => [player.id, { ...player, order }]),
    ),
    ...(currentRound
      ? {
          activity: {
            ...(currentRound.groupGuess.length > 0
              ? { groupGuess: currentRound.groupGuess }
              : {}),
            ...(Object.keys(currentRound.guesses).length > 0
              ? { guesses: currentRound.guesses }
              : {}),
          },
        }
      : {}),
  };
}

function fromStoredRoom(value: unknown): RoomState | null {
  if (!value || typeof value !== 'object') return null;

  const stored = value as Partial<StoredRoom>;
  if (!stored.state) return null;

  const players = Object.values(stored.players ?? {})
    .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id))
    .map(({ order: _order, ...player }) => player);

  const state = stored.state;
  const currentRound = state.currentRound
    ? {
        ...state.currentRound,
        cards: state.currentRound.cards ?? [],
        secretOrder: state.currentRound.secretOrder ?? [],
        revealedPositions: state.currentRound.revealedPositions ?? [],
        groupGuess: stored.activity?.groupGuess ?? [],
        guesses: stored.activity?.guesses ?? {},
      }
    : null;
  const history = state.history ?? [];
  const historyCardIds = history.flatMap((entry) =>
    (entry.cards ?? []).map((card) => card.id),
  );
  const storedUsedIds = state.usedCardIds ?? [];
  const usedCardIds =
    storedUsedIds.length > 0
      ? storedUsedIds
      : Array.from(new Set(historyCardIds));

  return {
    ...state,
    config: {
      ...state.config,
      drawMode: state.config.drawMode === 'auto' ? 'auto' : 'deck',
      customCards: state.config.customCards ?? [],
    },
    players,
    usedCardIds,
    history,
    currentRound,
  };
}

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

  // Salas antigas do Modo Telão não têm screenId: o próprio telão grava o id
  // dele enquanto ainda é o dono/host da sala (antes do primeiro jogador entrar).
  useEffect(() => {
    if (
      !room ||
      isDemoMode ||
      !realtimeDb ||
      !playerId ||
      room.mode !== 'tv' ||
      room.screenId ||
      room.hostId !== playerId
    ) {
      return;
    }
    void update(ref(realtimeDb, `rooms/${room.code}/state`), {
      screenId: playerId,
    }).catch((err) => console.error(err));
  }, [room, isDemoMode, playerId]);

  const isLocalRoom = Boolean(isDemoMode || room?.isPassAndPlay);

  const persistRoom = useCallback(
    async (next: RoomState) => {
      const safeNext: RoomState = {
        ...next,
        updatedAt: Math.max(Date.now(), next.createdAt, next.updatedAt),
      };
      if (isDemoMode || safeNext.isPassAndPlay || !realtimeDb) {
        setRoom(safeNext);
        return;
      }
      const roomRef = ref(realtimeDb, `rooms/${safeNext.code}`);
      const stateRef = child(roomRef, 'state');
      const playersRef = child(roomRef, 'players');
      const activityRef = child(roomRef, 'activity');
      const stored = toStoredRoom(safeNext);
      const previousPlayers = room?.code === safeNext.code ? room.players : [];
      const previousRoom = room?.code === safeNext.code ? room : null;
      const previousState = previousRoom
        ? toStoredRoom(previousRoom).state
        : null;
      const previousRound = previousRoom?.currentRound;
      const activityChanged =
        previousRound?.number !== safeNext.currentRound?.number ||
        previousRound?.rankerId !== safeNext.currentRound?.rankerId ||
        previousRound?.guessingStartedAt !==
          safeNext.currentRound?.guessingStartedAt ||
        JSON.stringify(previousRound?.groupGuess ?? []) !==
          JSON.stringify(safeNext.currentRound?.groupGuess ?? []) ||
        JSON.stringify(previousRound?.guesses ?? {}) !==
          JSON.stringify(safeNext.currentRound?.guesses ?? {});
      const syncPlayers = async () => {
        const previousById = new Map(
          previousPlayers.map((player) => [player.id, player]),
        );
        const nextIds = new Set(safeNext.players.map((player) => player.id));

        await Promise.all([
          ...safeNext.players.map(async (player, order) => {
            const previous = previousById.get(player.id);
            if (
              previous &&
              JSON.stringify(previous) === JSON.stringify(player) &&
              previousPlayers.findIndex((item) => item.id === player.id) ===
                order
            ) {
              return;
            }
            await set(child(playersRef, player.id), {
              ...player,
              order,
            } satisfies StoredPlayer);
          }),
          ...previousPlayers
            .filter((player) => !nextIds.has(player.id))
            .map((player) => remove(child(playersRef, player.id))),
        ]);
      };
      const syncActivity = async () => {
        if (!activityChanged) return;
        if (stored.activity) {
          await set(activityRef, stored.activity);
        } else {
          await remove(activityRef);
        }
      };
      const syncState = async () => {
        if (!previousState) {
          throw new Error('Estado anterior da sala indisponível.');
        }
        const result = await runTransaction(stateRef, (current) => {
          if (!current) return;

          const merged = { ...(current as StoredRoomState) };
          const previous = previousState as Record<string, unknown>;
          const nextState = stored.state as Record<string, unknown>;
          const keys = new Set([
            ...Object.keys(previous),
            ...Object.keys(nextState),
          ]);

          for (const key of keys) {
            if (
              JSON.stringify(previous[key]) === JSON.stringify(nextState[key])
            ) {
              continue;
            }
            if (Object.prototype.hasOwnProperty.call(nextState, key)) {
              Object.assign(merged, { [key]: nextState[key] });
            } else {
              delete (merged as Record<string, unknown>)[key];
            }
          }

          return merged;
        });
        if (!result.committed) {
          throw new Error(
            'A sala foi encerrada antes de salvar as alterações.',
          );
        }
      };

      if (room?.hostId !== safeNext.hostId) {
        await syncPlayers();
        await syncActivity();
        await syncState();
      } else {
        await syncState();
        await syncPlayers();
        await syncActivity();
      }
    },
    [isDemoMode, room],
  );

  const subscribeToRoom = useCallback((code: string) => {
    if (!realtimeDb) return;
    unsubRef.current?.();
    const roomRef = ref(realtimeDb, `rooms/${code}`);
    unsubRef.current = onValue(
      roomRef,
      (snap) => {
        if (snap.exists()) {
          const nextRoom = fromStoredRoom(snap.val());
          if (nextRoom) {
            setRoom(nextRoom);
          } else {
            setError('Os dados desta sala estão inválidos.');
          }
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
          if (!realtimeDb) {
            throw new Error('Realtime Database não configurado.');
          }
          const created = await runTransaction(
            ref(realtimeDb, `rooms/${code}`),
            (current) => (current === null ? toStoredRoom(newRoom) : undefined),
          );
          if (!created.committed) {
            throw new Error('O código da sala já está em uso.');
          }
          subscribeToRoom(code);
        }
      } catch (err) {
        console.error(err);
        const code =
          err && typeof err === 'object' && 'code' in err
            ? String((err as { code: unknown }).code)
            : '';
        const detail = err instanceof Error ? err.message : '';
        setError(
          code
            ? `Não foi possível criar a sala (${code}). Verifique sua conexão.`
            : detail || 'Não foi possível criar a sala. Verifique sua conexão.',
        );
      } finally {
        setLoading(false);
      }
    },
    [subscribeToRoom],
  );

  // Criar sala no Modo Telão (o notebook/TV vira apenas o telão; jogadores entram pelo próprio aparelho)
  const createTvRoom = useCallback(
    async (password = '') => {
      setError(null);
      setPasswordRequired(false);
      if (!isFirebaseConfigured || !realtimeDb) {
        setError(
          'O Modo Telão precisa do Firebase configurado para receber os aparelhos dos jogadores.',
        );
        return;
      }
      setLoading(true);
      setIsDemoMode(false);

      try {
        const uid = await ensureAnonymousAuth();
        setPlayerId(uid);

        const code = generateRoomCode();
        const now = Date.now();
        const cleanPassword = password.trim().slice(0, 32);
        const newRoom: RoomState = {
          code,
          mode: 'tv',
          ...(cleanPassword ? { password: cleanPassword } : {}),
          phase: 'lobby',
          hostId: uid,
          screenId: uid,
          config: { ...DEFAULT_CONFIG },
          players: [],
          usedCardIds: [],
          teamScore: 0,
          teamMaxScore: 0,
          currentRound: null,
          history: [],
          createdAt: now,
          updatedAt: now,
        };

        const created = await runTransaction(
          ref(realtimeDb, `rooms/${code}`),
          (current) => (current === null ? toStoredRoom(newRoom) : undefined),
        );
        if (!created.committed) {
          throw new Error('O código da sala já está em uso.');
        }
        subscribeToRoom(code);
      } catch (err) {
        console.error(err);
        const errCode =
          err && typeof err === 'object' && 'code' in err
            ? String((err as { code: unknown }).code)
            : '';
        const detail = err instanceof Error ? err.message : '';
        setError(
          errCode
            ? `Não foi possível criar o telão (${errCode}). Verifique sua conexão.`
            : detail ||
                'Não foi possível criar o telão. Verifique sua conexão.',
        );
      } finally {
        setLoading(false);
      }
    },
    [subscribeToRoom],
  );

  // Reconecta o próprio telão (ex.: após recarregar a página em /tv/CODIGO)
  const resumeTvRoom = useCallback(
    async (roomCode: string) => {
      setError(null);
      setPasswordRequired(false);
      if (!isFirebaseConfigured || !realtimeDb) {
        setError('O Modo Telão precisa do Firebase configurado.');
        return false;
      }
      const code = roomCode.trim().toUpperCase();
      if (!code || code.length < 4) return false;

      setLoading(true);
      setIsDemoMode(false);
      try {
        const uid = await ensureAnonymousAuth();
        const snap = await get(ref(realtimeDb, `rooms/${code}`));
        if (!snap.exists()) {
          setError(`Sala "${code}" não encontrada.`);
          return false;
        }
        const data = fromStoredRoom(snap.val());
        if (!data || data.mode !== 'tv') {
          setError('Esta sala não está no Modo Telão.');
          return false;
        }
        if (data.hostId !== uid && data.screenId !== uid) {
          setError(
            'Somente o telão que criou esta sala pode exibi-la neste dispositivo.',
          );
          return false;
        }
        setPlayerId(uid);
        subscribeToRoom(code);
        return true;
      } catch (err) {
        console.error(err);
        setError('Não foi possível reconectar ao telão. Tente novamente.');
        return false;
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
      if (!isFirebaseConfigured || !realtimeDb) {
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

        const roomRef = ref(realtimeDb, `rooms/${code}`);
        const snap = await get(roomRef);

        if (!snap.exists()) {
          setError(`Sala "${code}" não encontrada.`);
          return;
        }

        const data = fromStoredRoom(snap.val());
        if (!data) {
          setError('Os dados desta sala estão inválidos.');
          return;
        }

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

          const joinResult = await runTransaction(
            child(roomRef, `players/${uid}`),
            (current) =>
              current === null ? { ...newPlayer, order: Date.now() } : current,
          );
          if (!joinResult.committed) {
            setError('Não foi possível entrar. A partida pode ter começado.');
            return;
          }

          // No Modo Telão, o primeiro jogador que entra vira o host da sala
          // (o telão fica só exibindo a partida).
          if (data.mode === 'tv' && data.players.length === 0) {
            const tvCustodianId = data.screenId ?? data.hostId;
            const hostClaim = await runTransaction(
              child(roomRef, 'state/hostId'),
              (current) => {
                if (typeof current !== 'string') return;
                if (current !== tvCustodianId) return;
                return uid;
              },
            );
            if (hostClaim.committed && hostClaim.snapshot.val() === uid) {
              await runTransaction(
                child(roomRef, `players/${uid}`),
                (current) => {
                  if (!current || typeof current !== 'object') return current;
                  return { ...(current as StoredPlayer), isHost: true };
                },
              );
            }
          }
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

    const database = realtimeDb;
    if (room && !isLocalRoom && database && playerId) {
      try {
        const tvScreenId = room.mode === 'tv' ? (room.screenId ?? null) : null;
        const isTvScreen =
          room.mode === 'tv' && (tvScreenId ?? room.hostId) === playerId;
        const isHostLeaving = room.hostId === playerId;
        const remaining = room.players.filter((p) => p.id !== playerId);
        if (isTvScreen) {
          await remove(ref(database, `rooms/${room.code}`));
        } else if (isHostLeaving) {
          if (remaining.length === 0) {
            if (tvScreenId && room.phase === 'lobby') {
              // Devolve o controle ao telão: o próximo jogador que entrar vira host.
              await remove(
                ref(database, `rooms/${room.code}/players/${playerId}`),
              );
              const stored = toStoredRoom({
                ...room,
                hostId: tvScreenId,
                players: [],
                updatedAt: Math.max(Date.now(), room.createdAt, room.updatedAt),
              });
              await set(
                ref(database, `rooms/${room.code}/state`),
                stored.state,
              );
            } else {
              await remove(ref(database, `rooms/${room.code}`));
            }
          } else {
            const nextHostId =
              remaining.find((p) => !p.isBot)?.id ?? remaining[0].id;
            const updatedRemaining = remaining.map((p) => ({
              ...p,
              isHost: p.id === nextHostId,
            }));
            await Promise.all(
              updatedRemaining.map((player, order) =>
                set(ref(database, `rooms/${room.code}/players/${player.id}`), {
                  ...player,
                  order,
                }),
              ),
            );
            await remove(
              ref(database, `rooms/${room.code}/players/${playerId}`),
            );
            const stored = toStoredRoom({
              ...room,
              hostId: nextHostId,
              players: updatedRemaining,
              updatedAt: Math.max(Date.now(), room.createdAt, room.updatedAt),
            });
            await set(ref(database, `rooms/${room.code}/state`), stored.state);
          }
        } else if (remaining.length !== room.players.length) {
          await remove(ref(database, `rooms/${room.code}/players/${playerId}`));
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

    if (room && !isLocalRoom && realtimeDb && room.hostId === playerId) {
      try {
        await remove(ref(realtimeDb, `rooms/${room.code}`));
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
      const nextRoom = {
        ...room,
        players: nextPlayers,
        updatedAt: Date.now(),
      };
      if (isLocalRoom || !realtimeDb) {
        await persistRoom(nextRoom);
        return;
      }

      const player = nextPlayers.find((item) => item.id === playerId);
      if (!player) return;
      await update(ref(realtimeDb, `rooms/${room.code}/players/${playerId}`), {
        avatarColor: player.avatarColor,
        avatarEmoji: player.avatarEmoji ?? null,
      });
    },
    [room, playerId, isLocalRoom, persistRoom],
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

    const { cards, usedCardIds: nextUsed } = drawFiveCards(
      room.config.decks,
      room.usedCardIds,
      room.config.customCards,
    );
    const rankerIndex = (nextRoundNumber - 1) % room.players.length;
    const ranker = room.players[rankerIndex];
    const usesDeckPicker = room.config.drawMode === 'deck';

    const nextRound: RoundState = {
      number: nextRoundNumber,
      rankerId: ranker.id,
      cards,
      cardsPicked: !usesDeckPicker,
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

  // Ranqueador terminou de puxar as 5 cartas do baralho (libera as cartas para a mesa/telão)
  const completeDeckPick = useCallback(async () => {
    if (
      !room ||
      !room.currentRound ||
      room.phase !== 'ranking' ||
      room.currentRound.cardsPicked !== false
    ) {
      return;
    }
    if (!room.isPassAndPlay && room.currentRound.rankerId !== playerId) return;
    await persistRoom({
      ...room,
      currentRound: {
        ...room.currentRound,
        cardsPicked: true,
      },
      updatedAt: Date.now(),
    });
  }, [room, playerId, persistRoom]);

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
        usedCardIds: [
          ...room.usedCardIds.filter((id) => id !== replacement.id),
          replacement.id,
        ],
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

    const { cards, usedCardIds: nextUsed } = drawFiveCards(
      room.config.decks,
      room.usedCardIds,
      room.config.customCards,
    );

    await persistRoom({
      ...room,
      usedCardIds: nextUsed,
      currentRound: {
        ...room.currentRound,
        rankerId: nextRanker.id,
        cards,
        cardsPicked: room.config.drawMode !== 'deck',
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
        cardsPicked: true,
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

      if (isLocalRoom || !realtimeDb) {
        setRoom({
          ...room,
          currentRound: nextRound,
          updatedAt: Date.now(),
        });
        return;
      }

      await set(
        ref(realtimeDb, `rooms/${room.code}/activity/groupGuess`),
        groupGuess,
      );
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

      if (isLocalRoom || !realtimeDb) {
        setRoom({
          ...room,
          currentRound: nextRound,
          updatedAt: Date.now(),
        });
        return;
      }

      await set(
        ref(realtimeDb, `rooms/${room.code}/activity/guesses/${playerId}`),
        guess,
      );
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
  const isTvDisplay = Boolean(
    room &&
    room.mode === 'tv' &&
    playerId &&
    (room.screenId ?? room.hostId) === playerId,
  );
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
    isTvDisplay,
    isRanker,
    isDemoMode,
    isFirebaseConfigured,
    totalRounds,
    loading,
    error,
    passwordRequired,
    createRoom,
    createTvRoom,
    resumeTvRoom,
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
    completeDeckPick,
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
