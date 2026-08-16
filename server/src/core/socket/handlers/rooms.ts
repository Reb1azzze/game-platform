import { Socket, Server } from 'socket.io';
import * as store from '../../../store/rooms';

interface JoinRoomPayload {
    roomId: string;
    playerName: string;
}

export function setupRoomHandlers(socket: Socket, io: Server) {
    // Клиент хочет присоединиться к комнате
    socket.on('room:join', (payload: JoinRoomPayload) => {
        const { roomId, playerName } = payload;

        try {
            const room = store.joinRoom(roomId, {
                id: socket.id,
                name: playerName,
            });

            // Подключаем socket к "комнате" Socket.io
            socket.join(roomId);

            // Сообщаем ВСЕМ в комнате (включая себя), что игрок присоединился
            io.to(roomId).emit('room:player-joined', {
                player: { id: socket.id, name: playerName },
                room,
            });

            // Отправляем только этому клиенту подтверждение
            socket.emit('room:joined', { room });

            console.log(`✅ ${playerName} joined room ${roomId}`);
        } catch (e) {
            socket.emit('error', { message: (e as Error).message });
        }
    });

    // Клиент отключился
    socket.on('disconnect', () => {
        // TODO: удалить игрока из комнаты и сообщить остальным
        // Пока просто логируем
    });
}