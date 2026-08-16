import { createDeck, shuffleDeck, dealCards } from '../../../../src/games/durak/logic/deck';

describe('createDeck', () => {
    it('создаёт колоду из 36 карт', () => {
        const deck = createDeck();
        expect(deck).toHaveLength(36);
    });

    it('все карты уникальны', () => {
        const deck = createDeck();
        const unique = new Set(deck.map(c => `${c.suit}-${c.rank}`));
        expect(unique.size).toBe(36);
    });

    it('содержит 4 масти по 9 карт', () => {
        const deck = createDeck();
        const suits = ['hearts', 'diamonds', 'clubs', 'spades'];
        for (const suit of suits) {
            expect(deck.filter(c => c.suit === suit)).toHaveLength(9);
        }
    });
});

describe('shuffleDeck', () => {
    it('не меняет количество карт', () => {
        const deck = createDeck();
        const shuffled = shuffleDeck(deck);
        expect(shuffled).toHaveLength(36);
    });

    it('не мутирует исходную колоду', () => {
        const deck = createDeck();
        const original = [...deck];
        shuffleDeck(deck);
        expect(deck).toEqual(original);
    });
});

describe('dealCards', () => {
    it('раздаёт нужное количество карт', () => {
        const deck = createDeck();
        const { cards, rest } = dealCards(deck, 6);
        expect(cards).toHaveLength(6);
        expect(rest).toHaveLength(30);
    });
});