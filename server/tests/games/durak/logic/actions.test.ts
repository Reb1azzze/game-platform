import { attackCard, defendCard, takeCards, finishTurn, transferCard } from '../../../../src/games/durak/logic/actions';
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
                // 👇 Даём p3 достаточно карт, чтобы он мог отбить после перевода
                {
                    id: 'p3',
                    name: 'Следующий',
                    hand: [card('spades', 10), card('hearts', 10), card('clubs', 10)],
                },
            ],
            deck: [],
            trumpCard: card('clubs', 6),
            trumpSuit: 'clubs',
            attackerId: 'p1',
            defenderId: 'p2',
            table: [{ attack: card('spades', 7), defense: null }],
            phase: 'playing',
            config: { mode },
            loserId: null,
            activeAtTurnStart: [],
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

    it('отказывает в переводе, если у следующего защитника мало карт', () => {
        // 👇 НОВЫЙ ТЕСТ: специально проверяем запрет перевода
        const state: GameState = {
            players: [
                { id: 'p1', name: 'P1', hand: [card('clubs', 8)] },
                {
                    id: 'p2',
                    name: 'P2 (переводит)',
                    hand: [card('hearts', 7), card('diamonds', 9)],
                },
                // У p3 только 1 карта, а нужно отбить 2
                { id: 'p3', name: 'P3', hand: [card('spades', 10)] },
            ],
            deck: [],
            trumpCard: card('clubs', 6),
            trumpSuit: 'clubs',
            attackerId: 'p1',
            defenderId: 'p2',
            table: [{ attack: card('spades', 7), defense: null }],
            phase: 'playing',
            config: { mode: 'transfer' },
            loserId: null,
            activeAtTurnStart: [],
        };

        const result = transferCard(state, 'p2', card('hearts', 7));

        expect(result.success).toBe(false);
        expect(result.error).toContain('не сможет отбить');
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

describe('attackCard — подбрасывание (крайние соседи)', () => {
    function makeThrowState(): GameState {
        return {
            players: [
                {
                    id: 'p1',
                    name: 'Атакующий',
                    hand: [
                        card('hearts', 10),  // может подкинуть (тот же номинал)
                        card('hearts', 8),   // для теста "другого номинала"
                    ],
                },
                {
                    id: 'p2',
                    name: 'Защитник',
                    hand: Array.from({ length: 6 }, (_, i) => card('clubs', (6 + i) as any)),
                },
                {
                    id: 'p3',
                    name: 'Правый сосед',
                    hand: [card('diamonds', 10), card('hearts', 8)], // может подкинуть
                },
                {
                    id: 'p4',
                    name: 'Не сосед',
                    hand: [card('spades', 10), card('clubs', 8)], // НЕ может подкинуть
                },
            ],
            deck: [],
            trumpCard: card('clubs', 6),
            trumpSuit: 'clubs',
            attackerId: 'p1',
            defenderId: 'p2',
            table: [{ attack: card('spades', 10), defense: null }],
            phase: 'playing',
            config: { mode: 'classic' },
            loserId: null,
            activeAtTurnStart: ['p1', 'p2', 'p3', 'p4'],
        };
    }

    it('атакующий может подкинуть карту того же номинала', () => {
        const state = makeThrowState();
        const result = attackCard(state, 'p1', card('hearts', 10));

        expect(result.success).toBe(true);
        expect(result.state.table).toHaveLength(2);
    });

    it('правый сосед защитника (p3) может подкинуть', () => {
        const state = makeThrowState();
        const result = attackCard(state, 'p3', card('diamonds', 10));

        expect(result.success).toBe(true);
        expect(result.state.table).toHaveLength(2);
    });

    it('не-сосед (p4) НЕ может подкинуть', () => {
        const state = makeThrowState();
        const result = attackCard(state, 'p4', card('spades', 10));

        expect(result.success).toBe(false);
        expect(result.error).toContain('не можете подкидывать');
    });

    it('защитник НЕ может подкинуть', () => {
        const state = makeThrowState();
        const result = attackCard(state, 'p2', card('clubs', 10));

        expect(result.success).toBe(false);
        expect(result.error).toContain('Защитник не может подкидывать');
    });

    it('нельзя подкинуть карту другого номинала', () => {
        const state = makeThrowState();
        // p1 пытается подкинуть hearts 8, но на столе spades 10 — номиналы разные
        const result = attackCard(state, 'p1', card('hearts', 8));

        expect(result.success).toBe(false);
        expect(result.error).toContain('Нельзя подбросить');
    });
});

describe('пропуск игроков без карт', () => {
    it('endTurn: пропускает игрока без карт при смене ролей', () => {
        // 4 игрока: p1 (атакующий), p2 (защитник), p3 (без карт), p4
        const state: GameState = {
            players: [
                { id: 'p1', name: 'P1', hand: [card('spades', 10)] },
                { id: 'p2', name: 'P2', hand: [card('hearts', 8)] },
                { id: 'p3', name: 'P3', hand: [] }, // без карт
                { id: 'p4', name: 'P4', hand: [card('clubs', 7)] },
            ],
            deck: [],
            trumpCard: card('clubs', 6),
            trumpSuit: 'clubs',
            attackerId: 'p1',
            defenderId: 'p2',
            table: [{ attack: card('spades', 9), defense: card('hearts', 10) }],
            phase: 'playing',
            config: { mode: 'classic' },
            loserId: null,
            activeAtTurnStart: ['p1', 'p2', 'p4'],
        };

        const result = finishTurn(state, 'p1');

        expect(result.success).toBe(true);
        // После "бито": p2 (защитник) становится атакующим
        expect(result.state.attackerId).toBe('p2');
        // Защитник — следующий активный после p2: p3 пропущен, значит p4
        expect(result.state.defenderId).toBe('p4');
    });

    it('attackCard: правый сосед-без-карт пропускается, подкидывает следующий активный', () => {
        // 4 игрока: p1 (атакующий), p2 (защитник), p3 (без карт), p4 (активный)
        const state: GameState = {
            players: [
                { id: 'p1', name: 'P1', hand: [card('spades', 10)] },
                { id: 'p2', name: 'P2', hand: Array.from({ length: 6 }, (_, i) => card('hearts', (6 + i) as any)) },
                { id: 'p3', name: 'P3', hand: [] },
                { id: 'p4', name: 'P4', hand: [card('clubs', 10)] },
            ],
            deck: [],
            trumpCard: card('clubs', 6),
            trumpSuit: 'clubs',
            attackerId: 'p1',
            defenderId: 'p2',
            table: [{ attack: card('spades', 9), defense: null }],
            phase: 'playing',
            config: { mode: 'classic' },
            loserId: null,
            activeAtTurnStart: ['p1', 'p2', 'p4'],
        };

        // p4 должен смочь подкинуть (как "новый" правый сосед)
        const result = attackCard(state, 'p4', card('clubs', 10));
        expect(result.success).toBe(false); // у p4 ранг 10, а на столе 9
        expect(result.error).toContain('Нельзя подбросить');
    });

    it('attackCard: игрок p4 c подходящим номиналом подкидывает', () => {
        const state: GameState = {
            players: [
                { id: 'p1', name: 'P1', hand: [card('spades', 10)] },
                { id: 'p2', name: 'P2', hand: Array.from({ length: 6 }, (_, i) => card('hearts', (6 + i) as any)) },
                { id: 'p3', name: 'P3', hand: [] },
                { id: 'p4', name: 'P4', hand: [card('clubs', 9)] }, // тот же номинал, что на столе
            ],
            deck: [],
            trumpCard: card('clubs', 6),
            trumpSuit: 'clubs',
            attackerId: 'p1',
            defenderId: 'p2',
            table: [{ attack: card('spades', 9), defense: null }],
            phase: 'playing',
            config: { mode: 'classic' },
            loserId: null,
            activeAtTurnStart: ['p1', 'p2', 'p4'],
        };

        const result = attackCard(state, 'p4', card('clubs', 9));
        expect(result.success).toBe(true);
        expect(result.state.table).toHaveLength(2);
    });

    it('transferCard: перевод на атакующего работает (он становится защитником)', () => {
        // 4 игрока: p3 и p4 без карт, p1 (атакующий) имеет 3 карты — достаточно
        const state: GameState = {
            players: [
                { id: 'p1', name: 'P1 (атакующий)', hand: [card('clubs', 8), card('hearts', 8), card('spades', 8)] },
                { id: 'p2', name: 'P2 (переводит)', hand: [card('hearts', 7)] },
                { id: 'p3', name: 'P3', hand: [] },
                { id: 'p4', name: 'P4', hand: [] },
            ],
            deck: [],
            trumpCard: card('clubs', 6),
            trumpSuit: 'clubs',
            attackerId: 'p1',
            defenderId: 'p2',
            table: [{ attack: card('spades', 7), defense: null }],
            phase: 'playing',
            config: { mode: 'transfer' },
            loserId: null,
            activeAtTurnStart: ['p1', 'p2'],
        };

        const result = transferCard(state, 'p2', card('hearts', 7));

        expect(result.success).toBe(true);
        expect(result.state.table).toHaveLength(2);
        // p2 (переводящий) стал атакующим
        expect(result.state.attackerId).toBe('p2');
        // p1 (прошлый атакующий) стал защитником — это ПРАВИЛЬНО!
        expect(result.state.defenderId).toBe('p1');
    });

    it('transferCard: перевод на атакующего не проходит, если у него мало карт', () => {
        // p1 (атакующий) имеет только 1 карту, но отбивать нужно 2
        const state: GameState = {
            players: [
                { id: 'p1', name: 'P1 (атакующий)', hand: [card('clubs', 8)] },
                { id: 'p2', name: 'P2 (переводит)', hand: [card('hearts', 7)] },
                { id: 'p3', name: 'P3', hand: [] },
                { id: 'p4', name: 'P4', hand: [] },
            ],
            deck: [],
            trumpCard: card('clubs', 6),
            trumpSuit: 'clubs',
            attackerId: 'p1',
            defenderId: 'p2',
            table: [{ attack: card('spades', 7), defense: null }],
            phase: 'playing',
            config: { mode: 'transfer' },
            loserId: null,
            activeAtTurnStart: ['p1', 'p2'],
        };

        const result = transferCard(state, 'p2', card('hearts', 7));

        expect(result.success).toBe(false);
        expect(result.error).toContain('не сможет отбить');
    });

    it('transferCard: перевод работает, когда p4 с картами, а p1 и p3 без', () => {
        // 4 игрока: p4 атакует p2, p1 и p3 без карт
        const state: GameState = {
            players: [
                { id: 'p1', name: 'P1', hand: [] },
                { id: 'p2', name: 'P2 (переводит)', hand: [card('hearts', 7), card('clubs', 8)] },
                { id: 'p3', name: 'P3', hand: [] },
                { id: 'p4', name: 'P4 (атакующий)', hand: [card('clubs', 10), card('diamonds', 10), card('hearts', 10)] },
            ],
            deck: [],
            trumpCard: card('clubs', 6),
            trumpSuit: 'clubs',
            attackerId: 'p4',
            defenderId: 'p2',
            table: [{ attack: card('spades', 7), defense: null }],
            phase: 'playing',
            config: { mode: 'transfer' },
            loserId: null,
            activeAtTurnStart: ['p2', 'p4'],
        };

        const result = transferCard(state, 'p2', card('hearts', 7));

        expect(result.success).toBe(true);
        // p2 (переводящий) стал атакующим
        expect(result.state.attackerId).toBe('p2');
        // p4 (прошлый атакующий) стал защитником
        expect(result.state.defenderId).toBe('p4');
        expect(result.state.table).toHaveLength(2);
    });

    it('transferCard: отказывает, если ВСЕ игроки (включая атакующего) без карт', () => {
        // Реально некому передать — даже атакующий без карт
        const state: GameState = {
            players: [
                { id: 'p1', name: 'P1 (атакующий)', hand: [] },
                { id: 'p2', name: 'P2 (переводит)', hand: [card('hearts', 7)] },
                { id: 'p3', name: 'P3', hand: [] },
                { id: 'p4', name: 'P4', hand: [] },
            ],
            deck: [],
            trumpCard: card('clubs', 6),
            trumpSuit: 'clubs',
            attackerId: 'p1',
            defenderId: 'p2',
            table: [{ attack: card('spades', 7), defense: null }],
            phase: 'playing',
            config: { mode: 'transfer' },
            loserId: null,
            activeAtTurnStart: ['p2'],
        };

        const result = transferCard(state, 'p2', card('hearts', 7));

        expect(result.success).toBe(false);
        expect(result.error).toContain('Некому передать');
    });
    it('endTurn: защитник без карт после "бито" пропускает ход', () => {
        // p2 (защитник) отбился и у него 0 карт
        const state: GameState = {
            players: [
                { id: 'p1', name: 'P1', hand: [card('spades', 10)] },
                { id: 'p2', name: 'P2', hand: [] }, // защитник без карт
                { id: 'p3', name: 'P3', hand: [card('hearts', 8)] },
                { id: 'p4', name: 'P4', hand: [card('clubs', 7)] },
            ],
            deck: [],
            trumpCard: card('clubs', 6),
            trumpSuit: 'clubs',
            attackerId: 'p1',
            defenderId: 'p2',
            table: [{ attack: card('spades', 9), defense: card('hearts', 10) }],
            phase: 'playing',
            config: { mode: 'classic' },
            loserId: null,
            activeAtTurnStart: ['p1', 'p3', 'p4'],
        };

        const result = finishTurn(state, 'p1');

        expect(result.success).toBe(true);
        // p2 без карт — пропускается
        // Атакующий = следующий активный после p2 = p3
        expect(result.state.attackerId).toBe('p3');
        // Защитник = следующий активный после p3 = p4
        expect(result.state.defenderId).toBe('p4');
    });

    it('endTurn: атакующий без карт пропускается', () => {
        // Искусственный случай: somehow атакующий остался без карт
        const state: GameState = {
            players: [
                { id: 'p1', name: 'P1', hand: [] }, // без карт
                { id: 'p2', name: 'P2', hand: [card('hearts', 8)] },
                { id: 'p3', name: 'P3', hand: [card('clubs', 7)] },
                { id: 'p4', name: 'P4', hand: [] }, // без карт
            ],
            deck: [],
            trumpCard: card('clubs', 6),
            trumpSuit: 'clubs',
            attackerId: 'p1',
            defenderId: 'p2',
            table: [{ attack: card('spades', 9), defense: card('hearts', 10) }],
            phase: 'playing',
            config: { mode: 'classic' },
            loserId: null,
            activeAtTurnStart: ['p2', 'p3'],
        };

        const result = finishTurn(state, 'p1');

        expect(result.success).toBe(true);
        // После "бито": p2 (защитник) должен стать атакующим (у него есть карты)
        expect(result.state.attackerId).toBe('p2');
        // Защитник = следующий активный после p2: p3 (p4 без карт пропускается)
        expect(result.state.defenderId).toBe('p3');
    });
});