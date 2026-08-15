// Масти карт
export type Suit = 'hearts' | 'diamonds' | 'clubs' | 'spades';

// Номиналы: 6-10, 11=Валет, 12=Дама, 13=Король, 14=Туз
// Числа удобны для сравнения: чем больше, тем старше карта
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

// Фаза игры
export type GamePhase = 'waiting' | 'playing' | 'finished';

// Пара карт на столе: атакующая и (опционально) защитная
export interface TablePair {
    attack: Card;
    defense: Card | null;
}

export interface GameState {
    players: Player[];
    deck: Card[];
    trumpCard: Card | null;    // козырная карта (низ колоды)
    trumpSuit: Suit | null;     // козырная масть
    attackerId: string | null;  // кто атакует
    defenderId: string | null;  // кто защищается
    table: TablePair[];         // карты на столе
    phase: GamePhase;
}