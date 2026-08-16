import { Server } from 'socket.io';
import { Server as HttpServer } from 'http';
import { setupRoomHandlers } from './handlers/rooms';
import { setupGameHandlers } from './handlers/game';

export function createSocketServer(httpServer: HttpServer): Server {
    const io = new Server(httpServer, {
        cors: {
            origin: '*',
            methods: ['GET', 'POST'],
        },
    });

    io.on('connection', (socket) => {
        console.log(`🔌 Player connected: ${socket.id}`);

        setupRoomHandlers(socket, io);
        setupGameHandlers(socket, io);

        socket.on('disconnect', () => {
            console.log(`❌ Player disconnected: ${socket.id}`);
        });
    });

    return io;
}