import { Socket, Server } from 'socket.io';
import * as store from '../../../store/rooms';

interface JoinRoomPayload {
    roomId: string;
    playerName: string;
}

export function setupRoomHandlers(socket: Socket, io: Server) {
    socket.on('room:join', (payload: JoinRoomPayload) => {
        const { roomId, playerName } = payload;

        try {
            // Проверяем: может этот socket уже в комнате (повторный join при StrictMode)
            const alreadyJoined = store.hasPlayer(roomId, socket.id);

            if (alreadyJoined) {
                const room = store.getRoom(roomId);
                socket.join(roomId);
                socket.emit('room:joined', { room });
                console.log(`♻️  ${playerName} re-joined room ${roomId} (already in players)`);
                return;
            }

            // Новый игрок — добавляем и broadcast всем
            const room = store.joinRoom(roomId, {
                id: socket.id,
                name: playerName,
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