import { ALL_THEME_CARDS } from '@/data/decks';
import type { DeckId, RoomState, ThemeCard } from '@/types/game';

export const AVATAR_COLORS = [
  '#F06EAA', // 1º Rosa
  '#5EC4E8', // 3º Azul
  '#B8D959', // 2º Lima
  '#F48C42', // 4º Laranja
  '#FACB3D', // 5º Amarelo
  '#A86EE8', // Roxo
  '#2EC4B6', // Turquesa
  '#EF5350', // Coral
  '#7E8CE0', // Índigo
  '#EC70A8', // Magenta
];

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateRoomCode(length = 5): string {
  let code = '';
  for (let i = 0; i < length; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

const RECENT_CARDS_STORAGE_KEY = 'ranking_recent_cards_v1';
const MAX_RECENT_CARDS = 300;

function randomIndex(maxExclusive: number): number {
  if (maxExclusive <= 1) return 0;
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.getRandomValues === 'function'
  ) {
    const arr = new Uint32Array(1);
    const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
    let value: number;
    do {
      crypto.getRandomValues(arr);
      value = arr[0];
    } while (value >= limit);
    return value % maxExclusive;
  }
  return Math.floor(Math.random() * maxExclusive);
}

function loadRecentCardIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_CARDS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string')
      : [];
  } catch {
    return [];
  }
}

function recordRecentCardIds(cardIds: string[]): void {
  if (typeof window === 'undefined' || cardIds.length === 0) return;
  try {
    const prev = loadRecentCardIds().filter((id) => !cardIds.includes(id));
    const next = [...prev, ...cardIds].slice(-MAX_RECENT_CARDS);
    window.localStorage.setItem(RECENT_CARDS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

export function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildCustomThemeCards(customCards: string[] = []): ThemeCard[] {
  return customCards
    .map((text) => text.trim())
    .filter(Boolean)
    .map((text, idx) => ({
      id: `custom-${idx + 1}-${text.slice(0, 12).toLowerCase().replace(/\s+/g, '-')}`,
      deck: 'custom' as const,
      text,
      tone: idx % 2 === 0 ? ('warm' as const) : ('cool' as const),
      isCustom: true,
    }));
}

function buildCardPool(
  selectedDecks: DeckId[],
  customCards: string[] = [],
): ThemeCard[] {
  const basePool = ALL_THEME_CARDS.filter((c) =>
    selectedDecks.includes(c.deck as DeckId),
  );
  const customPool = buildCustomThemeCards(customCards);
  const merged = [...basePool, ...customPool];
  return merged.length >= 5 ? merged : ALL_THEME_CARDS.slice(0, 20);
}

export function drawFiveCards(
  selectedDecks: DeckId[],
  usedCardIds: string[],
  customCards: string[] = [],
): { cards: ThemeCard[]; usedCardIds: string[] } {
  const pool = buildCardPool(selectedDecks, customCards);
  const poolById = new Map(pool.map((card) => [card.id, card]));
  // Keep only cards that still belong to the selected pool, preserving draw
  // order (oldest first) and removing duplicates so rotations can reuse the
  // least-recent cards safely.
  const used = Array.from(
    new Set(usedCardIds.filter((id) => poolById.has(id))),
  );
  const usedSet = new Set(used);
  const recentSet = new Set(loadRecentCardIds());

  const unseen = pool.filter((card) => !usedSet.has(card.id));

  if (unseen.length >= 5) {
    // Prefer cards not seen in recent sessions on this device, then shuffle.
    const freshFirst = shuffleArray(
      unseen.filter((card) => !recentSet.has(card.id)),
    );
    const seenLater = shuffleArray(
      unseen.filter((card) => recentSet.has(card.id)),
    );
    const picked = [...freshFirst, ...seenLater].slice(0, 5);
    recordRecentCardIds(picked.map((card) => card.id));
    return {
      cards: picked,
      usedCardIds: [...used, ...picked.map((card) => card.id)],
    };
  }

  // Pool exhausted for this cycle: use every remaining unseen card first and
  // then bring back the oldest-used cards (LRU), so no theme repeats before
  // the whole deck pool has been played.
  const need = 5 - unseen.length;
  const reuseIds = used.slice(0, need);
  const reuseSet = new Set(reuseIds);
  const reusedCards = reuseIds
    .map((id) => poolById.get(id))
    .filter((card): card is ThemeCard => Boolean(card));
  const picked = shuffleArray([...shuffleArray(unseen), ...reusedCards]);
  recordRecentCardIds(picked.map((card) => card.id));
  return {
    cards: picked,
    usedCardIds: [
      ...used.filter((id) => !reuseSet.has(id)),
      ...picked.map((card) => card.id),
    ],
  };
}

export function drawReplacementCard(
  selectedDecks: DeckId[],
  usedCardIds: string[],
  currentCardIds: string[],
  customCards: string[] = [],
): ThemeCard | null {
  const pool = buildCardPool(selectedDecks, customCards);
  const poolById = new Map(pool.map((card) => [card.id, card]));
  const used = Array.from(
    new Set(usedCardIds.filter((id) => poolById.has(id))),
  );
  const blocked = new Set([...used, ...currentCardIds]);
  const recentSet = new Set(loadRecentCardIds());

  const fresh = pool.filter((card) => !blocked.has(card.id));
  if (fresh.length > 0) {
    const unseenFresh = fresh.filter((card) => !recentSet.has(card.id));
    const chosen = shuffleArray(
      unseenFresh.length > 0 ? unseenFresh : fresh,
    )[0];
    recordRecentCardIds([chosen.id]);
    return chosen;
  }

  // Pool exhausted: bring back the least-recently used card that is not in the
  // current round.
  const currentSet = new Set(currentCardIds);
  const fallbackId = used.find((id) => !currentSet.has(id));
  if (fallbackId) {
    const chosen = poolById.get(fallbackId);
    if (chosen) {
      recordRecentCardIds([chosen.id]);
      return chosen;
    }
  }
  return null;
}

export function countExactMatches(
  secretOrder: string[],
  guessOrder: string[],
): number {
  let hits = 0;
  for (let i = 0; i < Math.min(secretOrder.length, guessOrder.length); i++) {
    if (secretOrder[i] === guessOrder[i]) {
      hits += 1;
    }
  }
  return hits;
}

/**
 * Gera um palpite de bot semi-realista (às vezes acerta 2-4 posições para deixar o modo demo divertido)
 */
export function generateBotGuessOrder(secretOrder: string[]): string[] {
  const order = [...secretOrder];
  const swaps = Math.floor(Math.random() * 3) + 1; // 1 a 3 trocas
  for (let s = 0; s < swaps; s++) {
    const a = Math.floor(Math.random() * order.length);
    const b = Math.floor(Math.random() * order.length);
    [order[a], order[b]] = [order[b], order[a]];
  }
  return order;
}

export type AffinityIconKey =
  'telepathy' | 'gold' | 'almost' | 'chaos' | 'mystery';

export interface AffinityBadge {
  title: string;
  subtitle: string;
  iconKey: AffinityIconKey;
  accent: string;
  softBg: string;
}

export function getAffinityBadge(percentage: number): AffinityBadge {
  if (percentage >= 85) {
    return {
      title: 'Telepatia Pura!',
      subtitle: 'Vocês literalmente leem a mente uns dos outros!',
      iconKey: 'telepathy',
      accent: '#C83EA3',
      softBg: '#FDE3F0',
    };
  }
  if (percentage >= 65) {
    return {
      title: 'Sintonia de Ouro!',
      subtitle: 'Essa galera se conhece muito bem — quase sem surpresas!',
      iconKey: 'gold',
      accent: '#B88700',
      softBg: '#FEF5D1',
    };
  }
  if (percentage >= 45) {
    return {
      title: 'Quase Lá!',
      subtitle: 'Rolou sintonia, mas alguns gostos secretos chocaram a mesa!',
      iconKey: 'almost',
      accent: '#6E8F18',
      softBg: '#F0F9D4',
    };
  }
  if (percentage >= 25) {
    return {
      title: 'Caos Divertido!',
      subtitle: 'Muitas reviravoltas! Ainda tem muito segredo pra descobrir.',
      iconKey: 'chaos',
      accent: '#C9641B',
      softBg: '#FEE9D9',
    };
  }
  return {
    title: 'Mistério Total!',
    subtitle: 'Precisam de mais happy hours e partidas juntos!',
    iconKey: 'mystery',
    accent: '#2486AB',
    softBg: '#DFF5FD',
  };
}

export interface MatchAward {
  id: string;
  label: string;
  winner: string;
  detail: string;
  accent: string;
  softBg: string;
}

export function computeMatchAwards(room: RoomState): MatchAward[] {
  const awards: MatchAward[] = [];
  if (room.history.length === 0) return awards;

  // 1. Quem mais acertou (Competitivo) ou Melhor Rodada (Cooperativo)
  if (room.config.scoringMode === 'competitive') {
    const sorted = [...room.players].sort((a, b) => b.score - a.score);
    if (sorted[0]) {
      awards.push({
        id: 'top-scorer',
        label: 'Mente Afiada',
        winner: sorted[0].name,
        detail: `${sorted[0].score} pts no placar geral`,
        accent: '#C94483',
        softBg: '#FDE3F0',
      });
    }
  } else {
    const bestRound = [...room.history].sort((a, b) => b.hits - a.hits)[0];
    if (bestRound) {
      awards.push({
        id: 'best-round',
        label: 'Melhor Sintonia',
        winner: `Rodada #${bestRound.roundNumber} (${bestRound.rankerName})`,
        detail: `${bestRound.hits}/5 posições exatas`,
        accent: '#6E8F18',
        softBg: '#F0F9D4',
      });
    }
  }

  // 2. Mais Imprevisível (Ranqueador com menos acertos médios da mesa)
  const rankerStats = new Map<
    string,
    { name: string; totalHits: number; count: number }
  >();
  for (const entry of room.history) {
    const current = rankerStats.get(entry.rankerId) ?? {
      name: entry.rankerName,
      totalHits: 0,
      count: 0,
    };
    current.totalHits += entry.hits;
    current.count += 1;
    rankerStats.set(entry.rankerId, current);
  }
  const unpredictable = [...rankerStats.values()].sort(
    (a, b) => a.totalHits / a.count - b.totalHits / b.count,
  )[0];
  if (unpredictable) {
    const avg = (unpredictable.totalHits / unpredictable.count).toFixed(1);
    awards.push({
      id: 'unpredictable',
      label: 'Mais Imprevisível',
      winner: unpredictable.name,
      detail: `Média de ${avg}/5 acertos da mesa`,
      accent: '#C9641B',
      softBg: '#FEE9D9',
    });
  }

  // 3. Sintonia Máxima (dupla com mais acertos no competitivo) ou Maior Surpresa da Noite
  if (room.config.scoringMode === 'competitive') {
    const pairHits = new Map<
      string,
      { guesser: string; ranker: string; hits: number }
    >();
    const playerNameMap = new Map(room.players.map((p) => [p.id, p.name]));

    for (const entry of room.history) {
      if (!entry.playerHits) continue;
      for (const [guesserId, hits] of Object.entries(entry.playerHits)) {
        const key = `${guesserId}->${entry.rankerId}`;
        const prev = pairHits.get(key) ?? {
          guesser: playerNameMap.get(guesserId) ?? 'Jogador',
          ranker: entry.rankerName,
          hits: 0,
        };
        prev.hits += hits;
        pairHits.set(key, prev);
      }
    }

    const bestPair = [...pairHits.values()].sort((a, b) => b.hits - a.hits)[0];
    if (bestPair && bestPair.hits > 0) {
      awards.push({
        id: 'max-synergy',
        label: 'Sintonia Máxima',
        winner: `${bestPair.guesser} + ${bestPair.ranker}`,
        detail: `${bestPair.hits} acertos lendo a mente`,
        accent: '#2486AB',
        softBg: '#DFF5FD',
      });
    }
  }

  // Maior Surpresa da Noite (se ainda não fechou 3 prêmios)
  if (awards.length < 3) {
    let biggestTwist: {
      cardText: string;
      rankerName: string;
      distance: number;
      actualPos: number;
    } | null = null;

    for (const entry of room.history) {
      const cardMap = new Map(entry.cards.map((c) => [c.id, c.text]));
      for (let i = 0; i < entry.secretOrder.length; i++) {
        const cardId = entry.secretOrder[i];
        const guessedIdx = entry.groupGuess.indexOf(cardId);
        if (guessedIdx === -1) continue;
        const distance = Math.abs(i - guessedIdx);
        if (!biggestTwist || distance > biggestTwist.distance) {
          biggestTwist = {
            cardText: cardMap.get(cardId) ?? '',
            rankerName: entry.rankerName,
            distance,
            actualPos: i + 1,
          };
        }
      }
    }

    if (biggestTwist && biggestTwist.distance > 0 && biggestTwist.cardText) {
      awards.push({
        id: 'biggest-twist',
        label: 'Maior Surpresa',
        winner: `“${biggestTwist.cardText}”`,
        detail: `Ficou em ${biggestTwist.actualPos}º no ranking de ${biggestTwist.rankerName}`,
        accent: '#B88700',
        softBg: '#FEF5D1',
      });
    }
  }

  return awards.slice(0, 3);
}
