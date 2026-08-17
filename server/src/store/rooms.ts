import { Room, RoomPlayer } from '../types/room';
import { GameConfig } from '../games/durak/logic/types';

const rooms = new Map<string, Room>();

let nextId = 1;

export function createRoom(name: string, config: GameConfig): Room {
    const room: Room = {
        id: String(nextId++),
        name,
        config,
        players: [],
        createdAt: Date.now(),
    };
    rooms.set(room.id, room);
    return room;
}

export function getRooms(): Room[] {
    return Array.from(rooms.values());
}

export function getRoom(id: string): Room | undefined {
    return rooms.get(id);
}

export function hasPlayer(roomId: string, playerId: string): boolean {
    const room = rooms.get(roomId);
    if (!room) return false;
    return room.players.some(p => p.id === playerId);
}

export function joinRoom(id: string, player: RoomPlayer): Room {
    const room = rooms.get(id);
    if (!room) throw new Error('Комната не найдена');
    if (room.players.length >= 6) throw new Error('Комната заполнена');

    if (room.players.some(p => p.id === player.id)) {
        return room;
    }

    room.players.push(player);
    return room;
}