// ui.js - HTML overlay: betting controls, messages, loading screen

class UI {
    constructor() {
        this.elements = {};
        this._actionResolve = null;
        this._init();
    }

    _init() {
        this.elements = {
            loading: document.getElementById('loading-screen'),
            loadingBar: document.getElementById('loading-bar'),
            loadingText: document.getElementById('loading-text'),
            controls: document.getElementById('controls'),
            foldBtn: document.getElementById('btn-fold'),
            checkBtn: document.getElementById('btn-check'),
            callBtn: document.getElementById('btn-call'),
            raiseBtn: document.getElementById('btn-raise'),
            allInBtn: document.getElementById('btn-allin'),
            raiseSlider: document.getElementById('raise-slider'),
            raiseAmount: document.getElementById('raise-amount'),
            raiseGroup: document.getElementById('raise-group'),
            skipBtn: document.getElementById('btn-skip'),
            musicBtn: document.getElementById('btn-music'),
            message: document.getElementById('message'),
            handInfo: document.getElementById('hand-info'),
        };

        // Button events
        this.elements.foldBtn.addEventListener('click', () => {
            sfx.play('click', 0.3);
            this._resolve('fold');
        });
        this.elements.checkBtn.addEventListener('click', () => {
            sfx.play('click', 0.3);
            this._resolve('check');
        });
        this.elements.callBtn.addEventListener('click', () => {
            sfx.play('click', 0.3);
            this._resolve('call');
        });
        this.elements.raiseBtn.addEventListener('click', () => {
            sfx.play('click', 0.3);
            const amount = parseInt(this.elements.raiseSlider.value);
            this._resolve('raise', amount);
        });
        this.elements.allInBtn.addEventListener('click', () => {
            sfx.play('click', 0.3);
            this._resolve('allIn');
        });

        this.elements.raiseSlider.addEventListener('input', () => {
            this.elements.raiseAmount.textContent = `$${this.elements.raiseSlider.value}`;
        });

        // Skip voice button
        this.elements.skipBtn.addEventListener('click', () => {
            voices.stop();
            this.hideSkip();
        });

        // Music toggle
        this.elements.musicBtn.addEventListener('click', () => {
            if (typeof bgMusic !== 'undefined') {
                bgMusic.toggle();
                this.elements.musicBtn.classList.toggle('muted', !bgMusic.enabled);
            }
        });

        // Spacebar to skip voice
        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space' && this.elements.skipBtn.style.display !== 'none'
                && this.elements.skipBtn.style.opacity !== '0') {
                e.preventDefault();
                voices.stop();
                this.hideSkip();
            }
        });

        // Poll for voice playback to show/hide skip
        this._skipPollInterval = setInterval(() => {
            if (typeof voices !== 'undefined' && voices.isPlaying) {
                this.showSkip();
            } else {
                this.hideSkip();
            }
        }, 200);
    }

    showSkip() {
        this.elements.skipBtn.style.display = 'block';
        this.elements.skipBtn.style.opacity = '1';
    }

    hideSkip() {
        this.elements.skipBtn.style.opacity = '0';
        setTimeout(() => {
            if (this.elements.skipBtn.style.opacity === '0') {
                this.elements.skipBtn.style.display = 'none';
            }
        }, 300);
    }

    // Show loading progress
    updateLoading(loaded, total) {
        const pct = Math.round((loaded / total) * 100);
        this.elements.loadingBar.style.width = `${pct}%`;
        this.elements.loadingText.textContent = `Loading assets... ${loaded}/${total}`;
    }

    hideLoading() {
        this.elements.loading.style.opacity = '0';
        setTimeout(() => {
            this.elements.loading.style.display = 'none';
        }, 500);
    }

    // Show/hide betting controls
    showControls(options) {
        // options: { canCheck, canCall, callAmount, minRaise, maxRaise, playerChips }
        const { canCheck, canCall, callAmount, minRaise, maxRaise } = options;

        this.elements.checkBtn.style.display = canCheck ? '' : 'none';
        this.elements.callBtn.style.display = canCall ? '' : 'none';

        if (canCall) {
            this.elements.callBtn.textContent = `Call $${callAmount}`;
        }

        // Raise slider
        if (minRaise <= maxRaise && maxRaise > 0) {
            this.elements.raiseGroup.style.display = 'flex';
            this.elements.raiseSlider.min = minRaise;
            this.elements.raiseSlider.max = maxRaise;
            this.elements.raiseSlider.value = minRaise;
            this.elements.raiseAmount.textContent = `$${minRaise}`;
        } else {
            this.elements.raiseGroup.style.display = 'none';
        }

        this.elements.controls.style.display = 'flex';

        return new Promise(resolve => {
            this._actionResolve = resolve;
        });
    }

    hideControls() {
        this.elements.controls.style.display = 'none';
        this._actionResolve = null;
    }

    _resolve(action, amount) {
        if (this._actionResolve) {
            const resolve = this._actionResolve;
            this._actionResolve = null;
            this.elements.controls.style.display = 'none';
            resolve({ action, amount });
        }
    }

    // Show message
    showMessage(text, duration = 2000) {
        this.elements.message.textContent = text;
        this.elements.message.style.opacity = '1';
        if (duration > 0) {
            setTimeout(() => {
                this.elements.message.style.opacity = '0';
            }, duration);
        }
    }

    // Show hand info for player
    showHandInfo(text) {
        this.elements.handInfo.textContent = text;
        this.elements.handInfo.style.opacity = '1';
    }

    hideHandInfo() {
        this.elements.handInfo.style.opacity = '0';
    }
}
