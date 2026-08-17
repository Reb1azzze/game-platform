import { useParams, useSearchParams } from 'react-router-dom';

function LobbyPage() {
    const { roomId } = useParams<{ roomId: string }>();
    const [searchParams] = useSearchParams();
    const playerName = searchParams.get('name') || 'Гость';

    return (
        <div className="max-w-md mx-auto pt-20 px-4">
            <h1 className="text-3xl font-bold text-center mb-8">Лобби</h1>
            <div className="bg-slate-800 p-6 rounded-lg text-center">
                <p className="mb-2">Комната: <span className="font-bold text-blue-400">#{roomId}</span></p>
                <p className="mb-4">Игрок: <span className="font-bold text-green-400">{playerName}</span></p>
                <p className="text-slate-400">Скоро здесь будет список игроков и кнопка старта</p>
            </div>
        </div>
    );
}

export default LobbyPage;