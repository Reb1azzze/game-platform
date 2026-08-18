import {Card, GameState, Player, TablePair} from './types';
import { canBeat } from './rules';
import { dealCards } from './deck';

const HAND_SIZE = 6;

export interface ActionResult {
    state: GameState;
    success: boolean;
    error?: string;
}

function getNextActivePlayerIndex(players: Player[], startIndex: number, activeIds?: string[]): number {
    const count = players.length;
    const active = activeIds ?? players.filter(p => p.hand.length > 0).map(p => p.id);

    for (let i = 1; i <= count; i++) {
        const idx = (startIndex + i) % count;
        const p = players[idx];
        if (active.includes(p.id) && p.hand.length > 0) return idx;
    }
    return startIndex;
}

function findTransferTarget(players: Player[], defenderIndex: number, activeIds: string[]): number {
    const count = players.length;
    for (let i = 1; i < count; i++) {
        const idx = (defenderIndex + i) % count;
        const p = players[idx];
        // Ищем только среди тех, кто был активен на начало хода И имеет карты сейчас
        if (activeIds.includes(p.id) && p.hand.length > 0) return idx;
    }
    return -1;
}

// ============================================
// АТАКА
// ============================================

export function attackCard(state: GameState, playerId: string, card: Card): ActionResult {
    if (state.phase !== 'playing') {
        return { state, success: false, error: 'Игра не в активной фазе' };
    }

    let newState = { ...state };

    if (state.table.length === 0) {
        if (state.attackerId !== playerId) {
            return { state, success: false, error: 'Сейчас не ваш ход' };
        }
        newState.activeAtTurnStart = state.players
            .filter(p => p.hand.length > 0)
            .map(p => p.id);
    } else {
        // Защитник никогда не может подкидывать
        if (state.defenderId === playerId) {
            return { state, success: false, error: 'Защитник не может подкидывать' };
        }

        // 1. Проверка snapshot: игрок должен был быть активен на начало хода
        if (!newState.activeAtTurnStart.includes(playerId)) {
            return { state, success: false, error: 'Вы не можете подкидывать' };
        }

        // 2. Проверка соседей: подкидывают только атакующий и правый сосед защитника
        const defenderIndex = newState.players.findIndex(p => p.id === newState.defenderId);
        const count = newState.players.length;

        // Ищем правого соседа (следующий активный после защитника, не атакующий)
        let rightNeighborId: string | null = null;
        for (let i = 1; i < count; i++) {
            const idx = (defenderIndex + i) % count;
            const p = newState.players[idx];
            if (p.id === newState.attackerId) continue;
            if (p.hand.length > 0) {
                rightNeighborId = p.id;
                break;
            }
        }

        const isAttacker = playerId === newState.attackerId;
        const isRightNeighbor = playerId === rightNeighborId;

        if (!isAttacker && !isRightNeighbor) {
            return { state, success: false, error: 'Вы не можете подкидывать' };
        }
    }

    const player = newState.players.find((p) => p.id === playerId);
    if (!player || !player.hand.some((c) => cardsEqual(c, card))) {
        return { state, success: false, error: 'У вас нет такой карты' };
    }

    // Валидация подброса
    if (newState.table.length > 0) {
        const ranksOnTable = new Set<number>();
        for (const pair of newState.table) {
            ranksOnTable.add(pair.attack.rank);
            if (pair.defense) ranksOnTable.add(pair.defense.rank);
        }
        if (!ranksOnTable.has(card.rank)) {
            return { state, success: false, error: 'Нельзя подбросить эту карту' };
        }
    }

    // Ограничение: нельзя подкинуть больше, чем защитник сможет отбить
    const defender = newState.players.find(p => p.id === newState.defenderId);
    if (!defender) return { state, success: false, error: 'Нет защитника' };
    const unbeatCount = newState.table.filter(p => !p.defense).length;
    if (unbeatCount >= defender.hand.length) {
        return { state, success: false, error: 'У защитника не хватит карт' };
    }

    const newPlayers = newState.players.map((p) => {
        if (p.id === playerId) {
            return { ...p, hand: p.hand.filter((c) => !cardsEqual(c, card)) };
        }
        return p;
    });

    const newTable: TablePair[] = [...newState.table, { attack: card, defense: null }];

    return {
        state: { ...newState, players: newPlayers, table: newTable },
        success: true,
    };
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

    return {
        state: { ...state, players: newPlayers, table: newTable },
        success: true,
    };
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
// ПЕРЕВОД АТАКИ
// ============================================

export function transferCard(
    state: GameState,
    playerId: string,
    card: Card
): ActionResult {
    if (state.config.mode !== 'transfer') {
        return { state, success: false, error: 'Перевод разрешён только в режиме transfer' };
    }

    if (state.defenderId !== playerId) {
        return { state, success: false, error: 'Только защитник может переводить' };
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

    const defender = state.players.find((p) => p.id === playerId);
    if (!defender || !defender.hand.some((c) => cardsEqual(c, card))) {
        return { state, success: false, error: 'У вас нет такой карты' };
    }

    // 👇 ИСПРАВЛЕНО: используем snapshot активных игроков
    const currentDefenderIndex = state.players.findIndex((p) => p.id === playerId);
    const activeIds = state.activeAtTurnStart.length > 0
        ? state.activeAtTurnStart
        : state.players.filter(p => p.hand.length > 0).map(p => p.id);

    const nextDefenderIndex = findTransferTarget(state.players, currentDefenderIndex, activeIds);

    if (nextDefenderIndex === -1) {
        return { state, success: false, error: 'Некому передать' };
    }

    const nextDefender = state.players[nextDefenderIndex];
    const cardsToDefend = state.table.length + 1;

    if (nextDefender.hand.length < cardsToDefend) {
        return {
            state,
            success: false,
            error: `У игрока ${nextDefender.name} всего ${nextDefender.hand.length} карт — не сможет отбить ${cardsToDefend}`,
        };
    }

    const newPlayers = state.players.map((p) => {
        if (p.id === playerId) {
            return { ...p, hand: p.hand.filter((c) => !cardsEqual(c, card)) };
        }
        return p;
    });

    const newTable: TablePair[] = [...state.table, { attack: card, defense: null }];

    return {
        state: {
            ...state,
            players: newPlayers,
            table: newTable,
            attackerId: playerId,
            defenderId: nextDefender.id,
        },
        success: true,
    };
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
    const players = state.players;
    const defenderIndex = players.findIndex((p) => p.id === state.defenderId);

    let newAttackerId: string;
    let newDefenderId: string;

    if (opts.defenderTook) {
        const nextAttackerIdx = getNextActivePlayerIndex(players, defenderIndex, state.activeAtTurnStart);
        newAttackerId = players[nextAttackerIdx].id;
        const nextDefenderIdx = getNextActivePlayerIndex(players, nextAttackerIdx, state.activeAtTurnStart);
        newDefenderId = players[nextDefenderIdx].id;
    } else {
        const defender = players[defenderIndex];

        if (defender.hand.length > 0 || state.deck.length > 0) {
            newAttackerId = defender.id;
            const nextDefenderIdx = getNextActivePlayerIndex(players, defenderIndex, state.activeAtTurnStart);
            newDefenderId = players[nextDefenderIdx].id;
        } else {
            const nextAttackerIdx = getNextActivePlayerIndex(players, defenderIndex, state.activeAtTurnStart);
            newAttackerId = players[nextAttackerIdx].id;
            const nextDefenderIdx = getNextActivePlayerIndex(players, nextAttackerIdx, state.activeAtTurnStart);
            newDefenderId = players[nextDefenderIdx].id;
        }
    }

    const clearedState: GameState = {
        ...state,
        table: [],
        attackerId: newAttackerId,
        defenderId: newDefenderId,
        activeAtTurnStart: [], // 👈 Сбрасываем snapshot для следующего хода
    };

    let finalState = replenishHands(clearedState);

    // Финальная проверка: если атакующий без карт, пропускаем
    const finalAttacker = finalState.players.find(p => p.id === finalState.attackerId);
    if (finalAttacker && finalAttacker.hand.length === 0) {
        const attackerIndex = finalState.players.findIndex(p => p.id === finalState.attackerId);
        const nextIdx = getNextActivePlayerIndex(finalState.players, attackerIndex);
        finalState = {
            ...finalState,
            attackerId: finalState.players[nextIdx].id,
        };
    }

    // Проверяем конец игры
    let phase = finalState.phase;
    let loserId = finalState.loserId ?? null;

    if (finalState.deck.length === 0) {
        const playersWithCards = finalState.players.filter(p => p.hand.length > 0);
        if (playersWithCards.length === 0) {
            phase = 'finished';
            loserId = null; // 👈 Ничья
        } else if (playersWithCards.length === 1) {
            phase = 'finished';
            loserId = playersWithCards[0].id;
        }
    }

    return { ...finalState, phase, loserId };
}

function replenishHands(state: GameState): GameState {
    if (state.deck.length === 0) return state;

    let deck = [...state.deck];
    const newPlayers = [...state.players];

    const orderedIds: string[] = [];

    // 1. Атакующий первым
    if (state.attackerId) orderedIds.push(state.attackerId);

    // 2. Все остальные по кругу начиная с защитника+1
    const defenderIndex = newPlayers.findIndex(p => p.id === state.defenderId);
    const count = newPlayers.length;
    for (let i = 1; i < count; i++) {
        const idx = (defenderIndex + i) % count;
        const p = newPlayers[idx];
        if (p.id !== state.attackerId && p.id !== state.defenderId) {
            orderedIds.push(p.id);
        }
    }

    // 3. Защитник ПОСЛЕДНИМ
    if (state.defenderId && state.defenderId !== state.attackerId) {
        orderedIds.push(state.defenderId);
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