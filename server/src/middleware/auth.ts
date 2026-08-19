import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../services/authService';

// Расширяем тип Request, чтобы добавить userId
declare global {
    namespace Express {
        interface Request {
            userId?: string;
        }
    }
}

export function authMiddleware(req: Request, res: Response, next: NextFunction) {
    const authHeader = req.headers.authorization;

    // Проверяем, что заголовок Authorization есть
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Токен не предоставлен' });
    }

    // Извлекаем токен из заголовка
    const token = authHeader.split(' ')[1];

    try {
        // Верифицируем токен
        const payload = verifyToken(token);
        req.userId = payload.userId;
        next();
    } catch (error) {
        return res.status(401).json({ error: 'Невалидный токен' });
    }
}