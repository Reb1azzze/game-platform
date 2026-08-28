import { prisma } from '../db/prisma';
import { GameType } from '@prisma/client';

// ============================================
// ПРОФИЛЬ ПОЛЬЗОВАТЕЛЯ СО СТАТИСТИКОЙ
// ============================================
export async function getUserProfile(userId: string) {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
            gameStats: true, // 👈 подтягиваем статистику по всем играм
        },
    });

    if (!user) {
        throw new Error('Пользователь не найден');
    }

    return {
        id: user.id,
        email: user.email,
        nickname: user.nickname,
        level: user.level,
        experience: user.experience,
        gameStats: user.gameStats,
    };
}

// ============================================
// ИСТОРИЯ ПАРТИЙ ПО ИГРЕ
// ============================================
export async function getGameHistory(userId: string, gameType: GameType, limit = 20) {
    const games = await prisma.game.findMany({
        where: {
            gameType,
            participants: {
                some: { userId }, // 👈 только партии, где участвовал пользователь
            },
        },
        include: {
            participants: {
                include: {
                    user: { select: { id: true, nickname: true } },
                },
            },
        },
        orderBy: { startedAt: 'desc' },
        take: limit,
    });

    return games.map((game) => ({
        id: game.id,
        mode: game.mode,
        startedAt: game.startedAt,
        endedAt: game.endedAt,
        loserId: game.loserId,
        participants: game.participants.map((p) => ({
            id: p.user.id,
            nickname: p.user.nickname,
        })),
    }));
}

// ============================================
// ЛИДЕРБОРД ПО ИГРЕ
// ============================================
export async function getLeaderboard(gameType: GameType, limit = 10) {
    const stats = await prisma.userGameStats.findMany({
        where: {
            gameType,
            gamesPlayed: { gt: 0 }, // только игравшие
        },
        include: {
            user: {
                select: { id: true, nickname: true, level: true },
            },
        },
        orderBy: { rating: 'desc' }, // 👈 сортировка по рейтингу
        take: limit,
    });

    return stats.map((s, index) => ({
        rank: index + 1,
        nickname: s.user.nickname,
        level: s.user.level,
        rating: s.rating,
        gamesPlayed: s.gamesPlayed,
        wins: s.wins,
        losses: s.losses,
    }));
}