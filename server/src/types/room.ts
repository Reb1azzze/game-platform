import { GameConfig } from '../games/durak/logic/types';

export interface RoomPlayer {
    id: string;
    name: string;
    userId?: string;
}

export interface Room {
    id: string;
    name: string;
    config: GameConfig;
    players: RoomPlayer[];
    createdAt: number;
}