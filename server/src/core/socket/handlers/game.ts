import { Server, Socket } from 'socket.io';
import * as roomsStore from '../../../store/rooms';
import * as gamesStore from '../../../store/games';
import { createGame } from '../../../games/durak/logic/game';
import {
    attackCard, defendCard, takeCards, finishTurn, transferCard,
    ActionResult,
} from '../../../games/durak/logic/actions';
import { GameState } from '../../../games/durak/logic/types';
import { toClientState } from '../serialize';
import { startTurnTimer, clearTurnTimer, getTimer } from '../../game/timer';
import { recordGameEnd } from '../../../services/gameService';
import { GameType } from '@prisma/client';

export function setupGameHandlers(socket: Socket, io: Server) {
    socket.on('game:start', ({ roomId }: { roomId: string }) => {
        const room = roomsStore.getRoom(roomId);
        if (!room) return socket.emit('error', { message: 'Комната не найдена' });
        if (room.players.length < 2) {
            return socket.emit('error', { message: 'Нужно минимум 2 игрока' });
        }

        const players = room.players.map(p => ({ ...p, hand: [] }));
        const state = createGame(players, room.config);
        gamesStore.setGame(roomId, state);

        broadcastState(io, roomId, state);
        startTurnTimerForState(io, roomId, state);
        console.log(`🎮 Game started in room ${roomId}`);
    });

    socket.on('game:sync', ({ roomId }: { roomId: string }) => {
        const state = gamesStore.getGame(roomId);
        if (!state) {
            return socket.emit('game:error', { message: 'Игра ещё не начата' });
        }
        socket.emit('game:state', toClientState(state, socket.id));
        // Если игра активна — шлём текущий дедлайн таймера
        if (state.phase === 'playing') {
            const timer = getTimer(roomId);
            if (timer) {
                socket.emit('game:timer', { deadline: timer.deadline });
            }
        }
    });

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
}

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
        return socket.emit('game:error', { message: result.error });
    }

    gamesStore.setGame(roomId, result.state);
    broadcastState(io, roomId, result.state);

    if (result.state.phase === 'playing') {
        startTurnTimerForState(io, roomId, result.state);
    } else {
        clearTurnTimer(roomId);
        // 👇 Партия закончилась — пишем в БД
        recordFinishedGame(roomId, result.state);
    }
}

// Определяем, кто должен ходить, и запускаем таймер
function startTurnTimerForState(io: Server, roomId: string, state: GameState) {
    // Определяем, кто "должен" сделать следующее действие —
    // этот игрок станет дураком, если просрочит время
    const loserId = determinePotentialLoser(state);

    const onTimeout = () => {
        const current = gamesStore.getGame(roomId);
        if (!current || current.phase !== 'playing') return;

        // 👇 ЗАКАНЧИВАЕМ ИГРУ: просрочивший — ДУРАК
        const finishedState: GameState = {
            ...current,
            phase: 'finished',
            loserId,
            table: [],
        };

        gamesStore.setGame(roomId, finishedState);
        broadcastState(io, roomId, finishedState);
        clearTurnTimer(roomId);
        recordFinishedGame(roomId, finishedState);
        console.log(`⏱ Timeout! ${loserId} стал дураком в комнате ${roomId}`);
    };

    startTurnTimer(roomId, io, onTimeout);
}

// Определяем, кто должен был сделать следующее действие
function determinePotentialLoser(state: GameState): string | null {
    const hasUnbeat = state.table.some(p => !p.defense);
    const allDefended = state.table.length > 0 && state.table.every(p => p.defense);
    const tableEmpty = state.table.length === 0;

    if (hasUnbeat) {
        // Защитник должен отбивать → защитник дурак
        return state.defenderId;
    } else if (allDefended) {
        // Атакующий должен сказать "бито" или подкинуть → атакующий дурак
        return state.attackerId;
    } else if (tableEmpty) {
        // Атакующий должен начать ход → атакующий дурак
        return state.attackerId;
    }
    return state.attackerId;
}

function broadcastState(io: Server, roomId: string, state: GameState) {
    const room = roomsStore.getRoom(roomId);
    if (!room) return;

    for (const player of room.players) {
        io.to(player.id).emit('game:state', toClientState(state, player.id));
    }
}

async function recordFinishedGame(roomId: string, state: GameState) {
    const room = roomsStore.getRoom(roomId);
    if (!room) return;

    // userId всех участников
    const participantIds = room.players
        .map((p) => p.userId)
        .filter((id): id is string => !!id);

    // Записываем только если ВСЕ игроки авторизованы
    if (participantIds.length !== room.players.length) {
        console.log(`⚠️ Game in room ${roomId} not recorded: guests present`);
        return;
    }

    // loserId в состоянии игры — это socket.id, переводим в userId
    const loserPlayer = room.players.find((p) => p.id === state.loserId);

    try {
        await recordGameEnd({
            gameType: GameType.DURAK,
            mode: state.config.mode,
            participantIds,
            loserId: loserPlayer?.userId ?? null,
        });
        console.log(`💾 Game in room ${roomId} recorded to DB`);
    } catch (err) {
        console.error(`❌ Failed to record game in room ${roomId}:`, err);
    }
}