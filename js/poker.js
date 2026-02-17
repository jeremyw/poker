// poker.js - Card, Deck, HandEvaluator, PotManager, BettingRound

// ============================================================
// Card
// ============================================================
class Card {
    constructor(suit, rank) {
        this.suit = suit;       // 'clubs','diamonds','hearts','spades'
        this.rank = rank;       // '02'..'10','J','Q','K','A'
        this.value = RANK_VALUES[rank];
        this.faceUp = false;
        // rendering state
        this.x = 0;
        this.y = 0;
        this.scaleX = 1;
        this.scaleY = 1;
        this.alpha = 1;
        this.rotation = 0;
    }

    get imageKey() {
        return `card_${this.suit}_${this.rank}`;
    }

    get backKey() {
        return 'card_back';
    }

    get display() {
        const suitSymbols = { clubs: '\u2663', diamonds: '\u2666', hearts: '\u2665', spades: '\u2660' };
        return `${this.rank}${suitSymbols[this.suit]}`;
    }

    toString() {
        return `${this.rank}${this.suit[0].toUpperCase()}`;
    }
}

// ============================================================
// Deck
// ============================================================
class Deck {
    constructor() {
        this.cards = [];
        this.reset();
    }

    reset() {
        this.cards = [];
        for (const suit of SUITS) {
            for (const rank of RANKS) {
                this.cards.push(new Card(suit, rank));
            }
        }
        shuffle(this.cards);
    }

    deal() {
        return this.cards.pop();
    }
}

// ============================================================
// HandEvaluator - Evaluate best 5-card hand from up to 7 cards
// ============================================================
class HandEvaluator {
    // Returns { rank, name, values, cards } for the best 5-card hand
    static evaluate(cards) {
        if (cards.length < 5) return null;
        const combos = HandEvaluator._combinations(cards, 5);
        let best = null;
        for (const combo of combos) {
            const result = HandEvaluator._evalFive(combo);
            if (!best || HandEvaluator.compare(result, best) > 0) {
                best = result;
                best.cards = combo;
            }
        }
        return best;
    }

    // Compare two hand results: >0 if a wins, <0 if b wins, 0 if tie
    static compare(a, b) {
        if (a.rank !== b.rank) return a.rank - b.rank;
        for (let i = 0; i < a.values.length; i++) {
            if (a.values[i] !== b.values[i]) return a.values[i] - b.values[i];
        }
        return 0;
    }

    // Evaluate exactly 5 cards
    static _evalFive(cards) {
        const sorted = [...cards].sort((a, b) => b.value - a.value);
        const values = sorted.map(c => c.value);
        const suits = sorted.map(c => c.suit);

        const isFlush = suits.every(s => s === suits[0]);

        // Check straight (including A-2-3-4-5 wheel)
        let isStraight = false;
        let straightHigh = 0;
        if (values[0] - values[4] === 4 && new Set(values).size === 5) {
            isStraight = true;
            straightHigh = values[0];
        } else if (values[0] === 14 && values[1] === 5 && values[2] === 4 && values[3] === 3 && values[4] === 2) {
            isStraight = true;
            straightHigh = 5; // wheel
        }

        // Count ranks
        const counts = {};
        for (const v of values) counts[v] = (counts[v] || 0) + 1;
        const groups = Object.entries(counts)
            .map(([v, c]) => ({ value: parseInt(v), count: c }))
            .sort((a, b) => b.count - a.count || b.value - a.value);

        if (isStraight && isFlush) {
            if (straightHigh === 14) {
                return { rank: HAND_RANK.ROYAL_FLUSH, name: 'Royal Flush', values: [14] };
            }
            return { rank: HAND_RANK.STRAIGHT_FLUSH, name: 'Straight Flush', values: [straightHigh] };
        }

        if (groups[0].count === 4) {
            return {
                rank: HAND_RANK.FOUR_OF_A_KIND,
                name: 'Four of a Kind',
                values: [groups[0].value, groups[1].value],
            };
        }

        if (groups[0].count === 3 && groups[1].count === 2) {
            return {
                rank: HAND_RANK.FULL_HOUSE,
                name: 'Full House',
                values: [groups[0].value, groups[1].value],
            };
        }

        if (isFlush) {
            return { rank: HAND_RANK.FLUSH, name: 'Flush', values };
        }

        if (isStraight) {
            return { rank: HAND_RANK.STRAIGHT, name: 'Straight', values: [straightHigh] };
        }

        if (groups[0].count === 3) {
            const kickers = groups.slice(1).map(g => g.value);
            return {
                rank: HAND_RANK.THREE_OF_A_KIND,
                name: 'Three of a Kind',
                values: [groups[0].value, ...kickers],
            };
        }

        if (groups[0].count === 2 && groups[1].count === 2) {
            const pairs = [groups[0].value, groups[1].value].sort((a, b) => b - a);
            return {
                rank: HAND_RANK.TWO_PAIR,
                name: 'Two Pair',
                values: [...pairs, groups[2].value],
            };
        }

        if (groups[0].count === 2) {
            const kickers = groups.slice(1).map(g => g.value);
            return {
                rank: HAND_RANK.PAIR,
                name: 'Pair',
                values: [groups[0].value, ...kickers],
            };
        }

        return { rank: HAND_RANK.HIGH_CARD, name: 'High Card', values };
    }

    // Generate all C(n,k) combinations
    static _combinations(arr, k) {
        const result = [];
        const combo = [];
        function recurse(start) {
            if (combo.length === k) { result.push([...combo]); return; }
            for (let i = start; i < arr.length; i++) {
                combo.push(arr[i]);
                recurse(i + 1);
                combo.pop();
            }
        }
        recurse(0);
        return result;
    }

    // Quick hand strength estimate (0-1) for AI decisions
    // Uses hole cards + community cards available
    static handStrength(holeCards, communityCards) {
        const allCards = [...holeCards, ...communityCards];
        if (allCards.length < 2) return 0;

        // Pre-flop: estimate from hole cards only
        if (communityCards.length === 0) {
            return HandEvaluator._preFlopStrength(holeCards);
        }

        // Post-flop: evaluate actual hand
        if (allCards.length >= 5) {
            const result = HandEvaluator.evaluate(allCards);
            // Map hand rank to 0-1 scale
            return 0.1 + (result.rank / HAND_RANK.ROYAL_FLUSH) * 0.85 +
                   (result.values[0] / 14) * 0.05;
        }

        return HandEvaluator._preFlopStrength(holeCards) * 0.8;
    }

    static _preFlopStrength(holeCards) {
        const [a, b] = holeCards;
        const high = Math.max(a.value, b.value);
        const low = Math.min(a.value, b.value);
        const paired = a.value === b.value;
        const suited = a.suit === b.suit;
        const gap = high - low;

        let strength = 0;

        if (paired) {
            strength = 0.5 + (high / 14) * 0.45; // Pairs: 0.5-0.95
        } else {
            strength = (high + low) / 28 * 0.55; // Base from card values
            if (suited) strength += 0.06;
            if (gap <= 2) strength += 0.04;
            if (gap >= 5) strength -= 0.05;
        }

        return clamp(strength, 0, 1);
    }
}

// ============================================================
// PotManager - Handle main pot and side pots
// ============================================================
class PotManager {
    constructor() {
        this.pots = []; // { amount, eligible: Set of seatIndexes }
        this.playerBets = {}; // seatIndex -> total bet this hand
    }

    reset(activePlayers) {
        this.pots = [{ amount: 0, eligible: new Set(activePlayers) }];
        this.playerBets = {};
        for (const seat of activePlayers) {
            this.playerBets[seat] = 0;
        }
    }

    addBet(seatIndex, amount) {
        this.playerBets[seatIndex] = (this.playerBets[seatIndex] || 0) + amount;
    }

    // Call at end of each betting round to collect bets into pots
    collectBets() {
        // Get all unique bet levels, sorted ascending
        const bets = Object.entries(this.playerBets)
            .filter(([, amt]) => amt > 0)
            .map(([seat, amt]) => ({ seat: parseInt(seat), amount: amt }));

        if (bets.length === 0) return;

        const levels = [...new Set(bets.map(b => b.amount))].sort((a, b) => a - b);

        let prevLevel = 0;
        const newPots = [];

        for (const level of levels) {
            const increment = level - prevLevel;
            if (increment <= 0) continue;

            const eligible = new Set();
            let potAmount = 0;

            for (const b of bets) {
                if (b.amount >= level) {
                    eligible.add(b.seat);
                    potAmount += increment;
                }
            }

            // Merge with existing pot if same eligible set, otherwise new pot
            const existingPot = newPots.find(p =>
                p.eligible.size === eligible.size &&
                [...eligible].every(s => p.eligible.has(s))
            );

            if (existingPot) {
                existingPot.amount += potAmount;
            } else {
                newPots.push({ amount: potAmount, eligible });
            }

            prevLevel = level;
        }

        // Add to existing pots or create new ones
        if (this.pots.length === 1 && this.pots[0].amount === 0) {
            this.pots = newPots;
        } else {
            // Merge first new pot with last existing if eligible match
            for (const np of newPots) {
                const match = this.pots.find(p =>
                    p.eligible.size === np.eligible.size &&
                    [...np.eligible].every(s => p.eligible.has(s))
                );
                if (match) {
                    match.amount += np.amount;
                } else {
                    this.pots.push(np);
                }
            }
        }

        // Reset bets for next round
        for (const seat in this.playerBets) {
            this.playerBets[seat] = 0;
        }
    }

    // Remove folded player from all pot eligibility
    playerFolded(seatIndex) {
        for (const pot of this.pots) {
            pot.eligible.delete(seatIndex);
        }
    }

    get totalPot() {
        const potSum = this.pots.reduce((sum, p) => sum + p.amount, 0);
        const betSum = Object.values(this.playerBets).reduce((sum, b) => sum + b, 0);
        return potSum + betSum;
    }
}

// ============================================================
// Game State
// ============================================================
class GameState {
    constructor() {
        this.phase = 'IDLE';
        this.deck = new Deck();
        this.potManager = new PotManager();
        this.communityCards = [];
        this.dealerSeat = 0;
        this.currentPlayer = -1;
        this.currentBet = 0;
        this.minRaise = 0;
        this.handNumber = 0;

        // Per-round tracking
        this.roundBets = {};     // seat -> bet this round
        this.hasActed = {};      // seat -> bool
        this.lastRaiser = -1;
    }

    get smallBlindSeat() {
        return this._nextActive(this.dealerSeat);
    }

    get bigBlindSeat() {
        return this._nextActive(this.smallBlindSeat);
    }

    _nextActive(fromSeat) {
        const numPlayers = this.players.length;
        for (let i = 1; i <= numPlayers; i++) {
            const seat = (fromSeat + i) % numPlayers;
            if (this.players[seat] && !this.players[seat].folded && !this.players[seat].eliminated) {
                return seat;
            }
        }
        return -1;
    }

    getActivePlayers() {
        return this.players.filter(p => !p.folded && !p.eliminated).map(p => p.seatIndex);
    }

    getPlayersInHand() {
        return this.players.filter(p => !p.folded && !p.eliminated && p.chips > 0 || p.allIn);
    }
}
