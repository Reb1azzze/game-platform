// Режимы игры
export type GameMode = 'classic' | 'transfer';

export interface GameConfig {
    mode: GameMode;
}

// Масти карт
export type Suit = 'hearts' | 'diamonds' | 'clubs' | 'spades';

// Номиналы: 6-10, 11=Валет, 12=Дама, 13=Король, 14=Туз
export type Rank = 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14;

export interface Card {
    suit: Suit;
    rank: Rank;
}

export interface Player {
    id: string;
    name: string;
    hand: Card[];
}

export type GamePhase = 'waiting' | 'playing' | 'finished';

export interface TablePair {
    attack: Card;
    defense: Card | null;
}

export interface GameState {
    players: Player[];
    deck: Card[];
    trumpCard: Card | null;
    trumpSuit: Suit | null;
    attackerId: string | null;
    defenderId: string | null;
    table: TablePair[];
    phase: GamePhase;
    config: GameConfig;
    loserId: string | null;
    activeAtTurnStart: string[];
}