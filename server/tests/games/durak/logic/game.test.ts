import { createGame } from '../../../../src/games/durak/logic/game';
import { Player, GameConfig } from '../../../../src/games/durak/logic/types';

describe('createGame', () => {
    const makePlayer = (id: string, name: string): Player => ({
        id,
        name,
        hand: [],
    });

    it('создаёт игру с 2 игроками', () => {
        const players = [makePlayer('p1', 'Игрок 1'), makePlayer('p2', 'Игрок 2')];
        const game = createGame(players);

        expect(game.players).toHaveLength(2);
        expect(game.phase).toBe('playing');
    });

    it('раздаёт по 6 карт каждому игроку', () => {
        const players = [makePlayer('p1', 'Игрок 1'), makePlayer('p2', 'Игрок 2')];
        const game = createGame(players);

        for (const player of game.players) {
            expect(player.hand).toHaveLength(6);
        }
    });

    it('определяет козырь', () => {
        const players = [makePlayer('p1', 'Игрок 1'), makePlayer('p2', 'Игрок 2')];
        const game = createGame(players);

        expect(game.trumpCard).toBeDefined();
        expect(game.trumpSuit).toBe(game.trumpCard?.suit);
    });

    it('колода уменьшается на 12 карт (6 на каждого из 2 игроков)', () => {
        const players = [makePlayer('p1', 'Игрок 1'), makePlayer('p2', 'Игрок 2')];
        const game = createGame(players);

        // 36 - 12 = 24
        expect(game.deck).toHaveLength(24);
    });

    it('выбрасывает ошибку при слишком малом количестве игроков', () => {
        const players = [makePlayer('p1', 'Игрок 1')];
        expect(() => createGame(players)).toThrow('Invalid player count');
    });

    it('выбрасывает ошибку при слишком большом количестве игроков', () => {
        const players = Array.from({ length: 7 }, (_, i) => makePlayer(`p${i}`, `Игрок ${i}`));
        expect(() => createGame(players)).toThrow('Invalid player count');
    });

    it('определяет атакующего и защитника', () => {
        const players = [makePlayer('p1', 'Игрок 1'), makePlayer('p2', 'Игрок 2')];
        const game = createGame(players);

        expect(game.attackerId).toBeDefined();
        expect(game.defenderId).toBeDefined();
        expect(game.attackerId).not.toBe(game.defenderId);
    });

    it('стол пуст в начале игры', () => {
        const players = [makePlayer('p1', 'Игрок 1'), makePlayer('p2', 'Игрок 2')];
        const game = createGame(players);

        expect(game.table).toHaveLength(0);
    });

    it('создаёт игру с настройками по умолчанию', () => {
        const players = [makePlayer('p1', 'Игрок 1'), makePlayer('p2', 'Игрок 2')];
        const game = createGame(players);

        expect(game.config.mode).toBe('classic');
    });

    it('создаёт игру с пользовательскими настройками', () => {
        const players = [makePlayer('p1', 'Игрок 1'), makePlayer('p2', 'Игрок 2')];
        const config: Partial<GameConfig> = {
            mode: 'transfer',
        };
        const game = createGame(players, config);

        expect(game.config.mode).toBe('transfer');
    });
});