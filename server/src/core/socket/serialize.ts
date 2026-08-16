import { Card, GameConfig, GamePhase, GameState, Suit, TablePair } from '../../games/durak/logic/types';

// Версия состояния, которую видит конкретный игрок
export interface ClientPlayer {
    id: string;
    name: string;
    cards: Card[];     // видимые карты (только свои)
    cardCount: number; // реальное количество карт у игрока
}

export interface ClientGameState {
    myId: string;
    players: ClientPlayer[];
    deckCount: number;      // сколько карт в колоде (сами карты скрыты)
    trumpCard: Card | null; // козырь виден всем
    trumpSuit: Suit | null;
    attackerId: string | null;
    defenderId: string | null;
    table: TablePair[];     // стол виден всем
    phase: GamePhase;
    config: GameConfig;
}

// Превращаем полное состояние сервера в версию для конкретного игрока
export function toClientState(state: GameState, playerId: string): ClientGameState {
    return {
        myId: playerId,
        players: state.players.map((p) => ({
            id: p.id,
            name: p.name,
            cards: p.id === playerId ? p.hand : [], // чужие карты скрываем
            cardCount: p.hand.length,
        })),
        deckCount: state.deck.length,
        trumpCard: state.trumpCard,
        trumpSuit: state.trumpSuit,
        attackerId: state.attackerId,
        defenderId: state.defenderId,
        table: state.table,
        phase: state.phase,
        config: state.config,
    };
}