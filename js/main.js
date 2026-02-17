// main.js - Bootstrap, asset loading, character select, dealer voice, game orchestration

let assets, renderer, ui, gameState, gameLoop;

// ============================================================
// Dealer Voice - uses ElevenLabs generated lines via VoiceManager
// Falls back to Web Speech API if voice files not found
// ============================================================
const dealer = {
    _speechVoice: null,
    enabled: true,

    init() {
        if (typeof speechSynthesis !== 'undefined') {
            const voiceList = speechSynthesis.getVoices();
            this._speechVoice = voiceList.find(v => v.name.includes('Daniel')) ||
                                voiceList.find(v => v.name.includes('Alex')) ||
                                voiceList.find(v => v.lang === 'en-US' && v.localService) ||
                                voiceList[0];
        }
    },

    // Play a dealer voice line by action key, with text fallback
    say(actionOrText, fallbackText) {
        if (!this.enabled) return;
        // Try ElevenLabs voice line first
        if (voices.loaded && voices.lines.dealer && voices.lines.dealer[actionOrText]) {
            voices.play('dealer', actionOrText);
            return;
        }
        // Fallback to Web Speech API
        const text = fallbackText || actionOrText;
        if (typeof speechSynthesis !== 'undefined') {
            speechSynthesis.cancel();
            const utter = new SpeechSynthesisUtterance(text);
            if (this._speechVoice) utter.voice = this._speechVoice;
            utter.rate = 0.9;
            utter.pitch = 0.8;
            utter.volume = 0.7;
            speechSynthesis.speak(utter);
        }
    },
};

if (typeof speechSynthesis !== 'undefined') {
    speechSynthesis.onvoiceschanged = () => dealer.init();
    dealer.init();
}

// ============================================================
// Asset Loading
// ============================================================
async function loadAllAssets() {
    assets = new AssetLoader();
    const promises = [];

    // Cards (52 + back)
    promises.push(assets.addImage('card_back', 'assets/cards/card_back.png'));
    for (const suit of SUITS) {
        for (const rank of RANKS) {
            promises.push(assets.addImage(`card_${suit}_${rank}`, `assets/cards/card_${suit}_${rank}.png`));
        }
    }

    // Chips
    for (const name of ['chipWhite', 'chipRedWhite', 'chipBlue', 'chipGreen', 'chipBlackWhite']) {
        promises.push(assets.addImage(name, `assets/chips/${name}.png`));
    }

    // Characters (all 6 types, key poses)
    const charTypes = ['malePerson', 'maleAdventurer', 'femalePerson', 'femaleAdventurer', 'robot', 'zombie'];
    for (const type of charTypes) {
        for (const pose of CHAR_POSES) {
            const key = `character_${type}_${pose}`;
            promises.push(assets.addImage(key, `assets/characters/${key}.png`));
        }
    }

    // Emotes
    const emoteNames = [
        'emote_anger', 'emote_cash', 'emote_cross', 'emote_dots1', 'emote_dots3',
        'emote_drop', 'emote_exclamation', 'emote_exclamations', 'emote_faceAngry',
        'emote_faceHappy', 'emote_faceSad', 'emote_heart', 'emote_heartBroken',
        'emote_idea', 'emote_laugh', 'emote_question', 'emote_sleep', 'emote_star',
        'emote_stars', 'emote_swirl', 'emote_cloud', 'emote_alert', 'emote_music',
    ];
    for (const name of emoteNames) {
        promises.push(assets.addImage(name, `assets/emotes/${name}.png`));
    }

    // Smoke puff frames
    for (let i = 0; i <= 24; i++) {
        const name = `whitePuff${String(i).padStart(2, '0')}`;
        promises.push(assets.addImage(name, `assets/smoke/${name}.png`));
    }

    // Particles
    for (const name of ['smoke_01', 'smoke_02', 'smoke_03', 'star_01', 'star_02', 'circle_01', 'spark_01']) {
        promises.push(assets.addImage(name, `assets/particles/${name}.png`));
    }

    // Background image
    promises.push(assets.addImage('bg_room', 'assets/poker-room-background.jpg'));

    await Promise.all(promises);

    // Load sounds (non-blocking, don't wait)
    loadSounds();

    return assets;
}

async function loadSounds() {
    const soundFiles = {
        'card-place-1': 'assets/audio/card-place-1.ogg',
        'card-place-2': 'assets/audio/card-place-2.ogg',
        'card-slide-1': 'assets/audio/card-slide-1.ogg',
        'card-slide-2': 'assets/audio/card-slide-2.ogg',
        'card-slide-3': 'assets/audio/card-slide-3.ogg',
        'card-shuffle': 'assets/audio/card-shuffle.ogg',
        'card-fan': 'assets/audio/card-fan-1.ogg',
        'chip-lay-1': 'assets/audio/chip-lay-1.ogg',
        'chip-lay-2': 'assets/audio/chip-lay-2.ogg',
        'chip-lay-3': 'assets/audio/chip-lay-3.ogg',
        'chips-collide-1': 'assets/audio/chips-collide-1.ogg',
        'chips-collide-2': 'assets/audio/chips-collide-2.ogg',
        'chips-stack-1': 'assets/audio/chips-stack-1.ogg',
        'chips-stack-2': 'assets/audio/chips-stack-2.ogg',
        'win': 'assets/audio/win.ogg',
        'jingle-win': 'assets/audio/jingle-win.ogg',
        'fold': 'assets/audio/fold.ogg',
        'click': 'assets/audio/click.ogg',
    };
    for (const [key, src] of Object.entries(soundFiles)) {
        sfx.load(key, src);
    }
}

// ============================================================
// Background Music Manager
// ============================================================
const bgMusic = {
    tracks: [
        'assets/audio/bg-velvet-corners.mp3',
        'assets/audio/bg-velvet-cards.mp3',
        'assets/audio/bg-midnight-sugar-glass.mp3',
        'assets/audio/bg-lounge-flow.mp3',
    ],
    _audio: null,
    _currentIndex: -1,
    volume: 0.18,
    enabled: true,

    start() {
        if (!this.enabled || this.tracks.length === 0) return;
        this._playNext();
    },

    _playNext() {
        // Pick a random track different from current
        let idx;
        do {
            idx = Math.floor(Math.random() * this.tracks.length);
        } while (idx === this._currentIndex && this.tracks.length > 1);
        this._currentIndex = idx;

        if (this._audio) {
            this._audio.pause();
            this._audio = null;
        }

        this._audio = new Audio(this.tracks[idx]);
        this._audio.volume = this.volume;
        this._audio.addEventListener('ended', () => this._playNext());
        this._audio.addEventListener('error', () => {
            // Try next track on error
            setTimeout(() => this._playNext(), 1000);
        });
        this._audio.play().catch(() => {});
    },

    setVolume(v) {
        this.volume = v;
        if (this._audio) this._audio.volume = v;
    },

    toggle() {
        this.enabled = !this.enabled;
        if (!this.enabled && this._audio) {
            this._audio.pause();
        } else if (this.enabled) {
            if (this._audio && this._audio.paused) {
                this._audio.play().catch(() => {});
            } else {
                this.start();
            }
        }
    },
};

// ============================================================
// Character Selection Screen
// ============================================================
function showCharacterSelect() {
    return new Promise((resolve) => {
        const screen = document.getElementById('char-select');
        const options = document.getElementById('char-options');
        const nameInput = document.getElementById('player-name');
        const startBtn = document.getElementById('btn-start');

        let selectedChar = 'malePerson';

        // Build character options
        const charTypes = Object.keys(CONFIG.CHARACTER_LABELS);
        options.innerHTML = '';

        for (const type of charTypes) {
            const div = document.createElement('div');
            div.className = 'char-option' + (type === selectedChar ? ' selected' : '');
            div.dataset.char = type;

            const img = document.createElement('img');
            const charPrefix = CONFIG.CHARACTERS[type];
            const imgAsset = assets.get(`${charPrefix}_idle`);
            if (imgAsset) img.src = imgAsset.src;
            img.alt = CONFIG.CHARACTER_LABELS[type];

            const label = document.createElement('span');
            label.textContent = CONFIG.CHARACTER_LABELS[type];

            div.appendChild(img);
            div.appendChild(label);

            div.addEventListener('click', () => {
                sfx.play('click');
                document.querySelectorAll('.char-option').forEach(el => el.classList.remove('selected'));
                div.classList.add('selected');
                selectedChar = type;
            });

            options.appendChild(div);
        }

        screen.style.display = 'flex';

        startBtn.addEventListener('click', () => {
            sfx.play('click');
            const playerName = nameInput.value.trim() || 'You';
            CONFIG.PLAYERS[0].name = playerName;
            CONFIG.PLAYERS[0].character = selectedChar;

            screen.style.opacity = '0';
            setTimeout(() => {
                screen.style.display = 'none';
                resolve({ name: playerName, character: selectedChar });
            }, 500);
        }, { once: true });
    });
}

// ============================================================
// Game Initialization
// ============================================================
function initGame() {
    gameState = new GameState();
    gameState.players = CONFIG.PLAYERS.map((cfg, i) => new Player(i, cfg));

    renderer = new Renderer(document.getElementById('game-canvas'), assets);
    renderer.setGameState(gameState);

    ui = new UI();

    function resize() {
        const canvas = document.getElementById('game-canvas');
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    window.addEventListener('resize', resize);
    resize();

    gameLoop = new GameLoop(
        (dt) => {
            animations.update(dt);
            renderer.update(dt);
        },
        () => renderer.render()
    );
    gameLoop.start();
}

// ============================================================
// Hand Orchestration
// ============================================================
async function playHand() {
    gameState.handNumber++;
    gameState.phase = 'NEW_HAND';

    // Reset players
    for (const p of gameState.players) {
        if (!p.eliminated) p.reset();
    }

    // Check enough players
    const activePlayers = gameState.players.filter(p => !p.eliminated);
    if (activePlayers.length < 2) {
        const winner = activePlayers[0];
        ui.showMessage(`${winner.name} wins the game!`, 0);
        dealer.say('tournamentEnd', `${winner.name} wins the tournament. Congratulations.`);
        return false;
    }

    // Reset pot
    const activeSeats = activePlayers.map(p => p.seatIndex);
    gameState.potManager.reset(activeSeats);
    gameState.communityCards = [];

    // Move dealer
    gameState.dealerSeat = nextActiveSeat(gameState.dealerSeat);

    // Post blinds
    const sbSeat = nextActiveSeat(gameState.dealerSeat);
    const bbSeat = nextActiveSeat(sbSeat);
    const sbPlayer = gameState.players[sbSeat];
    const bbPlayer = gameState.players[bbSeat];

    const sbAmount = sbPlayer.bet(Math.min(CONFIG.GAME.smallBlind, sbPlayer.chips));
    const bbAmount = bbPlayer.bet(Math.min(CONFIG.GAME.bigBlind, bbPlayer.chips));
    gameState.potManager.addBet(sbSeat, sbAmount);
    gameState.potManager.addBet(bbSeat, bbAmount);

    sfx.playRandom(['chip-lay-1', 'chip-lay-2', 'chip-lay-3'], 0.5);
    ui.showMessage(`Blinds: ${sbPlayer.name} $${sbAmount} / ${bbPlayer.name} $${bbAmount}`, 1500);

    // Deal hole cards
    gameState.phase = 'DEALING';
    gameState.deck.reset();
    sfx.play('card-shuffle', 0.6);
    dealer.say('dealing', 'Dealing.');
    await sleep(400);

    for (const p of activePlayers) {
        const card1 = gameState.deck.deal();
        const card2 = gameState.deck.deal();
        p.holeCards = [card1, card2];

        const seat = CONFIG.SEATS[p.seatIndex];
        const startX = CONFIG.TABLE.cx - CONFIG.CARD.width / 2;
        const startY = CONFIG.TABLE.cy - CONFIG.CARD.height / 2 - 50;
        card1.x = startX;
        card1.y = startY;
        card1.rotation = 0;
        card2.x = startX;
        card2.y = startY;
        card2.rotation = 0;

        const baseAngle = seat.cardAngle || 0;
        const jitter1 = randRange(-0.03, 0.03);
        const jitter2 = randRange(-0.03, 0.03);
        const targetX1 = seat.cardX;
        const targetY1 = seat.cardY;
        const targetRot1 = baseAngle - 0.04 + jitter1;
        const targetX2 = seat.cardX + CONFIG.CARD.width + 4;
        const targetY2 = seat.cardY;
        const targetRot2 = baseAngle + 0.04 + jitter2;

        animations.add(card1, { x: targetX1, y: targetY1, rotation: targetRot1 }, CONFIG.ANIM.dealCard, 'easeOutCubic');
        sfx.playRandom(['card-slide-1', 'card-slide-2', 'card-slide-3'], 0.4);
        await sleep(120);
        animations.add(card2, { x: targetX2, y: targetY2, rotation: targetRot2 }, CONFIG.ANIM.dealCard, 'easeOutCubic');
        sfx.playRandom(['card-slide-1', 'card-slide-2', 'card-slide-3'], 0.4);
        await sleep(120);
    }

    await sleep(300);

    // Flip human player's cards
    const human = gameState.players[0];
    if (!human.eliminated) {
        for (const card of human.holeCards) {
            await flipCard(card, true);
        }
        ui.showHandInfo(`${human.holeCards[0].display} ${human.holeCards[1].display}`);
    }

    // Pre-flop
    gameState.phase = 'PRE_FLOP_BET';
    const firstToAct = nextActiveSeat(bbSeat);
    const continuePlaying = await bettingRound(firstToAct, true);
    if (!continuePlaying) { await awardPots(); return true; }

    // Flop
    gameState.phase = 'DEAL_FLOP';
    await renderer.showPhaseBanner('FLOP');
    dealer.say('flop', 'The flop.');
    for (let i = 0; i < 3; i++) await dealCommunityCard();

    gameState.phase = 'FLOP_BET';
    if (!(await bettingRound(nextActiveSeat(gameState.dealerSeat)))) { await awardPots(); return true; }

    // Turn
    gameState.phase = 'DEAL_TURN';
    await renderer.showPhaseBanner('TURN');
    dealer.say('turn', 'The turn.');
    await dealCommunityCard();

    gameState.phase = 'TURN_BET';
    if (!(await bettingRound(nextActiveSeat(gameState.dealerSeat)))) { await awardPots(); return true; }

    // River
    gameState.phase = 'DEAL_RIVER';
    await renderer.showPhaseBanner('RIVER');
    dealer.say('river', 'The river.');
    await dealCommunityCard();

    gameState.phase = 'RIVER_BET';
    if (!(await bettingRound(nextActiveSeat(gameState.dealerSeat)))) { await awardPots(); return true; }

    // Showdown
    gameState.phase = 'SHOWDOWN';
    await renderer.showPhaseBanner('SHOWDOWN');
    dealer.say('showdown', 'Showdown. Cards on the table.');
    await showdown();
    await awardPots();

    return true;
}

// ============================================================
// Card animations
// ============================================================
async function flipCard(card, toFaceUp) {
    const t1 = animations.add(card, { scaleX: 0 }, CONFIG.ANIM.flipCard / 2, 'easeInQuad');
    await t1.promise();
    card.faceUp = toFaceUp;
    sfx.playRandom(['card-place-1', 'card-place-2'], 0.5);
    const t2 = animations.add(card, { scaleX: 1 }, CONFIG.ANIM.flipCard / 2, 'easeOutQuad');
    await t2.promise();
}

async function dealCommunityCard() {
    const card = gameState.deck.deal();
    card.faceUp = false;
    const idx = gameState.communityCards.length;
    card.x = CONFIG.TABLE.cx - CONFIG.CARD.width / 2;
    card.y = CONFIG.TABLE.cy - CONFIG.CARD.height / 2 - 50;
    card.scaleX = 1;
    gameState.communityCards.push(card);

    const targetX = CONFIG.COMMUNITY.x + idx * (CONFIG.CARD.width + CONFIG.COMMUNITY.gap);
    const targetY = CONFIG.COMMUNITY.y;

    sfx.playRandom(['card-slide-1', 'card-slide-2', 'card-slide-3'], 0.5);
    const t = animations.add(card, { x: targetX, y: targetY }, CONFIG.ANIM.dealCard, 'easeOutCubic');
    await t.promise();
    await flipCard(card, true);
    await sleep(200);

    updateHandInfo();
}

function updateHandInfo() {
    const human = gameState.players[0];
    if (human.eliminated || human.folded) { ui.hideHandInfo(); return; }
    const allCards = [...human.holeCards, ...gameState.communityCards];
    if (allCards.length >= 5) {
        const result = HandEvaluator.evaluate(allCards);
        if (result) {
            ui.showHandInfo(`${human.holeCards[0].display} ${human.holeCards[1].display} \u2014 ${result.name}`);
        }
    }
}

// ============================================================
// Betting Round
// ============================================================
async function bettingRound(startSeat, isPreFlop = false) {
    const activePlayers = gameState.players.filter(p => !p.folded && !p.eliminated && !p.allIn);
    if (activePlayers.length <= 1) {
        gameState.potManager.collectBets();
        return !onlyOnePlayerLeft();
    }

    gameState.currentBet = isPreFlop ? CONFIG.GAME.bigBlind : 0;
    gameState.minRaise = CONFIG.GAME.bigBlind;
    const hasActed = new Set();

    let seat = startSeat;
    let rounds = 0;

    while (rounds < 25) {
        rounds++;
        const player = gameState.players[seat];

        if (player.eliminated || player.folded || player.allIn) {
            seat = nextActiveSeat(seat);
            if (seat === -1) break;
            continue;
        }

        // Round complete?
        if (hasActed.has(seat)) {
            const allMatched = gameState.players.every(p =>
                p.eliminated || p.folded || p.allIn || p.currentBet === gameState.currentBet
            );
            if (allMatched) break;
        }

        gameState.currentPlayer = seat;

        let action;
        if (player.isHuman) {
            action = await getHumanAction(player);
        } else {
            action = await getAIAction(player);
        }

        await processAction(player, action);
        hasActed.add(seat);

        if (onlyOnePlayerLeft()) {
            gameState.potManager.collectBets();
            return false;
        }

        seat = nextActiveSeat(seat);
        if (seat === -1) break;

        const remaining = gameState.players.filter(p => !p.eliminated && !p.folded && !p.allIn);
        if (remaining.length === 0) break;
        if (remaining.every(p => p.currentBet === gameState.currentBet) && hasActed.size >= remaining.length) break;
    }

    gameState.currentPlayer = -1;
    gameState.potManager.collectBets();
    for (const p of gameState.players) p.currentBet = 0;

    return !onlyOnePlayerLeft();
}

async function getHumanAction(player) {
    const toCall = gameState.currentBet - player.currentBet;
    const canCheck = toCall === 0;
    const canCall = toCall > 0 && toCall < player.chips;
    const minRaise = gameState.currentBet + gameState.minRaise;
    const maxRaise = player.chips;

    return await ui.showControls({
        canCheck,
        canCall,
        callAmount: Math.min(toCall, player.chips),
        minRaise: Math.min(minRaise, maxRaise),
        maxRaise,
        playerChips: player.chips,
    });
}

async function getAIAction(player) {
    player.pose = 'think';
    player.showEmote(AIEngine.getThinkEmote(player), CONFIG.ANIM.aiThinkMin);
    await sleep(randRange(CONFIG.ANIM.aiThinkMin, CONFIG.ANIM.aiThinkMax));
    const decision = AIEngine.decide(player, gameState);
    player.pose = 'idle';
    return decision;
}

async function processAction(player, action) {
    const seat = player.seatIndex;

    switch (action.action) {
        case 'fold':
            player.folded = true;
            player.pose = 'duck';
            gameState.potManager.playerFolded(seat);
            sfx.play('fold', 0.5);
            if (!player.isHuman) {
                player.showEmote(AIEngine.getFoldEmote(player));
                const vn = VoiceManager.getVoiceName(player);
                if (vn) voices.play(vn, 'fold', player);
            }
            ui.showMessage(`${player.name} folds`, 1000);
            for (const card of player.holeCards) {
                animations.add(card, { alpha: 0 }, 300, 'easeOutQuad');
            }
            break;

        case 'check':
            sfx.play('click', 0.3);
            ui.showMessage(`${player.name} checks`, 800);
            if (!player.isHuman) {
                player.pose = 'side';
                const vn = VoiceManager.getVoiceName(player);
                if (vn) voices.play(vn, 'check', player);
            }
            break;

        case 'call': {
            const toCall = Math.min(gameState.currentBet - player.currentBet, player.chips);
            const actual = player.bet(toCall);
            gameState.potManager.addBet(seat, actual);
            sfx.playRandom(['chip-lay-1', 'chip-lay-2', 'chip-lay-3'], 0.6);
            ui.showMessage(`${player.name} calls $${actual}`, 1000);
            if (!player.isHuman) {
                player.pose = 'hold';
                const vn = VoiceManager.getVoiceName(player);
                if (vn) voices.play(vn, 'call', player);
            }
            break;
        }

        case 'raise': {
            const raiseTotal = action.amount || (gameState.currentBet + gameState.minRaise);
            const betNeeded = Math.min(raiseTotal, player.chips) - player.currentBet;
            if (betNeeded > 0) {
                const actual = player.bet(betNeeded);
                gameState.potManager.addBet(seat, actual);
                const newBet = player.currentBet;
                if (newBet > gameState.currentBet) {
                    gameState.minRaise = Math.max(gameState.minRaise, newBet - gameState.currentBet);
                    gameState.currentBet = newBet;
                }
            }
            sfx.playRandom(['chips-collide-1', 'chips-collide-2'], 0.7);
            ui.showMessage(`${player.name} raises to $${player.currentBet}`, 1000);
            if (!player.isHuman) {
                player.pose = 'cheer0';
                player.showEmote(pick(['emote_exclamation', 'emote_cash']));
                const vn = VoiceManager.getVoiceName(player);
                if (vn) voices.play(vn, 'raise', player);
            }
            break;
        }

        case 'allIn': {
            const actual = player.bet(player.chips);
            gameState.potManager.addBet(seat, actual);
            if (player.currentBet > gameState.currentBet) {
                gameState.minRaise = Math.max(gameState.minRaise, player.currentBet - gameState.currentBet);
                gameState.currentBet = player.currentBet;
            }
            sfx.playRandom(['chips-collide-1', 'chips-collide-2'], 0.9);
            ui.showMessage(`${player.name} goes ALL IN! $${player.currentBet}`, 1500);
            if (!player.isHuman) {
                player.pose = 'cheer1';
                player.showEmote(pick(['emote_exclamation', 'emote_stars', 'emote_cash']));
                const vn = VoiceManager.getVoiceName(player);
                if (vn) voices.play(vn, 'allIn', player);
            }
            // Dealer also announces all-in after a beat
            setTimeout(() => dealer.say('allIn', `${player.name} is all in.`), 800);
            break;
        }
    }

    await sleep(500);
    if (!player.isHuman) {
        setTimeout(() => { player.pose = 'idle'; }, 1500);
    }
}

// ============================================================
// Showdown
// ============================================================
async function showdown() {
    const activePlayers = gameState.players.filter(p => !p.folded && !p.eliminated);

    for (const player of activePlayers) {
        if (!player.isHuman) {
            for (const card of player.holeCards) {
                await flipCard(card, true);
            }
            await sleep(300);
        }
    }

    for (const player of activePlayers) {
        const allCards = [...player.holeCards, ...gameState.communityCards];
        player._handResult = HandEvaluator.evaluate(allCards);
    }

    await sleep(CONFIG.ANIM.showdownDelay);
}

async function awardPots() {
    gameState.phase = 'AWARD';
    const activePlayers = gameState.players.filter(p => !p.folded && !p.eliminated);

    if (activePlayers.length === 1) {
        const winner = activePlayers[0];
        const total = gameState.potManager.totalPot;
        winner.chips += total;
        winner.pose = 'cheer1';
        winner.showEmote(winner.isHuman ? 'emote_faceHappy' : AIEngine.getWinEmote(winner), 3000);

        const seat = CONFIG.SEATS[winner.seatIndex];
        renderer.addWinSparkles(seat.x, seat.y - 30);
        sfx.play('win', 0.7);
        sfx.playRandom(['chips-stack-1', 'chips-stack-2'], 0.6);

        // Celebration scale bounce
        animations.add(winner, { celebScale: 1.15 }, 200, 'easeOutBack');
        setTimeout(() => animations.add(winner, { celebScale: 1.0 }, 400, 'easeOutCubic'), 250);

        ui.showMessage(`${winner.name} wins $${total}!`, 2500);
        dealer.say('win', `${winner.name} takes the pot. ${total} dollars.`);
        const voiceName = VoiceManager.getVoiceName(winner);
        if (voiceName) voices.play(voiceName, 'win', winner);
        await sleep(CONFIG.ANIM.handDelay);
        cleanupHand();
        return;
    }

    for (const pot of gameState.potManager.pots) {
        if (pot.amount === 0) continue;

        const eligible = activePlayers.filter(p => pot.eligible.has(p.seatIndex) && p._handResult);
        if (eligible.length === 0) continue;

        eligible.sort((a, b) => HandEvaluator.compare(b._handResult, a._handResult));
        const bestResult = eligible[0]._handResult;
        const winners = eligible.filter(p => HandEvaluator.compare(p._handResult, bestResult) === 0);
        const share = Math.floor(pot.amount / winners.length);
        const remainder = pot.amount - share * winners.length;

        for (let i = 0; i < winners.length; i++) {
            const winner = winners[i];
            winner.chips += share + (i === 0 ? remainder : 0);
            winner.pose = 'cheer1';
            winner.showEmote(winner.isHuman ? 'emote_faceHappy' : AIEngine.getWinEmote(winner), 3000);
            const seat = CONFIG.SEATS[winner.seatIndex];
            renderer.addWinSparkles(seat.x, seat.y - 30);
            // Celebration scale bounce
            animations.add(winner, { celebScale: 1.15 }, 200, 'easeOutBack');
            setTimeout(() => animations.add(winner, { celebScale: 1.0 }, 400, 'easeOutCubic'), 250);
        }

        sfx.play('jingle-win', 0.5);
        sfx.playRandom(['chips-stack-1', 'chips-stack-2'], 0.6);

        const winnerNames = winners.map(w => w.name).join(' and ');
        const handName = bestResult ? bestResult.name : '';
        ui.showMessage(`${winnerNames} wins $${pot.amount} with ${handName}!`, 2500);
        dealer.say('win', `${winnerNames} wins with ${handName}. ${pot.amount} dollars.`);

        // Winners speak, then losers react
        for (const w of winners) {
            if (!w.isHuman) {
                const vn = VoiceManager.getVoiceName(w);
                if (vn) voices.play(vn, 'win', w);
            }
        }

        for (const p of eligible) {
            if (!winners.includes(p) && !p.isHuman) {
                p.pose = 'hurt';
                p.showEmote(AIEngine.getLoseEmote(p), 2000);
                // Sore loser shake animation
                p.shaking = true;
                p._shakeTimer = 500;
                const vn = VoiceManager.getVoiceName(p);
                if (vn) setTimeout(() => voices.play(vn, 'lose', p), 1200);
            }
        }

        await sleep(2000);
    }

    await sleep(CONFIG.ANIM.handDelay);
    cleanupHand();
}

function cleanupHand() {
    for (const p of gameState.players) {
        if (p.chips <= 0 && !p.eliminated) {
            p.eliminated = true;
            ui.showMessage(`${p.name} is eliminated!`, 2000);
            dealer.say('elimination', `${p.name} is out.`);
        }
        p._handResult = null;
        p.pose = 'idle';
    }
    ui.hideHandInfo();
}

// ============================================================
// Helpers
// ============================================================
function nextActiveSeat(fromSeat) {
    const numPlayers = gameState.players.length;
    for (let i = 1; i <= numPlayers; i++) {
        const seat = (fromSeat + i) % numPlayers;
        const p = gameState.players[seat];
        if (p && !p.eliminated && !p.folded && !p.allIn) return seat;
    }
    return -1;
}

function onlyOnePlayerLeft() {
    return gameState.players.filter(p => !p.folded && !p.eliminated).length <= 1;
}

// ============================================================
// Main Game Loop
// ============================================================
async function runGameLoop() {
    while (true) {
        const continueGame = await playHand();
        if (!continueGame) break;

        const remaining = gameState.players.filter(p => !p.eliminated);
        if (remaining.length <= 1) {
            ui.showMessage(`${remaining[0].name} wins the tournament!`, 0);
            dealer.say('tournamentEnd', `${remaining[0].name} wins the tournament. Well played.`);
            break;
        }

        await sleep(1000);
    }
}

// ============================================================
// Bootstrap
// ============================================================
async function main() {
    eventBus.on('assetProgress', (loaded, total) => {
        const bar = document.getElementById('loading-bar');
        const text = document.getElementById('loading-text');
        if (bar) bar.style.width = `${Math.round(loaded / total * 100)}%`;
        if (text) text.textContent = `Loading assets... ${loaded}/${total}`;
    });

    await loadAllAssets();

    // Show character select
    const loadingScreen = document.getElementById('loading-screen');
    loadingScreen.style.opacity = '0';
    await sleep(500);
    loadingScreen.style.display = 'none';

    const selection = await showCharacterSelect();

    initGame();

    // Load voice lines (non-blocking)
    voices.loadAll().catch(() => {});

    // Start background music (after user interaction for autoplay policy)
    bgMusic.start();

    await sleep(300);
    dealer.say('welcome', "Welcome to the table. Let's play some poker.");
    await sleep(800);

    runGameLoop();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', main);
} else {
    main();
}
