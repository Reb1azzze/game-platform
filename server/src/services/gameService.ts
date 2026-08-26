import { prisma } from '../db/prisma';
import { GameType } from '@prisma/client';

// Настройки рейтинга и опыта
const WIN_RATING_DELTA = 15;
const LOSE_RATING_DELTA = -25;
const EXP_PER_GAME = 20;      // опыт за любую сыгранную партию
const EXP_PER_LEVEL = 100;    // опыта на один уровень

export interface RecordGameEndParams {
    gameType: GameType;
    mode: string;
    participantIds: string[]; // userId из БД
    loserId: string | null;   // userId проигравшего (null = ничья)
}

// ============================================
// ЗАПИСЬ ЗАВЕРШЁННОЙ ПАРТИИ
// ============================================
export async function recordGameEnd(params: RecordGameEndParams): Promise<void> {
    const { gameType, mode, participantIds, loserId } = params;

    // Транзакция: либо записалось ВСЁ, либо НИЧЕГО (атомарность)
    await prisma.$transaction(async (tx) => {
        // 1. Создаём партию + участников
        await tx.game.create({
            data: {
                gameType,
                mode,
                loserId,
                endedAt: new Date(),
                participants: {
                    create: participantIds.map((userId) => ({ userId })),
                },
            },
        });

        // 2. Обновляем статистику и опыт каждого участника
        for (const userId of participantIds) {
            const isLoser = userId === loserId;
            const isDraw = loserId === null;

            // --- Статистика по игре (upsert: создаст, если ещё нет) ---
            const stats = await tx.userGameStats.findUnique({
                where: { userId_gameType: { userId, gameType } },
            });

            if (stats) {
                const delta = isDraw ? 0 : isLoser ? LOSE_RATING_DELTA : WIN_RATING_DELTA;
                await tx.userGameStats.update({
                    where: { id: stats.id },
                    data: {
                        rating: Math.max(0, stats.rating + delta), // не уходим ниже 0
                        gamesPlayed: stats.gamesPlayed + 1,
                        wins: stats.wins + (isLoser || isDraw ? 0 : 1),
                        losses: stats.losses + (isLoser ? 1 : 0),
                    },
                });
            } else {
                await tx.userGameStats.create({
                    data: {
                        userId,
                        gameType,
                        rating: 1000 + (isDraw ? 0 : isLoser ? LOSE_RATING_DELTA : WIN_RATING_DELTA),
                        gamesPlayed: 1,
                        wins: isLoser || isDraw ? 0 : 1,
                        losses: isLoser ? 1 : 0,
                    },
                });
            }

            // --- Опыт и уровень ---
            const user = await tx.user.update({
                where: { id: userId },
                data: { experience: { increment: EXP_PER_GAME } },
            });

            const newLevel = Math.floor(user.experience / EXP_PER_LEVEL) + 1;
            if (newLevel !== user.level) {
                await tx.user.update({
                    where: { id: userId },
                    data: { level: newLevel },
                });
            }
        }
    });
}