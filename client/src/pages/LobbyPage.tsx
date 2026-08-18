import { useEffect, useState } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { socket } from '../api/socket';

interface Player {
    id: string;
    name: string;
}

function LobbyPage() {
    const { roomId } = useParams<{ roomId: string }>();
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const playerName = searchParams.get('name') || 'Гость';

    const [players, setPlayers] = useState<Player[]>([]);
    const [myId, setMyId] = useState<string | null | undefined>(null);
    const [starting, setStarting] = useState(false);

    // 1. Подключаемся к комнате при монтировании
    useEffect(() => {
        // Сохраняем свой socket.id
        setMyId(socket.id);

        // Присоединяемся к комнате
        socket.emit('room:join', { roomId, playerName });

        // Слушаем: "я присоединился" — получаем полный список игроков
        const onJoined = (data: { room: { players: Player[] } }) => {
            setPlayers(data.room.players);
        };

        // Слушаем: "кто-то присоединился" — обновляем список
        const onPlayerJoined = (data: { room: { players: Player[] } }) => {
            setPlayers(data.room.players);
        };

        // Слушаем: игра началась → переходим на страницу игры
        const onGameStarted = () => {
            navigate(`/game/${roomId}?name=${encodeURIComponent(playerName)}`);
        };

        socket.on('room:joined', onJoined);
        socket.on('room:player-joined', onPlayerJoined);
        socket.on('game:state', onGameStarted);

        // Чистим подписки при размонтировании
        return () => {
            socket.off('room:joined', onJoined);
            socket.off('room:player-joined', onPlayerJoined);
            socket.off('game:state', onGameStarted);
        };
    }, [roomId, playerName, navigate]);

    const handleStart = () => {
        setStarting(true);
        socket.emit('game:start', { roomId });
        // После этого сервер пришлёт game:state → сработает onGameStarted → navigate
    };

    const canStart = players.length >= 2;

    return (
        <div className="max-w-md mx-auto pt-20 px-4">
            <h1 className="text-3xl font-bold text-center mb-8">🃏 Лобби</h1>

            <div className="bg-slate-800 p-6 rounded-lg">
                <div className="flex justify-between mb-4 pb-4 border-b border-slate-700">
                    <div>
                        <div className="text-slate-400 text-sm">Комната</div>
                        <div className="font-bold text-blue-400">#{roomId}</div>
                    </div>
                    <div className="text-right">
                        <div className="text-slate-400 text-sm">Игрок</div>
                        <div className="font-bold text-green-400">{playerName}</div>
                    </div>
                </div>

                <div className="mb-6">
                    <div className="text-slate-400 text-sm mb-2">
                        Игроки ({players.length}/6)
                    </div>
                    <div className="space-y-2">
                        {players.length === 0 ? (
                            <div className="text-slate-500 text-center py-4">Подключение...</div>
                        ) : (
                            players.map((p) => (
                                <div
                                    key={p.id}
                                    className={`px-4 py-2 rounded ${
                                        p.id === myId
                                            ? 'bg-green-900 border border-green-600'
                                            : 'bg-slate-700'
                                    }`}
                                >
                                    {p.name}
                                    {p.id === myId && <span className="ml-2 text-xs text-green-300">(вы)</span>}
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {canStart ? (
                    <button
                        onClick={handleStart}
                        disabled={starting}
                        className="w-full py-3 bg-blue-600 hover:bg-blue-700 rounded font-semibold disabled:opacity-50"
                    >
                        {starting ? 'Запуск...' : '🎮 Начать игру'}
                    </button>
                ) : (
                    <div className="text-center text-slate-400 py-3">
                        ⏳ Ожидание игроков...
                    </div>
                )}

                <div className="text-xs text-slate-500 text-center mt-4">
                    Поделись ID комнаты <span className="text-blue-400">#{roomId}</span> с другом
                </div>
            </div>
        </div>
    );
}

export default LobbyPage;