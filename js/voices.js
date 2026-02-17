// voices.js - Character voice line system (ElevenLabs generated)

class VoiceManager {
    constructor() {
        this.lines = {};  // character -> action -> [Audio]
        this.loaded = false;
        this.enabled = true;
        this.volume = 0.75;
        this._playing = null;
        this.speakingPlayer = null;  // Player reference for bobble animation
    }

    // Load all voice lines for all characters
    async loadAll() {
        const characters = {
            rocky: {
                fold: ['rocky_fold_1', 'rocky_fold_2', 'rocky_fold_3'],
                call: ['rocky_call_1', 'rocky_call_2', 'rocky_call_3'],
                raise: ['rocky_raise_1', 'rocky_raise_2', 'rocky_raise_3'],
                allIn: ['rocky_allin_1', 'rocky_allin_2'],
                win: ['rocky_win_1', 'rocky_win_2'],
                lose: ['rocky_lose_1', 'rocky_lose_2'],
                check: ['rocky_check_1'],
            },
            nana: {
                fold: ['nana_fold_1', 'nana_fold_2', 'nana_fold_3'],
                call: ['nana_call_1', 'nana_call_2', 'nana_call_3'],
                raise: ['nana_raise_1', 'nana_raise_2'],
                allIn: ['nana_allin_1', 'nana_allin_2'],
                win: ['nana_win_1', 'nana_win_2'],
                lose: ['nana_lose_1', 'nana_lose_2'],
                check: ['nana_check_1'],
            },
            blitz: {
                fold: ['blitz_fold_1', 'blitz_fold_2', 'blitz_fold_3'],
                call: ['blitz_call_1', 'blitz_call_2', 'blitz_call_3'],
                raise: ['blitz_raise_1', 'blitz_raise_2', 'blitz_raise_3'],
                allIn: ['blitz_allin_1', 'blitz_allin_2'],
                win: ['blitz_win_1', 'blitz_win_2'],
                lose: ['blitz_lose_1', 'blitz_lose_2'],
                check: ['blitz_check_1'],
            },
            sage: {
                fold: ['sage_fold_1', 'sage_fold_2', 'sage_fold_3'],
                call: ['sage_call_1', 'sage_call_2', 'sage_call_3'],
                raise: ['sage_raise_1', 'sage_raise_2', 'sage_raise_3'],
                allIn: ['sage_allin_1', 'sage_allin_2'],
                win: ['sage_win_1', 'sage_win_2'],
                lose: ['sage_lose_1', 'sage_lose_2'],
                check: ['sage_check_1'],
            },
        };

        const dealerLines = {
            dealer: {
                welcome: ['dealer_welcome'],
                dealing: ['dealer_dealing', 'dealer_cards_out'],
                flop: ['dealer_flop'],
                turn: ['dealer_turn'],
                river: ['dealer_river'],
                showdown: ['dealer_showdown'],
                allIn: ['dealer_allin'],
                win: ['dealer_pot_winner', 'dealer_nice_hand'],
                elimination: ['dealer_elimination'],
                tournamentEnd: ['dealer_tournament_end'],
            },
        };

        // Load character lines
        for (const [charName, actions] of Object.entries(characters)) {
            this.lines[charName] = {};
            for (const [action, files] of Object.entries(actions)) {
                this.lines[charName][action] = [];
                for (const file of files) {
                    const audio = new Audio(`assets/voices/${charName}/${file}.mp3`);
                    audio.preload = 'auto';
                    audio.volume = this.volume;
                    this.lines[charName][action].push(audio);
                }
            }
        }

        // Load dealer lines
        this.lines.dealer = {};
        for (const [action, files] of Object.entries(dealerLines.dealer)) {
            this.lines.dealer[action] = [];
            for (const file of files) {
                const audio = new Audio(`assets/voices/dealer/${file}.mp3`);
                audio.preload = 'auto';
                audio.volume = this.volume;
                this.lines.dealer[action].push(audio);
            }
        }

        this.loaded = true;
    }

    // Play a random voice line for a character action
    // Returns a promise that resolves when the line finishes playing
    // Optional player param enables speaking bobble animation
    play(characterName, action, player) {
        if (!this.enabled || !this.loaded) return Promise.resolve();

        const charLines = this.lines[characterName];
        if (!charLines) return Promise.resolve();

        const actionLines = charLines[action];
        if (!actionLines || actionLines.length === 0) return Promise.resolve();

        // Don't interrupt currently playing audio - let it finish
        if (this._playing && !this._playing.paused && !this._playing.ended) {
            return Promise.resolve();
        }

        const audio = actionLines[Math.floor(Math.random() * actionLines.length)];
        audio.currentTime = 0;
        audio.volume = this.volume;
        this._playing = audio;

        // Set speaking state for bobble animation
        if (this.speakingPlayer) this.speakingPlayer.speaking = false;
        this.speakingPlayer = player || null;
        if (player) player.speaking = true;

        return new Promise((resolve) => {
            const onEnd = () => {
                audio.removeEventListener('ended', onEnd);
                audio.removeEventListener('error', onEnd);
                if (this.speakingPlayer) {
                    this.speakingPlayer.speaking = false;
                    this.speakingPlayer = null;
                }
                this._playing = null;
                resolve();
            };
            audio.addEventListener('ended', onEnd);
            audio.addEventListener('error', onEnd);
            audio.play().catch(() => {
                if (this.speakingPlayer) {
                    this.speakingPlayer.speaking = false;
                    this.speakingPlayer = null;
                }
                resolve();
            });
        });
    }

    get isPlaying() {
        return this._playing && !this._playing.paused && !this._playing.ended;
    }

    // Play dealer line (non-blocking by default)
    dealer(action) {
        return this.play('dealer', action);
    }

    stop() {
        if (this._playing) {
            this._playing.pause();
            this._playing.currentTime = 0;
            this._playing = null;
        }
        if (this.speakingPlayer) {
            this.speakingPlayer.speaking = false;
            this.speakingPlayer = null;
        }
    }

    // Map player personality to voice character name
    static getVoiceName(player) {
        const map = {
            aggressive: 'rocky',
            cautious: 'nana',
            bluffer: 'blitz',
            tightAggressive: 'sage',
            maniac: 'rocky',
            trapper: 'sage',
        };
        return map[player.personality] || null;
    }
}

const voices = new VoiceManager();
