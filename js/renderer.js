// renderer.js - Master renderer + all 8 layers

class Renderer {
    constructor(canvas, assets) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.assets = assets;
        this.gameState = null;
        this.time = 0;

        // Smoke particles
        this.smokeParticles = [];
        this._initSmoke();

        // Phase banner
        this.phaseBanner = null; // { text, alpha, y }

        // Win celebration sparkles
        this.sparkles = [];

        // Cached card dimensions
        this._cardW = CONFIG.CARD.width;
        this._cardH = CONFIG.CARD.height;
    }

    setGameState(state) {
        this.gameState = state;
    }

    update(dt) {
        this.time += dt;
        this._updateSmoke(dt);
        this._updateSparkles(dt);
        if (this.gameState) {
            for (const p of this.gameState.players) {
                p.updateEmote(dt);

                // Speaking bobble animation
                if (p.speaking) {
                    p.speakBobOffset = Math.sin(this.time * 0.012) * 3;
                } else if (Math.abs(p.speakBobOffset) > 0.1) {
                    p.speakBobOffset *= 0.9; // smooth decay
                } else {
                    p.speakBobOffset = 0;
                }

                // Shake animation (sore loser)
                if (p.shaking) {
                    p._shakeTimer -= dt;
                    if (p._shakeTimer <= 0) {
                        p.shaking = false;
                        p.shakeOffset = 0;
                    } else {
                        p.shakeOffset = Math.sin(p._shakeTimer * 0.04) * 3;
                    }
                }

                // Celebration scale bounce (tweened externally, just clamp)
                if (p.celebScale !== 1.0 && Math.abs(p.celebScale - 1.0) < 0.005) {
                    p.celebScale = 1.0;
                }
            }
        }
    }

    render() {
        const ctx = this.ctx;
        const W = CONFIG.WIDTH;
        const H = CONFIG.HEIGHT;

        // Scale canvas to fit window
        const scaleX = this.canvas.width / W;
        const scaleY = this.canvas.height / H;
        const scale = Math.min(scaleX, scaleY);
        const offsetX = (this.canvas.width - W * scale) / 2;
        const offsetY = (this.canvas.height - H * scale) / 2;

        ctx.save();
        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        ctx.translate(offsetX, offsetY);
        ctx.scale(scale, scale);

        // 1. Background
        this._drawBackground(ctx);
        // 2. Table
        this._drawTable(ctx);
        // 3. Cards
        this._drawCards(ctx);
        // 4. Chips
        this._drawChips(ctx);
        // 5. Characters
        this._drawCharacters(ctx);
        // 6. Emotes
        this._drawEmotes(ctx);
        // 7. Particles (smoke + sparkles)
        this._drawParticles(ctx);
        // 8. UI overlay (pot, names, dealer button, phase banner)
        this._drawUIOverlay(ctx);

        ctx.restore();
    }

    // --------------------------------------------------------
    // Layer 1: Background
    // --------------------------------------------------------
    _drawBackground(ctx) {
        const W = CONFIG.WIDTH, H = CONFIG.HEIGHT;

        // Try to draw the generated background image
        const bgImg = this.assets.get('bg_room');
        if (bgImg) {
            ctx.drawImage(bgImg, 0, 0, W, H);
            // Darken slightly so table elements pop
            ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
            ctx.fillRect(0, 0, W, H);
        } else {
            // Fallback: procedural background
            ctx.fillStyle = CONFIG.COLORS.background;
            ctx.fillRect(0, 0, W, H);

            // Warm spotlight gradient
            const grad = ctx.createRadialGradient(W / 2, H * 0.35, 50, W / 2, H * 0.35, 500);
            grad.addColorStop(0, CONFIG.COLORS.spotlightCenter);
            grad.addColorStop(1, CONFIG.COLORS.spotlightEdge);
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, W, H);
        }

        // Vignette
        const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.9);
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, CONFIG.COLORS.vignette);
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, W, H);
    }

    // --------------------------------------------------------
    // Layer 2: Table
    // --------------------------------------------------------
    _drawTable(ctx) {
        const t = CONFIG.TABLE;

        // Shadow
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.5)';
        ctx.shadowBlur = 40;
        ctx.shadowOffsetY = 10;

        // Wood border
        ctx.beginPath();
        ctx.ellipse(t.cx, t.cy, t.rx + t.borderWidth, t.ry + t.borderWidth, 0, 0, Math.PI * 2);
        const woodGrad = ctx.createLinearGradient(t.cx - t.rx, t.cy - t.ry, t.cx + t.rx, t.cy + t.ry);
        woodGrad.addColorStop(0, '#2a1a0f');
        woodGrad.addColorStop(0.3, '#3d2b1f');
        woodGrad.addColorStop(0.7, '#2f1e12');
        woodGrad.addColorStop(1, '#3d2b1f');
        ctx.fillStyle = woodGrad;
        ctx.fill();
        ctx.restore();

        // Gold trim outer
        ctx.beginPath();
        ctx.ellipse(t.cx, t.cy, t.rx + 2, t.ry + 2, 0, 0, Math.PI * 2);
        ctx.strokeStyle = t.trimColor;
        ctx.lineWidth = t.trimWidth;
        ctx.stroke();

        // Felt
        ctx.beginPath();
        ctx.ellipse(t.cx, t.cy, t.rx, t.ry, 0, 0, Math.PI * 2);
        const feltGrad = ctx.createRadialGradient(t.cx, t.cy - 30, 10, t.cx, t.cy, t.ry);
        feltGrad.addColorStop(0, '#1e6b35');
        feltGrad.addColorStop(1, t.feltColor);
        ctx.fillStyle = feltGrad;
        ctx.fill();

        // Gold trim inner
        ctx.beginPath();
        ctx.ellipse(t.cx, t.cy, t.rx, t.ry, 0, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(200,168,78,0.3)';
        ctx.lineWidth = 1;
        ctx.stroke();
    }

    // --------------------------------------------------------
    // Layer 3: Cards
    // --------------------------------------------------------
    _drawCards(ctx) {
        if (!this.gameState) return;

        // Community cards
        const cc = this.gameState.communityCards;
        for (let i = 0; i < cc.length; i++) {
            const card = cc[i];
            const defaultX = CONFIG.COMMUNITY.x + i * (this._cardW + CONFIG.COMMUNITY.gap);
            const defaultY = CONFIG.COMMUNITY.y;
            this._drawCard(ctx, card, card.x ?? defaultX, card.y ?? defaultY, card.scaleX, card.alpha, card.rotation ?? 0, 1.0);
        }

        // Hole cards per player
        for (const player of this.gameState.players) {
            if (player.eliminated || player.holeCards.length === 0) continue;
            const seat = CONFIG.SEATS[player.seatIndex];
            const zoom = player.seatIndex === 0 ? 1.3 : 1.0;

            for (let i = 0; i < player.holeCards.length; i++) {
                const card = player.holeCards[i];
                const spread = seat.cardSpread || 0;
                const defaultX = seat.cardX + i * (this._cardW + 4);
                const defaultY = seat.cardY;
                const rotation = card.rotation ?? (seat.cardAngle + (i - 0.5) * 0.08);
                this._drawCard(ctx, card, card.x ?? defaultX, card.y ?? defaultY, card.scaleX, card.alpha, rotation, zoom);
            }
        }
    }

    _drawCard(ctx, card, x, y, scaleX = 1, alpha = 1, rotation = 0, zoom = 1.0) {
        const key = card.faceUp ? card.imageKey : card.backKey;
        const img = this.assets.get(key);
        const w = this._cardW * zoom;
        const h = this._cardH * zoom;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(x + this._cardW / 2, y + this._cardH / 2);
        if (rotation) ctx.rotate(rotation);
        ctx.scale(scaleX, 1);

        if (img) {
            ctx.shadowColor = 'rgba(0,0,0,0.35)';
            ctx.shadowBlur = 6;
            ctx.shadowOffsetX = 2;
            ctx.shadowOffsetY = 3;
            ctx.drawImage(img, -w / 2, -h / 2, w, h);
        } else {
            ctx.fillStyle = card.faceUp ? '#fff' : '#2244aa';
            ctx.fillRect(-w / 2, -h / 2, w, h);
            ctx.strokeStyle = '#333';
            ctx.lineWidth = 1;
            ctx.strokeRect(-w / 2, -h / 2, w, h);
            if (card.faceUp) {
                ctx.fillStyle = (card.suit === 'hearts' || card.suit === 'diamonds') ? '#cc0000' : '#000';
                ctx.font = `bold ${Math.round(16 * zoom)}px monospace`;
                ctx.textAlign = 'center';
                ctx.fillText(card.display, 0, 5);
            }
        }
        ctx.restore();
    }

    // --------------------------------------------------------
    // Layer 4: Chips
    // --------------------------------------------------------
    _drawChips(ctx) {
        if (!this.gameState) return;

        // Player chip bet indicators
        for (const player of this.gameState.players) {
            if (player.eliminated) continue;
            const seat = CONFIG.SEATS[player.seatIndex];
            if (player.currentBet > 0) {
                this._drawChipStack(ctx, seat.chipX, seat.chipY, player.currentBet);
            }
        }

        // Pot chips in center
        const potTotal = this.gameState.potManager.totalPot;
        if (potTotal > 0) {
            this._drawChipStack(ctx, CONFIG.POT.chipX, CONFIG.POT.chipY, potTotal);
        }
    }

    _drawChipStack(ctx, x, y, amount) {
        const denoms = [...CONFIG.CHIP_DENOMS].reverse();
        let remaining = amount;
        let chipIndex = 0;

        for (const denom of denoms) {
            const count = Math.min(Math.floor(remaining / denom.value), 5);
            remaining -= count * denom.value;
            for (let i = 0; i < count; i++) {
                const chipImg = this.assets.get(denom.color);
                const cy = y - chipIndex * CONFIG.CHIP.stackOffset;
                if (chipImg) {
                    ctx.drawImage(chipImg, x - CONFIG.CHIP.size / 2, cy - CONFIG.CHIP.size / 2,
                                  CONFIG.CHIP.size, CONFIG.CHIP.size);
                } else {
                    ctx.beginPath();
                    ctx.arc(x, cy, CONFIG.CHIP.size / 2 - 2, 0, Math.PI * 2);
                    ctx.fillStyle = '#888';
                    ctx.fill();
                    ctx.strokeStyle = '#fff';
                    ctx.lineWidth = 1;
                    ctx.stroke();
                }
                chipIndex++;
            }
        }
    }

    // --------------------------------------------------------
    // Layer 5: Characters
    // --------------------------------------------------------
    _drawCharacters(ctx) {
        if (!this.gameState) return;

        for (const player of this.gameState.players) {
            if (player.eliminated) continue;
            const seat = CONFIG.SEATS[player.seatIndex];
            const charPrefix = CONFIG.CHARACTERS[player.character];
            const poseKey = `${charPrefix}_${player.pose}`;
            const img = this.assets.get(poseKey);

            if (img) {
                const baseScale = CONFIG.CHARACTER_SCALE;
                const scale = baseScale * (player.celebScale || 1.0);
                const w = img.width * scale;
                const h = img.height * scale;
                const bobY = player.speakBobOffset || 0;
                const shakeX = player.shakeOffset || 0;
                const drawX = seat.charX + shakeX - w / 2;
                const drawY = seat.charY + bobY + (120 * baseScale) - h;

                ctx.save();

                // Active player glow
                if (this.gameState.currentPlayer === player.seatIndex && !player.folded) {
                    const pulse = 0.4 + 0.3 * Math.sin(this.time * 0.004);
                    const glowX = seat.charX + shakeX;
                    const glowY = seat.charY + bobY + (120 * baseScale) - h / 2;
                    const grad = ctx.createRadialGradient(glowX, glowY, 10, glowX, glowY, w * 0.8);
                    grad.addColorStop(0, `rgba(200, 168, 78, ${pulse * 0.25})`);
                    grad.addColorStop(0.5, `rgba(200, 168, 78, ${pulse * 0.1})`);
                    grad.addColorStop(1, 'rgba(200, 168, 78, 0)');
                    ctx.fillStyle = grad;
                    ctx.fillRect(glowX - w, glowY - h * 0.7, w * 2, h * 1.4);
                }

                // Winner glow (during celebration)
                if (player.celebScale > 1.02) {
                    const glowX = seat.charX;
                    const glowY = seat.charY + (120 * baseScale) - h / 2;
                    const grad = ctx.createRadialGradient(glowX, glowY, 5, glowX, glowY, w * 0.9);
                    grad.addColorStop(0, 'rgba(255, 215, 0, 0.3)');
                    grad.addColorStop(0.6, 'rgba(255, 165, 0, 0.1)');
                    grad.addColorStop(1, 'rgba(255, 215, 0, 0)');
                    ctx.fillStyle = grad;
                    ctx.fillRect(glowX - w, glowY - h * 0.7, w * 2, h * 1.4);
                }

                if (player.folded) ctx.globalAlpha = 0.4;

                // Apply speaking shadow glow
                if (player.speaking) {
                    ctx.shadowColor = 'rgba(255, 255, 200, 0.3)';
                    ctx.shadowBlur = 8;
                }

                ctx.drawImage(img, drawX, drawY, w, h);
                ctx.restore();
            }
        }
    }

    // --------------------------------------------------------
    // Layer 6: Emotes
    // --------------------------------------------------------
    _drawEmotes(ctx) {
        if (!this.gameState) return;

        for (const player of this.gameState.players) {
            if (!player.emote || player.eliminated) continue;
            const seat = CONFIG.SEATS[player.seatIndex];
            const img = this.assets.get(player.emote);
            if (!img) continue;

            const scale = CONFIG.EMOTE.scale;
            const w = img.width * scale;
            const h = img.height * scale;

            let alpha = 1;
            if (player.emoteTimer < CONFIG.EMOTE.fadeTime) {
                alpha = player.emoteTimer / CONFIG.EMOTE.fadeTime;
            }
            const floatY = (1 - alpha) * -15;

            ctx.save();
            ctx.globalAlpha = clamp(alpha, 0, 1);

            // Speech bubble background
            const bx = seat.emoteX - w / 2 - 6;
            const by = seat.emoteY + floatY - h / 2 - 6;
            const bw = w + 12;
            const bh = h + 12;
            ctx.fillStyle = 'rgba(255,255,255,0.9)';
            ctx.beginPath();
            ctx.roundRect(bx, by, bw, bh, 8);
            ctx.fill();

            // Bubble tail
            ctx.beginPath();
            ctx.moveTo(seat.emoteX - 5, by + bh);
            ctx.lineTo(seat.emoteX, by + bh + 10);
            ctx.lineTo(seat.emoteX + 5, by + bh);
            ctx.fill();

            ctx.drawImage(img, seat.emoteX - w / 2, seat.emoteY + floatY - h / 2, w, h);
            ctx.restore();
        }
    }

    // --------------------------------------------------------
    // Layer 7: Particles (improved smoke)
    // --------------------------------------------------------
    _initSmoke() {
        for (let i = 0; i < CONFIG.SMOKE.count; i++) {
            this.smokeParticles.push(this._newSmokeParticle(true));
        }
    }

    _newSmokeParticle(randomAge = false) {
        const s = CONFIG.SMOKE;
        const life = randRange(s.minLife, s.maxLife);
        // Spawn near table edges for atmospheric look
        const angle = randRange(0, Math.PI * 2);
        const dist = randRange(0.6, 1.2);
        const cx = CONFIG.TABLE.cx + Math.cos(angle) * CONFIG.TABLE.rx * dist;
        const cy = CONFIG.TABLE.cy + Math.sin(angle) * CONFIG.TABLE.ry * dist * 0.8;

        return {
            x: clamp(cx, s.spawnMinX, s.spawnMaxX),
            y: clamp(cy, s.spawnMinY, s.spawnMaxY),
            size: randRange(s.minSize, s.maxSize),
            baseOpacity: randRange(s.minOpacity, s.maxOpacity),
            life: life,
            maxLife: life,
            age: randomAge ? randRange(0, life) : 0,
            dx: randRange(-s.driftX, s.driftX),
            dy: randRange(s.driftY * 1.5, s.driftY * 0.3),
            frame: randInt(0, 24),
            rotation: randRange(0, Math.PI * 2),
            rotSpeed: randRange(-0.0002, 0.0002),
            sizeGrow: randRange(0.3, 0.8), // grows over lifetime
        };
    }

    _updateSmoke(dt) {
        for (let i = 0; i < this.smokeParticles.length; i++) {
            const p = this.smokeParticles[i];
            p.age += dt;
            p.x += p.dx * dt * 0.02;
            p.y += p.dy * dt * 0.02;
            p.rotation += p.rotSpeed * dt;
            // Slow sinusoidal drift for organic motion
            p.x += Math.sin(this.time * 0.0003 + i * 1.7) * 0.02;
            if (p.age >= p.maxLife) {
                this.smokeParticles[i] = this._newSmokeParticle();
            }
        }
    }

    _updateSparkles(dt) {
        for (let i = this.sparkles.length - 1; i >= 0; i--) {
            const s = this.sparkles[i];
            s.age += dt;
            s.x += s.dx * dt * 0.05;
            s.y += s.dy * dt * 0.05;
            s.dy += 0.02 * dt;
            if (s.age >= s.maxLife) {
                this.sparkles.splice(i, 1);
            }
        }
    }

    addWinSparkles(x, y, count = 30) {
        for (let i = 0; i < count; i++) {
            const angle = randRange(0, Math.PI * 2);
            const speed = randRange(1, 4);
            this.sparkles.push({
                x, y,
                dx: Math.cos(angle) * speed,
                dy: Math.sin(angle) * speed - 2,
                size: randRange(3, 8),
                color: pick(['#ffd700', '#ffaa00', '#fff8e0', '#ff6600', '#ffffff']),
                age: 0,
                maxLife: randRange(800, 2000),
            });
        }
    }

    _drawParticles(ctx) {
        // Smoke - draw behind and in front of table for depth
        for (const p of this.smokeParticles) {
            const lifeRatio = p.age / p.maxLife;
            // Smooth fade in/out curve
            let alpha = p.baseOpacity;
            if (lifeRatio < 0.15) alpha *= lifeRatio / 0.15;
            else if (lifeRatio > 0.6) alpha *= (1 - lifeRatio) / 0.4;

            // Size grows over lifetime
            const currentSize = p.size * (1 + lifeRatio * p.sizeGrow);

            const smokeKey = `whitePuff${String(p.frame).padStart(2, '0')}`;
            const img = this.assets.get(smokeKey);
            if (img && alpha > 0.001) {
                ctx.save();
                ctx.globalAlpha = alpha;
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rotation);
                ctx.drawImage(img, -currentSize / 2, -currentSize / 2, currentSize, currentSize);
                ctx.restore();
            }
        }

        // Sparkles
        for (const s of this.sparkles) {
            const lifeRatio = s.age / s.maxLife;
            const alpha = lifeRatio < 0.2 ? lifeRatio / 0.2 : (1 - lifeRatio) / 0.8;
            ctx.save();
            ctx.globalAlpha = clamp(alpha, 0, 1);
            ctx.fillStyle = s.color;
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.size * (1 - lifeRatio * 0.5), 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    // --------------------------------------------------------
    // Layer 8: UI Overlay
    // --------------------------------------------------------
    _drawUIOverlay(ctx) {
        if (!this.gameState) return;

        // Pot amount
        const pot = this.gameState.potManager.totalPot;
        if (pot > 0) {
            ctx.save();
            ctx.font = '900 26px "Arial Black", "Impact", Arial, sans-serif';
            ctx.textAlign = 'center';
            ctx.lineJoin = 'round';
            // Black outline for contrast
            ctx.strokeStyle = 'rgba(0,0,0,0.9)';
            ctx.lineWidth = 5;
            ctx.strokeText(`POT $${pot}`, CONFIG.POT.x, CONFIG.POT.y + 55);
            ctx.fillStyle = '#ffd54f';
            ctx.shadowColor = 'rgba(255, 200, 50, 0.3)';
            ctx.shadowBlur = 8;
            ctx.fillText(`POT $${pot}`, CONFIG.POT.x, CONFIG.POT.y + 55);
            ctx.restore();
        }

        // Player info (name + chips)
        for (const player of this.gameState.players) {
            if (player.eliminated) continue;
            const seat = CONFIG.SEATS[player.seatIndex];

            ctx.save();
            ctx.textAlign = 'center';
            ctx.lineJoin = 'round';

            // Name background pill
            const nameText = player.name;
            ctx.font = '900 16px "Arial Black", "Impact", Arial, sans-serif';
            const nameWidth = ctx.measureText(nameText).width;
            const chipText = `$${player.chips}`;
            ctx.font = 'bold 14px "Arial Black", Arial, sans-serif';
            const chipWidth = ctx.measureText(chipText).width;
            const pillW = Math.max(nameWidth, chipWidth) + 28;
            const pillH = 42;
            const pillX = seat.x - pillW / 2;
            const pillY = seat.nameY - 16;

            // Highlight current player
            if (this.gameState.currentPlayer === player.seatIndex) {
                ctx.fillStyle = 'rgba(200, 168, 78, 0.25)';
                ctx.strokeStyle = '#e8c84e';
                ctx.lineWidth = 2;
            } else {
                ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
                ctx.strokeStyle = 'rgba(255,255,255,0.15)';
                ctx.lineWidth = 1;
            }
            ctx.beginPath();
            ctx.roundRect(pillX, pillY, pillW, pillH, 10);
            ctx.fill();
            ctx.stroke();

            // Name - thick with outline
            ctx.font = '900 16px "Arial Black", "Impact", Arial, sans-serif';
            ctx.strokeStyle = 'rgba(0,0,0,0.8)';
            ctx.lineWidth = 3;
            ctx.strokeText(nameText, seat.x, seat.nameY + 1);
            ctx.fillStyle = player.folded ? '#776655' : '#ffffff';
            ctx.fillText(nameText, seat.x, seat.nameY + 1);

            // Chips
            ctx.font = 'bold 14px "Arial Black", Arial, sans-serif';
            ctx.strokeStyle = 'rgba(0,0,0,0.8)';
            ctx.lineWidth = 3;
            ctx.strokeText(chipText, seat.x, seat.nameY + 19);
            ctx.fillStyle = player.folded ? '#665544' : '#ffd54f';
            ctx.fillText(chipText, seat.x, seat.nameY + 19);

            // All-in indicator
            if (player.allIn) {
                ctx.font = '900 13px "Arial Black", "Impact", Arial, sans-serif';
                ctx.strokeStyle = 'rgba(0,0,0,0.9)';
                ctx.lineWidth = 3;
                ctx.strokeText('ALL IN', seat.x, seat.nameY + 34);
                ctx.fillStyle = '#ff4444';
                ctx.fillText('ALL IN', seat.x, seat.nameY + 34);
            }

            ctx.restore();
        }

        // Dealer button
        const dealerSeat = CONFIG.SEATS[this.gameState.dealerSeat];
        const dOff = CONFIG.DEALER_OFFSETS[this.gameState.dealerSeat];
        if (dealerSeat && dOff) {
            const dx = dealerSeat.x + dOff.x;
            const dy = dealerSeat.y + dOff.y;
            ctx.save();
            ctx.beginPath();
            ctx.arc(dx, dy, CONFIG.DEALER_BUTTON.radius, 0, Math.PI * 2);
            ctx.fillStyle = CONFIG.DEALER_BUTTON.color;
            ctx.shadowColor = 'rgba(0,0,0,0.5)';
            ctx.shadowBlur = 6;
            ctx.fill();
            ctx.font = '900 12px "Arial Black", Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = CONFIG.DEALER_BUTTON.textColor;
            ctx.shadowBlur = 0;
            ctx.fillText('D', dx, dy);
            ctx.restore();
        }

        // Phase banner
        if (this.phaseBanner && this.phaseBanner.alpha > 0) {
            ctx.save();
            ctx.globalAlpha = this.phaseBanner.alpha;
            ctx.font = '900 48px "Arial Black", "Impact", Arial, sans-serif';
            ctx.textAlign = 'center';
            ctx.lineJoin = 'round';
            ctx.strokeStyle = 'rgba(0,0,0,0.9)';
            ctx.lineWidth = 6;
            ctx.strokeText(this.phaseBanner.text, CONFIG.WIDTH / 2, this.phaseBanner.y || 350);
            ctx.fillStyle = '#ffffff';
            ctx.shadowColor = 'rgba(255, 220, 100, 0.4)';
            ctx.shadowBlur = 12;
            ctx.fillText(this.phaseBanner.text, CONFIG.WIDTH / 2, this.phaseBanner.y || 350);
            ctx.restore();
        }
    }

    // --------------------------------------------------------
    // Phase banner animation
    // --------------------------------------------------------
    showPhaseBanner(text) {
        this.phaseBanner = { text, alpha: 0, y: 360 };
        const banner = this.phaseBanner;

        const tweenIn = animations.add(banner, { alpha: 1, y: 345 }, 300, 'easeOutCubic');
        return tweenIn.promise().then(() => sleep(600)).then(() => {
            const tweenOut = animations.add(banner, { alpha: 0, y: 330 }, 300, 'easeInQuad');
            return tweenOut.promise();
        });
    }
}
