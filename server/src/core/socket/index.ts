import { Server } from 'socket.io';
import { Server as HttpServer } from 'http';
import { setupRoomHandlers } from './handlers/rooms';

export function createSocketServer(httpServer: HttpServer): Server {
    const io = new Server(httpServer, {
        cors: {
            origin: '*', // Разрешаем подключения с любого origin (для dev)
            methods: ['GET', 'POST'],
        },
    });

    io.on('connection', (socket) => {
        console.log(`🔌 Player connected: ${socket.id}`);

        setupRoomHandlers(socket, io);

        socket.on('disconnect', () => {
            console.log(`❌ Player disconnected: ${socket.id}`);
        });
    });

    return io;
}