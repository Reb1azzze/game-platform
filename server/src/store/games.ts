import { GameState } from '../games/durak/logic/types';

// roomId → текущее состояние игры
const games = new Map<string, GameState>();

export function setGame(roomId: string, state: GameState) {
    games.set(roomId, state);
}

export function getGame(roomId: string): GameState | undefined {
    return games.get(roomId);
}

export function deleteGame(roomId: string) {
    games.delete(roomId);
}