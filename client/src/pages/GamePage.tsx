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

function canBeat(attack: Card, defense: Card, trumpSuit: string | null): boolean {
    if (!trumpSuit) return false;
    if (defense.suit === trumpSuit && attack.suit !== trumpSuit) return true;
    if (defense.suit === attack.suit) return defense.rank > attack.rank;
    return false;
}

// ==================== Компонент карты ====================
function CardComponent({ card, onClick, faceDown, className = '' }: {
    card?: Card;
    onClick?: () => void;
    faceDown?: boolean;
    className?: string;
}) {
    if (faceDown) {
        return (
            <div
                className={`
                    w-12 h-[72px] sm:w-16 sm:h-24
                    bg-gradient-to-br from-blue-700 to-blue-900 rounded-lg border-2 border-blue-500
                    flex items-center justify-center shadow-md flex-shrink-0
                    ${className}
                `}
            >
                <div className="text-xl sm:text-3xl opacity-50">🂠</div>
            </div>
        );
    }

    const c = card!;
    return (
        <div
            onClick={onClick}
            className={`
                w-12 h-[72px] sm:w-16 sm:h-24
                bg-white rounded-lg border-2 border-slate-300
                flex flex-col justify-between p-1 sm:p-2 shadow-md
                transition-transform duration-200 hover:scale-105 hover:-translate-y-2
                active:scale-95
                flex-shrink-0
                ${onClick ? 'cursor-pointer' : 'cursor-default'}
                ${isRed(c.suit) ? 'text-red-600' : 'text-black'}
                ${className}
            `}
        >
            <div className="text-sm sm:text-lg font-bold leading-none">{RANK_NAMES[c.rank]}</div>
            <div className="text-lg sm:text-2xl text-center leading-none">{SUIT_SYMBOLS[c.suit]}</div>
            <div className="text-sm sm:text-lg font-bold leading-none text-right rotate-180">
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

    if (deckCount > 0 && trumpCard) {
        return (
            <div className="relative w-28 h-28 sm:w-32 sm:h-32 flex items-center justify-center">
                {/* Козырь сбоку */}
                <div
                    className={`absolute ${isRed(trumpCard.suit) ? 'text-red-600' : 'text-black'}`}
                    style={{ transform: 'rotate(90deg) scale(0.85)', left: '0px' }}
                >
                    <CardComponent card={trumpCard} />
                </div>

                {/* Стопка колоды */}
                {visibleCards > 1 && (
                    <div className="relative" style={{ marginLeft: '18px' }}>
                        {Array.from({ length: visibleCards - 1 }).map((_, i) => (
                            <div
                                key={i}
                                className="absolute bg-gradient-to-br from-blue-700 to-blue-900 rounded-lg border-2 border-blue-500 shadow-sm"
                                style={{
                                    width: '48px',
                                    height: '72px',
                                    top: `${-i}px`,
                                    left: `${i}px`,
                                }}
                            />
                        ))}
                        <div className="relative" style={{ width: '48px', height: '72px' }}>
                            <CardComponent faceDown />
                        </div>
                    </div>
                )}

                <div className="absolute -bottom-5 text-center w-full text-slate-400 text-xs sm:text-sm font-bold">
                    {deckCount} карт
                </div>
            </div>
        );
    }

    return (
        <div className="w-28 sm:w-32 flex flex-col items-center justify-center">
            <div className="text-slate-500 text-xs sm:text-sm mb-2">Колода пуста</div>
            {trumpSuit && (
                <>
                    <div className="text-slate-400 text-xs">Козырь:</div>
                    <div className={`text-4xl sm:text-5xl ${isRed(trumpSuit) ? 'text-red-500' : 'text-white'}`}>
                        {SUIT_SYMBOLS[trumpSuit]}
                    </div>
                </>
            )}
        </div>
    );
}

// ==================== Экран победы ====================
function VictoryScreen({ loser, myId, onExit }: {
    loser: Player | undefined | null;
    myId: string;
    onExit: () => void;
}) {
    const isDraw = !loser;
    const iWon = !isDraw && loser.id !== myId;

    return (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
            <div className="bg-slate-800 rounded-lg p-6 sm:p-8 max-w-md w-full text-center animate-fade-in">
                <div className="text-5xl sm:text-6xl mb-4">
                    {isDraw ? '🤝' : iWon ? '🏆' : '😢'}
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold mb-4">
                    {isDraw ? 'Ничья!' : iWon ? 'Победа!' : 'Поражение'}
                </h2>
                {loser && (
                    <p className="text-lg sm:text-xl text-slate-300 mb-6">
                        {iWon ? (
                            <>Дурак: <span className="text-red-400 font-bold">{loser.name}</span></>
                        ) : (
                            <>Дурак: <span className="text-red-400 font-bold">Вы</span></>
                        )}
                    </p>
                )}
                {isDraw && (
                    <p className="text-lg sm:text-xl text-slate-300 mb-6">
                        Все игроки закончили игру одновременно!
                    </p>
                )}
                <button
                    onClick={onExit}
                    className="px-6 py-3 bg-blue-600 hover:bg-blue-700 rounded font-semibold w-full sm:w-auto"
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
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-40 p-4" onClick={onClose}>
            <div
                className="bg-slate-800 rounded-lg p-4 sm:p-6 max-w-sm w-full animate-fade-in"
                onClick={(e) => e.stopPropagation()}
            >
                <h3 className="text-lg sm:text-xl font-bold mb-4 text-center">Выберите действие</h3>
                <div className="flex justify-center mb-4">
                    <CardComponent card={card} />
                </div>
                <div className="flex flex-col gap-3">
                    <button
                        onClick={onDefend}
                        className="px-5 py-3 bg-blue-600 hover:bg-blue-700 rounded font-semibold w-full"
                    >
                        🛡️ Защитить
                    </button>
                    <button
                        onClick={onTransfer}
                        className="px-5 py-3 bg-purple-600 hover:bg-purple-700 rounded font-semibold w-full"
                    >
                        🔀 Перевести
                    </button>
                    <button
                        onClick={onClose}
                        className="px-5 py-2 bg-slate-700 hover:bg-slate-600 rounded w-full"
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
    const [turnDeadline, setTurnDeadline] = useState<number | null>(null);
    const [timeLeft, setTimeLeft] = useState(60);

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

    useEffect(() => {
        const onTimer = ({ deadline }: { deadline: number }) => {
            setTurnDeadline(deadline);
        };

        socket.on('game:timer', onTimer);

        return () => {
            socket.off('game:timer', onTimer);
        };
    }, []);

    useEffect(() => {
        if (!turnDeadline) {
            setTimeLeft(60);
            return;
        }

        const interval = setInterval(() => {
            const remaining = Math.max(0, Math.floor((turnDeadline - Date.now()) / 1000));
            setTimeLeft(remaining);
            if (remaining <= 0) clearInterval(interval);
        }, 1000);

        return () => clearInterval(interval);
    }, [turnDeadline]);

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
                <div className="text-xl sm:text-2xl">Загрузка игры...</div>
            </div>
        );
    }

    const myPlayer = gameState.players.find(p => p.id === gameState.myId);
    const opponents = gameState.players.filter(p => p.id !== gameState.myId);
    const isMyTurn = gameState.attackerId === gameState.myId;
    const amIDefending = gameState.defenderId === gameState.myId;

    const canTransferWith = (card: Card): boolean => {
        if (gameState.config.mode !== 'transfer') return false;
        if (!amIDefending) return false;
        if (gameState.table.length === 0) return false;
        if (gameState.table.some(p => p.defense)) return false;

        const lastAttack = gameState.table[gameState.table.length - 1].attack;
        if (card.rank !== lastAttack.rank) return false;

        const myIndex = gameState.players.findIndex(p => p.id === gameState.myId);
        const count = gameState.players.length;

        let nextDefender: Player | null = null;
        for (let i = 1; i < count; i++) {
            const idx = (myIndex + i) % count;
            const p = gameState.players[idx];
            if (p.cardCount > 0) {
                nextDefender = p;
                break;
            }
        }

        if (!nextDefender) return false;

        const cardsToDefend = gameState.table.length + 1;
        const cardsAvailable = nextDefender.cardCount;

        return cardsAvailable >= cardsToDefend;
    };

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

    const canThrowIn = (): boolean => {
        if (!gameState || gameState.table.length === 0) return false;
        if (amIDefending) return false;
        if (isMyTurn) return true;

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
        if (isMyTurn && gameState.table.length === 0) {
            socket.emit('game:attack', { roomId, card });
            return;
        }

        if (!amIDefending && gameState.table.length > 0 && canThrowIn()) {
            socket.emit('game:attack', { roomId, card });
            return;
        }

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
        <div className="min-h-screen p-2 sm:p-4">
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
                /* Кастомный скроллбар для горизонтального скролла */
                .scrollbar-thin::-webkit-scrollbar {
                    height: 6px;
                }
                .scrollbar-thin::-webkit-scrollbar-track {
                    background: rgba(15, 23, 42, 0.5);
                    border-radius: 3px;
                }
                .scrollbar-thin::-webkit-scrollbar-thumb {
                    background: rgba(100, 116, 139, 0.5);
                    border-radius: 3px;
                }
            `}</style>

            <div className="max-w-6xl mx-auto">
                {/* Таймер хода */}
                {turnDeadline && gameState.phase === 'playing' && (
                    <div className="flex justify-center mb-2 sm:mb-4">
                        <div className={`
                            px-4 sm:px-6 py-2 sm:py-3 rounded-lg font-bold text-lg sm:text-2xl
                            flex items-center gap-2 transition-colors
                            ${timeLeft <= 10 ? 'bg-red-600 text-white animate-pulse' : 'bg-slate-700 text-white'}
                        `}>
                            ⏱ {timeLeft} сек
                        </div>
                    </div>
                )}

                {/* Оппоненты */}
                <div className="flex justify-center gap-2 sm:gap-4 mb-4 sm:mb-8 flex-wrap">
                    {opponents.map(opp => (
                        <div
                            key={opp.id}
                            className={`
                                bg-slate-800 p-2 sm:p-4 rounded-lg text-center transition-all
                                min-w-[90px] sm:min-w-[120px]
                                ${gameState.attackerId === opp.id ? 'ring-2 ring-yellow-400' : ''}
                            `}
                        >
                            <div className="font-bold mb-1 sm:mb-2 text-xs sm:text-base truncate max-w-[100px] sm:max-w-[150px]">
                                {opp.name}
                            </div>
                            <div className="flex gap-0.5 sm:gap-1 justify-center mb-1 sm:mb-2 min-h-[24px] sm:min-h-[36px] flex-wrap">
                                {Array.from({ length: Math.min(opp.cardCount, 8) }).map((_, i) => (
                                    <div
                                        key={i}
                                        className="w-4 h-6 sm:w-6 sm:h-9 bg-gradient-to-br from-blue-700 to-blue-900 rounded border border-blue-500"
                                    />
                                ))}
                            </div>
                            <div className="text-slate-400 text-xs sm:text-sm">{opp.cardCount} карт</div>
                            {gameState.attackerId === opp.id && (
                                <div className="text-yellow-400 text-xs sm:text-sm mt-1">⚔️ Атакует</div>
                            )}
                            {gameState.defenderId === opp.id && (
                                <div className="text-blue-400 text-xs sm:text-sm mt-1">🛡️ Защищается</div>
                            )}
                        </div>
                    ))}
                </div>

                {/* Стол + колода */}
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-8 mb-4 sm:mb-8">
                    {/* Колода — сверху на мобилке, слева на компе */}
                    <div className="flex-shrink-0 order-1 sm:order-2">
                        <DeckDisplay
                            deckCount={gameState.deckCount}
                            trumpCard={gameState.trumpCard}
                            trumpSuit={gameState.trumpSuit}
                        />
                    </div>

                    {/* Стол */}
                    <div className="bg-green-900 rounded-lg p-4 sm:p-8 flex-1 w-full sm:w-auto min-h-[180px] sm:min-h-[240px] order-2 sm:order-1">
                        <div className="flex justify-center gap-3 sm:gap-6 flex-wrap min-h-[120px] sm:min-h-[160px] items-center">
                            {gameState.table.length === 0 ? (
                                <div className="text-slate-400 text-center py-4 sm:py-8 text-sm sm:text-base">
                                    {isMyTurn ? 'Ваш ход — выберите карту' : 'Ожидание хода...'}
                                </div>
                            ) : (
                                gameState.table.map((pair, idx) => (
                                    <div
                                        key={idx}
                                        onClick={() => handleTableClick(idx)}
                                        className={`
                                            relative p-1 sm:p-2 rounded transition-all animate-slide-up
                                            ${selectedTableIndex === idx ? 'bg-yellow-500/30 ring-2 ring-yellow-400' : ''}
                                            ${amIDefending && !pair.defense ? 'cursor-pointer hover:bg-green-800' : ''}
                                        `}
                                    >
                                        <CardComponent card={pair.attack} />
                                        {pair.defense && (
                                            <div className="absolute top-4 sm:top-6 left-4 sm:left-6 animate-fade-in">
                                                <CardComponent card={pair.defense} />
                                            </div>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>

                {/* Кнопки действий */}
                <div className="flex justify-center gap-2 sm:gap-3 mb-3 sm:mb-4 flex-wrap px-2">
                    {amIDefending && gameState.table.length > 0 && (
                        <button
                            onClick={() => socket.emit('game:take', { roomId })}
                            className="px-4 sm:px-5 py-2 bg-red-600 hover:bg-red-700 rounded font-semibold transition-colors text-sm sm:text-base"
                        >
                            🃏 Взять
                        </button>
                    )}
                    {isMyTurn && gameState.table.length > 0 && gameState.table.every(p => p.defense) && (
                        <button
                            onClick={() => socket.emit('game:finish', { roomId })}
                            className="px-4 sm:px-5 py-2 bg-blue-600 hover:bg-blue-700 rounded font-semibold transition-colors text-sm sm:text-base"
                        >
                            ✅ Бито
                        </button>
                    )}
                </div>

                {/* Моя рука */}
                <div className="bg-slate-800 rounded-lg p-2 sm:p-4">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-2 sm:mb-3 gap-2 px-2 sm:px-4">
                        <div className="text-slate-400 text-xs sm:text-base">
                            <span className="font-bold">{playerName}</span>
                            <span className="ml-1">({myPlayer?.cards.length || 0} карт)</span>
                            {isMyTurn && <span className="text-yellow-400 ml-1 sm:ml-2 font-bold">— Ваш ход!</span>}
                            {amIDefending && <span className="text-blue-400 ml-1 sm:ml-2 font-bold">— Вы защищаетесь</span>}
                        </div>
                        <div className="flex gap-1 sm:gap-2 w-full sm:w-auto">
                            <button
                                onClick={() => setSortMode(sortMode === 'rank' ? 'default' : 'rank')}
                                className={`
                                    flex-1 sm:flex-none px-2 sm:px-3 py-1 rounded text-xs sm:text-sm transition-colors
                                    ${sortMode === 'rank' ? 'bg-yellow-600' : 'bg-slate-700 hover:bg-slate-600'}
                                `}
                            >
                                По номиналу
                            </button>
                            <button
                                onClick={() => setSortMode(sortMode === 'suit' ? 'default' : 'suit')}
                                className={`
                                    flex-1 sm:flex-none px-2 sm:px-3 py-1 rounded text-xs sm:text-sm transition-colors
                                    ${sortMode === 'suit' ? 'bg-yellow-600' : 'bg-slate-700 hover:bg-slate-600'}
                                `}
                            >
                                По масти
                            </button>
                        </div>
                    </div>

                    {/* Горизонтальный скролл для руки */}
                    <div className="flex gap-1.5 sm:gap-2 overflow-x-auto scrollbar-thin pb-2 px-2 min-h-[80px] sm:min-h-[96px] items-center">
                        {sortedCards.length === 0 ? (
                            <div className="text-slate-500 text-center w-full py-4 text-sm">
                                Нет карт
                            </div>
                        ) : (
                            sortedCards.map((card, idx) => (
                                <CardComponent
                                    key={`${card.suit}-${card.rank}-${idx}`}
                                    card={card}
                                    onClick={() => handleCardClick(card)}
                                />
                            ))
                        )}
                    </div>
                </div>

                {/* Ошибка */}
                {error && (
                    <div className="fixed bottom-4 left-2 right-2 sm:left-auto sm:right-4 sm:w-auto bg-red-600 px-4 py-2 rounded shadow-lg animate-slide-up text-sm sm:text-base">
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