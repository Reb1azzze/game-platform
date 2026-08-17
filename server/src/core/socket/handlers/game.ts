import { Server, Socket } from 'socket.io';
import * as roomsStore from '../../../store/rooms';
import * as gamesStore from '../../../store/games';
import { createGame } from '../../../games/durak/logic/game';
import {
    attackCard, defendCard, takeCards, finishTurn, transferCard, pass,
    ActionResult,
} from '../../../games/durak/logic/actions';
import { GameState } from '../../../games/durak/logic/types';
import { toClientState } from '../serialize';

export function setupGameHandlers(socket: Socket, io: Server) {
    // Запуск игры (нужно 2+ игроков)
    socket.on('game:start', ({ roomId }: { roomId: string }) => {
        const room = roomsStore.getRoom(roomId);
        if (!room) return socket.emit('error', { message: 'Комната не найдена' });
        if (room.players.length < 2) {
            return socket.emit('error', { message: 'Нужно минимум 2 игрока' });
        }

        // Преобразуем RoomPlayer[] в Player[] (добавляем пустой hand)
        const players = room.players.map(p => ({ ...p, hand: [] }));
        const state = createGame(players, room.config);
        gamesStore.setGame(roomId, state);

        broadcastState(io, roomId, state);
        console.log(`🎮 Game started in room ${roomId}`);
    });

    // Клиент просит актуальное состояние (при входе на страницу или реконнекте)
    socket.on('game:sync', ({ roomId }: { roomId: string }) => {
        const state = gamesStore.getGame(roomId);
        if (!state) {
            return socket.emit('game:error', { message: 'Игра ещё не начата' });
        }
        socket.emit('game:state', toClientState(state, socket.id));
    });

    // Все игровые действия идут через один универсальный обработчик
    socket.on('game:attack', ({ roomId, card }) => {
        applyAction(socket, io, roomId, (s) => attackCard(s, socket.id, card));
    });

    socket.on('game:defend', ({ roomId, tableIndex, card }) => {
        applyAction(socket, io, roomId, (s) => defendCard(s, socket.id, tableIndex, card));
    });

    socket.on('game:take', ({ roomId }) => {
        applyAction(socket, io, roomId, (s) => takeCards(s, socket.id));
    });

    socket.on('game:finish', ({ roomId }) => {
        applyAction(socket, io, roomId, (s) => finishTurn(s, socket.id));
    });

    socket.on('game:transfer', ({ roomId, card }) => {
        applyAction(socket, io, roomId, (s) => transferCard(s, socket.id, card));
    });

    socket.on('game:pass', ({ roomId, card }) => {
        applyAction(socket, io, roomId, (s) => pass(s, socket.id, card));
    });
}

// Универсальная обёртка: применить действие и разослать результат
function applyAction(
    socket: Socket,
    io: Server,
    roomId: string,
    action: (state: GameState) => ActionResult
) {
    const state = gamesStore.getGame(roomId);
    if (!state) {
        return socket.emit('game:error', { message: 'Игра ещё не начата' });
    }

    const result = action(state);

    if (!result.success) {
        // Невалидный ход — сообщаем только этому игроку
        return socket.emit('game:error', { message: result.error });
    }

    // Валидный ход — сохраняем и рассылаем всем
    gamesStore.setGame(roomId, result.state);
    broadcastState(io, roomId, result.state);
}

// Каждому игроку — его персональная версия состояния
function broadcastState(io: Server, roomId: string, state: GameState) {
    const room = roomsStore.getRoom(roomId);
    if (!room) return;

    for (const player of room.players) {
        io.to(player.id).emit('game:state', toClientState(state, player.id));
    }
}