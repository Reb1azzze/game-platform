import jwt, { SignOptions } from 'jsonwebtoken';
import { createUser, getUserByEmail, verifyPassword } from './userService';

const JWT_SECRET: string = process.env.JWT_SECRET || 'fallback-secret';
const JWT_EXPIRES_IN = (process.env.JWT_EXPIRES_IN || '7d') as SignOptions['expiresIn'];

export interface LoginInput {
    email: string;
    password: string;
}

export interface AuthResponse {
    user: {
        id: string;
        email: string;
        nickname: string;
        level: number;
    };
    token: string;
}

// ============================================
// РЕГИСТРАЦИЯ
// ============================================
export async function register(input: {
    email: string;
    password: string;
    nickname: string;
}): Promise<AuthResponse> {
    const user = await createUser(input);

    // Создаём JWT токен
    const token = jwt.sign(
        { userId: user.id, email: user.email },
        JWT_SECRET,
        { expiresIn: JWT_EXPIRES_IN }
    );

    return {
        user: {
            id: user.id,
            email: user.email,
            nickname: user.nickname,
            level: user.level,
        },
        token,
    };
}

// ============================================
// ЛОГИН
// ============================================
export async function login(input: LoginInput): Promise<AuthResponse> {
    const { email, password } = input;

    // Ищем пользователя по email
    const user = await getUserByEmail(email);
    if (!user) {
        throw new Error('Неверный email или пароль');
    }

    // Проверяем пароль
    const isValid = await verifyPassword(password, user.passwordHash);
    if (!isValid) {
        throw new Error('Неверный email или пароль');
    }

    // Создаём JWT токен
    const token = jwt.sign(
        { userId: user.id, email: user.email },
        JWT_SECRET,
        { expiresIn: JWT_EXPIRES_IN }
    );

    return {
        user: {
            id: user.id,
            email: user.email,
            nickname: user.nickname,
            level: user.level,
        },
        token,
    };
}

// ============================================
// ВЕРИФИКАЦИЯ ТОКЕНА
// ============================================
export function verifyToken(token: string): { userId: string; email: string } {
    try {
        return jwt.verify(token, JWT_SECRET) as { userId: string; email: string };
    } catch (error) {
        throw new Error('Невалидный токен');
    }
}