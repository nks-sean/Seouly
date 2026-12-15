import {
  CHOSEONG_LIST,
  JONGSEONG_BASIC,
  JUNGSEONG_LIST,
  composeHangulSyllable,
} from '../data/hangul';
import {
  DISTRACTOR_MAP,
  JAMO_SOUND_HINTS,
  LEVEL_TARGETS,
  POCHA_ORDERS,
  VOWEL_SET,
  type PochaLevel,
  type PochaOrder,
} from '../data/pochaMenu';
import { koreanAudio } from '../services/audio';
import { pochaAudio } from './pochaAudio';

export type PochaMode = 'full-journey' | 'block-fusion' | 'midnight-express';

export interface PochaHudSnapshot {
  phase: 'running' | 'paused' | 'gameover';
  level: PochaLevel;
  levelProgress: number;
  levelGoal: number | null;
  score: number;
  combo: number;
  maxCombo: number;
  hearts: number;
  maxHearts: number;
  dishesServed: number;
  feverTriggers: number;
  feverRemaining: number; // 0..10 seconds
  feverProgress: number; // 0..8 combo towards fever
  wokWarning: boolean;
  chefNote: string | null;
  elapsedSeconds: number;
  weakestOrder: PochaOrder | null;
  masteredWords: string[];
}

interface CustomerSlot {
  slotIndex: number; // 0, 1, 2
  order: PochaOrder;
  patience: number; // 0..1
  maxPatienceSec: number;
  isVip: boolean;
  spawnAnim: number; // 0..1
  happyTimer: number; // >0 shows 맛있어요! bubble
}

interface FallingTile {
  id: number;
  lane: number; // 0, 1, 2
  y: number;
  text: string;
  isVowel: boolean;
  isSyllable: boolean;
  hint?: string;
}

interface FlyingDish {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  t: number; // 0..1
  text: string;
  isVip: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

const LOGICAL_W = 540;
const LOGICAL_H = 620;
const COUNTER_TOP = 148;
const WOK_Y = 546;
const LANE_W = LOGICAL_W / 3;

function laneCenterX(lane: number): number {
  return LANE_W * lane + LANE_W / 2;
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function composeWokDisplay(
  pieces: string[],
  mode: 'single-letter' | 'jamo-fuse' | 'syllable-chain'
): string {
  if (pieces.length === 0) return '';
  if (mode === 'single-letter' || mode === 'syllable-chain') {
    return pieces.join('');
  }
  if (pieces.length === 1) return pieces[0];

  const choIdx = CHOSEONG_LIST.findIndex((c) => c.char === pieces[0]);
  const jungIdx = JUNGSEONG_LIST.findIndex((v) => v.char === pieces[1]);
  if (choIdx < 0 || jungIdx < 0) return pieces.join('');

  if (pieces.length === 2) {
    return composeHangulSyllable(choIdx, jungIdx, 0);
  }
  const jong = JONGSEONG_BASIC.find((j) => j.char === pieces[2]);
  return composeHangulSyllable(choIdx, jungIdx, jong?.index ?? 0);
}

export class PochaRushEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onHud: (hud: PochaHudSnapshot) => void;
  private soundEnabled: boolean;

  private rafId: number | null = null;
  private lastTime = 0;
  private destroyed = false;

  // Game state
  private phase: 'running' | 'paused' | 'gameover' = 'running';
  private level: PochaLevel = 1;
  private levelServed = 0;
  private levelQueue: PochaOrder[] = [];
  private elapsed = 0;
  private score = 0;
  private combo = 0;
  private maxCombo = 0;
  private hearts = 3;
  private readonly maxHearts = 3;
  private dishesServed = 0;
  private feverTriggers = 0;
  private feverRemaining = 0;

  // Wok physics
  private wokLane = 1;
  private wokX = laneCenterX(1);
  private wokVx = 0;
  private wokContents: string[] = [];
  private wokMode: 'single-letter' | 'jamo-fuse' | 'syllable-chain' = 'single-letter';
  private wokWarning = false;
  private sizzleBoost = false;
  private wokShake = 0;
  private hitStopTimer = 0;
  private screenShake = 0;

  // Entities
  private customers: (CustomerSlot | null)[] = [null, null, null];
  private tiles: FallingTile[] = [];
  private flyingDishes: FlyingDish[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private nextTileId = 1;
  private beltOffset = 0;
  private spawnTimer = 0.6;
  private spawnCycleCount = 0;
  private lastPrimaryLane = -1;
  private customerSpawnTimer = 0.3;
  private chefNote: string | null = null;
  private chefNoteTimer = 0;
  private lastTtsTime = 0;

  // Learning telemetry
  private missedOrderCounts: Record<string, number> = {};
  private missedJamoHints = new Set<string>();
  private masteredSet = new Set<string>();
  private hudEmitAccum = 0;

  constructor(
    canvas: HTMLCanvasElement,
    mode: PochaMode,
    soundEnabled: boolean,
    onHud: (hud: PochaHudSnapshot) => void
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Canvas 2D context unavailable');
    }
    this.ctx = context;
    this.soundEnabled = soundEnabled;
    this.onHud = onHud;
    this.level = mode === 'midnight-express' ? 4 : mode === 'block-fusion' ? 3 : 1;
    this.refillLevelQueue();

    this.resizeCanvas();
    this.spawnCustomerIfNeeded(true);
    this.emitHud();
    pochaAudio.startBgm('pocha', this.soundEnabled, false);
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private refillLevelQueue() {
    const pool = POCHA_ORDERS.filter((o) => o.level === this.level);
    this.levelQueue = shuffleArray(pool);
  }

  resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = LOGICAL_W * dpr;
    this.canvas.height = LOGICAL_H * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  setSoundEnabled(enabled: boolean) {
    this.soundEnabled = enabled;
    if (!enabled) {
      pochaAudio.stopBgm();
    } else if (this.phase === 'running') {
      pochaAudio.startBgm('pocha', true, this.feverRemaining > 0);
    }
  }

  togglePause() {
    if (this.phase === 'gameover') return;
    if (this.phase === 'running') {
      this.phase = 'paused';
      pochaAudio.stopBgm();
    } else {
      this.phase = 'running';
      this.lastTime = performance.now();
      pochaAudio.startBgm('pocha', this.soundEnabled, this.feverRemaining > 0);
    }
    this.emitHud();
  }

  moveLane(delta: -1 | 1) {
    if (this.phase !== 'running') return;
    const next = Math.max(0, Math.min(2, this.wokLane + delta));
    if (next !== this.wokLane) {
      this.wokLane = next;
      pochaAudio.playMove(delta < 0 ? 'left' : 'right', this.soundEnabled);
    }
  }

  setLane(lane: number) {
    if (this.phase !== 'running') return;
    const next = Math.max(0, Math.min(2, lane));
    if (next !== this.wokLane) {
      const dir = next < this.wokLane ? 'left' : 'right';
      this.wokLane = next;
      pochaAudio.playMove(dir, this.soundEnabled);
    }
  }

  setSizzleBoost(active: boolean) {
    this.sizzleBoost = active;
  }

  flipDumpWok() {
    if (this.phase !== 'running') return;
    if (this.wokContents.length === 0 && !this.wokWarning) return;
    this.wokContents = [];
    this.wokWarning = false;
    this.wokShake = 0.25;
    pochaAudio.playFlip(this.soundEnabled);
    this.spawnBurst(this.wokX, WOK_Y - 12, '#A8A29E', 8);
    this.addFloatingText(this.wokX, WOK_Y - 38, 'WOK FLIPPED', '#A8A29E');
    this.emitHud();
  }

  replayMostUrgentAudio() {
    const urgent = this.getMostUrgentCustomer();
    if (urgent) {
      this.speakSafe(urgent.order.ttsText, true);
    }
  }

  handleCanvasPointer(clientX: number, clientY: number) {
    if (this.phase !== 'running') return;
    const rect = this.canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * LOGICAL_W;
    const y = ((clientY - rect.top) / rect.height) * LOGICAL_H;

    // Clicking a customer ticket replays Korean audio
    if (y < COUNTER_TOP) {
      const slot = Math.min(2, Math.max(0, Math.floor(x / LANE_W)));
      const cust = this.customers[slot];
      if (cust) {
        this.speakSafe(cust.order.ttsText, true);
      }
      return;
    }

    // Tapping near the wok when it has a warning or contents flips it
    if (y > WOK_Y - 46 && Math.abs(x - this.wokX) < 58 && (this.wokWarning || this.wokContents.length > 0)) {
      this.flipDumpWok();
      return;
    }

    // Otherwise snap wok to tapped lane
    const lane = Math.min(2, Math.max(0, Math.floor(x / LANE_W)));
    this.setLane(lane);
  }

  destroy() {
    this.destroyed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    pochaAudio.stopBgm();
  }

  private speakSafe(text: string, force = false) {
    const now = performance.now();
    if (!force && now - this.lastTtsTime < 450) return;
    this.lastTtsTime = now;
    koreanAudio.speak(text);
  }

  private loop = (now: number) => {
    if (this.destroyed) return;
    const rawDt = Math.min(0.05, Math.max(0, (now - this.lastTime) / 1000));
    this.lastTime = now;

    if (this.phase === 'running') {
      this.update(rawDt);
    }
    this.render();
    this.rafId = requestAnimationFrame(this.loop);
  };

  private update(dt: number) {
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      return;
    }

    this.elapsed += dt;

    // Fever timer
    if (this.feverRemaining > 0) {
      this.feverRemaining = Math.max(0, this.feverRemaining - dt);
      if (this.feverRemaining === 0) {
        pochaAudio.setBgmTurbo(false, this.soundEnabled);
        this.emitHud();
      }
    }

    // Chef note timer
    if (this.chefNoteTimer > 0) {
      this.chefNoteTimer = Math.max(0, this.chefNoteTimer - dt);
      if (this.chefNoteTimer === 0) {
        this.chefNote = null;
      }
    }

    // Spring wok towards target lane
    const targetX = laneCenterX(this.wokLane);
    const stiffness = 260;
    const damping = 22;
    const force = (targetX - this.wokX) * stiffness - this.wokVx * damping;
    this.wokVx += force * dt;
    this.wokX += this.wokVx * dt;

    if (this.wokShake > 0) this.wokShake = Math.max(0, this.wokShake - dt);
    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - dt);

    // Belt speed scales gently by level
    const baseSpeed =
      this.level === 1 ? 94 : this.level === 2 ? 104 : this.level === 3 ? 122 : 142;
    const speedRamp = Math.min(40, this.elapsed * 0.2);
    const boostMult = this.sizzleBoost ? 1.85 : 1.0;
    const tileSpeed = (baseSpeed + speedRamp) * boostMult;
    this.beltOffset = (this.beltOffset + tileSpeed * dt) % 44;

    // Spawn customers
    this.customerSpawnTimer -= dt;
    if (this.customerSpawnTimer <= 0) {
      this.spawnCustomerIfNeeded(false);
      this.customerSpawnTimer = this.level <= 2 ? 1.6 : this.level === 3 ? 1.8 : 1.4;
    }

    // Update customers
    for (let i = 0; i < 3; i++) {
      const c = this.customers[i];
      if (!c) continue;
      if (c.spawnAnim < 1) c.spawnAnim = Math.min(1, c.spawnAnim + dt * 4);
      if (c.happyTimer > 0) {
        c.happyTimer -= dt;
        if (c.happyTimer <= 0) {
          this.customers[i] = null;
        }
        continue;
      }

      // Freeze patience during FEVER MODE
      if (this.feverRemaining <= 0) {
        c.patience -= dt / c.maxPatienceSec;
        if (c.patience <= 0) {
          this.handleCustomerTimeout(c);
          this.customers[i] = null;
        }
      }
    }

    // Spawn falling Hangul tiles with organic rhythm and generous dodge room
    this.spawnTimer -= dt * (this.sizzleBoost ? 1.55 : 1);
    if (this.spawnTimer <= 0) {
      this.spawnOrganicTiles();
      const baseInterval =
        this.level === 1 ? 1.95 : this.level === 2 ? 1.85 : this.level === 3 ? 1.65 : 1.45;
      const jitter = (Math.random() - 0.5) * 0.45;
      this.spawnTimer = Math.max(
        1.05,
        baseInterval - Math.min(0.25, this.elapsed * 0.0014) + jitter
      );
    }

    // Update falling tiles & check wok collisions (forgiving hitbox for crisp dodging)
    const keptTiles: FallingTile[] = [];
    for (const tile of this.tiles) {
      tile.y += tileSpeed * dt;

      const caughtY = tile.y >= WOK_Y - 26 && tile.y <= WOK_Y + 18;
      const caughtX = Math.abs(laneCenterX(tile.lane) - this.wokX) < LANE_W * 0.30;

      if (caughtY && caughtX) {
        this.handleTileCatch(tile);
        continue;
      }

      if (tile.y < LOGICAL_H + 40) {
        keptTiles.push(tile);
      }
    }
    this.tiles = keptTiles;

    // Update flying dishes
    this.flyingDishes = this.flyingDishes.filter((d) => {
      d.t += dt * 2.8;
      if (d.t >= 1) {
        this.spawnBurst(d.toX, d.toY, d.isVip ? '#F5B041' : '#1D7A68', 12);
        return false;
      }
      return true;
    });

    // Update particles & floating texts
    this.particles = this.particles.filter((p) => {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 180 * dt;
      return p.life > 0;
    });

    this.floatingTexts = this.floatingTexts.filter((ft) => {
      ft.life -= dt;
      ft.y -= 36 * dt;
      return ft.life > 0;
    });

    // Periodic HUD sync
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.12) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private getActiveCustomers(): CustomerSlot[] {
    return this.customers.filter((c): c is CustomerSlot => c !== null && c.happyTimer <= 0);
  }

  private getMostUrgentCustomer(): CustomerSlot | null {
    const active = this.getActiveCustomers();
    if (active.length === 0) return null;
    return active.sort((a, b) => a.patience - b.patience)[0];
  }

  private spawnCustomerIfNeeded(immediate: boolean) {
    const maxSeats = this.level <= 2 ? 1 : this.level === 3 ? 2 : 3;
    const activeCount = this.customers.filter((c) => c !== null).length;
    if (activeCount >= maxSeats) return;

    const emptySlots = [0, 1, 2].filter((i) => this.customers[i] === null);
    if (emptySlots.length === 0) return;
    const slotIndex =
      immediate && emptySlots.includes(1)
        ? 1
        : emptySlots[Math.floor(Math.random() * emptySlots.length)];

    if (this.levelQueue.length === 0) {
      this.refillLevelQueue();
    }
    const activeIds = new Set(this.getActiveCustomers().map((c) => c.order.id));
    let pickIdx = this.levelQueue.findIndex((o) => !activeIds.has(o.id));
    if (pickIdx < 0) pickIdx = 0;
    const [order] = this.levelQueue.splice(pickIdx, 1);

    const isVip = this.level >= 3 && Math.random() < 0.22;
    const basePatience = this.level <= 2 ? 22 : this.level === 3 ? 29 : 30;

    this.customers[slotIndex] = {
      slotIndex,
      order,
      patience: 1,
      maxPatienceSec: isVip ? basePatience * 0.85 : basePatience,
      isVip,
      spawnAnim: 0,
      happyTimer: 0,
    };

    if (this.level <= 2 || immediate) {
      this.speakSafe(order.ttsText);
    }
  }

  private getNeededNextPieces(): string[] {
    const active = this.getActiveCustomers();
    if (active.length === 0) return [];

    // If wok already holds partial contents, find customers whose order starts with wokContents
    if (this.wokContents.length > 0) {
      const matching = active.filter((c) =>
        this.wokContents.every((p, idx) => c.order.pieces[idx] === p)
      );
      if (matching.length > 0) {
        return matching
          .sort((a, b) => a.patience - b.patience)
          .map((c) => c.order.pieces[this.wokContents.length])
          .filter(Boolean);
      }
    }

    // Otherwise return the first needed piece of seated customers (most urgent first)
    return active
      .sort((a, b) => a.patience - b.patience)
      .map((c) => c.order.pieces[0])
      .filter(Boolean);
  }

  private canPlaceTile(lane: number, y: number): boolean {
    const MIN_SAME_LANE_GAP = 175;
    const MIN_CROSS_LANE_BAND = 72;
    let nearbyCount = 0;

    for (const t of this.tiles) {
      const dy = Math.abs(t.y - y);
      if (t.lane === lane && dy < MIN_SAME_LANE_GAP) {
        return false;
      }
      if (dy < MIN_CROSS_LANE_BAND) {
        nearbyCount++;
      }
    }
    // Never allow 3 tiles across the same horizontal band — always keep a dodge lane open!
    return nearbyCount < 2;
  }

  private spawnOrganicTiles() {
    const needed = this.getNeededNextPieces();
    if (needed.length === 0) return;

    this.spawnCycleCount++;
    const primaryNeeded = needed[0];

    const makeTile = (lane: number, y: number, text: string): FallingTile => {
      const isSyllable = text.charCodeAt(0) >= 0xac00;
      const isVowel = VOWEL_SET.has(text);
      const hint = !isSyllable && this.missedJamoHints.has(text) ? JAMO_SOUND_HINTS[text] : undefined;
      return {
        id: this.nextTileId++,
        lane,
        y,
        text,
        isVowel,
        isSyllable,
        hint,
      };
    };

    // True Fisher-Yates shuffle + avoid repeating the same lane back-to-back
    const otherFromLast = shuffleArray([0, 1, 2].filter((l) => l !== this.lastPrimaryLane));
    const lanes =
      this.lastPrimaryLane >= 0
        ? [...otherFromLast, this.lastPrimaryLane]
        : shuffleArray([0, 1, 2]);

    const primaryY = COUNTER_TOP - 8 - Math.random() * 28;
    const primaryLane = lanes.find((l) => this.canPlaceTile(l, primaryY));

    if (primaryLane !== undefined) {
      this.lastPrimaryLane = primaryLane;
      this.tiles.push(makeTile(primaryLane, primaryY, primaryNeeded));
    }

    // Stagger a distractor diagonally (higher up by 85-150px) so tiles weave instead of forming flat rows
    const distractorDelayY = primaryY - (85 + Math.random() * 65);
    const distractorLane = lanes.find(
      (l) => l !== primaryLane && this.canPlaceTile(l, distractorDelayY)
    );

    if (distractorLane !== undefined) {
      const distractorPool = DISTRACTOR_MAP[primaryNeeded] ?? ['ㄱ', 'ㅏ', 'ㅁ'];
      const distractorText = distractorPool[Math.floor(Math.random() * distractorPool.length)];
      this.tiles.push(makeTile(distractorLane, distractorDelayY, distractorText));
    }

    // In Level 3-4, occasionally stagger a 3rd tile even further up (another customer's needed piece)
    if (this.level >= 3 && needed[1] && this.spawnCycleCount % 2 === 0) {
      const thirdY = distractorDelayY - (95 + Math.random() * 55);
      const thirdLane = lanes.find(
        (l) => l !== primaryLane && l !== distractorLane && this.canPlaceTile(l, thirdY)
      );
      if (thirdLane !== undefined) {
        this.tiles.push(makeTile(thirdLane, thirdY, needed[1]));
      }
    }
  }

  private handleTileCatch(tile: FallingTile) {
    const active = this.getActiveCustomers();
    const candidateContents = [...this.wokContents, tile.text];

    // Check if candidateContents matches the prefix of ANY active customer
    const matchingCustomers = active.filter((c) =>
      candidateContents.every((piece, idx) => c.order.pieces[idx] === piece)
    );

    if (matchingCustomers.length === 0) {
      // Caught a wrong tile!
      if (this.wokWarning) {
        // Second mistake without flipping burns 1 lantern heart
        this.wokContents = [];
        this.wokWarning = false;
        this.combo = 0;
        this.hearts = Math.max(0, this.hearts - 1);
        this.screenShake = 0.28;
        pochaAudio.playBurn(this.soundEnabled);
        this.spawnBurst(this.wokX, WOK_Y - 10, '#D94832', 14);
        this.addFloatingText(this.wokX, WOK_Y - 38, 'BURNED! -1 ♥', '#FF7A66');

        const urgent = this.getMostUrgentCustomer();
        if (urgent) {
          this.recordMistake(urgent.order);
        }
        if (this.hearts <= 0) {
          this.triggerGameOver();
        }
      } else {
        // First mistake triggers smoke warning — player can Flip-Dump cleanly!
        this.wokWarning = true;
        this.wokShake = 0.25;
        pochaAudio.playBurn(this.soundEnabled);
        this.spawnBurst(this.wokX, WOK_Y - 12, '#94918A', 10);
        this.addFloatingText(this.wokX, WOK_Y - 36, 'WRONG! TAP SPACE/WOK', '#FF8575');
      }
      this.emitHud();
      return;
    }

    // Valid catch!
    this.wokWarning = false;
    this.wokContents = candidateContents;
    this.wokMode = matchingCustomers[0].order.mode;
    this.hitStopTimer = 0.032; // Crisp 32ms arcade hit-stop
    this.missedJamoHints.delete(tile.text);

    // Check if any matching customer's order is now COMPLETE!
    const completedCustomer = matchingCustomers
      .filter((c) => c.order.pieces.length === candidateContents.length)
      .sort((a, b) => a.patience - b.patience)[0];

    if (completedCustomer) {
      this.serveCustomer(completedCustomer);
    } else {
      // Partial fuse feedback
      pochaAudio.playCatch(this.combo, this.soundEnabled);
      if (this.wokContents.length >= 2 && this.wokMode === 'jamo-fuse') {
        pochaAudio.playFuse(this.soundEnabled);
      }
      this.spawnBurst(this.wokX, WOK_Y - 12, '#F5B041', 9);
      const fusedLabel = composeWokDisplay(this.wokContents, this.wokMode);
      this.addFloatingText(this.wokX, WOK_Y - 36, fusedLabel, '#FFFFFF');
    }

    this.emitHud();
  }

  private serveCustomer(customer: CustomerSlot) {
    const nextCombo = this.combo + 1;
    this.combo = nextCombo;
    this.maxCombo = Math.max(this.maxCombo, nextCombo);
    this.dishesServed++;
    this.masteredSet.add(customer.order.korean);

    const feverMult = this.feverRemaining > 0 ? 2 : 1;
    const vipMult = customer.isVip ? 2 : 1;
    const speedBonus = this.sizzleBoost ? 1.5 : 1;
    const comboMult = nextCombo >= 8 ? 2.5 : nextCombo >= 4 ? 1.5 : 1;
    const earned = Math.round(100 * feverMult * vipMult * speedBonus * comboMult);
    this.score += earned;

    // Trigger FIRE WOK FEVER on 8x combo (and every 8 thereafter)
    if (nextCombo > 0 && nextCombo % 8 === 0) {
      this.feverRemaining = 10;
      this.feverTriggers++;
      pochaAudio.startFeverLoop(this.soundEnabled);
      this.addFloatingText(LOGICAL_W / 2, LOGICAL_H / 2 - 20, '🔥 FIRE WOK FEVER 2×!', '#FF8575');
    }

    pochaAudio.playServe(customer.isVip, this.soundEnabled);
    this.speakSafe(customer.order.ttsText, true);

    // Launch dish in parabolic arc to customer stool
    this.flyingDishes.push({
      fromX: this.wokX,
      fromY: WOK_Y - 12,
      toX: laneCenterX(customer.slotIndex),
      toY: 90,
      t: 0,
      text: customer.order.korean,
      isVip: customer.isVip,
    });

    this.spawnBurst(this.wokX, WOK_Y - 16, customer.isVip ? '#F5B041' : '#1D7A68', 14);
    this.addFloatingText(
      this.wokX,
      WOK_Y - 40,
      `+${earned}${this.sizzleBoost ? ' SPEED!' : ''}`,
      customer.isVip ? '#F5B041' : '#6EE7D8'
    );

    customer.happyTimer = 0.65;
    this.wokContents = [];
    this.wokWarning = false;

    // Advance Level cleanly once all Vowels -> Consonants -> Blocks are completed!
    this.levelServed++;
    const goal = LEVEL_TARGETS[this.level].goal;
    if (goal !== null && this.levelServed >= goal && this.level < 4) {
      this.level = (this.level + 1) as PochaLevel;
      this.levelServed = 0;
      this.refillLevelQueue();
      this.tiles = [];
      this.spawnTimer = 0.6;
      pochaAudio.playLevelUp(this.soundEnabled);
      const banner =
        this.level === 2
          ? 'LEVEL 2 · CONSONANTS!'
          : this.level === 3
            ? 'LEVEL 3 · BLOCK FUSION!'
            : 'LEVEL 4 · REAL KOREAN WORDS!';
      this.addFloatingText(LOGICAL_W / 2, COUNTER_TOP + 85, banner, '#F5B041');
    }
  }

  private handleCustomerTimeout(customer: CustomerSlot) {
    this.combo = 0;
    this.hearts = Math.max(0, this.hearts - 1);
    this.screenShake = 0.3;
    pochaAudio.playBurn(this.soundEnabled);
    this.recordMistake(customer.order);
    this.addFloatingText(laneCenterX(customer.slotIndex), 115, 'LEFT! -1 ♥', '#FF7A66');

    if (this.hearts <= 0) {
      this.triggerGameOver();
    }
    this.emitHud();
  }

  private recordMistake(order: PochaOrder) {
    this.missedOrderCounts[order.id] = (this.missedOrderCounts[order.id] ?? 0) + 1;
    for (const piece of order.pieces) {
      if (JAMO_SOUND_HINTS[piece]) {
        this.missedJamoHints.add(piece);
      }
    }
    this.chefNote = `Chef's Note: ${order.breakdown}`;
    this.chefNoteTimer = 3.2;
  }

  private triggerGameOver() {
    this.phase = 'gameover';
    pochaAudio.stopBgm();
    this.emitHud();
  }

  private spawnBurst(x: number, y: number, color: string, count: number) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const speed = 55 + Math.random() * 115;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 45,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        size: 3 + Math.random() * 3.5,
        color,
      });
    }
  }

  private addFloatingText(x: number, y: number, text: string, color: string) {
    this.floatingTexts.push({
      x,
      y,
      text,
      color,
      life: 0.95,
      maxLife: 0.95,
    });
  }

  private emitHud() {
    let weakestOrder: PochaOrder | null = null;
    let maxMiss = 0;
    for (const [id, count] of Object.entries(this.missedOrderCounts)) {
      if (count > maxMiss) {
        maxMiss = count;
        weakestOrder = POCHA_ORDERS.find((o) => o.id === id) ?? null;
      }
    }

    this.onHud({
      phase: this.phase,
      level: this.level,
      levelProgress: this.levelServed,
      levelGoal: LEVEL_TARGETS[this.level].goal,
      score: this.score,
      combo: this.combo,
      maxCombo: this.maxCombo,
      hearts: this.hearts,
      maxHearts: this.maxHearts,
      dishesServed: this.dishesServed,
      feverTriggers: this.feverTriggers,
      feverRemaining: this.feverRemaining,
      feverProgress: this.feverRemaining > 0 ? 8 : this.combo % 8,
      wokWarning: this.wokWarning,
      chefNote: this.chefNote,
      elapsedSeconds: Math.floor(this.elapsed),
      weakestOrder,
      masteredWords: Array.from(this.masteredSet),
    });
  }

  // ================= CANVAS RENDERING =================
  private render() {
    const ctx = this.ctx;
    ctx.save();

    if (this.screenShake > 0) {
      const mag = this.screenShake * 18;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    const isFever = this.feverRemaining > 0;

    // 1. Midnight Seoul Pojangmacha Wood-Grain Counter & Striped Vinyl Awning
    const bgGrad = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
    bgGrad.addColorStop(0, isFever ? '#241310' : '#181412');
    bgGrad.addColorStop(0.26, '#1E1916');
    bgGrad.addColorStop(1, '#141110');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    // Striped Pocha Tent Awning Header
    const stripeW = LOGICAL_W / 9;
    for (let s = 0; s < 9; s++) {
      ctx.fillStyle = s % 2 === 0 ? '#9E2A1C' : '#3A231E';
      ctx.fillRect(s * stripeW, 0, stripeW, 18);
      ctx.beginPath();
      ctx.arc(s * stripeW + stripeW / 2, 18, stripeW / 2, 0, Math.PI);
      ctx.fill();
    }

    // Swaying Glowing Paper Lanterns casting warm light pools
    for (let i = 0; i < 3; i++) {
      const cx = laneCenterX(i);
      const sway = Math.sin(this.elapsed * 2.2 + i * 1.3) * 2.5;
      const grad = ctx.createRadialGradient(cx + sway, 30, 6, cx + sway, 30, isFever ? 120 : 88);
      grad.addColorStop(0, isFever ? 'rgba(245, 176, 65, 0.45)' : 'rgba(217, 72, 50, 0.28)');
      grad.addColorStop(1, 'rgba(217, 72, 50, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(cx - 120, 0, 240, 145);
    }

    // 2. Three Warm Wood-Grain Conveyor Lanes
    for (let i = 0; i < 3; i++) {
      const lx = i * LANE_W;
      ctx.fillStyle =
        i === this.wokLane
          ? isFever
            ? 'rgba(245, 176, 65, 0.08)'
            : 'rgba(255, 248, 240, 0.05)'
          : 'rgba(255, 248, 240, 0.015)';
      ctx.fillRect(lx + 4, COUNTER_TOP, LANE_W - 8, LOGICAL_H - COUNTER_TOP);

      if (i > 0) {
        ctx.strokeStyle = 'rgba(255, 238, 220, 0.09)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(lx, COUNTER_TOP);
        ctx.lineTo(lx, LOGICAL_H);
        ctx.stroke();
      }
    }

    // Scrolling bamboo mat conveyor seams
    ctx.strokeStyle = this.sizzleBoost ? 'rgba(245, 176, 65, 0.28)' : 'rgba(255, 235, 210, 0.055)';
    ctx.lineWidth = 1.5;
    for (let y = COUNTER_TOP + this.beltOffset; y < LOGICAL_H; y += 44) {
      ctx.beginPath();
      ctx.moveTo(10, y);
      ctx.lineTo(LOGICAL_W - 10, y);
      ctx.stroke();
    }

    // Polished Wooden Counter Edge
    const barGrad = ctx.createLinearGradient(0, COUNTER_TOP - 10, 0, COUNTER_TOP + 4);
    barGrad.addColorStop(0, '#4E382A');
    barGrad.addColorStop(1, '#2B1F18');
    ctx.fillStyle = barGrad;
    ctx.fillRect(0, COUNTER_TOP - 10, LOGICAL_W, 12);
    ctx.fillStyle = isFever ? '#F5B041' : '#7C5A44';
    ctx.fillRect(0, COUNTER_TOP + 1, LOGICAL_W, 2);

    // 3. Customer Stools & Paper Order Tickets
    for (let i = 0; i < 3; i++) {
      const cust = this.customers[i];
      const cx = laneCenterX(i);

      if (!cust) {
        // Empty stool outline
        ctx.fillStyle = 'rgba(255,255,255,0.04)';
        this.roundRect(ctx, cx - 64, 24, 128, 104, 12);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.font = '500 11px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('OPEN SEAT', cx, 80);
        continue;
      }

      const scale = 0.85 + 0.15 * cust.spawnAnim;
      ctx.save();
      ctx.translate(cx, 76);
      ctx.scale(scale, scale);

      if (cust.happyTimer > 0) {
        // Served celebration card
        ctx.fillStyle = '#1D7A68';
        this.roundRect(ctx, -68, -52, 136, 104, 12);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 20px "Noto Sans KR", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('맛있어요!', 0, 4);
        ctx.font = '500 11px Inter, sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.fillText(cust.order.korean, 0, 26);
        ctx.restore();
        continue;
      }

      // Paper Order Ticket
      ctx.fillStyle = cust.isVip ? '#FFF9EB' : '#F9F8F6';
      this.roundRect(ctx, -68, -52, 136, 104, 12);
      ctx.fill();

      // VIP Gold Trim or Standard Top Pin
      ctx.fillStyle = cust.isVip ? '#E5A024' : '#D94832';
      this.roundRect(ctx, -68, -52, 136, 20, 10);
      ctx.fill();
      ctx.fillRect(-68, -42, 136, 10);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 10px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(cust.isVip ? '★ VIP 2× TIP' : `ORDER #0${i + 1}`, 0, -38);

      // Main Order Prompt
      ctx.fillStyle = '#141413';
      ctx.font = '700 20px Inter, "Noto Sans KR", sans-serif';
      ctx.fillText(cust.order.promptMain, 0, 2);

      // Sub-prompt (Wave 1-2 only; empty in Wave 3)
      if (cust.order.promptSub) {
        ctx.fillStyle = '#64625D';
        ctx.font = '600 12px "Noto Sans KR", monospace';
        ctx.fillText(cust.order.promptSub, 0, 22);
      } else {
        // Show piece slots as subtle dots for Wave 3
        ctx.fillStyle = '#94918A';
        ctx.font = '500 10px Inter, sans-serif';
        ctx.fillText(`${cust.order.pieces.length} syllables`, 0, 22);
      }

      // Patience bar along bottom of ticket
      const barW = 112;
      const pct = Math.max(0, Math.min(1, cust.patience));
      ctx.fillStyle = '#E6E3DC';
      this.roundRect(ctx, -barW / 2, 36, barW, 7, 4);
      ctx.fill();

      ctx.fillStyle =
        this.feverRemaining > 0
          ? '#F5B041'
          : pct > 0.45
            ? '#1D7A68'
            : pct > 0.22
              ? '#E5A024'
              : '#D94832';
      this.roundRect(ctx, -barW / 2, 36, barW * pct, 7, 4);
      ctx.fill();

      ctx.restore();
    }

    // 4. Falling Hangul Ingredient Trays (clipped below counter edge so staggered tiles emerge cleanly)
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, COUNTER_TOP, LOGICAL_W, LOGICAL_H - COUNTER_TOP);
    ctx.clip();
    for (const tile of this.tiles) {
      const tx = laneCenterX(tile.lane);
      const ty = tile.y;

      // Tray shadow
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      this.roundRect(ctx, tx - 38, ty - 26, 76, 60, 12);
      ctx.fill();

      // Tray plate
      ctx.fillStyle = tile.isSyllable ? '#FAF8F5' : tile.isVowel ? '#EBF7F4' : '#FFF4F1';
      this.roundRect(ctx, tx - 38, ty - 30, 76, 58, 12);
      ctx.fill();

      // Colored accent rim
      ctx.strokeStyle = tile.isSyllable ? '#141413' : tile.isVowel ? '#1D7A68' : '#D94832';
      ctx.lineWidth = 2.5;
      this.roundRect(ctx, tx - 38, ty - 30, 76, 58, 12);
      ctx.stroke();

      // Hangul Glyph
      ctx.fillStyle = '#141413';
      ctx.font = '700 30px "Noto Sans KR", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tile.text, tx, tile.hint ? ty - 5 : ty);

      // Adaptive Beginner Whisper Hint (only if missed before)
      if (tile.hint) {
        ctx.fillStyle = '#64625D';
        ctx.font = '600 10px monospace';
        ctx.fillText(tile.hint, tx, ty + 18);
      }
      ctx.textBaseline = 'alphabetic';
    }
    ctx.restore();

    // 5. Cast-Iron Wok + Flickering Gas Burner Flames
    const wobble = this.wokShake > 0 ? Math.sin(this.wokShake * 65) * 6 : 0;
    const wx = this.wokX + wobble;
    const wy = WOK_Y;

    // Flickering Gas Burner Flames underneath Wok
    const flameCount = isFever ? 9 : 6;
    for (let f = 0; f < flameCount; f++) {
      const angle = (f / flameCount) * Math.PI + Math.PI * 0.05;
      const fx = wx + Math.cos(angle) * 44;
      const fy = wy + 18 + Math.sin(angle) * 12;
      const flick = 6 + Math.sin(this.elapsed * 26 + f * 2.1) * 4;
      ctx.fillStyle = isFever ? '#F5B041' : f % 2 === 0 ? '#38BDF8' : '#D94832';
      ctx.beginPath();
      ctx.arc(fx, fy, isFever ? flick * 0.95 : flick * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fever aura under wok
    if (isFever) {
      const aura = ctx.createRadialGradient(wx, wy, 10, wx, wy, 78);
      aura.addColorStop(0, 'rgba(245, 176, 65, 0.65)');
      aura.addColorStop(1, 'rgba(217, 72, 50, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(wx, wy, 78, 0, Math.PI * 2);
      ctx.fill();
    }

    // Riveted Wooden Wok Handle
    ctx.strokeStyle = '#7C523B';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(wx + 48, wy);
    ctx.lineTo(wx + 78, wy - 7);
    ctx.stroke();
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.arc(wx + 54, wy - 1.5, 2, 0, Math.PI * 2);
    ctx.fill();

    // Cast-Iron Pan Body with Metallic Sheen
    const wokGrad = ctx.createRadialGradient(wx - 16, wy - 10, 6, wx, wy, 60);
    wokGrad.addColorStop(0, this.wokWarning ? '#7F1D1D' : '#3F3D3A');
    wokGrad.addColorStop(1, this.wokWarning ? '#450A0A' : '#181716');
    ctx.fillStyle = wokGrad;
    ctx.beginPath();
    ctx.ellipse(wx, wy, 58, 31, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = this.wokWarning ? '#D94832' : isFever ? '#F5B041' : '#78716C';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Inner sizzle surface
    ctx.fillStyle = '#141312';
    ctx.beginPath();
    ctx.ellipse(wx, wy - 2, 47, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Live Fused Hangul inside the Wok
    const wokText = composeWokDisplay(this.wokContents, this.wokMode);
    if (wokText) {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 26px "Noto Sans KR", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(wokText, wx, wy - 2);
      ctx.textBaseline = 'alphabetic';
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.font = '600 10px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(this.wokWarning ? 'FLIP WOK!' : 'CATCH TILE', wx, wy + 3);
    }

    // 6. Flying Served Dishes (parabolic arc)
    for (const d of this.flyingDishes) {
      const x = d.fromX + (d.toX - d.fromX) * d.t;
      const arc = Math.sin(d.t * Math.PI) * 70;
      const y = d.fromY + (d.toY - d.fromY) * d.t - arc;

      ctx.fillStyle = d.isVip ? '#F5B041' : '#FFFFFF';
      ctx.beginPath();
      ctx.arc(x, y, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#D94832';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = '#141413';
      ctx.font = '700 18px "Noto Sans KR", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(d.text, x, y);
      ctx.textBaseline = 'alphabetic';
    }

    // 7. Particles
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 8. Floating Popups
    for (const ft of this.floatingTexts) {
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.fillStyle = ft.color;
      ctx.font = '700 15px Inter, "Noto Sans KR", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;

    // 9. Non-blocking Chef's Note Banner at bottom
    if (this.chefNote) {
      ctx.fillStyle = 'rgba(20, 20, 19, 0.92)';
      this.roundRect(ctx, 24, LOGICAL_H - 36, LOGICAL_W - 48, 28, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(217, 72, 50, 0.55)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#F9F8F6';
      ctx.font = '500 12px "Noto Sans KR", Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(this.chefNote, LOGICAL_W / 2, LOGICAL_H - 18);
    }

    ctx.restore();
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
}
