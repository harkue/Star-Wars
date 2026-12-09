/**
 * 性能压测
 * 用法：npm run bench [-- --enemies 120] [-- --bullets 300] [-- --seconds 10]
 *
 * PRD §16.4 性能测试：同屏 120 敌 + 300 弹下的帧率、内存。
 * PRD §16.3：帧率无关（dt 驱动）、对象池化。
 *
 * 本工具在 Node 环境下压测**逻辑层**（不含渲染），
 * 用于发现逻辑瓶颈与对象分配问题；真机帧率需在 Cocos 侧另测。
 */
import { loadConfig } from '../src/config/index.ts';
import { BattleWorld } from '../src/core/battle/world.ts';
import type { BattleInput } from '../src/core/battle/world.ts';
import type { Enemy } from '../src/core/battle/entities.ts';

const args = process.argv.slice(2);
function arg(name: string, fallback: number): number {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? Number(args[i + 1]) : fallback;
}

const TARGET_ENEMIES = arg('enemies', 120);
const TARGET_BULLETS = arg('bullets', 300);
const SECONDS = arg('seconds', 10);
const DT = 1 / 60;
const ROUNDS = 20;

const config = loadConfig();
const stage = config.stages.get('1-7')!; // 木星引力井：敌舰最密集的普通关
const diff = config.difficulty.get(stage.difficultyKey)!;
const ship = config.ships.get('falcon')!;

/** 创建压测用的战斗世界 */
function makeWorld(): BattleWorld {
  return new BattleWorld({
    ship,
    stage,
    enemyConfigs: config.enemies,
    bossConfigs: config.bosses,
    enemyHpMultiplier: diff.hpMultiplier,
    enemyDamageMultiplier: diff.damageMultiplier,
    enemyBulletSpeedMultiplier: diff.bulletSpeedMultiplier,
    enemyCountMultiplier: diff.countMultiplier,
    timeLimit: null,
    rngSeed: 2024,
  });
}

/** 注入敌人（构造极限场景） */
function injectEnemies(w: BattleWorld, count: number): void {
  const t = config.enemies.get('interceptor')!;
  for (let i = 0; i < count; i++) {
    const hp = t.hp;
    const enemy: Enemy = {
      kind: 'enemy',
      alive: true,
      id: 900000 + i,
      typeId: t.id,
      x: 60 + ((i * 37) % 960),
      y: 200 + ((i * 53) % 1400),
      hp,
      maxHp: hp,
      shield: 0,
      radius: t.radius,
      speed: t.speed,
      pathT: 0.5,
      pathKind: 'hover',
      pathStart: { x: 540, y: 200 },
      pathEnd: { x: 540, y: 1600 },
      vx: 0,
      vy: 0,
      fireTimer: 1,
      fireInterval: t.fireInterval,
      fireCount: t.fireCount,
      firePattern: t.firePattern,
      bulletSpeed: t.bulletSpeed ?? 0,
      bulletDamage: t.bulletDamage,
      contactDamage: t.contactDamage,
      behavior: t.behavior,
      behaviorTimer: 0,
      behaviorPhase: 0,
      summonsMade: 0,
      stealth: false,
      stealthTimer: 0,
      warnTimer: 0,
      warnDuration: 0,
      score: t.score,
      elite: false,
      phase: 0,
      phaseThresholds: [],
      bossId: null,
      invincibleTimer: 0,
      summonTimer: 0,
      gateSegment: -1,
      lifetime: 0,
      maxLifetime: 1e9,
    };
    w.enemies.add(enemy);
  }
}

/** 注入敌方弹幕 */
function injectBullets(w: BattleWorld, count: number): void {
  for (let i = 0; i < count; i++) {
    w.enemyBullets.add({
      kind: 'enemyBullet',
      alive: true,
      x: 40 + ((i * 61) % 1000),
      y: 100 + ((i * 97) % 1600),
      vx: 0,
      vy: 180,
      radius: 10,
      damage: 10,
      gravity: 0,
      pattern: 'direct',
      life: 8,
    });
  }
}

const input: BattleInput = { moveX: 0, moveY: 0, skillPressed: false };

// ── 测量 ──────────────────────────────────────────────────
const world = makeWorld();
injectEnemies(world, TARGET_ENEMIES);
injectBullets(world, TARGET_BULLETS);

// 预热（避免 JIT 未优化导致的首帧偏差）
for (let i = 0; i < 180; i++) world.update(DT, input);

// 测量前强制 GC，避免把未回收的临时对象计入「增长」
global.gc?.();
const heapBefore = process.memoryUsage().heapUsed;
const times: number[] = [];
let peakEnemies = 0;
let peakEnemyBullets = 0;
let peakPlayerBullets = 0;

const totalFrames = Math.round((SECONDS * ROUNDS) / DT);

for (let f = 0; f < totalFrames; f++) {
  const t0 = performance.now();
  world.update(DT, input);
  times.push(performance.now() - t0);

  if (f % 30 === 0) {
    peakEnemies = Math.max(peakEnemies, world.enemies.countAlive());
    peakEnemyBullets = Math.max(peakEnemyBullets, world.enemyBullets.countAlive());
    peakPlayerBullets = Math.max(peakPlayerBullets, world.playerBullets.countAlive());
  }
}

global.gc?.();
const heapAfter = process.memoryUsage().heapUsed;

times.sort((a, b) => a - b);
const sum = times.reduce((s, v) => s + v, 0);
const mean = sum / times.length;
const p50 = times[Math.floor(times.length * 0.5)]!;
const p95 = times[Math.floor(times.length * 0.95)]!;
const p99 = times[Math.floor(times.length * 0.99)]!;
const max = times[times.length - 1]!;

console.log('=== 性能压测 ===');
console.log(`  关卡：${stage.id} ${stage.name}（敌舰最密集的普通关）`);
console.log(`  舰型：${ship.name}`);
console.log(`  目标：${TARGET_ENEMIES} 敌 + ${TARGET_BULLETS} 敌方弹`);
console.log(`  测量：${totalFrames} 帧（${SECONDS}s × ${ROUNDS} 轮）`);
console.log('');

console.log('=== 每帧耗时（逻辑层，不含渲染）===');
console.log(`  平均    ${mean.toFixed(4)} ms`);
console.log(`  中位数  ${p50.toFixed(4)} ms`);
console.log(`  P95     ${p95.toFixed(4)} ms`);
console.log(`  P99     ${p99.toFixed(4)} ms`);
console.log(`  最大    ${max.toFixed(4)} ms`);
console.log('');

console.log('=== 模拟帧率 ===');
console.log(`  逻辑层上限 ${(1000 / mean).toFixed(0)} fps`);
console.log(`  渲染预算   12 ms/帧（60fps）→ 逻辑层可用 ${(1000 / 12).toFixed(0)} fps 余量`);
console.log('');

console.log('=== 内存 ===');
const heapDelta = (heapAfter - heapBefore) / 1024 / 1024;
console.log(`  堆内存增长  ${heapDelta.toFixed(2)} MB`);
console.log(`  当前堆占用  ${(heapAfter / 1024 / 1024).toFixed(2)} MB`);
console.log('');

console.log('=== 实体峰值 ===');
console.log(`  敌人 ${peakEnemies}　敌方弹 ${peakEnemyBullets}　玩家弹 ${peakPlayerBullets}`);
console.log('');

// ── 预算对比 ──────────────────────────────────────────────
interface Budget {
  name: string;
  actual: number;
  limit: number;
  unit: string;
  digits: number;
}

const budgets: Budget[] = [
  { name: '同屏敌人', actual: peakEnemies, limit: 120, unit: '个', digits: 0 },
  { name: '同屏敌方弹', actual: peakEnemyBullets, limit: 300, unit: '发', digits: 0 },
  { name: '同屏玩家弹', actual: peakPlayerBullets, limit: 60, unit: '发', digits: 0 },
  { name: '每帧逻辑耗时 P95', actual: p95, limit: 4, unit: 'ms', digits: 4 },
  { name: '每帧逻辑耗时 最大', actual: max, limit: 8, unit: 'ms', digits: 4 },
  { name: '堆内存增长', actual: heapDelta, limit: 8, unit: 'MB', digits: 2 },
];

console.log('=== 预算对比（PRD §7.3 / §16.4）===');
let allOk = true;
for (const b of budgets) {
  const ok = b.actual <= b.limit;
  if (!ok) allOk = false;
  console.log(
    `  ${ok ? '✓' : '✗'} ${b.name.padEnd(18)} ${b.actual.toFixed(b.digits).padStart(9)} / ${b.limit} ${b.unit}`,
  );
}

console.log('');
if (allOk) {
  console.log('结论：逻辑层在 PRD 预算内 ✅');
  console.log('注：本工具不含渲染开销，真机帧率需在 Cocos 侧用性能面板另测。');
} else {
  console.log('结论：存在超预算项，需优化 ❌');
  process.exitCode = 1;
}
