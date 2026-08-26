import express from 'express';
import { GameType } from '@prisma/client';
import { authMiddleware } from '../middleware/auth';
import { getUserProfile, getGameHistory } from '../services/statsService';

const router = express.Router();

// GET /api/stats/profile — профиль со статистикой
router.get('/profile', authMiddleware, async (req, res) => {
    try {
        const profile = await getUserProfile(req.userId!);
        res.json(profile);
    } catch (error) {
        res.status(404).json({ error: 'Пользователь не найден' });
    }
});

// GET /api/stats/durak/history — история партий в дурака
router.get('/durak/history', authMiddleware, async (req, res) => {
    try {
        const history = await getGameHistory(req.userId!, GameType.DURAK);
        res.json(history);
    } catch (error) {
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

export default router;