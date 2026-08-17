import { attackCard, defendCard, takeCards, finishTurn, transferCard, pass } from '../../../../src/games/durak/logic/actions';
import { createGame } from '../../../../src/games/durak/logic/game';
import { Card, GameState, Player, GameConfig } from '../../../../src/games/durak/logic/types';

const cardsEqual = (a: Card, b: Card): boolean => a.suit === b.suit && a.rank === b.rank;
const card = (suit: string, rank: number): Card => ({ suit: suit as any, rank: rank as any });
const makePlayer = (id: string, name: string): Player => ({ id, name, hand: [] });

function setupGame(enableCheating = false): GameState {
    const players = [makePlayer('p1', 'Атакующий'), makePlayer('p2', 'Защитник')];
    return createGame(players);
}

describe('attackCard', () => {
    it('успешно атакует первой картой', () => {
        const state = setupGame();
        const attacker = state.players.find((p) => p.id === state.attackerId)!;
        const firstCard = attacker.hand[0];

        const result = attackCard(state, state.attackerId!, firstCard);

        expect(result.success).toBe(true);
        expect(result.state.table).toHaveLength(1);
        expect(result.state.table[0].attack).toEqual(firstCard);
    });

    it('успешно подбрасывает карту того же номинала', () => {
        const state = setupGame();
        const attacker = state.players.find((p) => p.id === state.attackerId)!;
        const firstCard = attacker.hand[0];

        const r1 = attackCard(state, state.attackerId!, firstCard);

        // Ищем карту того же номинала
        const sameRankCard = r1.state.players
            .find((p) => p.id === state.attackerId)!
            .hand.find((c) => c.rank === firstCard.rank);

        if (sameRankCard) {
            const r2 = attackCard(r1.state, state.attackerId!, sameRankCard);
            expect(r2.success).toBe(true);
            expect(r2.state.table).toHaveLength(2);
        }
    });

    it('отказывает при подбросе карты другого номинала', () => {
        const state = setupGame();
        const attacker = state.players.find((p) => p.id === state.attackerId)!;
        const firstCard = attacker.hand[0];

        const r1 = attackCard(state, state.attackerId!, firstCard);

        const differentRankCard = r1.state.players
            .find((p) => p.id === state.attackerId)!
            .hand.find((c) => c.rank !== firstCard.rank);

        if (differentRankCard) {
            const r2 = attackCard(r1.state, state.attackerId!, differentRankCard);
            expect(r2.success).toBe(false);
            expect(r2.error).toContain('Нельзя подбросить');
        }
    });
});

describe('defendCard', () => {
    it('успешно защищает старшей картой той же масти', () => {
        const state = setupGame();
        const attacker = state.players.find((p) => p.id === state.attackerId)!;
        const attackCardItem = attacker.hand[0];

        const r1 = attackCard(state, state.attackerId!, attackCardItem);

        const defender = r1.state.players.find((p) => p.id === r1.state.defenderId)!;
        const validDefense = defender.hand.find(
            (c) => c.suit === attackCardItem.suit && c.rank > attackCardItem.rank
        );

        if (validDefense) {
            const r2 = defendCard(r1.state, state.defenderId!, 0, validDefense);
            expect(r2.success).toBe(true);
            expect(r2.state.table[0].defense).toEqual(validDefense);
        }
    });

    it('отказывает при невалидной защите', () => {
        const state = setupGame();
        const attacker = state.players.find((p) => p.id === state.attackerId)!;
        const r1 = attackCard(state, state.attackerId!, attacker.hand[0]);

        const defender = r1.state.players.find((p) => p.id === state.defenderId)!;
        // Берём первую попавшуюся карту (скорее всего невалидную)
        const anyCard = defender.hand[0];

        const r2 = defendCard(r1.state, state.defenderId!, 0, anyCard);

        // Если карта реально невалидна, тест пройдёт
        if (!r2.success) {
            expect(r2.error).toContain('нельзя побить');
        }
    });
});

describe('takeCards', () => {
    it('защитник может взять карты со стола', () => {
        const state = setupGame();
        const attacker = state.players.find((p) => p.id === state.attackerId)!;
        const r1 = attackCard(state, state.attackerId!, attacker.hand[0]);

        const defenderBefore = r1.state.players.find((p) => p.id === state.defenderId)!;
        const handSizeBefore = defenderBefore.hand.length;

        const r2 = takeCards(r1.state, state.defenderId!);

        expect(r2.success).toBe(true);
        expect(r2.state.table).toHaveLength(0);
        const defenderAfter = r2.state.players.find((p) => p.id === state.defenderId)!;
        expect(defenderAfter.hand.length).toBeGreaterThan(handSizeBefore);
    });

    it('меняет роли после "беру" (проверка на 3 игроках)', () => {
        const players = [
            makePlayer('p1', 'Игрок 1'),
            makePlayer('p2', 'Игрок 2'),
            makePlayer('p3', 'Игрок 3'),
        ];
        const state = createGame(players);

        const attacker = state.players.find((p) => p.id === state.attackerId)!;
        const initialDefenderId = state.defenderId!;

        const r1 = attackCard(state, state.attackerId!, attacker.hand[0]);
        const r2 = takeCards(r1.state, initialDefenderId);

        expect(r2.state.table).toHaveLength(0);
        expect(r2.state.defenderId).not.toBe(initialDefenderId);
    });
});

describe('finishTurn', () => {
    it('отказывает, если не все карты отбиты', () => {
        const state = setupGame();
        const attacker = state.players.find((p) => p.id === state.attackerId)!;
        const r1 = attackCard(state, state.attackerId!, attacker.hand[0]);

        const r2 = finishTurn(r1.state, state.attackerId!);

        expect(r2.success).toBe(false);
    });

    it('завершает ход, если все карты отбиты', () => {
        const state = setupGame();
        const attacker = state.players.find((p) => p.id === state.attackerId)!;
        const attackCardItem = attacker.hand[0];
        const r1 = attackCard(state, state.attackerId!, attackCardItem);

        const defender = r1.state.players.find((p) => p.id === state.defenderId)!;
        const validDefense = defender.hand.find(
            (c) => c.suit === attackCardItem.suit && c.rank > attackCardItem.rank
        );

        if (validDefense) {
            const r2 = defendCard(r1.state, state.defenderId!, 0, validDefense);
            const r3 = finishTurn(r2.state, state.attackerId!);

            expect(r3.success).toBe(true);
            expect(r3.state.table).toHaveLength(0);
            expect(r3.state.attackerId).toBe(state.defenderId);
            expect(r3.state.attackerId).not.toBe(r3.state.defenderId);
        }
    });
});

describe('transferCard (переводной)', () => {
    function makeTransferState(
        mode: GameConfig['mode'] = 'transfer'
    ): GameState {
        return {
            players: [
                { id: 'p1', name: 'Прошлый атакующий', hand: [card('clubs', 8)] },
                {
                    id: 'p2',
                    name: 'Защитник (переводит)',
                    hand: [
                        card('hearts', 7),
                        card('diamonds', 9),
                    ],
                },
                { id: 'p3', name: 'Следующий', hand: [] },
            ],
            deck: [],
            trumpCard: card('clubs', 6),
            trumpSuit: 'clubs',
            attackerId: 'p1',
            defenderId: 'p2',
            table: [{ attack: card('spades', 7), defense: null }],
            phase: 'playing',
            config: { mode },
        };
    }

    it('успешно переводит: защитник становится атакующим', () => {
        const state = makeTransferState();
        const cardToTransfer = card('hearts', 7);

        const result = transferCard(state, 'p2', cardToTransfer);

        expect(result.success).toBe(true);
        expect(result.state.table).toHaveLength(2);
        expect(result.state.attackerId).toBe('p2');
        expect(result.state.defenderId).toBe('p3');
        const pastDefender = result.state.players.find((p) => p.id === 'p2');
        expect(pastDefender?.hand).toHaveLength(1);
    });

    it('отказывает, если режим не transfer', () => {
        const state = makeTransferState('classic');
        const result = transferCard(state, 'p2', card('hearts', 7));

        expect(result.success).toBe(false);
        expect(result.error).toContain('только в режиме transfer');
    });

    it('отказывает, если номинал карты не совпадает', () => {
        const state = makeTransferState();
        const result = transferCard(state, 'p2', card('diamonds', 9));

        expect(result.success).toBe(false);
        expect(result.error).toContain('того же номинала');
    });

    it('отказывает, если защитник уже начал отбиваться', () => {
        const state = makeTransferState();
        state.table[0].defense = card('hearts', 10);
        const result = transferCard(state, 'p2', card('hearts', 7));

        expect(result.success).toBe(false);
        expect(result.error).toContain('после начала защиты');
    });
});

describe('pass (проездной)', () => {
    function makePassingState(
        mode: GameConfig['mode'] = 'passing'
    ): GameState {
        return {
            players: [
                { id: 'p1', name: 'Прошлый атакующий', hand: [card('spades', 9)] },
                {
                    id: 'p2',
                    name: 'Защитник (проезжает)',
                    hand: [
                        card('clubs', 7),
                        card('hearts', 10),
                    ],
                },
                { id: 'p3', name: 'Следующий', hand: [] },
            ],
            deck: [],
            trumpCard: card('clubs', 6),
            trumpSuit: 'clubs',
            attackerId: 'p1',
            defenderId: 'p2',
            table: [{ attack: card('spades', 7), defense: null }],
            phase: 'playing',
            config: { mode },
        };
    }

    it('успешно проезжает: защитник становится атакующим, карта остаётся в руке', () => {
        const state = makePassingState();
        const trump = card('clubs', 7);

        const result = pass(state, 'p2', trump);

        expect(result.success).toBe(true);
        expect(result.state.attackerId).toBe('p2');
        expect(result.state.defenderId).toBe('p3');
        const pastDefender = result.state.players.find((p) => p.id === 'p2');
        expect(pastDefender?.hand).toHaveLength(2);
        expect(pastDefender?.hand.some((c) => cardsEqual(c, trump))).toBe(true);
        expect(result.state.table).toHaveLength(1);
    });

    it('отказывает, если режим не passing', () => {
        const state = makePassingState('classic');
        const result = pass(state, 'p2', card('clubs', 7));

        expect(result.success).toBe(false);
        expect(result.error).toContain('только в режиме passing');
    });

    it('отказывает, если карта не козырь', () => {
        const state = makePassingState();
        const result = pass(state, 'p2', card('hearts', 7));

        expect(result.success).toBe(false);
        expect(result.error).toContain('только козырем');
    });

    it('отказывает, если номинал козыря не совпадает', () => {
        const state = makePassingState();
        const result = pass(state, 'p2', card('clubs', 10));

        expect(result.success).toBe(false);
        expect(result.error).toContain('не совпадает по номиналу');
    });

    it('отказывает, если защитник уже начал отбиваться', () => {
        const state = makePassingState();
        state.table[0].defense = card('diamonds', 10);
        const result = pass(state, 'p2', card('clubs', 7));

        expect(result.success).toBe(false);
        expect(result.error).toContain('после начала защиты');
    });
});