import { Card, Suit, Rank } from './types';

const SUITS: Suit[] = ['hearts', 'diamonds', 'clubs', 'spades'];
const RANKS: Rank[] = [6, 7, 8, 9, 10, 11, 12, 13, 14];

// Создать новую колоду из 36 карт
export function createDeck(): Card[] {
    const deck: Card[] = [];
    for (const suit of SUITS) {
        for (const rank of RANKS) {
            deck.push({ suit, rank });
        }
    }
    return deck;
}

// Перемешать колоду (алгоритм Фишера-Йетса)
export function shuffleDeck(deck: Card[]): Card[] {
    const shuffled = [...deck];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

// Раздать count карт сверху колоды, вернуть их и остаток
export function dealCards(deck: Card[], count: number): { cards: Card[]; rest: Card[] } {
    return {
        cards: deck.slice(0, count),
        rest: deck.slice(count),
    };
}