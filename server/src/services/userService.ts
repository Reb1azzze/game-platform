import { prisma } from '../db/prisma';
import { GameType } from '@prisma/client';
import * as bcrypt from 'bcrypt';

// Константы для хеширования паролей
const SALT_ROUNDS = 10;

// Типы для входных/выходных данных
export interface CreateUserInput {
    email: string;
    password: string;
    nickname: string;
}

export interface UserResponse {
    id: string;
    email: string;
    nickname: string;
    level: number;
    experience: number;
    createdAt: Date;
}

// ============================================
// РЕГИСТРАЦИЯ
// ============================================
export async function createUser(input: CreateUserInput): Promise<UserResponse> {
    const { email, password, nickname } = input;

    // Валидация
    if (!email || !password || !nickname) {
        throw new Error('Email, password и nickname обязательны');
    }

    if (password.length < 6) {
        throw new Error('Пароль должен быть минимум 6 символов');
    }

    // Проверяем, что email и ник уникальны
    const existingUser = await prisma.user.findFirst({
        where: {
            OR: [{ email }, { nickname }],
        },
    });

    if (existingUser) {
        if (existingUser.email === email) {
            throw new Error('Пользователь с таким email уже существует');
        }
        throw new Error('Пользователь с таким ником уже существует');
    }

    // Хешируем пароль (никогда не храним пароли в открытом виде!)
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    // Создаём пользователя
    const user = await prisma.user.create({
        data: {
            email,
            nickname,
            passwordHash,
            level: 1,
            experience: 0,
        },
    });

    return {
        id: user.id,
        email: user.email,
        nickname: user.nickname,
        level: user.level,
        experience: user.experience,
        createdAt: user.createdAt,
    };
}

// ============================================
// ЛОГИН (поиск по email)
// ============================================
export async function getUserByEmail(email: string) {
    return prisma.user.findUnique({
        where: { email },
    });
}

// ============================================
// ПОЛУЧЕНИЕ ПО ID
// ============================================
export async function getUserById(id: string) {
    return prisma.user.findUnique({
        where: { id },
    });
}

// ============================================
// ПРОВЕРКА ПАРОЛЯ
// ============================================
export async function verifyPassword(plainPassword: string, hashedPassword: string): Promise<boolean> {
    return bcrypt.compare(plainPassword, hashedPassword);
}