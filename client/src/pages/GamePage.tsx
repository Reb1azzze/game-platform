import { useParams } from 'react-router-dom';

function GamePage() {
    const { roomId } = useParams<{ roomId: string }>();

    return (
        <div className="max-w-4xl mx-auto pt-20 px-4">
            <h1 className="text-3xl font-bold text-center mb-8">Игра</h1>
            <div className="bg-slate-800 p-6 rounded-lg text-center">
                <p>Комната: #{roomId}</p>
                <p className="text-slate-400">Скоро здесь будет игровой стол</p>
            </div>
        </div>
    );
}

export default GamePage;