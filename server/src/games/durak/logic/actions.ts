import { Card, GameState, TablePair } from './types';
import { canBeat } from './rules';
import { dealCards } from './deck';

const HAND_SIZE = 6;

export interface ActionResult {
    state: GameState;
    success: boolean;
    error?: string;
}

// ============================================
// АТАКА
// ============================================

export function attackCard(state: GameState, playerId: string, card: Card): ActionResult {
    // Валидация правила: подброс должен быть того же номинала
    if (state.table.length > 0) {
        const ranksOnTable = new Set<number>();
        for (const pair of state.table) {
            ranksOnTable.add(pair.attack.rank);
            if (pair.defense) ranksOnTable.add(pair.defense.rank);
        }
        if (!ranksOnTable.has(card.rank)) {
            return { state, success: false, error: 'Нельзя подбросить эту карту' };
        }
    }

    const newPlayers = state.players.map((p) => {
        if (p.id === playerId) {
            return { ...p, hand: p.hand.filter((c) => !cardsEqual(c, card)) };
        }
        return p;
    });

    const newTable: TablePair[] = [...state.table, { attack: card, defense: null }];
    const newState: GameState = {
        ...state,
        players: newPlayers,
        table: newTable,
    };

    return { state: newState, success: true };
}

// ============================================
// ЗАЩИТА
// ============================================

export function defendCard(
    state: GameState,
    playerId: string,
    tableIndex: number,
    defenseCard: Card
): ActionResult {
    const pair = state.table[tableIndex];

    // Валидация правила: защита должна бить атаку
    if (!state.trumpSuit || !canBeat(pair.attack, defenseCard, state.trumpSuit)) {
        return { state, success: false, error: 'Этой картой нельзя побить' };
    }

    const newTable = state.table.map((p, idx) =>
        idx === tableIndex ? { ...p, defense: defenseCard } : p
    );

    const newPlayers = state.players.map((p) => {
        if (p.id === playerId) {
            return { ...p, hand: p.hand.filter((c) => !cardsEqual(c, defenseCard)) };
        }
        return p;
    });

    const newState: GameState = {
        ...state,
        players: newPlayers,
        table: newTable,
    };

    return { state: newState, success: true };
}

// ============================================
// ВЗЯТЬ КАРТЫ СО СТОЛА
// ============================================

export function takeCards(state: GameState, playerId: string): ActionResult {
    const cardsFromTable: Card[] = [];
    for (const pair of state.table) {
        cardsFromTable.push(pair.attack);
        if (pair.defense) cardsFromTable.push(pair.defense);
    }

    const newPlayers = state.players.map((p) => {
        if (p.id === playerId) {
            return { ...p, hand: [...p.hand, ...cardsFromTable] };
        }
        return p;
    });

    const nextState: GameState = endTurn(
        { ...state, players: newPlayers, table: [] },
        { defenderTook: true }
    );

    return { state: nextState, success: true };
}

// ============================================
// ЗАВЕРШЕНИЕ ХОДА
// ============================================

export function finishTurn(state: GameState, playerId: string): ActionResult {
    const allDefended = state.table.every((pair) => pair.defense !== null);
    if (!allDefended) {
        return { state, success: false, error: 'Не все карты на столе отбиты' };
    }

    const nextState = endTurn(state, { defenderTook: false });
    return { state: nextState, success: true };
}

// ============================================
// ПЕРЕВОД АТАКИ (режим transfer)
// ============================================

export function transferCard(
    state: GameState,
    playerId: string,
    card: Card
): ActionResult {
    if (state.config.mode !== 'transfer') {
        return { state, success: false, error: 'Перевод разрешён только в режиме transfer' };
    }

    if (state.table.length === 0) {
        return { state, success: false, error: 'На столе нет карт для перевода' };
    }

    const hasDefense = state.table.some((pair) => pair.defense !== null);
    if (hasDefense) {
        return { state, success: false, error: 'Нельзя переводить после начала защиты' };
    }

    const lastAttack = state.table[state.table.length - 1].attack;
    if (card.rank !== lastAttack.rank) {
        return { state, success: false, error: 'Нужна карта того же номинала' };
    }

    const newPlayers = state.players.map((p) => {
        if (p.id === playerId) {
            return { ...p, hand: p.hand.filter((c) => !cardsEqual(c, card)) };
        }
        return p;
    });

    const newTable: TablePair[] = [...state.table, { attack: card, defense: null }];

    const playersCount = state.players.length;
    const currentDefenderIndex = state.players.findIndex((p) => p.id === playerId);
    const newAttackerId = playerId;
    const newDefenderIndex = (currentDefenderIndex + 1) % playersCount;
    const newDefenderId = state.players[newDefenderIndex].id;

    const newState: GameState = {
        ...state,
        players: newPlayers,
        table: newTable,
        attackerId: newAttackerId,
        defenderId: newDefenderId,
    };

    return { state: replenishHands(newState), success: true };
}

// ============================================
// ПРОЕЗДНОЙ (режим passing)
// ============================================

export function pass(state: GameState, playerId: string, trumpCard: Card): ActionResult {
    if (state.config.mode !== 'passing') {
        return { state, success: false, error: 'Проездной разрешён только в режиме passing' };
    }

    if (state.table.length === 0) {
        return { state, success: false, error: 'На столе нет карт' };
    }

    const hasDefense = state.table.some((pair) => pair.defense !== null);
    if (hasDefense) {
        return { state, success: false, error: 'Нельзя проехать после начала защиты' };
    }

    if (!state.trumpSuit || trumpCard.suit !== state.trumpSuit) {
        return { state, success: false, error: 'Проехать можно только козырем' };
    }

    const hasMatchingRank = state.table.some((pair) => pair.attack.rank === trumpCard.rank);
    if (!hasMatchingRank) {
        return { state, success: false, error: 'Козырь не совпадает по номиналу с картами на столе' };
    }

    const playersCount = state.players.length;
    const currentDefenderIndex = state.players.findIndex((p) => p.id === playerId);
    const newAttackerId = playerId;
    const newDefenderIndex = (currentDefenderIndex + 1) % playersCount;
    const newDefenderId = state.players[newDefenderIndex].id;

    const newState: GameState = {
        ...state,
        attackerId: newAttackerId,
        defenderId: newDefenderId,
    };

    return { state: newState, success: true };
}

// ============================================
// ХЕЛПЕРЫ
// ============================================

function cardsEqual(a: Card, b: Card): boolean {
    return a.suit === b.suit && a.rank === b.rank;
}

function endTurn(
    state: GameState,
    opts: { defenderTook: boolean }
): GameState {
    const playersCount = state.players.length;
    const defenderIndex = state.players.findIndex((p) => p.id === state.defenderId);
    const attackerIndex = state.players.findIndex((p) => p.id === state.attackerId);

    let newAttackerId: string;
    let newDefenderId: string;

    if (opts.defenderTook) {
        const nextAttackerIdx = (defenderIndex + 1) % playersCount;
        newAttackerId = state.players[nextAttackerIdx].id;
        const nextDefenderIdx = (nextAttackerIdx + 1) % playersCount;
        newDefenderId = state.players[nextDefenderIdx].id;
    } else {
        newAttackerId = state.defenderId!;
        const newAttackerIndex = state.players.findIndex((p) => p.id === newAttackerId);
        const nextDefenderIdx = (newAttackerIndex + 1) % playersCount;
        newDefenderId = state.players[nextDefenderIdx].id;
    }

    let phase = state.phase;
    if (state.deck.length === 0) {
        const playerWithoutCards = state.players.find((p) => p.hand.length === 0);
        if (playerWithoutCards) {
            phase = 'finished';
        }
    }

    const clearedState: GameState = {
        ...state,
        table: [],
        attackerId: newAttackerId,
        defenderId: newDefenderId,
        phase,
    };

    return replenishHands(clearedState);
}

function replenishHands(state: GameState): GameState {
    if (state.deck.length === 0) return state;

    let deck = [...state.deck];
    const newPlayers = [...state.players];

    const orderedIds: string[] = [];
    if (state.attackerId) orderedIds.push(state.attackerId);
    if (state.defenderId && state.defenderId !== state.attackerId) {
        orderedIds.push(state.defenderId);
    }
    for (const p of newPlayers) {
        if (!orderedIds.includes(p.id)) orderedIds.push(p.id);
    }

    for (const playerId of orderedIds) {
        const playerIndex = newPlayers.findIndex((p) => p.id === playerId);
        const player = newPlayers[playerIndex];
        const cardsNeeded = Math.max(0, HAND_SIZE - player.hand.length);
        const toDeal = Math.min(cardsNeeded, deck.length);

        if (toDeal > 0) {
            const { cards, rest } = dealCards(deck, toDeal);
            deck = rest;
            newPlayers[playerIndex] = { ...player, hand: [...player.hand, ...cards] };
        }

        if (deck.length === 0) break;
    }

    return { ...state, players: newPlayers, deck };
}