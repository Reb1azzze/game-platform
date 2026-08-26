import { Socket, Server } from 'socket.io';
import * as store from '../../../store/rooms';

interface JoinRoomPayload {
    roomId: string;
    playerName: string;
}

export function setupRoomHandlers(socket: Socket, io: Server) {
    socket.on('room:join', (payload: JoinRoomPayload) => {
        const { roomId, playerName } = payload;

        // Требуем авторизацию
        const userId = socket.data.userId as string | undefined;
        if (!userId) {
            return socket.emit('error', { message: 'Требуется авторизация' });
        }

        try {
            const alreadyJoined = store.hasPlayer(roomId, socket.id);

            if (alreadyJoined) {
                const room = store.getRoom(roomId);
                socket.join(roomId);
                socket.emit('room:joined', { room });
                return;
            }

            const room = store.joinRoom(roomId, {
                id: socket.id,
                name: playerName,
                userId, //  сохраняем
            });

            socket.join(roomId);

            io.to(roomId).emit('room:player-joined', {
                player: { id: socket.id, name: playerName },
                room,
            });

            socket.emit('room:joined', { room });
            console.log(`✅ ${playerName} joined room ${roomId}`);
        } catch (e) {
            socket.emit('error', { message: (e as Error).message });
        }
    });

    socket.on('disconnect', () => {
        // TODO: удалить игрока из комнаты и сообщить остальным
    });
}