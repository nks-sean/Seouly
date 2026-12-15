import {
  RUNNER_STAGE_META,
  SUBWAY_RUNNER_ITEMS,
  type RunnerGateItem,
  type RunnerStage,
} from '../data/subwayRunnerData';
import { koreanAudio } from '../services/audio';
import { pochaAudio } from './pochaAudio';

export type RunnerMode = 'full-line' | 'express-words';

export interface RunnerHudSnapshot {
  phase: 'running' | 'paused' | 'gameover';
  stage: RunnerStage;
  stageProgress: number;
  stageGoal: number | null;
  score: number;
  streak: number;
  maxStreak: number;
  lives: number;
  maxLives: number;
  gatesCleared: number;
  turboActive: boolean;
  missedItems: RunnerGateItem[];
}

interface ActiveGate {
  item: RunnerGateItem;
  correctLane: 0 | 1;
  leftLabel: string;
  rightLabel: string;
  z: number;
  resolved: boolean;
  hitCorrect?: boolean;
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
  shape: 'circle' | 'rect';
  rot: number;
  vrot: number;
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
const LOGICAL_H = 580;
const HORIZON_Y = 178;
const PLAYER_Y = 482;
const TOP_HALF_W = 88;
const BOT_HALF_W = 248;

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Exact perspective projection: keeps runner & gate flags centered inside each lane */
function projectLane(lane: 0 | 1, z: number): { x: number; y: number; scale: number } {
  const easedZ = z * z * 0.58 + z * 0.42;
  const y = HORIZON_Y + easedZ * (PLAYER_Y - HORIZON_Y);
  const tFloor = (y - HORIZON_Y) / (LOGICAL_H - HORIZON_Y);
  const laneWidth = TOP_HALF_W + tFloor * (BOT_HALF_W - TOP_HALF_W);
  const x = LOGICAL_W / 2 + (lane === 0 ? -laneWidth * 0.5 : laneWidth * 0.5);
  // Fit the 120px gate banner cleanly at ~82% of the lane width at every depth
  const scale = Math.min(1.18, (laneWidth * 0.82) / 120);
  return { x, y, scale };
}

export class SubwayRunnerEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private soundEnabled: boolean;
  private onHud: (hud: RunnerHudSnapshot) => void;

  private rafId: number | null = null;
  private lastTime = 0;
  private destroyed = false;

  // Game state
  private phase: 'running' | 'paused' | 'gameover' = 'running';
  private stage: RunnerStage = 1;
  private stageCleared = 0;
  private stageQueue: RunnerGateItem[] = [];
  private score = 0;
  private streak = 0;
  private maxStreak = 0;
  private lives = 3;
  private readonly maxLives = 3;
  private gatesCleared = 0;
  private elapsed = 0;

  // Player physics & animation
  private playerLane: 0 | 1 = 0;
  private playerX = projectLane(0, 1).x;
  private playerVx = 0;
  private runCycle = 0;
  private hopTimer = 0;
  private stumbleTimer = 0;
  private dustAccum = 0;

  // Gates & Visuals
  private gate: ActiveGate | null = null;
  private nextGateDelay = 0.25;
  private sameSideCount = 0;
  private lastCorrectLane: 0 | 1 = 0;
  private trackScroll = 0;
  private screenShake = 0;
  private flashOverlay: { color: string; alpha: number } | null = null;
  private feedbackBanner: { text: string; isError: boolean; timer: number } | null = null;
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private missedMap = new Map<string, RunnerGateItem>();
  private hudAccum = 0;

  constructor(
    canvas: HTMLCanvasElement,
    mode: RunnerMode,
    soundEnabled: boolean,
    onHud: (hud: RunnerHudSnapshot) => void
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    this.ctx = ctx;
    this.soundEnabled = soundEnabled;
    this.onHud = onHud;

    this.stage = mode === 'express-words' ? 4 : 1;
    this.refillStageQueue();
    this.resizeCanvas();
    this.spawnNextGate();
    this.emitHud();
    pochaAudio.startBgm('subway', this.soundEnabled, false);
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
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
      pochaAudio.startBgm('subway', true, this.streak >= 5);
    }
  }

  setLane(lane: 0 | 1) {
    if (this.phase !== 'running') return;
    if (this.playerLane !== lane) {
      this.playerLane = lane;
      pochaAudio.playMove(lane === 0 ? 'left' : 'right', this.soundEnabled);
      this.spawnDust(this.playerX, PLAYER_Y + 26, 4);
    }
  }

  replaySignAudio() {
    if (this.gate) {
      koreanAudio.speak(this.gate.item.ttsText);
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
      pochaAudio.startBgm('subway', this.soundEnabled, this.streak >= 5);
    }
    this.emitHud();
  }

  handleCanvasTap(clientX: number, clientY: number) {
    if (this.phase !== 'running') return;
    const rect = this.canvas.getBoundingClientRect();
    const relX = (clientX - rect.left) / rect.width;
    const relY = (clientY - rect.top) / rect.height;

    // Tapping overhead signboard replays Korean audio
    if (relY < 0.27) {
      this.replaySignAudio();
      return;
    }
    this.setLane(relX < 0.5 ? 0 : 1);
  }

  destroy() {
    this.destroyed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    pochaAudio.stopBgm();
  }

  private refillStageQueue() {
    const pool = SUBWAY_RUNNER_ITEMS.filter((i) => i.stage === this.stage);
    this.stageQueue = shuffle(pool);
  }

  private spawnNextGate() {
    if (this.stageQueue.length === 0) {
      this.refillStageQueue();
    }
    const item = this.stageQueue.shift()!;

    let correctLane: 0 | 1 = Math.random() < 0.5 ? 0 : 1;
    if (correctLane === this.lastCorrectLane) {
      this.sameSideCount++;
      if (this.sameSideCount >= 2) {
        correctLane = correctLane === 0 ? 1 : 0;
        this.sameSideCount = 0;
      }
    } else {
      this.sameSideCount = 0;
    }
    this.lastCorrectLane = correctLane;

    const wrongLabel = item.wrongLabels[Math.floor(Math.random() * item.wrongLabels.length)];
    this.gate = {
      item,
      correctLane,
      leftLabel: correctLane === 0 ? item.correctLabel : wrongLabel,
      rightLabel: correctLane === 1 ? item.correctLabel : wrongLabel,
      z: 0.02,
      resolved: false,
    };
  }

  private loop = (now: number) => {
    if (this.destroyed) return;
    const dt = Math.min(0.05, Math.max(0, (now - this.lastTime) / 1000));
    this.lastTime = now;

    if (this.phase === 'running') {
      this.update(dt);
    }
    this.render();
    this.rafId = requestAnimationFrame(this.loop);
  };

  private update(dt: number) {
    this.elapsed += dt;

    const turbo = this.streak >= 5;
    const baseGateSpeed =
      this.stage === 1 ? 0.27 : this.stage === 2 ? 0.30 : this.stage === 3 ? 0.33 : 0.36;
    const speedRamp = Math.min(0.14, this.gatesCleared * 0.004);
    const gateSpeed = (baseGateSpeed + speedRamp) * (turbo ? 1.15 : 1);

    this.trackScroll = (this.trackScroll + gateSpeed * 5.2 * dt) % 1;
    this.runCycle += dt * (turbo ? 16 : 12);

    // Subtle footstep dust puffs
    this.dustAccum += dt;
    if (this.dustAccum >= (turbo ? 0.12 : 0.22) && this.hopTimer <= 0) {
      this.dustAccum = 0;
      this.spawnDust(this.playerX, PLAYER_Y + 30, turbo ? 2 : 1);
    }

    // Spring-damper lane switch
    const targetX = projectLane(this.playerLane, 1).x;
    const force = (targetX - this.playerX) * 300 - this.playerVx * 23;
    this.playerVx += force * dt;
    this.playerX += this.playerVx * dt;

    if (this.hopTimer > 0) this.hopTimer = Math.max(0, this.hopTimer - dt);
    if (this.stumbleTimer > 0) this.stumbleTimer = Math.max(0, this.stumbleTimer - dt);
    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - dt);
    if (this.flashOverlay) {
      this.flashOverlay.alpha = Math.max(0, this.flashOverlay.alpha - dt * 2.2);
      if (this.flashOverlay.alpha <= 0) this.flashOverlay = null;
    }
    if (this.feedbackBanner) {
      this.feedbackBanner.timer -= dt;
      if (this.feedbackBanner.timer <= 0) this.feedbackBanner = null;
    }

    // Advance active gate
    if (this.gate) {
      this.gate.z += gateSpeed * dt;

      if (!this.gate.resolved && this.gate.z >= 0.96) {
        this.resolveGate(this.gate);
      }
      if (this.gate && this.gate.z >= 1.16) {
        this.gate = null;
        this.nextGateDelay = 0.18;
      }
    } else {
      this.nextGateDelay -= dt;
      if (this.nextGateDelay <= 0) {
        this.spawnNextGate();
      }
    }

    // Particles & floating texts
    this.particles = this.particles.filter((p) => {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 240 * dt;
      p.rot += p.vrot * dt;
      return p.life > 0;
    });
    this.floatingTexts = this.floatingTexts.filter((ft) => {
      ft.life -= dt;
      ft.y -= 44 * dt;
      return ft.life > 0;
    });

    this.hudAccum += dt;
    if (this.hudAccum >= 0.14) {
      this.hudAccum = 0;
      this.emitHud();
    }
  }

  private resolveGate(gate: ActiveGate) {
    gate.resolved = true;
    const isCorrect = this.playerLane === gate.correctLane;
    gate.hitCorrect = isCorrect;
    const hitPos = projectLane(this.playerLane, 1);

    if (isCorrect) {
      const nextStreak = this.streak + 1;
      this.streak = nextStreak;
      this.maxStreak = Math.max(this.maxStreak, nextStreak);
      this.gatesCleared++;
      this.stageCleared++;

      const mult = nextStreak >= 10 ? 3 : nextStreak >= 5 ? 2 : 1;
      const pts = 100 * mult;
      this.score += pts;
      this.hopTimer = 0.36;
      this.flashOverlay = { color: mult >= 2 ? '#F5B041' : '#1D7A68', alpha: 0.16 };

      pochaAudio.playServe(mult >= 2, this.soundEnabled);
      pochaAudio.setBgmTurbo(nextStreak >= 5, this.soundEnabled);
      koreanAudio.speak(gate.item.ttsText);

      this.spawnConfetti(hitPos.x, PLAYER_Y - 26, mult >= 2 ? '#F5B041' : '#1D7A68', 18);
      this.addFloatingText(
        hitPos.x,
        PLAYER_Y - 72,
        mult >= 2 ? `+${pts} TURBO ${mult}×!` : `+${pts}`,
        mult >= 2 ? '#F5B041' : '#6EE7D8'
      );
      this.feedbackBanner = {
        text: `${gate.item.korean} (${gate.item.correctLabel}) · ${gate.item.english}`,
        isError: false,
        timer: 1.6,
      };

      const goal = RUNNER_STAGE_META[this.stage].goal;
      if (goal !== null && this.stageCleared >= goal && this.stage < 4) {
        this.stage = (this.stage + 1) as RunnerStage;
        this.stageCleared = 0;
        this.refillStageQueue();
        this.flashOverlay = { color: '#F5B041', alpha: 0.28 };
        pochaAudio.playLevelUp(this.soundEnabled);
        this.addFloatingText(
          LOGICAL_W / 2,
          250,
          `STAGE ${this.stage} · ${RUNNER_STAGE_META[this.stage].name}!`,
          '#F5B041'
        );
      }
    } else {
      this.streak = 0;
      pochaAudio.setBgmTurbo(false, this.soundEnabled);
      this.lives = Math.max(0, this.lives - 1);
      this.stumbleTimer = 0.48;
      this.screenShake = 0.34;
      this.flashOverlay = { color: '#D94832', alpha: 0.28 };
      this.missedMap.set(gate.item.id, gate.item);

      pochaAudio.playBurn(this.soundEnabled);
      this.spawnConfetti(hitPos.x, PLAYER_Y - 20, '#D94832', 14);
      this.addFloatingText(hitPos.x, PLAYER_Y - 72, 'WRONG PATH! -1 ♥', '#FF7A66');
      this.feedbackBanner = {
        text: `Correct: ${gate.item.breakdown}`,
        isError: true,
        timer: 2.6,
      };

      if (this.lives <= 0) {
        this.phase = 'gameover';
        pochaAudio.stopBgm();
      }
    }

    this.emitHud();
  }

  private spawnDust(x: number, y: number, count: number) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 14,
        y,
        vx: (Math.random() - 0.5) * 30,
        vy: -15 - Math.random() * 25,
        life: 0.28,
        maxLife: 0.28,
        size: 3 + Math.random() * 2.5,
        color: this.streak >= 5 ? 'rgba(245, 176, 65, 0.7)' : 'rgba(226, 232, 240, 0.35)',
        shape: 'circle',
        rot: 0,
        vrot: 0,
      });
    }
  }

  private spawnConfetti(x: number, y: number, primary: string, count: number) {
    const palette = [primary, '#FFFFFF', '#F5B041'];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 70 + Math.random() * 155;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 70,
        life: 0.45 + Math.random() * 0.3,
        maxLife: 0.75,
        size: 3.5 + Math.random() * 3.5,
        color: palette[i % palette.length],
        shape: i % 2 === 0 ? 'rect' : 'circle',
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 12,
      });
    }
  }

  private addFloatingText(x: number, y: number, text: string, color: string) {
    this.floatingTexts.push({ x, y, text, color, life: 1.0, maxLife: 1.0 });
  }

  private emitHud() {
    this.onHud({
      phase: this.phase,
      stage: this.stage,
      stageProgress: this.stageCleared,
      stageGoal: RUNNER_STAGE_META[this.stage].goal,
      score: this.score,
      streak: this.streak,
      maxStreak: this.maxStreak,
      lives: this.lives,
      maxLives: this.maxLives,
      gatesCleared: this.gatesCleared,
      turboActive: this.streak >= 5,
      missedItems: Array.from(this.missedMap.values()).slice(0, 4),
    });
  }

  // ================= PRODUCTION CANVAS ART =================
  private render() {
    const ctx = this.ctx;
    ctx.save();

    if (this.screenShake > 0) {
      const mag = this.screenShake * 16;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    const turbo = this.streak >= 5;

    // 1. Tunnel Background Gradient + Warm Vanishing Point Glow
    const bgGrad = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
    bgGrad.addColorStop(0, '#0C0D12');
    bgGrad.addColorStop(0.32, turbo ? '#1A141E' : '#141720');
    bgGrad.addColorStop(1, '#1A1C24');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    // Vanishing point station light halo
    const horizonGlow = ctx.createRadialGradient(
      LOGICAL_W / 2,
      HORIZON_Y + 8,
      10,
      LOGICAL_W / 2,
      HORIZON_Y + 12,
      200
    );
    horizonGlow.addColorStop(
      0,
      turbo ? 'rgba(245, 176, 65, 0.28)' : 'rgba(29, 122, 104, 0.24)'
    );
    horizonGlow.addColorStop(1, 'rgba(20, 23, 32, 0)');
    ctx.fillStyle = horizonGlow;
    ctx.fillRect(0, HORIZON_Y - 120, LOGICAL_W, 280);

    // 2. Perspective Subway Tunnel Walls & Rushing Side Pillars
    const topHalfW = TOP_HALF_W;
    const botHalfW = BOT_HALF_W;

    // Side tiled walls
    ctx.fillStyle = '#181B24';
    ctx.beginPath();
    ctx.moveTo(0, HORIZON_Y);
    ctx.lineTo(LOGICAL_W / 2 - topHalfW, HORIZON_Y);
    ctx.lineTo(LOGICAL_W / 2 - botHalfW, LOGICAL_H);
    ctx.lineTo(0, LOGICAL_H);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(LOGICAL_W, HORIZON_Y);
    ctx.lineTo(LOGICAL_W / 2 + topHalfW, HORIZON_Y);
    ctx.lineTo(LOGICAL_W / 2 + botHalfW, LOGICAL_H);
    ctx.lineTo(LOGICAL_W, LOGICAL_H);
    ctx.closePath();
    ctx.fill();

    // Rushing subway pillars & Line-2 green wall stripes
    for (let i = 0; i < 6; i++) {
      const z = ((i / 6) + this.trackScroll / 6) % 1;
      const eased = z * z * 0.58 + z * 0.42;
      const y = HORIZON_Y + eased * (LOGICAL_H - HORIZON_Y);
      const halfW = topHalfW + eased * (botHalfW - topHalfW);
      const pillarW = 4 + eased * 18;
      const pillarH = 26 + eased * 95;

      // Left & Right metro pillars
      ctx.fillStyle = `rgba(38, 43, 56, ${0.35 + eased * 0.65})`;
      ctx.fillRect(LOGICAL_W / 2 - halfW - pillarW, y - pillarH, pillarW, pillarH);
      ctx.fillRect(LOGICAL_W / 2 + halfW, y - pillarH, pillarW, pillarH);

      // Line 2 emerald accent band on pillars
      ctx.fillStyle = turbo
        ? `rgba(245, 176, 65, ${0.4 + eased * 0.5})`
        : `rgba(29, 122, 104, ${0.45 + eased * 0.5})`;
      ctx.fillRect(LOGICAL_W / 2 - halfW - pillarW, y - pillarH * 0.52, pillarW, 3 + eased * 5);
      ctx.fillRect(LOGICAL_W / 2 + halfW, y - pillarH * 0.52, pillarW, 3 + eased * 5);
    }

    // 3. Perspective Track Bed
    const floorGrad = ctx.createLinearGradient(0, HORIZON_Y, 0, LOGICAL_H);
    floorGrad.addColorStop(0, '#1B1E27');
    floorGrad.addColorStop(1, '#262A36');
    ctx.fillStyle = floorGrad;
    ctx.beginPath();
    ctx.moveTo(LOGICAL_W / 2 - topHalfW, HORIZON_Y);
    ctx.lineTo(LOGICAL_W / 2 + topHalfW, HORIZON_Y);
    ctx.lineTo(LOGICAL_W / 2 + botHalfW, LOGICAL_H);
    ctx.lineTo(LOGICAL_W / 2 - botHalfW, LOGICAL_H);
    ctx.closePath();
    ctx.fill();

    // Active Lane Luminous Track Carpet
    const laneGlow = ctx.createLinearGradient(0, HORIZON_Y, 0, LOGICAL_H);
    laneGlow.addColorStop(0, 'rgba(29, 122, 104, 0)');
    laneGlow.addColorStop(
      1,
      turbo ? 'rgba(245, 176, 65, 0.16)' : 'rgba(29, 122, 104, 0.18)'
    );
    ctx.fillStyle = laneGlow;
    ctx.beginPath();
    if (this.playerLane === 0) {
      ctx.moveTo(LOGICAL_W / 2 - topHalfW, HORIZON_Y);
      ctx.lineTo(LOGICAL_W / 2, HORIZON_Y);
      ctx.lineTo(LOGICAL_W / 2, LOGICAL_H);
      ctx.lineTo(LOGICAL_W / 2 - botHalfW, LOGICAL_H);
    } else {
      ctx.moveTo(LOGICAL_W / 2, HORIZON_Y);
      ctx.lineTo(LOGICAL_W / 2 + topHalfW, HORIZON_Y);
      ctx.lineTo(LOGICAL_W / 2 + botHalfW, LOGICAL_H);
      ctx.lineTo(LOGICAL_W / 2, LOGICAL_H);
    }
    ctx.closePath();
    ctx.fill();

    // Rushing Railroad Ties
    for (let i = 0; i < 10; i++) {
      const z = ((i / 10) + this.trackScroll / 10) % 1;
      const eased = z * z * 0.58 + z * 0.42;
      const y = HORIZON_Y + eased * (LOGICAL_H - HORIZON_Y);
      const halfW = topHalfW + eased * (botHalfW - topHalfW);
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.04 + eased * 0.12})`;
      ctx.lineWidth = 1.5 + eased * 2.5;
      ctx.beginPath();
      ctx.moveTo(LOGICAL_W / 2 - halfW + 8, y);
      ctx.lineTo(LOGICAL_W / 2 + halfW - 8, y);
      ctx.stroke();
    }

    // Metallic Twin Rails inside each lane
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.25)';
    ctx.lineWidth = 2;
    [-0.68, -0.32, 0.32, 0.68].forEach((offset) => {
      ctx.beginPath();
      ctx.moveTo(LOGICAL_W / 2 + topHalfW * offset, HORIZON_Y);
      ctx.lineTo(LOGICAL_W / 2 + botHalfW * offset, LOGICAL_H);
      ctx.stroke();
    });

    // Yellow Tactile Safety Platform Lines on Outer Edges
    ctx.strokeStyle = '#EAB308';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(LOGICAL_W / 2 - topHalfW, HORIZON_Y);
    ctx.lineTo(LOGICAL_W / 2 - botHalfW, LOGICAL_H);
    ctx.moveTo(LOGICAL_W / 2 + topHalfW, HORIZON_Y);
    ctx.lineTo(LOGICAL_W / 2 + botHalfW, LOGICAL_H);
    ctx.stroke();

    // Center Lane Divider
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 12]);
    ctx.beginPath();
    ctx.moveTo(LOGICAL_W / 2, HORIZON_Y);
    ctx.lineTo(LOGICAL_W / 2, LOGICAL_H);
    ctx.stroke();
    ctx.setLineDash([]);

    // Turbo Speed Lines at Viewport Edges
    if (turbo) {
      ctx.strokeStyle = 'rgba(245, 176, 65, 0.26)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 8; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const yOff = ((i * 77 + this.elapsed * 520) % 340) + HORIZON_Y;
        ctx.beginPath();
        ctx.moveTo(LOGICAL_W / 2 + side * (220 + (i % 3) * 14), yOff);
        ctx.lineTo(LOGICAL_W / 2 + side * (245 + (i % 3) * 14), yOff + 42);
        ctx.stroke();
      }
    }

    // 4. Overhead Seoul Metro LCD Signboard
    this.drawMetroSignboard(ctx, turbo);

    // 5. Rushing 2-Path Fluttering Banner Flags
    if (this.gate && this.gate.z <= 1.12) {
      const leftPos = projectLane(0, this.gate.z);
      const rightPos = projectLane(1, this.gate.z);
      this.drawPathFlag(ctx, leftPos.x, leftPos.y, leftPos.scale, this.gate.leftLabel, 'LEFT');
      this.drawPathFlag(ctx, rightPos.x, rightPos.y, rightPos.scale, this.gate.rightLabel, 'RIGHT');
    }

    // 6. Animated Seoul Traveller Character
    this.drawRunner(ctx, turbo);

    // 7. Confetti & Dust Particles
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.shape === 'rect') {
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 8. Floating Popups
    for (const ft of this.floatingTexts) {
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.fillStyle = ft.color;
      ctx.font = '700 16px Inter, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;

    // 9. Screen Impact Flash Overlay
    if (this.flashOverlay) {
      ctx.fillStyle = this.flashOverlay.color;
      ctx.globalAlpha = this.flashOverlay.alpha;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      ctx.globalAlpha = 1;
    }

    // 10. Bottom Feedback Banner
    if (this.feedbackBanner) {
      ctx.fillStyle = this.feedbackBanner.isError
        ? 'rgba(217, 72, 50, 0.95)'
        : 'rgba(15, 16, 21, 0.92)';
      this.roundRect(ctx, 32, LOGICAL_H - 38, LOGICAL_W - 64, 28, 8);
      ctx.fill();
      ctx.strokeStyle = this.feedbackBanner.isError
        ? 'rgba(255,255,255,0.25)'
        : 'rgba(29, 122, 104, 0.6)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '600 12px "Noto Sans KR", Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(this.feedbackBanner.text, LOGICAL_W / 2, LOGICAL_H - 20);
    }

    ctx.restore();
  }

  private drawMetroSignboard(ctx: CanvasRenderingContext2D, turbo: boolean) {
    // Ceiling suspension rods
    ctx.fillStyle = '#334155';
    ctx.fillRect(118, 0, 5, 22);
    ctx.fillRect(LOGICAL_W - 123, 0, 5, 22);

    // Metallic Sign Casing
    ctx.fillStyle = '#0D0E14';
    this.roundRect(ctx, 68, 18, LOGICAL_W - 136, 132, 14);
    ctx.fill();
    ctx.strokeStyle = turbo ? '#F5B041' : '#334155';
    ctx.lineWidth = 2;
    this.roundRect(ctx, 68, 18, LOGICAL_W - 136, 132, 14);
    ctx.stroke();

    // Seoul Metro Line 2 Green Top Accent Band
    ctx.fillStyle = turbo ? '#F5B041' : '#1D7A68';
    this.roundRect(ctx, 70, 20, LOGICAL_W - 140, 26, 12);
    ctx.fill();
    ctx.fillRect(70, 34, LOGICAL_W - 140, 12);

    // Circular Line Badge "2"
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(92, 33, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = turbo ? '#141413' : '#1D7A68';
    ctx.font = '800 11px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('2', 92, 33.5);

    ctx.fillStyle = turbo ? '#141413' : '#FFFFFF';
    ctx.font = '700 10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`SEOUL METRO · STAGE ${this.stage}`, 108, 33.5);

    ctx.textAlign = 'right';
    ctx.fillText('TAP SIGN FOR AUDIO', LOGICAL_W - 84, 33.5);
    ctx.textBaseline = 'alphabetic';

    if (this.gate) {
      // Glowing Hangul Target
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 50px "Noto Sans KR", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.gate.item.korean, LOGICAL_W / 2, 98);
      ctx.textBaseline = 'alphabetic';

      // Subtle Gate Proximity Progress Bar
      const barW = 220;
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      this.roundRect(ctx, LOGICAL_W / 2 - barW / 2, 136, barW, 4, 2);
      ctx.fill();
      ctx.fillStyle = turbo ? '#F5B041' : '#6EE7D8';
      this.roundRect(
        ctx,
        LOGICAL_W / 2 - barW / 2,
        136,
        barW * Math.min(1, this.gate.z),
        4,
        2
      );
      ctx.fill();
    }
  }

  private drawPathFlag(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    scale: number,
    label: string,
    side: 'LEFT' | 'RIGHT'
  ) {
    const wave = Math.sin(this.elapsed * 9 + (side === 'LEFT' ? 0 : 1.5)) * 2.5;
    const accent = side === 'LEFT' ? '#D94832' : '#1D7A68';

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 6, 62, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Brushed Steel Gate Arch Posts
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(-58, -82, 6, 88);
    ctx.fillRect(52, -82, 6, 88);
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(-57, -82, 2, 88);
    ctx.fillRect(53, -82, 2, 88);

    // Fluttering Banner Flag
    ctx.save();
    ctx.translate(0, wave);
    ctx.fillStyle = '#FAF8F5';
    this.roundRect(ctx, -60, -78, 120, 56, 10);
    ctx.fill();

    ctx.strokeStyle = accent;
    ctx.lineWidth = 3.5;
    this.roundRect(ctx, -60, -78, 120, 56, 10);
    ctx.stroke();

    // Top color ribbon
    ctx.fillStyle = accent;
    ctx.fillRect(-58, -76, 116, 12);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 8px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(side === 'LEFT' ? '◀ LEFT PATH' : 'RIGHT PATH ▶', 0, -67);

    // Crisp Pronunciation Reading
    ctx.fillStyle = '#141413';
    ctx.font = label.length > 8 ? '700 15px monospace' : '700 21px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, -42);
    ctx.textBaseline = 'alphabetic';
    ctx.restore();

    ctx.restore();
  }

  private drawRunner(ctx: CanvasRenderingContext2D, turbo: boolean) {
    const bob = Math.abs(Math.sin(this.runCycle)) * 6.5;
    const hopOffset = this.hopTimer > 0 ? Math.sin((this.hopTimer / 0.36) * Math.PI) * 32 : 0;
    const lean = Math.max(-0.24, Math.min(0.24, this.playerVx * 0.0005));
    const stumbleTilt = this.stumbleTimer > 0 ? Math.sin(this.stumbleTimer * 35) * 0.28 : 0;
    const x = this.playerX;
    const y = PLAYER_Y - bob - hopOffset;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(lean + stumbleTilt);

    // Turbo golden aura under runner
    if (turbo) {
      const aura = ctx.createRadialGradient(0, 12, 4, 0, 12, 46);
      aura.addColorStop(0, 'rgba(245, 176, 65, 0.45)');
      aura.addColorStop(1, 'rgba(245, 176, 65, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 12, 46, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.beginPath();
    ctx.ellipse(0, 34 + bob + hopOffset, 24, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Swinging Arms
    const armSwing = Math.sin(this.runCycle) * 10;
    ctx.strokeStyle = '#D94832';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-16, -8);
    ctx.lineTo(-22, 6 - armSwing * 0.6);
    ctx.moveTo(16, -8);
    ctx.lineTo(22, 6 + armSwing * 0.6);
    ctx.stroke();

    // Pumping Legs
    const legSwing = Math.sin(this.runCycle) * 10;
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 7.5;
    ctx.beginPath();
    ctx.moveTo(-7, 10);
    ctx.lineTo(-9, 26 + legSwing);
    ctx.moveTo(7, 10);
    ctx.lineTo(9, 26 - legSwing);
    ctx.stroke();

    // Crisp White Sneakers with Persimmon Sole
    ctx.fillStyle = '#FFFFFF';
    this.roundRect(ctx, -15, 24 + legSwing, 12, 6, 3);
    ctx.fill();
    this.roundRect(ctx, 3, 24 - legSwing, 12, 6, 3);
    ctx.fill();

    // Traveller Parka Jacket
    ctx.fillStyle = this.stumbleTimer > 0 ? '#991B1B' : '#D94832';
    this.roundRect(ctx, -18, -18, 36, 32, 11);
    ctx.fill();

    // Fluttering Scarf Tail
    const scarfWave = Math.sin(this.runCycle * 1.2) * 5;
    ctx.strokeStyle = '#F5B041';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(6, -15);
    ctx.quadraticCurveTo(18 + scarfWave, -12, 24 + scarfWave, -2);
    ctx.stroke();

    // Celadon Travel Backpack with Pocket
    ctx.fillStyle = '#1D7A68';
    this.roundRect(ctx, -14, -12, 28, 24, 7);
    ctx.fill();
    ctx.fillStyle = '#145C4E';
    this.roundRect(ctx, -10, -2, 20, 10, 4);
    ctx.fill();
    ctx.fillStyle = '#F5B041';
    ctx.fillRect(-6, -4, 12, 2.5);

    // Head + Beanie + Pom-pom
    ctx.fillStyle = '#FDE68A';
    ctx.beginPath();
    ctx.arc(0, -29, 13, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#141413';
    ctx.beginPath();
    ctx.arc(0, -32, 13.5, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-13.5, -33, 27, 4);

    // Beanie pom-pom bouncing slightly
    ctx.fillStyle = '#F5B041';
    ctx.beginPath();
    ctx.arc(0, -47 - Math.abs(Math.cos(this.runCycle)) * 2, 4.5, 0, Math.PI * 2);
    ctx.fill();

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
