import { Server } from 'socket.io';
import { Server as HttpServer } from 'http';
import { setupRoomHandlers } from './handlers/rooms';
import { setupGameHandlers } from './handlers/game';
import { verifyToken } from '../../services/authService';

export function createSocketServer(httpServer: HttpServer): Server {
    const io = new Server(httpServer, {
        cors: {
            origin: '*',
            methods: ['GET', 'POST'],
        },
    });

    io.on('connection', (socket) => {
        console.log(`🔌 Player connected: ${socket.id}`);

        socket.on('auth:token', ({ token }: { token: string }) => {
            try {
                const payload = verifyToken(token);
                socket.data.userId = payload.userId;
                console.log(`🔐 Socket ${socket.id} authenticated as ${payload.userId}`);
            } catch {
                socket.data.userId = undefined;
                console.log(`⚠️ Socket ${socket.id} sent invalid token`);
            }
        });

        setupRoomHandlers(socket, io);
        setupGameHandlers(socket, io);

        socket.on('disconnect', () => {
            console.log(`❌ Player disconnected: ${socket.id}`);
        });
    });

    return io;
}