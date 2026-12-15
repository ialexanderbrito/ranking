export type DeckId = 'classico' | 'quebra_gelo' | 'polemico';

export type ScoringMode = 'coop' | 'competitive';

export type GamePhase =
  'lobby' | 'ranking' | 'guessing' | 'revealing' | 'finished';

export interface ThemeCard {
  id: string;
  deck: DeckId;
  text: string;
  tone: 'cool' | 'warm';
}

export interface Player {
  id: string;
  name: string;
  score: number;
  isHost: boolean;
  isBot?: boolean;
  avatarColor: string;
  joinedAt: number;
}

export interface RoomConfig {
  decks: DeckId[];
  scoringMode: ScoringMode;
  maxRounds: number; // 0 = 1 rodada por jogador, ou 4 | 6 | 8 | 10
  timerSeconds: number; // 0 = sem timer, 60 | 90 | 120
}

export interface PlayerGuess {
  playerId: string;
  order: string[]; // 5 card IDs from 1º (mais ama) to 5º (mais odeia)
  submittedAt: number;
}

export interface RoundState {
  number: number;
  rankerId: string;
  cards: ThemeCard[]; // Always 5 cards
  secretOrder: string[]; // 5 card IDs once ranker locks in
  groupGuess: string[]; // Shared consensus order in coop mode
  guesses: Record<string, PlayerGuess>; // Individual guesses in competitive mode
  revealedPositions: number[]; // Positions 0..4 revealed so far
  scored: boolean;
  roundHits: number;
  startedAt: number;
}

export interface RoundHistoryEntry {
  roundNumber: number;
  rankerId: string;
  rankerName: string;
  cards: ThemeCard[];
  secretOrder: string[];
  groupGuess: string[];
  hits: number;
  maxHits: number;
}

export interface RoomState {
  code: string;
  password?: string;
  phase: GamePhase;
  hostId: string;
  config: RoomConfig;
  players: Player[];
  usedCardIds: string[];
  teamScore: number;
  teamMaxScore: number;
  currentRound: RoundState | null;
  history: RoundHistoryEntry[];
  createdAt: number;
  updatedAt: number;
}
