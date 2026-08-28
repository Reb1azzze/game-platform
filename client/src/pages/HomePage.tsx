import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { clearAuth } from '../api/auth';
import type { AuthUser } from '../api/auth';

interface RoomInfo {
    id: string;
    playerCount: number;
    maxPlayers: number;
    mode: string;
    hostName: string;
    hasGame: boolean;
}

const MODE_NAMES: Record<string, string> = {
    classic: 'Классический',
    transfer: 'Переводной',
};


function HomePage() {
    const navigate = useNavigate();
    const [user, setUser] = useState<AuthUser | null>(null);
    const [mode, setMode] = useState<'classic' | 'transfer'>('classic');
    const [roomIdToJoin, setRoomIdToJoin] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [openRooms, setOpenRooms] = useState<RoomInfo[]>([]);
    // Проверяем токен при загрузке
    useEffect(() => {
        api.get('/auth/me')
            .then(({ data }) => setUser(data))
            .catch(() => {
                clearAuth();
                navigate('/auth');
            });
    }, [navigate]);

    useEffect(() => {
        const loadRooms = () => {
            api.get('/rooms')
                .then(({ data }) => {
                    // Преобразуем сырой формат store в формат UI
                    const rooms: RoomInfo[] = data.map((r: any) => ({
                        id: r.id,
                        playerCount: r.players?.length ?? 0,
                        maxPlayers: 6,
                        mode: r.config?.mode ?? 'classic',
                        hostName: r.players?.[0]?.name ?? '—',
                        hasGame: false,
                    }));
                    setOpenRooms(rooms);
                })
                .catch(() => {});
        };

        loadRooms();
        const interval = setInterval(loadRooms, 5000);
        return () => clearInterval(interval);
    }, []);

    const createRoom = async () => {
        setLoading(true);
        setError('');
        try {
            const { data: room } = await api.post('/rooms', { name: 'Комната', mode });
            navigate(`/lobby/${room.id}?name=${encodeURIComponent(user!.nickname)}`);
        } catch {
            setError('Не удалось создать комнату');
        } finally {
            setLoading(false);
        }
    };

    const joinRoom = () => {
        if (!roomIdToJoin.trim()) {
            setError('Введите ID комнаты');
            return;
        }
        navigate(`/lobby/${roomIdToJoin.trim()}?name=${encodeURIComponent(user!.nickname)}`);
    };

    const logout = () => {
        clearAuth();
        navigate('/auth');
    };

    if (!user) {
        return (
            <div className="flex items-center justify-center min-h-screen text-2xl">
                Загрузка...
            </div>
        );
    }

    return (
        <div className="max-w-md mx-auto pt-16 px-4">
            {/* Шапка с профилем */}
            <div className="flex justify-between items-center mb-8">
                <div>
                    <div className="text-2xl font-bold">{user.nickname}</div>
                    <div className="text-sm text-slate-400">Уровень {user.level}</div>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={() => navigate('/profile')}
                        className="px-3 py-1 bg-blue-600 hover:bg-blue-700 rounded text-sm"
                    >
                        👤 Профиль
                    </button>
                    <button
                        onClick={logout}
                        className="px-3 py-1 bg-slate-700 hover:bg-slate-600 rounded text-sm"
                    >
                        Выйти
                    </button>
                    <button
                        onClick={() => navigate('/leaderboard')}
                        className="px-3 py-1 bg-yellow-600 hover:bg-yellow-700 rounded text-sm"
                    >
                        🏆 Топ
                    </button>
                </div>
            </div>

            <h1 className="text-4xl font-bold text-center mb-8">🃏 Дурак</h1>

            <div className="space-y-4 bg-slate-800 p-6 rounded-lg">
                <div>
                    <label className="block mb-2 text-sm">Режим игры</label>
                    <select
                        value={mode}
                        onChange={(e) => setMode(e.target.value as 'classic' | 'transfer')}
                        className="w-full px-3 py-2 bg-slate-700 rounded text-white"
                    >
                        <option value="classic">Классический</option>
                        <option value="transfer">Переводной</option>
                    </select>
                </div>

                <button
                    onClick={createRoom}
                    disabled={loading}
                    className="w-full py-3 bg-blue-600 hover:bg-blue-700 rounded font-semibold disabled:opacity-50"
                >
                    {loading ? 'Создание...' : 'Создать игру'}
                </button>

                <div className="text-center text-slate-400">— или —</div>

                <div>
                    <label className="block mb-2 text-sm">ID комнаты</label>
                    <input
                        type="text"
                        value={roomIdToJoin}
                        onChange={(e) => setRoomIdToJoin(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-700 rounded text-white"
                        placeholder="1"
                    />
                </div>

                <button
                    onClick={joinRoom}
                    className="w-full py-3 bg-green-600 hover:bg-green-700 rounded font-semibold"
                >
                    Присоединиться
                </button>

                {error && <div className="text-red-400 text-center">{error}</div>}
            </div>
            {/* Открытые комнаты */}
            <div className="mt-6 bg-slate-800 p-6 rounded-lg">
                <h2 className="text-lg font-bold mb-4">🚪 Открытые комнаты</h2>

                {openRooms.length === 0 ? (
                    <div className="text-slate-400 text-center py-4 text-sm">
                        Нет открытых комнат — создай свою!
                    </div>
                ) : (
                    <div className="space-y-2">
                        {openRooms.map((room) => (
                            <div
                                key={room.id}
                                className="flex items-center justify-between bg-slate-700 rounded px-4 py-3"
                            >
                                <div>
                                    <div className="font-semibold text-sm">
                                        #{room.id} · {room.hostName}
                                    </div>
                                    <div className="text-xs text-slate-400">
                                        {MODE_NAMES[room.mode] ?? room.mode} · {room.playerCount}/{room.maxPlayers}
                                        {room.hasGame && (
                                            <span className="text-yellow-400 ml-2">· игра идёт</span>
                                        )}
                                    </div>
                                </div>
                                <button
                                    onClick={() =>
                                        navigate(`/lobby/${room.id}?name=${encodeURIComponent(user!.nickname)}`)
                                    }
                                    disabled={room.hasGame || room.playerCount >= room.maxPlayers}
                                    className="px-3 py-1 bg-green-600 hover:bg-green-700 rounded text-sm disabled:opacity-40"
                                >
                                    Войти
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

export default HomePage;