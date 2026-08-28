import * as roomsStore from '../../store/rooms';
import * as gamesStore from '../../store/games';

const ROOM_CLEANUP_DELAY_MS = 5 * 60 * 1000;

const cleanupTimers = new Map<string, NodeJS.Timeout>();

// Запланировать удаление пустой комнаты
export function scheduleRoomCleanup(roomId: string) {
    if (cleanupTimers.has(roomId)) return;

    const timerId = setTimeout(() => {
        cleanupTimers.delete(roomId);
        const room = roomsStore.getRoom(roomId);

        // Удаляем только если всё ещё пустая
        if (room && room.players.length === 0) {
            roomsStore.deleteRoom(roomId);
            gamesStore.deleteGame(roomId);
            console.log(`🗑️ Empty room ${roomId} deleted`);
        }
    }, ROOM_CLEANUP_DELAY_MS);

    cleanupTimers.set(roomId, timerId);
    console.log(`⏳ Room ${roomId} scheduled for cleanup in 5 min`);
}

// Отменить удаление (кто-то зашёл в комнату)
export function cancelRoomCleanup(roomId: string) {
    const timerId = cleanupTimers.get(roomId);
    if (timerId) {
        clearTimeout(timerId);
        cleanupTimers.delete(roomId);
        console.log(`♻️ Room ${roomId} cleanup cancelled`);
    }
}