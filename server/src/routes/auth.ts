import express from 'express';
import { register, login } from '../services/authService';
import { authMiddleware } from '../middleware/auth';
import { getUserById } from '../services/userService';

const router = express.Router();

// ============================================
// POST /api/auth/register
// ============================================
router.post('/register', async (req, res) => {
    try {
        const { email, password, nickname } = req.body;

        const result = await register({ email, password, nickname });

        res.status(201).json(result);
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Ошибка регистрации';
        res.status(400).json({ error: message });
    }
});

// ============================================
// POST /api/auth/login
// ============================================
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        const result = await login({ email, password });

        res.json(result);
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Ошибка входа';
        res.status(401).json({ error: message });
    }
});

// ============================================
// GET /api/auth/me
// (защищённый роут — требует токен)
// ============================================
router.get('/me', authMiddleware, async (req, res) => {
    try {
        const user = await getUserById(req.userId!);

        if (!user) {
            return res.status(404).json({ error: 'Пользователь не найден' });
        }

        res.json({
            id: user.id,
            email: user.email,
            nickname: user.nickname,
            level: user.level,
            experience: user.experience,
        });
    } catch (error) {
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

export default router;