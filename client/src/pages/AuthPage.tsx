import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { saveAuth } from '../api/auth';
import { sendAuthToken } from '../api/socket';

type Mode = 'login' | 'register';

function AuthPage() {
    const navigate = useNavigate();
    const [mode, setMode] = useState<Mode>('login');
    const [nickname, setNickname] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const payload = mode === 'login'
                ? { email, password }
                : { email, password, nickname };

            const url = mode === 'login' ? '/auth/login' : '/auth/register';
            const { data } = await api.post(url, payload);

            saveAuth(data.token, data.user);
            saveAuth(data.token, data.user);
            sendAuthToken(); //  сообщаем сокету, кто мы
            navigate('/');
        } catch (err) {
            const e = err as { response?: { data?: { error?: string } } };
            setError(e.response?.data?.error || 'Ошибка запроса');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-md mx-auto pt-20 px-4">
            <h1 className="text-4xl font-bold text-center mb-8">🃏 Игровая платформа</h1>

            <div className="bg-slate-800 p-6 rounded-lg">
                {/* Вкладки */}
                <div className="flex mb-6 rounded overflow-hidden">
                    <button
                        onClick={() => { setMode('login'); setError(''); }}
                        className={`flex-1 py-2 font-semibold transition-colors ${
                            mode === 'login' ? 'bg-blue-600' : 'bg-slate-700 hover:bg-slate-600'
                        }`}
                    >
                        Вход
                    </button>
                    <button
                        onClick={() => { setMode('register'); setError(''); }}
                        className={`flex-1 py-2 font-semibold transition-colors ${
                            mode === 'register' ? 'bg-blue-600' : 'bg-slate-700 hover:bg-slate-600'
                        }`}
                    >
                        Регистрация
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {mode === 'register' && (
                        <div>
                            <label className="block mb-2 text-sm">Ник</label>
                            <input
                                type="text"
                                value={nickname}
                                onChange={(e) => setNickname(e.target.value)}
                                className="w-full px-3 py-2 bg-slate-700 rounded text-white"
                                placeholder="Иван"
                                required
                            />
                        </div>
                    )}

                    <div>
                        <label className="block mb-2 text-sm">Email</label>
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full px-3 py-2 bg-slate-700 rounded text-white"
                            placeholder="ivan@example.com"
                            required
                        />
                    </div>

                    <div>
                        <label className="block mb-2 text-sm">Пароль</label>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full px-3 py-2 bg-slate-700 rounded text-white"
                            placeholder="Минимум 6 символов"
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-3 bg-blue-600 hover:bg-blue-700 rounded font-semibold disabled:opacity-50"
                    >
                        {loading ? 'Подождите...' : mode === 'login' ? 'Войти' : 'Создать аккаунт'}
                    </button>

                    {error && <div className="text-red-400 text-center">{error}</div>}
                </form>
            </div>
        </div>
    );
}

export default AuthPage;