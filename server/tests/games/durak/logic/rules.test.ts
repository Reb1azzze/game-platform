import { canBeat } from '../../../../src/games/durak/logic/rules';
import { Card, Rank, Suit } from '../../../../src/games/durak/logic/types';

const card = (suit: Suit, rank: Rank): Card => ({ suit, rank });

describe('canBeat', () => {
    const trump: Suit = 'hearts'; // козырь — червы

    it('старшая карта той же масти бьёт младшую', () => {
        expect(canBeat(card('spades', 6), card('spades', 10), trump)).toBe(true);
    });

    it('младшая карта той же масти НЕ бьёт старшую', () => {
        expect(canBeat(card('spades', 10), card('spades', 6), trump)).toBe(false);
    });

    it('козырь бьёт любую не-козырную карту', () => {
        expect(canBeat(card('spades', 14), card('hearts', 6), trump)).toBe(true);
    });

    it('не-козырь НЕ бьёт козырь', () => {
        expect(canBeat(card('hearts', 6), card('spades', 14), trump)).toBe(false);
    });

    it('старший козырь бьёт младший козырь', () => {
        expect(canBeat(card('hearts', 6), card('hearts', 14), trump)).toBe(true);
    });

    it('карта другой не-козырной масти НЕ бьёт', () => {
        expect(canBeat(card('spades', 10), card('clubs', 14), trump)).toBe(false);
    });
});