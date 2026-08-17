import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
//import { socket } from '../api/socket';

function HomePage() {
    const navigate = useNavigate();
    const [playerName, setPlayerName] = useState('');
    const [mode, setMode] = useState<'classic' | 'transfer' | 'passing'>('classic');
    const [roomIdToJoin, setRoomIdToJoin] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const createRoom = async () => {
        if (!playerName.trim()) return setError('Введите имя');
        setLoading(true);
        try {
            const { data: room } = await api.post('/rooms', { name: 'Комната', mode });
            navigate(`/lobby/${room.id}?name=${encodeURIComponent(playerName)}`);
        } catch (e) {
            setError('Не удалось создать комнату');
        } finally {
            setLoading(false);
        }
    };

    const joinRoom = () => {
        if (!playerName.trim()) return setError('Введите имя');
        if (!roomIdToJoin.trim()) return setError('Введите ID комнаты');
        navigate(`/lobby/${roomIdToJoin}?name=${encodeURIComponent(playerName)}`);
    };

    return (
        <div className="max-w-md mx-auto pt-20 px-4">
            <h1 className="text-4xl font-bold text-center mb-8">🃏 Дурак</h1>

            <div className="space-y-4 bg-slate-800 p-6 rounded-lg">
                <div>
                    <label className="block mb-2 text-sm">Ваше имя</label>
                    <input
                        type="text"
                        value={playerName}
                        onChange={(e) => setPlayerName(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-700 rounded text-white"
                        placeholder="Иван"
                    />
                </div>

                <div>
                    <label className="block mb-2 text-sm">Режим игры</label>
                    <select
                        value={mode}
                        onChange={(e) => setMode(e.target.value as any)}
                        className="w-full px-3 py-2 bg-slate-700 rounded text-white"
                    >
                        <option value="classic">Классический</option>
                        <option value="transfer">Переводной</option>
                        <option value="passing">Проездной</option>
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
        </div>
    );
}

export default HomePage;