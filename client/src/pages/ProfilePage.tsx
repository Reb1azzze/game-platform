import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';

interface GameStats {
    gameType: string;
    rating: number;
    gamesPlayed: number;
    wins: number;
    losses: number;
}

interface Profile {
    id: string;
    email: string;
    nickname: string;
    level: number;
    experience: number;
    gameStats: GameStats[];
}

interface HistoryGame {
    id: string;
    mode: string;
    startedAt: string;
    loserId: string | null;
    participants: { id: string; nickname: string }[];
}

const MODE_NAMES: Record<string, string> = {
    classic: 'Классический',
    transfer: 'Переводной',
};

function ProfilePage() {
    const navigate = useNavigate();
    const [profile, setProfile] = useState<Profile | null>(null);
    const [history, setHistory] = useState<HistoryGame[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        Promise.all([
            api.get('/stats/profile'),
            api.get('/stats/durak/history'),
        ])
            .then(([profileRes, historyRes]) => {
                setProfile(profileRes.data);
                setHistory(historyRes.data);
            })
            .catch(() => navigate('/'))
            .finally(() => setLoading(false));
    }, [navigate]);

    if (loading || !profile) {
        return (
            <div className="flex items-center justify-center min-h-screen text-2xl">
                Загрузка...
            </div>
        );
    }

    const durakStats = profile.gameStats.find((s) => s.gameType === 'DURAK');
    const expInLevel = profile.experience % 100; // опыт внутри текущего уровня
    const winrate = durakStats && durakStats.gamesPlayed > 0
        ? Math.round((durakStats.wins / durakStats.gamesPlayed) * 100)
        : 0;

    const resultFor = (game: HistoryGame) => {
        if (game.loserId === null) return { text: 'Ничья', cls: 'text-slate-400' };
        if (game.loserId === profile.id) return { text: 'Поражение', cls: 'text-red-400' };
        return { text: 'Победа', cls: 'text-green-400' };
    };

    return (
        <div className="max-w-2xl mx-auto pt-8 px-4 pb-16">
            {/* Шапка */}
            <div className="flex items-center justify-between mb-6">
                <button
                    onClick={() => navigate('/')}
                    className="px-3 py-1 bg-slate-700 hover:bg-slate-600 rounded text-sm"
                >
                    ← Назад
                </button>
                <h1 className="text-2xl font-bold">Профиль</h1>
                <div className="w-16" /> {/* для симметрии */}
            </div>

            {/* Карточка пользователя */}
            <div className="bg-slate-800 rounded-lg p-6 mb-6">
                <div className="flex items-center gap-4 mb-4">
                    <div className="w-16 h-16 rounded-full bg-blue-600 flex items-center justify-center text-3xl font-bold">
                        {profile.nickname[0]?.toUpperCase()}
                    </div>
                    <div>
                        <div className="text-xl font-bold">{profile.nickname}</div>
                        <div className="text-slate-400 text-sm">{profile.email}</div>
                    </div>
                </div>

                {/* Уровень и прогресс */}
                <div className="mb-1 flex justify-between text-sm">
                    <span className="font-semibold text-yellow-400">Уровень {profile.level}</span>
                    <span className="text-slate-400">{expInLevel}/100 XP</span>
                </div>
                <div className="h-3 bg-slate-700 rounded-full overflow-hidden">
                    <div
                        className="h-full bg-yellow-500 transition-all"
                        style={{ width: `${expInLevel}%` }}
                    />
                </div>
            </div>

            {/* Статистика по дураку */}
            <div className="bg-slate-800 rounded-lg p-6 mb-6">
                <h2 className="text-lg font-bold mb-4">🃏 Дурак</h2>

                {durakStats ? (
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
                        <div className="bg-slate-700 rounded p-3">
                            <div className="text-2xl font-bold text-blue-400">{durakStats.rating}</div>
                            <div className="text-xs text-slate-400">Рейтинг</div>
                        </div>
                        <div className="bg-slate-700 rounded p-3">
                            <div className="text-2xl font-bold">{durakStats.gamesPlayed}</div>
                            <div className="text-xs text-slate-400">Игр</div>
                        </div>
                        <div className="bg-slate-700 rounded p-3">
                            <div className="text-2xl font-bold text-green-400">{durakStats.wins}</div>
                            <div className="text-xs text-slate-400">Побед</div>
                        </div>
                        <div className="bg-slate-700 rounded p-3">
                            <div className="text-2xl font-bold text-red-400">{durakStats.losses}</div>
                            <div className="text-xs text-slate-400">Поражений</div>
                        </div>
                        <div className="bg-slate-700 rounded p-3 col-span-2 sm:col-span-1">
                            <div className="text-2xl font-bold text-yellow-400">{winrate}%</div>
                            <div className="text-xs text-slate-400">Винрейт</div>
                        </div>
                    </div>
                ) : (
                    <div className="text-slate-400 text-center py-4">
                        Ещё не сыграно ни одной партии
                    </div>
                )}
            </div>

            {/* История партий */}
            <div className="bg-slate-800 rounded-lg p-6">
                <h2 className="text-lg font-bold mb-4">📜 История партий</h2>

                {history.length === 0 ? (
                    <div className="text-slate-400 text-center py-4">История пуста</div>
                ) : (
                    <div className="space-y-2">
                        {history.map((game) => {
                            const result = resultFor(game);
                            const opponents = game.participants
                                .filter((p) => p.id !== profile.id)
                                .map((p) => p.nickname)
                                .join(', ');

                            return (
                                <div
                                    key={game.id}
                                    className="flex items-center justify-between bg-slate-700 rounded px-4 py-3"
                                >
                                    <div>
                                        <div className="text-sm">
                                            против <span className="font-semibold">{opponents}</span>
                                        </div>
                                        <div className="text-xs text-slate-400">
                                            {MODE_NAMES[game.mode] || game.mode} ·{' '}
                                            {new Date(game.startedAt).toLocaleString('ru-RU', {
                                                day: '2-digit', month: '2-digit',
                                                hour: '2-digit', minute: '2-digit',
                                            })}
                                        </div>
                                    </div>
                                    <div className={`font-bold ${result.cls}`}>{result.text}</div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}

export default ProfilePage;