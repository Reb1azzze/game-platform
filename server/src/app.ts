import express, { Request, Response } from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { roomsRouter } from './routes/rooms';
import { createSocketServer } from './core/socket';
import authRoutes from './routes/auth';
import statsRoutes from './routes/stats';

export const app = express();
export const httpServer = createServer(app);

app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true,
}));
app.use(express.json());

app.get('/', (req: Request, res: Response) => {
    res.json({ message: 'Durak API 🃏' });
});

app.get('/health', (req: Request, res: Response) => {
    res.json({ status: 'ok' });
});

app.use('/api/rooms', roomsRouter);

app.use('/api/auth', authRoutes);
app.use('/api/stats', statsRoutes);

export const io = createSocketServer(httpServer);