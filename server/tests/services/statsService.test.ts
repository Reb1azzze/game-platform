import { getUserProfile, getGameHistory, getLeaderboard } from '../../src/services/statsService';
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

describe('statsService', () => {
    it('возвращает профиль со статистикой', async () => {
        const u1 = await createUser({ email: 'a@a.com', password: '123456', nickname: 'A' });
        const u2 = await createUser({ email: 'b@b.com', password: '123456', nickname: 'B' });

        await recordGameEnd({
            gameType: 'DURAK',
            mode: 'classic',
            participantIds: [u1.id, u2.id],
            loserId: u2.id,
        });

        const profile = await getUserProfile(u1.id);

        expect(profile.nickname).toBe('A');
        expect(profile.experience).toBe(20);

        const durakStats = profile.gameStats.find((s) => s.gameType === 'DURAK');
        expect(durakStats).toBeDefined();
        expect(durakStats!.rating).toBe(1015);
        expect(durakStats!.wins).toBe(1);
    });

    it('возвращает только партии пользователя', async () => {
        const u1 = await createUser({ email: 'a@a.com', password: '123456', nickname: 'A' });
        const u2 = await createUser({ email: 'b@b.com', password: '123456', nickname: 'B' });
        const u3 = await createUser({ email: 'c@c.com', password: '123456', nickname: 'C' });

        // Партия 1: u1 + u2
        await recordGameEnd({
            gameType: 'DURAK', mode: 'classic',
            participantIds: [u1.id, u2.id], loserId: u2.id,
        });
        // Партия 2: u2 + u3 (u1 не участвует)
        await recordGameEnd({
            gameType: 'DURAK', mode: 'classic',
            participantIds: [u2.id, u3.id], loserId: u3.id,
        });

        const historyU1 = await getGameHistory(u1.id, 'DURAK');
        expect(historyU1).toHaveLength(1);

        const historyU2 = await getGameHistory(u2.id, 'DURAK');
        expect(historyU2).toHaveLength(2);
    });
});

describe('getLeaderboard', () => {
    it('сортирует игроков по рейтингу', async () => {
        const winner = await createUser({ email: 'w@w.com', password: '123456', nickname: 'Winner' });
        const loser = await createUser({ email: 'l@l.com', password: '123456', nickname: 'Loser' });

        await recordGameEnd({
            gameType: 'DURAK',
            mode: 'classic',
            participantIds: [winner.id, loser.id],
            loserId: loser.id,
        });

        const board = await getLeaderboard('DURAK', 10);

        expect(board).toHaveLength(2);
        expect(board[0].rank).toBe(1);
        expect(board[0].nickname).toBe('Winner');
        expect(board[0].rating).toBe(1015);
        expect(board[1].rank).toBe(2);
        expect(board[1].nickname).toBe('Loser');
        expect(board[1].rating).toBe(975);
    });

    it('не показывает игроков без сыгранных партий', async () => {
        const played = await createUser({ email: 'p@p.com', password: '123456', nickname: 'Played' });
        const newbie = await createUser({ email: 'n@n.com', password: '123456', nickname: 'Newbie' });
        const opponent = await createUser({ email: 'o@o.com', password: '123456', nickname: 'Opp' });

        await recordGameEnd({
            gameType: 'DURAK',
            mode: 'classic',
            participantIds: [played.id, opponent.id],
            loserId: opponent.id,
        });

        const board = await getLeaderboard('DURAK', 10);

        // Newbie не сыграл ни одной партии — его нет в списке
        expect(board.some((e) => e.nickname === 'Newbie')).toBe(false);
        expect(board).toHaveLength(2);
    });
});