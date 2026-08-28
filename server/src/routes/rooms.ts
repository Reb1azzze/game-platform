import { Router, Request, Response } from 'express';
import * as store from '../store/rooms';
import { GameMode } from '../games/durak/logic/types';

export const roomsRouter = Router();

// GET /api/rooms
roomsRouter.get('/', (req: Request, res: Response) => {
    res.json(store.getRooms());
});

// POST /api/rooms — создаём комнату без игроков
roomsRouter.post('/', (req: Request, res: Response) => {
    const { name, mode } = req.body;

    if (!name) {
        return res.status(400).json({ error: 'Нужно name' });
    }

    const room = store.createRoom(name, { mode: (mode as GameMode) ?? 'classic' });
    res.status(201).json(room);
});

// GET /api/rooms/:id
roomsRouter.get('/:id', (req: Request<{ id: string }>, res: Response) => {
    const room = store.getRoom(req.params.id);
    if (!room) {
        return res.status(404).json({ error: 'Комната не найдена' });
    }
    res.json(room);
});

// POST /api/rooms/:id/join — присоединиться через HTTP (для теста)
roomsRouter.post('/:id/join', (req: Request<{ id: string }>, res: Response) => {
    const { playerName } = req.body;
    if (!playerName) {
        return res.status(400).json({ error: 'Нужно playerName' });
    }

    try {
        const room = store.joinRoom(req.params.id, {
            id: Math.random().toString(36).slice(2, 10),
            name: playerName,
        });
        res.json(room);
    } catch (e) {
        res.status(404).json({ error: (e as Error).message });
    }
});
