import { createUser, getUserByEmail, verifyPassword } from '../../src/services/userService';
import { prisma } from '../../src/db/prisma';

// Перед каждым тестом очищаем БД
beforeEach(async () => {
    await prisma.user.deleteMany({});
});

// После всех тестов закрываем соединение
afterAll(async () => {
    await prisma.$disconnect();
});

describe('userService', () => {
    describe('createUser', () => {
        it('создаёт пользователя с валидными данными', async () => {
            const user = await createUser({
                email: 'test@example.com',
                password: 'password123',
                nickname: 'TestUser',
            });

            expect(user.id).toBeDefined();
            expect(user.email).toBe('test@example.com');
            expect(user.nickname).toBe('TestUser');
            expect(user.level).toBe(1);
            expect(user.experience).toBe(0);
            // Пароль не должен возвращаться в ответе!
            expect((user as any).passwordHash).toBeUndefined();
        });

        it('бросает ошибку при дублировании email', async () => {
            await createUser({
                email: 'test@example.com',
                password: 'password123',
                nickname: 'User1',
            });

            await expect(
                createUser({
                    email: 'test@example.com',
                    password: 'password456',
                    nickname: 'User2',
                })
            ).rejects.toThrow('Пользователь с таким email уже существует');
        });

        it('бросает ошибку при дублировании ника', async () => {
            await createUser({
                email: 'user1@example.com',
                password: 'password123',
                nickname: 'SameNickname',
            });

            await expect(
                createUser({
                    email: 'user2@example.com',
                    password: 'password456',
                    nickname: 'SameNickname',
                })
            ).rejects.toThrow('Пользователь с таким ником уже существует');
        });

        it('бросает ошибку при коротком пароле', async () => {
            await expect(
                createUser({
                    email: 'test@example.com',
                    password: '12345',
                    nickname: 'TestUser',
                })
            ).rejects.toThrow('Пароль должен быть минимум 6 символов');
        });

        it('хеширует пароль перед сохранением', async () => {
            await createUser({
                email: 'test@example.com',
                password: 'password123',
                nickname: 'TestUser',
            });

            const userInDb = await getUserByEmail('test@example.com');
            expect(userInDb).not.toBeNull();
            // Пароль в БД должен отличаться от оригинального (хеширован)
            expect(userInDb!.passwordHash).not.toBe('password123');
            // Но проверка должна проходить
            const isValid = await verifyPassword('password123', userInDb!.passwordHash);
            expect(isValid).toBe(true);
        });
    });
});