import { Card, Suit } from './types';

// Может ли защитная карта побить атакующую?
export function canBeat(attackCard: Card, defenseCard: Card, trumpSuit: Suit): boolean {
    // Козырь бьёт любую не-козырную карту
    if (defenseCard.suit === trumpSuit && attackCard.suit !== trumpSuit) {
        return true;
    }

    // Та же масть: бьёт, если номинал выше
    if (defenseCard.suit === attackCard.suit) {
        return defenseCard.rank > attackCard.rank;
    }

    // Разные масти и защита не козырь — не бьёт
    return false;
}