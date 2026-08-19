import { Server } from 'socket.io';

const TURN_DURATION_MS = 60_000; // 60 секунд

interface TimerState {
    deadline: number;
    timerId: NodeJS.Timeout;
}

// roomId → таймер
const timers = new Map<string, TimerState>();

export function startTurnTimer(
    roomId: string,
    io: Server,
    onTimeout: () => void
) {
    clearTurnTimer(roomId);

    const deadline = Date.now() + TURN_DURATION_MS;

    // Отправляем дедлайн всем в комнате
    io.to(roomId).emit('game:timer', { deadline });

    const timerId = setTimeout(() => {
        timers.delete(roomId);
        onTimeout();
    }, TURN_DURATION_MS);

    timers.set(roomId, { deadline, timerId });
}

export function clearTurnTimer(roomId: string) {
    const timer = timers.get(roomId);
    if (timer) {
        clearTimeout(timer.timerId);
        timers.delete(roomId);
    }
}

// Чтение состояния таймера (для game:sync)
export function getTimer(roomId: string): { deadline: number } | null {
    const timer = timers.get(roomId);
    if (!timer) return null;
    return { deadline: timer.deadline };
}