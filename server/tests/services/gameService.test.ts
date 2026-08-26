import { recordGameEnd } from '../../src/services/gameService';
import { createUser } from '../../src/services/userService';
import { prisma } from '../../src/db/prisma';

beforeEach(async () => {
    await prisma.gameParticipant.deleteMany();
    await prisma.game.deleteMany();
    await prisma.userGameStats.deleteMany();
    await prisma.user.deleteMany();
});

afterAll(async () => {
    await prisma.$disconnect();
});

describe('gameService.recordGameEnd', () => {
    it('записывает партию, участников, статистику и опыт', async () => {
        const u1 = await createUser({ email: 'a@a.com', password: '123456', nickname: 'Winner' });
        const u2 = await createUser({ email: 'b@b.com', password: '123456', nickname: 'Loser' });

        await recordGameEnd({
            gameType: 'DURAK',
            mode: 'classic',
            participantIds: [u1.id, u2.id],
            loserId: u2.id,
        });

        // Партия создана
        const game = await prisma.game.findFirst({ include: { participants: true } });
        expect(game).not.toBeNull();
        expect(game!.loserId).toBe(u2.id);
        expect(game!.participants).toHaveLength(2);

        // Статистика победителя
        const stats1 = await prisma.userGameStats.findUnique({
            where: { userId_gameType: { userId: u1.id, gameType: 'DURAK' } },
        });
        expect(stats1!.wins).toBe(1);
        expect(stats1!.losses).toBe(0);
        expect(stats1!.rating).toBe(1015);

        // Статистика проигравшего
        const stats2 = await prisma.userGameStats.findUnique({
            where: { userId_gameType: { userId: u2.id, gameType: 'DURAK' } },
        });
        expect(stats2!.wins).toBe(0);
        expect(stats2!.losses).toBe(1);
        expect(stats2!.rating).toBe(975);

        // Опыт начислен обоим
        const user1 = await prisma.user.findUnique({ where: { id: u1.id } });
        const user2 = await prisma.user.findUnique({ where: { id: u2.id } });
        expect(user1!.experience).toBe(20);
        expect(user2!.experience).toBe(20);
    });

    it('ничья: рейтинг не меняется, игры засчитаны', async () => {
        const u1 = await createUser({ email: 'c@c.com', password: '123456', nickname: 'P1' });
        const u2 = await createUser({ email: 'd@d.com', password: '123456', nickname: 'P2' });

        await recordGameEnd({
            gameType: 'DURAK',
            mode: 'classic',
            participantIds: [u1.id, u2.id],
            loserId: null,
        });

        const stats1 = await prisma.userGameStats.findUnique({
            where: { userId_gameType: { userId: u1.id, gameType: 'DURAK' } },
        });
        expect(stats1!.rating).toBe(1000);
        expect(stats1!.wins).toBe(0);
        expect(stats1!.losses).toBe(0);
        expect(stats1!.gamesPlayed).toBe(1);
    });

    it('рейтинг не уходит ниже нуля', async () => {
        const u1 = await createUser({ email: 'e@e.com', password: '123456', nickname: 'Pro' });
        const u2 = await createUser({ email: 'f@f.com', password: '123456', nickname: 'Noob' });

        // 45 поражений подряд: 1000 - 45*25 < 0
        for (let i = 0; i < 45; i++) {
            await recordGameEnd({
                gameType: 'DURAK',
                mode: 'classic',
                participantIds: [u1.id, u2.id],
                loserId: u2.id,
            });
        }

        const stats2 = await prisma.userGameStats.findUnique({
            where: { userId_gameType: { userId: u2.id, gameType: 'DURAK' } },
        });
        expect(stats2!.rating).toBe(0);
    });
});