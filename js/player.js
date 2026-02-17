// player.js - Player model + AI personalities + decision engine

class Player {
    constructor(seatIndex, config) {
        this.seatIndex = seatIndex;
        this.name = config.name;
        this.character = config.character;
        this.isHuman = config.isHuman;
        this.personality = config.personality || null;

        this.chips = CONFIG.GAME.startingChips;
        this.holeCards = [];
        this.folded = false;
        this.allIn = false;
        this.eliminated = false;
        this.currentBet = 0;   // bet this round
        this.totalBet = 0;     // bet this hand

        // Display state
        this.pose = 'idle';
        this.emote = null;
        this.emoteTimer = 0;

        // Speaking bobble animation
        this.speaking = false;
        this.speakBobOffset = 0;

        // Shake animation (sore loser)
        this.shaking = false;
        this.shakeOffset = 0;
        this._shakeTimer = 0;

        // Celebration scale bounce
        this.celebScale = 1.0;
    }

    reset() {
        this.holeCards = [];
        this.folded = false;
        this.allIn = false;
        this.currentBet = 0;
        this.totalBet = 0;
        this.pose = 'idle';
        this.emote = null;
        this.emoteTimer = 0;
        this.speaking = false;
        this.speakBobOffset = 0;
        this.shaking = false;
        this.shakeOffset = 0;
        this._shakeTimer = 0;
        this.celebScale = 1.0;
    }

    bet(amount) {
        const actual = Math.min(amount, this.chips);
        this.chips -= actual;
        this.currentBet += actual;
        this.totalBet += actual;
        if (this.chips === 0) this.allIn = true;
        return actual;
    }

    showEmote(emoteName, duration = CONFIG.EMOTE.holdTime) {
        this.emote = emoteName;
        this.emoteTimer = duration;
    }

    updateEmote(dt) {
        if (this.emoteTimer > 0) {
            this.emoteTimer -= dt;
            if (this.emoteTimer <= 0) {
                this.emote = null;
                this.emoteTimer = 0;
            }
        }
    }
}

// ============================================================
// AI Decision Engine
// ============================================================
const AI_PROFILES = {
    aggressive: {
        playThreshold: 0.2,   // plays many hands
        raiseFreq: 0.5,       // raises often
        bluffFreq: 0.15,      // occasional bluffs
        foldThreshold: 0.15,  // rarely folds
        betSizeMin: 0.6,      // bets big
        betSizeMax: 1.0,
        thinkEmotes: ['emote_anger', 'emote_exclamation'],
        winEmotes: ['emote_cash', 'emote_laugh'],
        loseEmotes: ['emote_anger', 'emote_faceAngry'],
        foldEmotes: ['emote_cross'],
    },
    cautious: {
        playThreshold: 0.45,  // only strong hands
        raiseFreq: 0.2,
        bluffFreq: 0.02,
        foldThreshold: 0.4,
        betSizeMin: 0.3,
        betSizeMax: 0.5,
        thinkEmotes: ['emote_dots1', 'emote_question'],
        winEmotes: ['emote_faceHappy', 'emote_star'],
        loseEmotes: ['emote_faceSad', 'emote_drop'],
        foldEmotes: ['emote_sleep'],
    },
    bluffer: {
        playThreshold: 0.15,
        raiseFreq: 0.45,
        bluffFreq: 0.4,      // bluffs very often
        foldThreshold: 0.1,
        betSizeMin: 0.5,
        betSizeMax: 1.2,
        thinkEmotes: ['emote_swirl', 'emote_idea'],
        winEmotes: ['emote_laugh', 'emote_stars'],
        loseEmotes: ['emote_alert', 'emote_exclamations'],
        foldEmotes: ['emote_cloud'],
    },
    tightAggressive: {
        playThreshold: 0.4,   // selective
        raiseFreq: 0.55,      // but aggressive when playing
        bluffFreq: 0.1,
        foldThreshold: 0.35,
        betSizeMin: 0.5,
        betSizeMax: 0.9,
        thinkEmotes: ['emote_dots3', 'emote_question'],
        winEmotes: ['emote_faceHappy', 'emote_cash'],
        loseEmotes: ['emote_faceSad', 'emote_heartBroken'],
        foldEmotes: ['emote_dots1'],
    },
    maniac: {
        playThreshold: 0.1,   // plays almost everything
        raiseFreq: 0.65,      // raises constantly
        bluffFreq: 0.35,      // bluffs a lot
        foldThreshold: 0.05,  // almost never folds
        betSizeMin: 0.8,      // bets huge
        betSizeMax: 1.5,
        thinkEmotes: ['emote_anger', 'emote_swirl'],
        winEmotes: ['emote_laugh', 'emote_exclamations'],
        loseEmotes: ['emote_faceAngry', 'emote_anger'],
        foldEmotes: ['emote_anger'],
    },
    trapper: {
        playThreshold: 0.35,  // moderate selection
        raiseFreq: 0.25,      // slow-plays strong hands
        bluffFreq: 0.08,      // rarely bluffs
        foldThreshold: 0.3,
        betSizeMin: 0.25,     // small bets to lure
        betSizeMax: 0.4,
        thinkEmotes: ['emote_dots1', 'emote_dots3'],
        winEmotes: ['emote_star', 'emote_cash'],
        loseEmotes: ['emote_faceSad', 'emote_drop'],
        foldEmotes: ['emote_sleep'],
    },
};

class AIEngine {
    // Returns { action: 'fold'|'call'|'raise'|'check'|'allIn', amount?: number }
    static decide(player, gameState) {
        const profile = AI_PROFILES[player.personality];
        if (!profile) return { action: 'fold' };

        const strength = HandEvaluator.handStrength(player.holeCards, gameState.communityCards);
        const toCall = gameState.currentBet - player.currentBet;
        const potSize = gameState.potManager.totalPot;
        const isPreFlop = gameState.communityCards.length === 0;

        // Pot odds
        const potOdds = toCall > 0 ? toCall / (potSize + toCall) : 0;

        // Should we play this hand at all?
        if (isPreFlop && toCall > 0 && strength < profile.playThreshold && Math.random() > profile.bluffFreq) {
            return { action: 'fold' };
        }

        // Post-flop fold decision
        if (!isPreFlop && strength < profile.foldThreshold && toCall > 0) {
            // Bluff check
            if (Math.random() < profile.bluffFreq) {
                // Bluff raise!
                const raiseAmount = Math.floor(potSize * randRange(profile.betSizeMin, profile.betSizeMax));
                const totalBet = toCall + Math.max(raiseAmount, gameState.minRaise);
                if (totalBet >= player.chips) {
                    return { action: 'allIn', amount: player.chips };
                }
                return { action: 'raise', amount: totalBet };
            }
            if (potOdds > strength * 0.8) {
                return { action: 'fold' };
            }
        }

        // Can we check?
        if (toCall === 0) {
            // Raise or check?
            if (strength > 0.5 && Math.random() < profile.raiseFreq) {
                const raiseAmount = Math.floor(potSize * randRange(profile.betSizeMin, profile.betSizeMax));
                const amount = Math.max(raiseAmount, gameState.minRaise);
                if (amount >= player.chips) {
                    return { action: 'allIn', amount: player.chips };
                }
                return { action: 'raise', amount };
            }
            // Bluff raise with weak hand
            if (Math.random() < profile.bluffFreq * 0.5) {
                const amount = Math.max(Math.floor(potSize * 0.5), gameState.minRaise);
                if (amount >= player.chips) {
                    return { action: 'allIn', amount: player.chips };
                }
                return { action: 'raise', amount };
            }
            return { action: 'check' };
        }

        // Must call or raise
        // Strong hand - consider raising
        if (strength > 0.6 && Math.random() < profile.raiseFreq) {
            const raiseAmount = Math.floor(potSize * randRange(profile.betSizeMin, profile.betSizeMax));
            const totalBet = toCall + Math.max(raiseAmount, gameState.minRaise);
            if (totalBet >= player.chips) {
                return { action: 'allIn', amount: player.chips };
            }
            return { action: 'raise', amount: totalBet };
        }

        // Medium hand - call
        if (strength > profile.foldThreshold || toCall <= potSize * 0.3) {
            if (toCall >= player.chips) {
                return { action: 'allIn', amount: player.chips };
            }
            return { action: 'call', amount: toCall };
        }

        // Weak hand - fold
        return { action: 'fold' };
    }

    static getThinkEmote(player) {
        const profile = AI_PROFILES[player.personality];
        return profile ? pick(profile.thinkEmotes) : 'emote_dots1';
    }

    static getWinEmote(player) {
        const profile = AI_PROFILES[player.personality];
        return profile ? pick(profile.winEmotes) : 'emote_faceHappy';
    }

    static getLoseEmote(player) {
        const profile = AI_PROFILES[player.personality];
        return profile ? pick(profile.loseEmotes) : 'emote_faceSad';
    }

    static getFoldEmote(player) {
        const profile = AI_PROFILES[player.personality];
        return profile ? pick(profile.foldEmotes) : 'emote_cross';
    }
}
