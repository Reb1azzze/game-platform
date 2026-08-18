import { Card, GameState, Player, Suit, GameConfig } from './types';
import { createDeck, shuffleDeck, dealCards } from './deck';

const MIN_PLAYERS = 2;
const MAX_PLAYERS = 6;
const INITIAL_HAND_SIZE = 6;

const DEFAULT_CONFIG: GameConfig = {
    mode: 'classic',
};

export function createGame(players: Player[], config: Partial<GameConfig> = {}): GameState {
    if (players.length < MIN_PLAYERS || players.length > MAX_PLAYERS) {
        throw new Error(`Invalid player count: ${players.length}. Must be between ${MIN_PLAYERS} and ${MAX_PLAYERS}.`);
    }

    const gameConfig: GameConfig = { ...DEFAULT_CONFIG, ...config };

    const deck = shuffleDeck(createDeck());
    const trumpCard = deck[deck.length - 1];
    const trumpSuit = trumpCard.suit;

    let remainingDeck = deck;
    const playersWithCards = players.map((player) => {
        const { cards, rest } = dealCards(remainingDeck, INITIAL_HAND_SIZE);
        remainingDeck = rest;
        return { ...player, hand: cards };
    });

    const attackerId = findFirstAttacker(playersWithCards, trumpSuit);
    const defenderId = findNextDefender(playersWithCards, attackerId);

    return {
        players: playersWithCards,
        deck: remainingDeck,
        trumpCard,
        trumpSuit,
        attackerId,
        defenderId,
        table: [],
        phase: 'playing',
        config: gameConfig,
        loserId: null,
        activeAtTurnStart: [],
}

function findFirstAttacker(players: Player[], trumpSuit: Suit): string {
    let minTrumpRank = 15;
    let attackerId: string | null = null;

    for (const player of players) {
        const trumps = player.hand.filter((card) => card.suit === trumpSuit);
        for (const trump of trumps) {
            if (trump.rank < minTrumpRank) {
                minTrumpRank = trump.rank;
                attackerId = player.id;
            }
        }
    }

    return attackerId ?? players[0].id;
}

function findNextDefender(players: Player[], attackerId: string): string {
    const attackerIndex = players.findIndex((p) => p.id === attackerId);
    const defenderIndex = (attackerIndex + 1) % players.length;
    return players[defenderIndex].id;
}}