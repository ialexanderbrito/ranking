import { ALL_THEME_CARDS } from '@/data/decks';
import type { DeckId, ThemeCard } from '@/types/game';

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

export function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function drawFiveCards(
  selectedDecks: DeckId[],
  usedCardIds: string[],
): { cards: ThemeCard[]; resetUsed: boolean } {
  const pool = ALL_THEME_CARDS.filter((c) => selectedDecks.includes(c.deck));
  const usedSet = new Set(usedCardIds);
  const available = pool.filter((c) => !usedSet.has(c.id));

  if (available.length >= 5) {
    const picked = shuffleArray(available).slice(0, 5);
    return { cards: picked, resetUsed: false };
  }

  // Se acabaram as cartas inéditas, embaralha o baralho inteiro novamente
  const picked = shuffleArray(pool).slice(0, 5);
  return { cards: picked, resetUsed: true };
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
