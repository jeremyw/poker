// engine.js - AssetLoader, GameLoop, EventBus, Tween/Animation, SoundManager

// ============================================================
// EventBus - Simple pub/sub
// ============================================================
class EventBus {
    constructor() {
        this._listeners = {};
    }
    on(event, fn) {
        (this._listeners[event] ||= []).push(fn);
        return () => this.off(event, fn);
    }
    off(event, fn) {
        const list = this._listeners[event];
        if (list) this._listeners[event] = list.filter(f => f !== fn);
    }
    emit(event, ...args) {
        (this._listeners[event] || []).forEach(fn => fn(...args));
    }
}

const eventBus = new EventBus();

// ============================================================
// AssetLoader - Load images with progress
// ============================================================
class AssetLoader {
    constructor() {
        this.images = {};
        this.loaded = 0;
        this.total = 0;
        this.errors = [];
    }

    addImage(key, src) {
        this.total++;
        return new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
                this.images[key] = img;
                this.loaded++;
                eventBus.emit('assetProgress', this.loaded, this.total);
                resolve(img);
            };
            img.onerror = () => {
                this.errors.push(key);
                this.loaded++;
                eventBus.emit('assetProgress', this.loaded, this.total);
                resolve(null);
            };
            img.src = src;
        });
    }

    get(key) {
        return this.images[key] || null;
    }

    get progress() {
        return this.total === 0 ? 1 : this.loaded / this.total;
    }
}

// ============================================================
// SoundManager - Load and play audio
// ============================================================
class SoundManager {
    constructor() {
        this.sounds = {};
        this.volume = 0.5;
        this.enabled = true;
    }

    load(key, src) {
        return new Promise((resolve) => {
            const audio = new Audio();
            audio.oncanplaythrough = () => {
                this.sounds[key] = audio;
                resolve(audio);
            };
            audio.onerror = () => resolve(null);
            audio.src = src;
            audio.load();
        });
    }

    play(key, volumeScale = 1) {
        if (!this.enabled) return;
        const src = this.sounds[key];
        if (!src) return;
        // Clone for overlapping sounds
        const audio = src.cloneNode();
        audio.volume = this.volume * volumeScale;
        audio.play().catch(() => {});
    }

    playRandom(keys, volumeScale = 1) {
        this.play(pick(keys), volumeScale);
    }
}

const sfx = new SoundManager();

// ============================================================
// Easing functions
// ============================================================
const Easing = {
    linear: t => t,
    easeInQuad: t => t * t,
    easeOutQuad: t => t * (2 - t),
    easeInOutQuad: t => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t,
    easeOutCubic: t => (--t) * t * t + 1,
    easeInOutCubic: t => t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1,
    easeOutBack: t => {
        const s = 1.70158;
        return (t -= 1) * t * ((s + 1) * t + s) + 1;
    },
    easeOutElastic: t => {
        if (t === 0 || t === 1) return t;
        return Math.pow(2, -10 * t) * Math.sin((t - 0.075) * (2 * Math.PI) / 0.3) + 1;
    },
};

// ============================================================
// Tween - Animate a value over time
// ============================================================
class Tween {
    constructor(target, props, duration, easing = 'easeOutCubic') {
        this.target = target;
        this.startProps = {};
        this.endProps = props;
        this.duration = duration;
        this.easingFn = typeof easing === 'function' ? easing : (Easing[easing] || Easing.linear);
        this.elapsed = 0;
        this.done = false;
        this.onComplete = null;
        this._resolve = null;

        for (const key in props) {
            this.startProps[key] = target[key] ?? 0;
        }
    }

    update(dt) {
        if (this.done) return;
        this.elapsed += dt;
        const t = Math.min(this.elapsed / this.duration, 1);
        const e = this.easingFn(t);

        for (const key in this.endProps) {
            this.target[key] = this.startProps[key] + (this.endProps[key] - this.startProps[key]) * e;
        }

        if (t >= 1) {
            this.done = true;
            if (this.onComplete) this.onComplete();
            if (this._resolve) this._resolve();
        }
    }

    promise() {
        if (this.done) return Promise.resolve();
        return new Promise(resolve => { this._resolve = resolve; });
    }
}

// ============================================================
// AnimationManager - Manages all active tweens
// ============================================================
class AnimationManager {
    constructor() {
        this.tweens = [];
    }

    add(target, props, duration, easing) {
        const tween = new Tween(target, props, duration, easing);
        this.tweens.push(tween);
        return tween;
    }

    update(dt) {
        for (let i = this.tweens.length - 1; i >= 0; i--) {
            this.tweens[i].update(dt);
            if (this.tweens[i].done) {
                this.tweens.splice(i, 1);
            }
        }
    }

    clear() {
        this.tweens.forEach(t => {
            t.done = true;
            if (t._resolve) t._resolve();
        });
        this.tweens = [];
    }
}

const animations = new AnimationManager();

// ============================================================
// GameLoop - requestAnimationFrame loop
// ============================================================
class GameLoop {
    constructor(updateFn, renderFn) {
        this.updateFn = updateFn;
        this.renderFn = renderFn;
        this.lastTime = 0;
        this.running = false;
        this._frame = this._frame.bind(this);
    }

    start() {
        this.running = true;
        this.lastTime = performance.now();
        requestAnimationFrame(this._frame);
    }

    stop() {
        this.running = false;
    }

    _frame(time) {
        if (!this.running) return;
        const dt = Math.min(time - this.lastTime, 50); // cap at 50ms
        this.lastTime = time;
        this.updateFn(dt);
        this.renderFn(dt);
        requestAnimationFrame(this._frame);
    }
}

// ============================================================
// Utility helpers
// ============================================================
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function lerp(a, b, t) {
    return a + (b - a) * t;
}

function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
}

function randRange(min, max) {
    return min + Math.random() * (max - min);
}

function randInt(min, max) {
    return Math.floor(randRange(min, max + 1));
}

function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}
