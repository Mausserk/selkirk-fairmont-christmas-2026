(function () {
  'use strict';

  const TAU = Math.PI * 2;
  const POINTER_ANGLE = -Math.PI / 2; // 12 o'clock top pointer

  function normalizeAngle(rad) {
    return ((rad % TAU) + TAU) % TAU;
  }

  function secureRandom() {
    if (window.crypto && window.crypto.getRandomValues) {
      const arr = new Uint32Array(1);
      window.crypto.getRandomValues(arr);
      return arr[0] / 4294967296;
    }
    return Math.random();
  }

  // Smooth Pixar ease-out with thrilling final slow crawl
  function pixarSpinEase(t) {
    const clamped = Math.max(0, Math.min(1, t));
    const main = 1 - Math.pow(1 - clamped, 4.15);
    return main;
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  class AmbientWorkshopLayer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.ambient = [];
      this.bursts = [];
      this.resize();
      this.seedAmbient();
      window.addEventListener('resize', () => this.resize());
    }

    resize() {
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    seedAmbient() {
      this.ambient = [];
      const count = this.reducedMotion ? 16 : 58;
      for (let i = 0; i < count; i++) {
        const isGold = i % 3 === 0;
        this.ambient.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          r: isGold ? 1.2 + Math.random() * 2.1 : 1.1 + Math.random() * 2.4,
          vx: (Math.random() - 0.5) * 0.28,
          vy: isGold ? -0.14 - Math.random() * 0.28 : 0.24 + Math.random() * 0.45,
          phase: Math.random() * TAU,
          isGold: isGold,
          alpha: 0.2 + Math.random() * 0.5,
        });
      }
    }

    emitPegSparks(screenX, screenY, intensity) {
      if (this.reducedMotion) return;
      const count = Math.max(2, Math.round(2 + intensity * 5));
      for (let i = 0; i < count; i++) {
        const angle = -Math.PI * 0.9 + Math.random() * Math.PI * 0.8;
        const speed = 1.4 + Math.random() * (3.2 + intensity * 3.8);
        this.bursts.push({
          x: screenX,
          y: screenY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.6,
          r: 1.5 + Math.random() * 2.4,
          life: 1,
          decay: 0.025 + Math.random() * 0.02,
          color: Math.random() < 0.72 ? '#FFE9A3' : '#FFFFFF',
          shape: 'star',
          gravity: 0.08,
          rot: Math.random() * TAU,
          vrot: (Math.random() - 0.5) * 0.22,
        });
      }
    }

    emitCelebration(cx, cy, isGrand) {
      const count = this.reducedMotion ? 26 : isGrand ? 130 : 88;
      const colors = ['#FFF0C2', '#F5B84F', '#E44656', '#3CA875', '#FFFFFF', '#FFD166'];
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * TAU;
        const speed = 2.8 + Math.random() * (isGrand ? 11.5 : 8.5);
        this.bursts.push({
          x: cx + (Math.random() - 0.5) * 32,
          y: cy + (Math.random() - 0.5) * 32,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2.4,
          r: 3.2 + Math.random() * 4.5,
          life: 1,
          decay: 0.008 + Math.random() * 0.009,
          color: colors[i % colors.length],
          shape: i % 3 === 0 ? 'star' : 'ribbon',
          gravity: 0.11,
          rot: Math.random() * TAU,
          vrot: (Math.random() - 0.5) * 0.24,
        });
      }
    }

    drawStar(ctx, x, y, r, rot) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.lineTo(Math.cos(a) * r * 1.5, Math.sin(a) * r * 1.5);
        ctx.lineTo(Math.cos(a + Math.PI / 4) * r * 0.42, Math.sin(a + Math.PI / 4) * r * 0.42);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    tick(nowSec) {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);

      // Ambient snowflakes & golden hearth motes
      for (let i = 0; i < this.ambient.length; i++) {
        const p = this.ambient[i];
        if (!this.reducedMotion) {
          p.x += p.vx + Math.sin(nowSec * 0.8 + p.phase) * 0.22;
          p.y += p.vy;
          if (p.y > this.height + 10) p.y = -10;
          if (p.y < -10) p.y = this.height + 10;
          if (p.x > this.width + 10) p.x = -10;
          if (p.x < -10) p.x = this.width + 10;
        }
        const twinkle = 0.65 + 0.35 * Math.sin(nowSec * 2.2 + p.phase);
        ctx.save();
        ctx.globalAlpha = p.alpha * twinkle;
        ctx.fillStyle = p.isGold ? '#FFE394' : '#F4F8FF';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, TAU);
        ctx.fill();
        ctx.restore();
      }

      // Active stardust & celebration bursts
      for (let i = this.bursts.length - 1; i >= 0; i--) {
        const b = this.bursts[i];
        b.x += b.vx;
        b.y += b.vy;
        b.vx *= 0.985;
        b.vy = b.vy * 0.985 + b.gravity;
        b.rot += b.vrot;
        b.life -= b.decay;
        if (b.life <= 0) {
          this.bursts.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, b.life);
        ctx.fillStyle = b.color;
        if (b.shape === 'star') {
          this.drawStar(ctx, b.x, b.y, b.r, b.rot);
        } else {
          ctx.translate(b.x, b.y);
          ctx.rotate(b.rot);
          ctx.fillRect(-b.r * 1.1, -b.r * 0.45, b.r * 2.2, b.r * 0.9);
        }
        ctx.restore();
      }
    }
  }

  class MagicWheelRenderer {
    constructor(canvas, flapperEl, ambientLayer, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.flapperEl = flapperEl;
      this.ambient = ambientLayer;
      this.callbacks = callbacks || {};

      this.entries = []; // [{ id, name, paletteIdx, weight, removing }]
      this.rotation = 0; // radians
      this.isSpinning = false;
      this.spinState = null;
      this.morphState = null;

      // Flapper spring state
      this.flapperAngle = 0;
      this.flapperVel = 0;
      this.lastPegBucket = null;

      // Drag/flick tracking
      this.drag = {
        active: false,
        pointerId: null,
        lastAngle: 0,
        lastTime: 0,
        angularVel: 0,
        movedRad: 0,
      };

      // Cached portraits & ornament images
      this.imageCache = new Map();

      this.size = 520;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.resize();
      window.addEventListener('resize', () => this.resize());
      this.bindDragEvents();

      this.rafId = 0;
      this.startLoop();
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      const side = Math.max(260, Math.round(rect.width || 520));
      this.size = side;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(side * this.dpr);
      this.canvas.height = Math.round(side * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    preloadAvatarForName(name) {
      const Data = window.MagicWheelData;
      const portrait = Data.matchPortrait(name);
      const src = portrait ? portrait.normal : Data.getOrnamentDataUrl(Data.getOrnamentForName(name));
      if (!this.imageCache.has(src)) {
        const img = new Image();
        img.decoding = 'async';
        img.src = src;
        this.imageCache.set(src, img);
      }
      if (portrait && !this.imageCache.has(portrait.happy)) {
        const happyImg = new Image();
        happyImg.decoding = 'async';
        happyImg.src = portrait.happy;
        this.imageCache.set(portrait.happy, happyImg);
      }
      return this.imageCache.get(src);
    }

    setEntries(names) {
      const Data = window.MagicWheelData;
      this.morphState = null;
      this.entries = names.map((name, idx) => {
        this.preloadAvatarForName(name);
        return {
          name: name,
          paletteIdx: (Data.hashString(name) + idx) % Data.WEDGE_PALETTES.length,
          weight: 1,
          removing: false,
        };
      });
      this.ensureDistinctAdjacentColors();
      this.lastPegBucket = null;
    }

    ensureDistinctAdjacentColors() {
      const count = window.MagicWheelData.WEDGE_PALETTES.length;
      if (this.entries.length < 2) return;
      for (let i = 0; i < this.entries.length; i++) {
        this.entries[i].paletteIdx = i % count;
      }
      if (
        this.entries.length > 2 &&
        this.entries[this.entries.length - 1].paletteIdx === this.entries[0].paletteIdx
      ) {
        this.entries[this.entries.length - 1].paletteIdx = (this.entries[0].paletteIdx + 2) % count;
      }
    }

    animateRemoveName(nameToRemove, onComplete) {
      const target = this.entries.find((e) => e.name === nameToRemove && !e.removing);
      if (!target) {
        if (onComplete) onComplete();
        return;
      }
      target.removing = true;
      this.morphState = {
        startTime: performance.now(),
        duration: 620,
        target: target,
        onComplete: onComplete,
      };
      // Burst golden magic dust from wheel center
      const rect = this.canvas.getBoundingClientRect();
      this.ambient.emitCelebration(rect.left + rect.width / 2, rect.top + rect.height / 2, false);
    }

    getPegCount() {
      const activeCount = this.entries.filter((e) => !e.removing).length;
      if (activeCount <= 1) return 12;
      if (activeCount === 2) return 12;
      if (activeCount === 3) return 12;
      if (activeCount === 4) return 12;
      return activeCount * 2;
    }

    getPointerScreenPos() {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height * 0.08,
      };
    }

    spin(directionSign) {
      if (this.isSpinning || this.morphState) return false;
      const active = this.entries.filter((e) => !e.removing);
      if (active.length === 0) return false;

      const dir = directionSign < 0 ? -1 : 1;
      const count = active.length;
      const winIdx = Math.floor(secureRandom() * count);
      const winner = active[winIdx];

      const sliceAngle = TAU / count;
      const winnerMidLocal = winIdx * sliceAngle + sliceAngle * (0.2 + secureRandom() * 0.6);

      // Solve final rotation so winnerMidLocal lands exactly at POINTER_ANGLE (-PI/2)
      const desiredMod = normalizeAngle(POINTER_ANGLE - winnerMidLocal);
      const currentMod = normalizeAngle(this.rotation);

      let delta;
      if (dir > 0) {
        const extraTurns = count === 1 ? 4 : 6 + Math.floor(secureRandom() * 3);
        const forwardGap = normalizeAngle(desiredMod - currentMod);
        delta = extraTurns * TAU + forwardGap;
      } else {
        const extraTurns = count === 1 ? 4 : 6 + Math.floor(secureRandom() * 3);
        const backwardGap = normalizeAngle(currentMod - desiredMod);
        delta = -(extraTurns * TAU + backwardGap);
      }

      const duration = count === 1 ? 3700 : 6200 + secureRandom() * 900;

      this.isSpinning = true;
      this.spinState = {
        startTime: performance.now(),
        duration: duration,
        startRotation: this.rotation,
        delta: delta,
        winner: winner,
        dir: dir,
      };

      if (this.callbacks.onSpinStart) {
        this.callbacks.onSpinStart(count === 1);
      }
      return true;
    }

    bindDragEvents() {
      const getPointerAngle = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        return Math.atan2(e.clientY - cy, e.clientX - cx);
      };

      this.canvas.addEventListener('pointerdown', (e) => {
        if (this.isSpinning || this.morphState || this.entries.length === 0) return;
        this.drag.active = true;
        this.drag.pointerId = e.pointerId;
        this.drag.lastAngle = getPointerAngle(e);
        this.drag.lastTime = performance.now();
        this.drag.angularVel = 0;
        this.drag.movedRad = 0;
        try {
          this.canvas.setPointerCapture(e.pointerId);
        } catch (_err) {
          // Safe fallback
        }
      });

      this.canvas.addEventListener('pointermove', (e) => {
        if (!this.drag.active || e.pointerId !== this.drag.pointerId) return;
        const angle = getPointerAngle(e);
        let diff = angle - this.drag.lastAngle;
        if (diff > Math.PI) diff -= TAU;
        if (diff < -Math.PI) diff += TAU;
        const now = performance.now();
        const dt = Math.max(8, now - this.drag.lastTime);
        this.rotation += diff;
        this.drag.movedRad += Math.abs(diff);
        this.drag.angularVel = (diff / dt) * 1000;
        this.drag.lastAngle = angle;
        this.drag.lastTime = now;
        this.checkPegCrossing(Math.min(1, Math.abs(this.drag.angularVel) / 14), diff >= 0 ? 1 : -1);
      });

      const endDrag = (e) => {
        if (!this.drag.active || e.pointerId !== this.drag.pointerId) return;
        this.drag.active = false;
        const vel = this.drag.angularVel;
        const moved = this.drag.movedRad;
        if (Math.abs(vel) > 1.2 || moved < 0.14) {
          // Flicked strongly or tapped cleanly -> launch magical spin!
          const dir = Math.abs(vel) > 1.2 ? (vel >= 0 ? 1 : -1) : 1;
          if (this.callbacks.onUserTriggerSpin) {
            this.callbacks.onUserTriggerSpin(dir);
          } else {
            this.spin(dir);
          }
        }
      };

      this.canvas.addEventListener('pointerup', endDrag);
      this.canvas.addEventListener('pointercancel', endDrag);
    }

    checkPegCrossing(speedNorm, dirSign) {
      const pegCount = this.getPegCount();
      if (pegCount <= 0) return;
      const step = TAU / pegCount;
      const rel = normalizeAngle(POINTER_ANGLE - this.rotation);
      const bucket = Math.floor(rel / step);
      if (this.lastPegBucket !== null && bucket !== this.lastPegBucket) {
        // Kick physical flapper opposite to spin motion
        const kick = (0.36 + speedNorm * 0.42) * (dirSign >= 0 ? -1 : 1);
        this.flapperVel = kick * 26;
        this.flapperAngle = Math.max(-0.56, Math.min(0.56, this.flapperAngle + kick * 0.48));
        const pos = this.getPointerScreenPos();
        this.ambient.emitPegSparks(pos.x, pos.y, speedNorm);
        if (this.callbacks.onPegTick) {
          this.callbacks.onPegTick(speedNorm);
        }
      }
      this.lastPegBucket = bucket;
    }

    updatePhysics(nowMs) {
      // Spin progression
      if (this.spinState) {
        const s = this.spinState;
        const elapsed = nowMs - s.startTime;
        const t = Math.min(1, elapsed / s.duration);
        const eased = pixarSpinEase(t);
        const prevRot = this.rotation;
        this.rotation = s.startRotation + s.delta * eased;
        const instantSpeed = Math.abs(this.rotation - prevRot) * 60; // rad/sec approx
        const speedNorm = Math.min(1, instantSpeed / 16);
        this.checkPegCrossing(speedNorm, s.dir);

        if (t >= 1) {
          const winner = s.winner;
          this.spinState = null;
          this.isSpinning = false;
          const rect = this.canvas.getBoundingClientRect();
          this.ambient.emitCelebration(
            rect.left + rect.width / 2,
            rect.top + rect.height / 2,
            this.entries.length === 1
          );
          if (this.callbacks.onSpinComplete) {
            this.callbacks.onSpinComplete(winner);
          }
        }
      }

      // Smooth removal morph
      if (this.morphState) {
        const m = this.morphState;
        const t = Math.min(1, (nowMs - m.startTime) / m.duration);
        m.target.weight = Math.max(0, 1 - easeInOutCubic(t));
        if (t >= 1) {
          const doneCb = m.onComplete;
          this.entries = this.entries.filter((e) => e !== m.target);
          this.morphState = null;
          this.lastPegBucket = null;
          if (doneCb) doneCb();
        }
      }

      // Spring-damper physics on top brass pointer flapper
      const stiffness = 240;
      const damping = 14;
      const dt = 1 / 60;
      const acc = -stiffness * this.flapperAngle - damping * this.flapperVel;
      this.flapperVel += acc * dt;
      this.flapperAngle += this.flapperVel * dt;
      if (Math.abs(this.flapperAngle) < 0.002 && Math.abs(this.flapperVel) < 0.002) {
        this.flapperAngle = 0;
        this.flapperVel = 0;
      }
      if (this.flapperEl) {
        const deg = (this.flapperAngle * 180) / Math.PI;
        this.flapperEl.style.transform = 'rotate(' + deg.toFixed(2) + 'deg)';
      }
    }

    draw(nowSec) {
      const ctx = this.ctx;
      const size = this.size;
      const cx = size / 2;
      const cy = size / 2;
      const outerR = size * 0.478;
      const bezelInnerR = size * 0.415;

      ctx.clearRect(0, 0, size, size);

      // 1. Carved Walnut Outer Rim
      ctx.save();
      const rimGrad = ctx.createRadialGradient(cx, cy, bezelInnerR * 0.96, cx, cy, outerR);
      rimGrad.addColorStop(0, '#3D1C0B');
      rimGrad.addColorStop(0.28, '#6B3418');
      rimGrad.addColorStop(0.68, '#4A210D');
      rimGrad.addColorStop(0.92, '#2B1206');
      rimGrad.addColorStop(1, '#1A0A03');
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, 0, TAU);
      ctx.fillStyle = rimGrad;
      ctx.fill();

      // Subtle gilded outer & inner brass trim rings
      ctx.lineWidth = Math.max(2.5, size * 0.0065);
      ctx.strokeStyle = '#DFAA46';
      ctx.beginPath();
      ctx.arc(cx, cy, outerR - 2, 0, TAU);
      ctx.stroke();

      ctx.lineWidth = Math.max(2.5, size * 0.007);
      ctx.strokeStyle = '#F3CE76';
      ctx.beginPath();
      ctx.arc(cx, cy, bezelInnerR + 1.5, 0, TAU);
      ctx.stroke();
      ctx.restore();

      // 2. Warm Glowing North Pole Marquee Bulbs along the Walnut Rim
      const bulbCount = 24;
      const bulbRingR = (outerR + bezelInnerR) / 2;
      const bulbR = Math.max(3.6, size * 0.0115);
      for (let i = 0; i < bulbCount; i++) {
        const angle = (i / bulbCount) * TAU - Math.PI / 2;
        const bx = cx + Math.cos(angle) * bulbRingR;
        const by = cy + Math.sin(angle) * bulbRingR;

        let lit;
        if (this.isSpinning) {
          const wave = Math.floor(nowSec * 18) % 3;
          lit = i % 3 === wave ? 1 : 0.42;
        } else {
          lit = 0.62 + 0.38 * Math.sin(nowSec * 2.6 + i * 0.85);
        }

        // Warm glow halo
        ctx.save();
        const glow = ctx.createRadialGradient(bx, by, 0.5, bx, by, bulbR * 2.5);
        glow.addColorStop(0, 'rgba(255, 244, 200, ' + (0.75 * lit).toFixed(2) + ')');
        glow.addColorStop(0.45, 'rgba(245, 184, 79, ' + (0.38 * lit).toFixed(2) + ')');
        glow.addColorStop(1, 'rgba(245, 184, 79, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(bx, by, bulbR * 2.5, 0, TAU);
        ctx.fill();

        // Brass socket & glass bulb
        ctx.beginPath();
        ctx.arc(bx, by, bulbR, 0, TAU);
        ctx.fillStyle = lit > 0.72 ? '#FFF8DB' : '#F3C969';
        ctx.fill();
        ctx.lineWidth = 1.1;
        ctx.strokeStyle = '#754611';
        ctx.stroke();
        ctx.restore();
      }

      // 3. Rotating Wheel Interior (Velvet Wedges + Portraits + Names)
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(this.rotation);

      const totalWeight = this.entries.reduce((sum, e) => sum + Math.max(0, e.weight), 0);

      if (this.entries.length === 0 || totalWeight <= 0.001) {
        this.drawEmptyWheelFace(ctx, bezelInnerR);
      } else if (this.entries.length === 1 && !this.entries[0].removing) {
        this.drawSingleFinalistFace(ctx, bezelInnerR, this.entries[0]);
      } else {
        this.drawMultiWedgeFace(ctx, bezelInnerR, totalWeight);
      }

      // 4. Inner Brass Pegs mounted on rotating wheel perimeter
      const pegCount = this.getPegCount();
      const pegR = Math.max(3.4, size * 0.011);
      for (let i = 0; i < pegCount; i++) {
        const pAngle = (i / pegCount) * TAU;
        const px = Math.cos(pAngle) * (bezelInnerR - pegR * 0.9);
        const py = Math.sin(pAngle) * (bezelInnerR - pegR * 0.9);

        ctx.save();
        ctx.beginPath();
        ctx.arc(px + 1.2, py + 1.6, pegR, 0, TAU);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.fill();

        const pegGrad = ctx.createRadialGradient(px - pegR * 0.3, py - pegR * 0.3, 0.5, px, py, pegR);
        pegGrad.addColorStop(0, '#FFF9DF');
        pegGrad.addColorStop(0.55, '#E4AD42');
        pegGrad.addColorStop(1, '#774A0E');
        ctx.beginPath();
        ctx.arc(px, py, pegR, 0, TAU);
        ctx.fillStyle = pegGrad;
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = '#4B2B06';
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();

      // 5. Subtle warm glass dome sheen over wheel face
      ctx.save();
      const sheen = ctx.createRadialGradient(cx - size * 0.14, cy - size * 0.18, 10, cx, cy, bezelInnerR);
      sheen.addColorStop(0, 'rgba(255, 248, 224, 0.11)');
      sheen.addColorStop(0.5, 'rgba(255, 248, 224, 0.02)');
      sheen.addColorStop(1, 'rgba(0, 0, 0, 0.14)');
      ctx.beginPath();
      ctx.arc(cx, cy, bezelInnerR, 0, TAU);
      ctx.fillStyle = sheen;
      ctx.fill();
      ctx.restore();
    }

    drawEmptyWheelFace(ctx, radius) {
      const grad = ctx.createRadialGradient(0, 0, 10, 0, 0, radius);
      grad.addColorStop(0, '#224637');
      grad.addColorStop(1, '#10241C');
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, TAU);
      ctx.fillStyle = grad;
      ctx.fill();
    }

    drawSingleFinalistFace(ctx, radius, entry) {
      // Regal 6-panel alternating crimson & evergreen sunburst for the final victory spin!
      const panels = 6;
      for (let i = 0; i < panels; i++) {
        const a0 = (i / panels) * TAU;
        const a1 = ((i + 1) / panels) * TAU;
        const grad = ctx.createRadialGradient(0, 0, radius * 0.14, 0, 0, radius);
        if (i % 2 === 0) {
          grad.addColorStop(0, '#6F111E');
          grad.addColorStop(1, '#A92234');
        } else {
          grad.addColorStop(0, '#133C2C');
          grad.addColorStop(1, '#1F6349');
        }
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, radius, a0, a1);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();

        ctx.strokeStyle = 'rgba(246, 216, 135, 0.45)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      // Draw finalist portrait & name prominently on top & bottom arcs
      const img = this.preloadAvatarForName(entry.name);
      const portraitDist = radius * 0.63;
      const portraitR = radius * 0.21;

      [-Math.PI / 2, Math.PI / 2].forEach((angle) => {
        ctx.save();
        ctx.rotate(angle + Math.PI / 2);
        const py = -portraitDist;

        // Gilded frame
        this.drawCircularAvatar(ctx, img, 0, py, portraitR);

        // Name ribbon underneath portrait
        ctx.font = '800 ' + Math.round(radius * 0.13) + 'px Fraunces, Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(18, 8, 4, 0.72)';
        ctx.fillText(entry.name, 1.5, py + portraitR + radius * 0.105 + 1.5);
        ctx.fillStyle = '#FFF6DE';
        ctx.fillText(entry.name, 0, py + portraitR + radius * 0.105);
        ctx.restore();
      });
    }

    drawMultiWedgeFace(ctx, radius, totalWeight) {
      const palettes = window.MagicWheelData.WEDGE_PALETTES;
      const visibleCount = this.entries.filter((e) => e.weight > 0.05).length;
      let cursor = 0;

      for (let i = 0; i < this.entries.length; i++) {
        const entry = this.entries[i];
        const w = Math.max(0, entry.weight);
        if (w <= 0.001) continue;

        const slice = (w / totalWeight) * TAU;
        const startA = cursor;
        const endA = cursor + slice;
        const midA = startA + slice / 2;
        cursor = endA;

        const pal = palettes[entry.paletteIdx % palettes.length];
        const grad = ctx.createRadialGradient(0, 0, radius * 0.16, 0, 0, radius);
        grad.addColorStop(0, pal.inner);
        grad.addColorStop(1, pal.outer);

        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, radius, startA, endA);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();

        // Delicate gold filigree arc near outer edge
        ctx.save();
        ctx.strokeStyle = 'rgba(248, 223, 152, 0.34)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, radius * 0.92, startA + 0.03, endA - 0.03);
        ctx.stroke();

        // Gold wedge divider spoke
        ctx.strokeStyle = '#EBC364';
        ctx.lineWidth = Math.max(1.8, radius * 0.01);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(startA) * radius, Math.sin(startA) * radius);
        ctx.stroke();
        ctx.restore();

        // Fade content smoothly if slice is shrinking out
        const contentAlpha = Math.min(1, w * 1.4);
        if (slice < 0.2 || contentAlpha <= 0.05) continue;

        ctx.save();
        ctx.globalAlpha = contentAlpha;
        ctx.rotate(midA);

        // Adaptive layout depending on number of remaining slices
        const compact = visibleCount >= 7;
        const spacious = visibleCount <= 3;

        if (!compact) {
          // Upright tangential layout (already rotated to midA): rotate +90deg so -Y points outward
          ctx.rotate(Math.PI / 2);

          const avatarR = spacious
            ? radius * 0.165
            : visibleCount === 4
              ? radius * 0.145
              : visibleCount === 5
                ? radius * 0.132
                : radius * 0.118;

          const avatarY = -radius * (spacious ? 0.68 : 0.71);
          const img = this.preloadAvatarForName(entry.name);
          this.drawCircularAvatar(ctx, img, 0, avatarY, avatarR);

          // Upright name cleanly centered between portrait bottom and hub top
          const nameY = -radius * (spacious ? 0.425 : 0.455);
          const chordWidth = Math.max(46, 2 * Math.abs(nameY) * Math.sin(slice / 2) * 0.86);
          let fontSize = Math.max(12, Math.round(radius * (spacious ? 0.115 : visibleCount === 4 ? 0.102 : 0.094)));
          ctx.font = '800 ' + fontSize + 'px Fraunces, Georgia, serif';
          while (fontSize > 10 && ctx.measureText(entry.name).width > chordWidth) {
            fontSize -= 1;
            ctx.font = '800 ' + fontSize + 'px Fraunces, Georgia, serif';
          }

          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = 'rgba(14, 7, 4, 0.82)';
          ctx.fillText(entry.name, 1.4, nameY + 1.6);
          ctx.fillStyle = '#FFF7E2';
          ctx.fillText(entry.name, 0, nameY);
        } else {
          // 7+ crowded crew layout (already rotated to midA): compact outer medallion + cleanly bounded radial name
          const avatarR = Math.min(radius * 0.095, (slice * radius * 0.78) / 2.5);
          const avatarDist = radius * 0.78;

          ctx.save();
          ctx.translate(avatarDist, 0);
          ctx.rotate(Math.PI / 2);
          const img = this.preloadAvatarForName(entry.name);
          this.drawCircularAvatar(ctx, img, 0, 0, avatarR);
          ctx.restore();

          const innerBound = radius * 0.33;
          const outerBound = avatarDist - avatarR - radius * 0.05;
          const maxLabelWidth = Math.max(36, outerBound - innerBound);
          let fontSize = Math.max(10, Math.round(radius * 0.072));
          ctx.font = '800 ' + fontSize + 'px Fraunces, Georgia, serif';
          while (fontSize > 9 && ctx.measureText(entry.name).width > maxLabelWidth) {
            fontSize -= 1;
            ctx.font = '800 ' + fontSize + 'px Fraunces, Georgia, serif';
          }

          const labelX = (innerBound + outerBound) / 2;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = 'rgba(14, 7, 4, 0.8)';
          ctx.fillText(entry.name, labelX + 1.2, 1.4);
          ctx.fillStyle = '#FFF7E2';
          ctx.fillText(entry.name, labelX, 0);
        }

        ctx.restore();
      }
    }

    drawCircularAvatar(ctx, img, x, y, r) {
      if (r < 6) return;
      ctx.save();
      // Drop shadow
      ctx.beginPath();
      ctx.arc(x, y + 2, r + 2.5, 0, TAU);
      ctx.fillStyle = 'rgba(10, 6, 4, 0.5)';
      ctx.fill();

      // Portrait circular clip
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.clip();
      ctx.fillStyle = '#20382E';
      ctx.fillRect(x - r, y - r, r * 2, r * 2);

      if (img && img.complete && img.naturalWidth > 0) {
        const iw = img.naturalWidth;
        const ih = img.naturalHeight;
        const scale = Math.max((r * 2) / iw, (r * 2) / ih);
        const dw = iw * scale;
        const dh = ih * scale;
        ctx.drawImage(img, x - dw / 2, y - dh / 2, dw, dh);
      }
      ctx.restore();

      // Antique brass circular bezel around portrait
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.lineWidth = Math.max(2.2, r * 0.11);
      ctx.strokeStyle = '#F7D783';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(x, y, r + Math.max(1.2, r * 0.06), 0, TAU);
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = '#6A3E0C';
      ctx.stroke();
      ctx.restore();
    }

    startLoop() {
      const step = (nowMs) => {
        const nowSec = nowMs / 1000;
        this.updatePhysics(nowMs);
        this.draw(nowSec);
        this.ambient.tick(nowSec);
        this.rafId = requestAnimationFrame(step);
      };
      this.rafId = requestAnimationFrame(step);
    }
  }

  window.AmbientWorkshopLayer = AmbientWorkshopLayer;
  window.MagicWheelRenderer = MagicWheelRenderer;
})();
