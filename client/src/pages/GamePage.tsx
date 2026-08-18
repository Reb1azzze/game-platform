import { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { socket } from '../api/socket';

interface Card {
    suit: 'hearts' | 'diamonds' | 'clubs' | 'spades';
    rank: number;
}

interface Player {
    id: string;
    name: string;
    cards: Card[];
    cardCount: number;
}

interface TablePair {
    attack: Card;
    defense: Card | null;
}

interface GameState {
    myId: string;
    players: Player[];
    deckCount: number;
    trumpCard: Card | null;
    trumpSuit: string | null;
    attackerId: string | null;
    defenderId: string | null;
    table: TablePair[];
    phase: 'waiting' | 'playing' | 'finished';
    config: { mode: string };
    loserId: string | null;
}

const SUIT_SYMBOLS: Record<string, string> = {
    hearts: '♥', diamonds: '♦', clubs: '♣', spades: '♠',
};
const SUIT_ORDER = ['hearts', 'diamonds', 'clubs', 'spades'];
const RANK_NAMES: Record<number, string> = {
    6: '6', 7: '7', 8: '8', 9: '9', 10: '10',
    11: 'J', 12: 'Q', 13: 'K', 14: 'A',
};

type SortMode = 'default' | 'rank' | 'suit';

const isRed = (suit: string) => suit === 'hearts' || suit === 'diamonds';

// Правила боя карт (дублируем с бэкенда)
function canBeat(attack: Card, defense: Card, trumpSuit: string | null): boolean {
    if (!trumpSuit) return false;
    if (defense.suit === trumpSuit && attack.suit !== trumpSuit) return true;
    if (defense.suit === attack.suit) return defense.rank > attack.rank;
    return false;
}

// ==================== Компонент карты ====================
function CardComponent({ card, onClick, faceDown, style, className = '' }: {
    card?: Card;
    onClick?: () => void;
    faceDown?: boolean;
    style?: React.CSSProperties;
    className?: string;
}) {
    if (faceDown) {
        return (
            <div
                style={style}
                className={`w-16 h-24 bg-gradient-to-br from-blue-700 to-blue-900 rounded-lg border-2 border-blue-500 flex items-center justify-center shadow-md ${className}`}
            >
                <div className="text-3xl opacity-50">🂠</div>
            </div>
        );
    }

    const c = card!;
    return (
        <div
            onClick={onClick}
            style={style}
            className={`
        w-16 h-24 bg-white rounded-lg border-2 border-slate-300
        flex flex-col justify-between p-2 shadow-md
        transition-transform duration-200 hover:scale-105 hover:-translate-y-2
        ${onClick ? 'cursor-pointer' : 'cursor-default'}
        ${isRed(c.suit) ? 'text-red-600' : 'text-black'}
        ${className}
      `}
        >
            <div className="text-lg font-bold leading-none">{RANK_NAMES[c.rank]}</div>
            <div className="text-2xl text-center leading-none">{SUIT_SYMBOLS[c.suit]}</div>
            <div className="text-lg font-bold leading-none text-right rotate-180">
                {RANK_NAMES[c.rank]}
            </div>
        </div>
    );
}

// ==================== Колода + козырь ====================
function DeckDisplay({ deckCount, trumpCard, trumpSuit }: {
    deckCount: number;
    trumpCard: Card | null;
    trumpSuit: string | null;
}) {
    const visibleCards = Math.min(deckCount, 5);

    // Если козырь и колода есть — классическое отображение
    if (deckCount > 0 && trumpCard) {
        return (
            <div className="relative w-32 h-32 flex items-center justify-center">
                {/* Козырь сбоку */}
                <div
                    className={`absolute ${isRed(trumpCard.suit) ? 'text-red-600' : 'text-black'}`}
                    style={{ transform: 'rotate(90deg)', left: '0px' }}
                >
                    <CardComponent card={trumpCard} />
                </div>

                {/* Стопка колоды */}
                {visibleCards > 1 && (
                    <div className="relative" style={{ marginLeft: '20px' }}>
                        {Array.from({ length: visibleCards - 1 }).map((_, i) => (
                            <div
                                key={i}
                                className="absolute bg-gradient-to-br from-blue-700 to-blue-900 rounded-lg border-2 border-blue-500 shadow-sm"
                                style={{
                                    width: '64px',
                                    height: '96px',
                                    top: `${-i}px`,
                                    left: `${i}px`,
                                }}
                            />
                        ))}
                        <div className="relative" style={{ width: '64px', height: '96px' }}>
                            <CardComponent faceDown />
                        </div>
                    </div>
                )}

                <div className="absolute -bottom-6 text-center w-full text-slate-400 text-sm font-bold">
                    {deckCount} карт
                </div>
            </div>
        );
    }

    // Колода пуста — показываем только козырную масть
    return (
        <div className="w-32 flex flex-col items-center justify-center">
            <div className="text-slate-500 text-sm mb-2">Колода пуста</div>
            {trumpSuit && (
                <>
                    <div className="text-slate-400 text-xs">Козырь:</div>
                    <div className={`text-5xl ${isRed(trumpSuit) ? 'text-red-500' : 'text-white'}`}>
                        {SUIT_SYMBOLS[trumpSuit]}
                    </div>
                </>
            )}
        </div>
    );
}

// ==================== Экран победы ====================
function VictoryScreen({ loser, myId, onExit }: {
    loser: Player | undefined | null;  // 👈 может быть null (ничья)
    myId: string;
    onExit: () => void;
}) {
    const isDraw = !loser;
    const iWon = !isDraw && loser.id !== myId;

    return (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
            <div className="bg-slate-800 rounded-lg p-8 max-w-md text-center animate-fade-in">
                <div className="text-6xl mb-4">
                    {isDraw ? '🤝' : iWon ? '🏆' : '😢'}
                </div>
                <h2 className="text-3xl font-bold mb-4">
                    {isDraw ? 'Ничья!' : iWon ? 'Победа!' : 'Поражение'}
                </h2>
                {loser && (
                    <p className="text-xl text-slate-300 mb-6">
                        {iWon ? (
                            <>Дурак: <span className="text-red-400 font-bold">{loser.name}</span></>
                        ) : (
                            <>Дурак: <span className="text-red-400 font-bold">Вы</span></>
                        )}
                    </p>
                )}
                {isDraw && (
                    <p className="text-xl text-slate-300 mb-6">
                        Все игроки закончили игру одновременно!
                    </p>
                )}
                <button
                    onClick={onExit}
                    className="px-6 py-3 bg-blue-600 hover:bg-blue-700 rounded font-semibold"
                >
                    На главную
                </button>
            </div>
        </div>
    );
}

// ==================== Модалка выбора действия ====================
function ActionChoiceModal({ card, onDefend, onTransfer, onClose }: {
    card: Card;
    onDefend: () => void;
    onTransfer: () => void;
    onClose: () => void;
}) {
    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-40" onClick={onClose}>
            <div
                className="bg-slate-800 rounded-lg p-6 max-w-sm animate-fade-in"
                onClick={(e) => e.stopPropagation()}
            >
                <h3 className="text-xl font-bold mb-4 text-center">Выберите действие</h3>
                <div className="flex justify-center mb-4">
                    <CardComponent card={card} />
                </div>
                <div className="flex flex-col gap-3">
                    <button
                        onClick={onDefend}
                        className="px-5 py-3 bg-blue-600 hover:bg-blue-700 rounded font-semibold"
                    >
                        🛡️ Защитить
                    </button>
                    <button
                        onClick={onTransfer}
                        className="px-5 py-3 bg-purple-600 hover:bg-purple-700 rounded font-semibold"
                    >
                        🔀 Перевести
                    </button>
                    <button
                        onClick={onClose}
                        className="px-5 py-2 bg-slate-700 hover:bg-slate-600 rounded"
                    >
                        Отмена
                    </button>
                </div>
            </div>
        </div>
    );
}

// ==================== Главная страница ====================
function GamePage() {
    const { roomId } = useParams<{ roomId: string }>();
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const playerName = searchParams.get('name') || 'Гость';

    const [gameState, setGameState] = useState<GameState | null>(null);
    const [error, setError] = useState('');
    const [selectedTableIndex, setSelectedTableIndex] = useState<number | null>(null);
    const [sortMode, setSortMode] = useState<SortMode>('default');
    const [choiceCard, setChoiceCard] = useState<Card | null>(null);

    useEffect(() => {
        const onState = (state: GameState) => {
            setGameState(state);
            setError('');
            setSelectedTableIndex(null);
            setChoiceCard(null);
        };

        const onError = (err: { message: string }) => {
            setError(err.message);
            setTimeout(() => setError(''), 3000);
        };

        socket.on('game:state', onState);
        socket.on('game:error', onError);
        socket.emit('game:sync', { roomId });

        return () => {
            socket.off('game:state', onState);
            socket.off('game:error', onError);
        };
    }, [roomId]);

    const sortedCards = useMemo(() => {
        if (!gameState) return [];
        const myPlayer = gameState.players.find(p => p.id === gameState.myId);
        if (!myPlayer) return [];
        const cards = [...myPlayer.cards];

        if (sortMode === 'rank') {
            cards.sort((a, b) => b.rank - a.rank);
        } else if (sortMode === 'suit') {
            cards.sort((a, b) => {
                const suitDiff = SUIT_ORDER.indexOf(a.suit) - SUIT_ORDER.indexOf(b.suit);
                if (suitDiff !== 0) return suitDiff;
                return a.rank - b.rank;
            });
        }
        return cards;
    }, [gameState, sortMode]);

    if (!gameState) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="text-2xl">Загрузка игры...</div>
            </div>
        );
    }

    const myPlayer = gameState.players.find(p => p.id === gameState.myId);
    const opponents = gameState.players.filter(p => p.id !== gameState.myId);
    const isMyTurn = gameState.attackerId === gameState.myId;
    const amIDefending = gameState.defenderId === gameState.myId;

    // ====== ЛОГИКА ДЕЙСТВИЙ С КАРТОЙ ======

    // Может ли эта карта перевести?
    const canTransferWith = (card: Card): boolean => {
        if (gameState.config.mode !== 'transfer') return false;
        if (!amIDefending) return false;
        if (gameState.table.length === 0) return false;
        if (gameState.table.some(p => p.defense)) return false;

        const lastAttack = gameState.table[gameState.table.length - 1].attack;
        if (card.rank !== lastAttack.rank) return false;

        // 👇 ИСПРАВЛЕНО: ищем следующего АКТИВНОГО защитника (с картами)
        const myIndex = gameState.players.findIndex(p => p.id === gameState.myId);
        const count = gameState.players.length;

        let nextDefender: Player | null = null;
        for (let i = 1; i < count; i++) {
            const idx = (myIndex + i) % count;
            const p = gameState.players[idx];
            // Активный: у него есть карты (используем cardCount — это серверное число, работает для чужих игроков)
            if (p.cardCount > 0) {
                nextDefender = p;
                break;
            }
        }

        if (!nextDefender) return false;

        const cardsToDefend = gameState.table.length + 1;
        const cardsAvailable = nextDefender.cardCount; // cardCount — реальное количество, серверное

        return cardsAvailable >= cardsToDefend;

    };

    // Может ли эта карта побить неотбитую карту на столе?
    const canDefendWith = (card: Card): boolean => {
        if (!amIDefending) return false;
        if (gameState.table.length === 0) return false;

        const tableIndex = selectedTableIndex !== null
            ? selectedTableIndex
            : gameState.table.findIndex(p => !p.defense);
        if (tableIndex === -1) return false;

        const pair = gameState.table[tableIndex];
        if (pair.defense) return false;

        return canBeat(pair.attack, card, gameState.trumpSuit);
    };

    // Может ли игрок подкидывать? (только атакующий или правый сосед защитника)
    const canThrowIn = (): boolean => {
        if (!gameState || gameState.table.length === 0) return false;
        if (amIDefending) return false;
        if (isMyTurn) return true;

        // Правый активный сосед защитника
        const defenderIndex = gameState.players.findIndex(p => p.id === gameState.defenderId);
        const count = gameState.players.length;
        for (let i = 1; i < count; i++) {
            const idx = (defenderIndex + i) % count;
            const p = gameState.players[idx];
            if (p.id === gameState.attackerId) continue;
            if (p.cards.length > 0 || p.cardCount > 0) {
                return p.id === gameState.myId;
            }
        }
        return false;
    };

    const handleCardClick = (card: Card) => {
        // Первая атака — только атакующий
        if (isMyTurn && gameState.table.length === 0) {
            socket.emit('game:attack', { roomId, card });
            return;
        }

        // Подброс — атакующий или правый сосед защитника
        if (!amIDefending && gameState.table.length > 0 && canThrowIn()) {
            socket.emit('game:attack', { roomId, card });
            return;
        }

        // Я защитник
        if (amIDefending) {
            const canTransfer = canTransferWith(card);
            const canDefend = canDefendWith(card);

            if (canTransfer && canDefend) {
                setChoiceCard(card);
                return;
            }
            if (canTransfer) {
                socket.emit('game:transfer', { roomId, card });
                return;
            }
            if (canDefend) {
                const tableIndex = selectedTableIndex !== null
                    ? selectedTableIndex
                    : gameState.table.findIndex(p => !p.defense);
                socket.emit('game:defend', { roomId, tableIndex, card });
                return;
            }
        }
    };

    const handleTableClick = (index: number) => {
        if (!amIDefending) return;
        if (gameState.table[index].defense) return;
        setSelectedTableIndex(index === selectedTableIndex ? null : index);
    };

    const executeTransfer = (card: Card) => {
        socket.emit('game:transfer', { roomId, card });
        setChoiceCard(null);
    };

    const executeDefend = (card: Card) => {
        const tableIndex = selectedTableIndex !== null
            ? selectedTableIndex
            : gameState.table.findIndex(p => !p.defense);
        socket.emit('game:defend', { roomId, tableIndex, card });
        setChoiceCard(null);
    };

    return (
        <div className="min-h-screen p-4">
            <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: scale(0.9); }
          to { opacity: 1; transform: scale(1); }
        }
        .animate-fade-in { animation: fadeIn 0.3s ease-out; }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-slide-up { animation: slideUp 0.3s ease-out; }
      `}</style>

            <div className="max-w-6xl mx-auto">
                {/* Оппоненты */}
                <div className="flex justify-center gap-4 mb-8">
                    {opponents.map(opp => (
                        <div
                            key={opp.id}
                            className={`bg-slate-800 p-4 rounded-lg text-center transition-all ${
                                gameState.attackerId === opp.id ? 'ring-2 ring-yellow-400' : ''
                            }`}
                        >
                            <div className="font-bold mb-2">{opp.name}</div>
                            <div className="flex gap-1 justify-center mb-2 min-h-[36px]">
                                {Array.from({ length: Math.min(opp.cardCount, 8) }).map((_, i) => (
                                    <div key={i} className="w-6 h-9 bg-gradient-to-br from-blue-700 to-blue-900 rounded border border-blue-500" />
                                ))}
                            </div>
                            <div className="text-slate-400 text-sm">{opp.cardCount} карт</div>
                            {gameState.attackerId === opp.id && (
                                <div className="text-yellow-400 text-sm mt-1">⚔️ Атакует</div>
                            )}
                            {gameState.defenderId === opp.id && (
                                <div className="text-blue-400 text-sm mt-1">🛡️ Защищается</div>
                            )}
                        </div>
                    ))}
                </div>

                {/* Стол + колода */}
                <div className="flex items-center justify-center gap-8 mb-8">
                    <div className="bg-green-900 rounded-lg p-8 flex-1 min-h-[240px]">
                        <div className="flex justify-center gap-6 flex-wrap min-h-[160px] items-center">
                            {gameState.table.length === 0 ? (
                                <div className="text-slate-400 text-center py-8">
                                    {isMyTurn ? 'Ваш ход — выберите карту' : 'Ожидание хода...'}
                                </div>
                            ) : (
                                gameState.table.map((pair, idx) => (
                                    <div
                                        key={idx}
                                        onClick={() => handleTableClick(idx)}
                                        className={`relative p-2 rounded transition-all animate-slide-up ${
                                            selectedTableIndex === idx ? 'bg-yellow-500/30 ring-2 ring-yellow-400' : ''
                                        } ${amIDefending && !pair.defense ? 'cursor-pointer hover:bg-green-800' : ''}`}
                                    >
                                        <CardComponent card={pair.attack} />
                                        {pair.defense && (
                                            <div className="absolute top-6 left-6 animate-fade-in">
                                                <CardComponent card={pair.defense} />
                                            </div>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    <div className="flex-shrink-0">
                        <DeckDisplay
                            deckCount={gameState.deckCount}
                            trumpCard={gameState.trumpCard}
                            trumpSuit={gameState.trumpSuit}
                        />
                    </div>
                </div>

                {/* Кнопки действий */}
                <div className="flex justify-center gap-3 mb-4">
                    {amIDefending && gameState.table.length > 0 && (
                        <button
                            onClick={() => socket.emit('game:take', { roomId })}
                            className="px-5 py-2 bg-red-600 hover:bg-red-700 rounded font-semibold transition-colors"
                        >
                            🃏 Взять
                        </button>
                    )}
                    {isMyTurn && gameState.table.length > 0 && gameState.table.every(p => p.defense) && (
                        <button
                            onClick={() => socket.emit('game:finish', { roomId })}
                            className="px-5 py-2 bg-blue-600 hover:bg-blue-700 rounded font-semibold transition-colors"
                        >
                            ✅ Бито
                        </button>
                    )}
                </div>

                {/* Моя рука */}
                <div className="bg-slate-800 rounded-lg p-4">
                    <div className="flex justify-between items-center mb-3 px-4">
                        <div className="text-slate-400">
                            {playerName} ({myPlayer?.cards.length || 0} карт)
                            {isMyTurn && <span className="text-yellow-400 ml-2 font-bold">— Ваш ход!</span>}
                            {amIDefending && <span className="text-blue-400 ml-2 font-bold">— Вы защищаетесь</span>}
                        </div>
                        <div className="flex gap-2">
                            <button
                                onClick={() => setSortMode(sortMode === 'rank' ? 'default' : 'rank')}
                                className={`px-3 py-1 rounded text-sm transition-colors ${
                                    sortMode === 'rank' ? 'bg-yellow-600' : 'bg-slate-700 hover:bg-slate-600'
                                }`}
                            >
                                Сорт. по номиналу
                            </button>
                            <button
                                onClick={() => setSortMode(sortMode === 'suit' ? 'default' : 'suit')}
                                className={`px-3 py-1 rounded text-sm transition-colors ${
                                    sortMode === 'suit' ? 'bg-yellow-600' : 'bg-slate-700 hover:bg-slate-600'
                                }`}
                            >
                                Сорт. по масти
                            </button>
                        </div>
                    </div>
                    <div className="flex justify-center gap-2 flex-wrap min-h-[96px]">
                        {sortedCards.map((card, idx) => (
                            <CardComponent
                                key={`${card.suit}-${card.rank}-${idx}`}
                                card={card}
                                onClick={() => handleCardClick(card)}
                            />
                        ))}
                    </div>
                </div>

                {/* Ошибка */}
                {error && (
                    <div className="fixed bottom-4 right-4 bg-red-600 px-4 py-2 rounded shadow-lg animate-slide-up">
                        ⛔ {error}
                    </div>
                )}
            </div>

            {/* Модалка выбора */}
            {choiceCard && (
                <ActionChoiceModal
                    card={choiceCard}
                    onDefend={() => executeDefend(choiceCard)}
                    onTransfer={() => executeTransfer(choiceCard)}
                    onClose={() => setChoiceCard(null)}
                />
            )}

            {/* Экран победы */}
            {gameState.phase === 'finished' && (
                <VictoryScreen
                    loser={gameState.loserId ? gameState.players.find(p => p.id === gameState.loserId) : null}
                    myId={gameState.myId}
                    onExit={() => navigate('/')}
                />
            )}
        </div>
    );
}

export default GamePage;