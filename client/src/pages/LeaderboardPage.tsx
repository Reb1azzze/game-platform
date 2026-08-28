import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';

interface LeaderboardEntry {
    rank: number;
    nickname: string;
    level: number;
    rating: number;
    gamesPlayed: number;
    wins: number;
    losses: number;
}

const MEDALS = ['🥇', '🥈', ''];

function LeaderboardPage() {
    const navigate = useNavigate();
    const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api.get('/stats/leaderboard')
            .then(({ data }) => setEntries(data))
            .catch(() => {})
            .finally(() => setLoading(false));
    }, []);

    return (
        <div className="max-w-2xl mx-auto pt-8 px-4 pb-16">
            <div className="flex items-center justify-between mb-6">
                <button
                    onClick={() => navigate('/')}
                    className="px-3 py-1 bg-slate-700 hover:bg-slate-600 rounded text-sm"
                >
                    ← Назад
                </button>
                <h1 className="text-2xl font-bold">🏆 Лидерборд</h1>
                <div className="w-16" />
            </div>

            <div className="bg-slate-800 rounded-lg p-4 sm:p-6">
                {loading ? (
                    <div className="text-center py-8 text-slate-400">Загрузка...</div>
                ) : entries.length === 0 ? (
                    <div className="text-center py-8 text-slate-400">
                        Пока никто не сыграл ни одной партии
                    </div>
                ) : (
                    <table className="w-full text-sm sm:text-base">
                        <thead>
                        <tr className="text-slate-400 border-b border-slate-700">
                            <th className="text-left py-2 w-10">#</th>
                            <th className="text-left py-2">Игрок</th>
                            <th className="text-center py-2">Рейтинг</th>
                            <th className="text-center py-2 hidden sm:table-cell">Игры</th>
                            <th className="text-center py-2 hidden sm:table-cell">Винрейт</th>
                        </tr>
                        </thead>
                        <tbody>
                        {entries.map((e) => {
                            const winrate = e.gamesPlayed > 0
                                ? Math.round((e.wins / e.gamesPlayed) * 100)
                                : 0;

                            return (
                                <tr key={e.rank} className="border-b border-slate-700/50">
                                    <td className="py-3">{MEDALS[e.rank - 1] ?? e.rank}</td>
                                    <td className="py-3">
                                        <span className="font-semibold">{e.nickname}</span>
                                        <span className="text-slate-400 text-xs ml-2">
                                                ур. {e.level}
                                            </span>
                                    </td>
                                    <td className="py-3 text-center font-bold text-blue-400">
                                        {e.rating}
                                    </td>
                                    <td className="py-3 text-center hidden sm:table-cell">
                                        {e.gamesPlayed}
                                    </td>
                                    <td className="py-3 text-center hidden sm:table-cell">
                                        {winrate}%
                                    </td>
                                </tr>
                            );
                        })}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}

export default LeaderboardPage;