export type DeckId =
  | 'classico'
  | 'quebra_gelo'
  | 'polemico'
  | 'cultura_pop'
  | 'comidas_roles'
  | 'nostalgia'
  | 'picante';

export type ScoringMode = 'coop' | 'competitive';

export type CardDrawMode = 'auto' | 'deck';

export type RoomMode = 'online' | 'tv';

export type GamePhase =
  'lobby' | 'ranking' | 'guessing' | 'revealing' | 'finished';

export interface ThemeCard {
  id: string;
  deck: DeckId | 'custom';
  text: string;
  tone: 'cool' | 'warm';
  isCustom?: boolean;
}

export interface PlayerProfile {
  name: string;
  avatarColor?: string;
  avatarEmoji?: string;
}

export interface Player {
  id: string;
  name: string;
  score: number;
  isHost: boolean;
  isBot?: boolean;
  avatarColor: string;
  avatarEmoji?: string;
  joinedAt: number;
}

export interface RoomConfig {
  decks: DeckId[];
  customCards?: string[];
  scoringMode: ScoringMode;
  drawMode: CardDrawMode;
  maxRounds: number; // 0 = 1 rodada por jogador, ou 4 | 6 | 8 | 10 | custom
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
  cardsPicked?: boolean; // false while ranker still pulling cards from the deck
  secretOrder: string[]; // 5 card IDs once ranker locks in
  groupGuess: string[]; // Shared consensus order in coop mode
  guesses: Record<string, PlayerGuess>; // Individual guesses in competitive mode
  revealedPositions: number[]; // Positions 0..4 revealed so far
  mulliganUsed?: boolean;
  guessingStartedAt?: number;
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
  playerHits?: Record<string, number>;
  hits: number;
  maxHits: number;
}

export interface RoomState {
  code: string;
  mode?: RoomMode;
  password?: string;
  isPassAndPlay?: boolean;
  phase: GamePhase;
  hostId: string; // First player / creator; in TV mode transfers to the first player who joins
  screenId?: string; // TV display device uid (Modo Telão)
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
