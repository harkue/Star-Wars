/**
 * 数值模拟器
 * 用法：npm run simulate [-- --stage 1-1] [-- --ship falcon] [-- --runs 20]
 *
 * PRD §16.4：用配置表批量跑模拟，输出各关卡理论通关时长、星级达成率。
 * 模拟使用确定性随机数（固定 seed），结果可复现。
 *
 * 模拟中的"玩家"采用简单策略：
 * - 保持与最近敌人的中点位置（躲避 + 保持输出距离）
 * - 优先射击最近的敌人
 * - 能量足够时释放技能
 */
import { loadConfig, getTargetUnitConfig } from '../src/config/index.ts';
import { BattleWorld } from '../src/core/battle/world.ts';
import type { BattleInput } from '../src/core/battle/world.ts';
import type { TargetUnit } from '../src/core/battle/entities.ts';
import { SCREEN } from '../src/core/types.ts';

const config = loadConfig();

// ── 参数解析 ──────────────────────────────────────────────
const args = process.argv.slice(2);
function arg(name: string): string | undefined {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
}

const targetStage = arg('stage');
const targetShip = arg('ship');
const runCount = Number(arg('runs') ?? 20);

// ── 模拟玩家策略 ──────────────────────────────────────────
interface SimResult {
  stageId: string;
  shipId: string;
  victory: boolean;
  elapsed: number;
  kills: number;
  graze: number;
  damageTaken: number;
  targetHpRatio?: number;
  failReason?: string;
}

/** 当前分段的闸门守卫是否仍存活 */
function gateBlocked(world: BattleWorld, segments: number): boolean {
  const current = Math.floor(world.traverseProgress * segments);
  let blocked = false;
  world.enemies.forEach((e) => {
    if (e.alive && e.gateSegment === current) blocked = true;
  });
  return blocked;
}

/** 关卡 ID 转可比较序号，避免 1-10 被字符串排序排到 1-2 之前 */
function stageNumber(stageId: string): number {
  const [chapter, index] = stageId.split('-').map(Number);
  return (chapter ?? 0) * 100 + (index ?? 0);
}

/** 按 PRD 附录 A.5 的玩家成长曲线取得当前星域 DPS 倍率 */
function dpsGrowthFor(stage: { id: string; region: string }): number {
  const current = stageNumber(stage.id);
  for (const entry of config.playerDpsGrowth) {
    if (entry.stageRange === stage.region) return entry.multiplier;
    const [from, to] = entry.stageRange.split('~');
    if (!from || !to) continue;
    if (current >= stageNumber(from) && current <= stageNumber(to)) {
      return entry.multiplier;
    }
  }
  return 1;
}

function simulate(
  stageId: string,
  shipId: string,
  seed: number,
): SimResult {
  const stage = config.stages.get(stageId)!;
  const diff = config.difficulty.get(stage.difficultyKey)!;
  const baseShip = config.ships.get(shipId)!;
  const growth = dpsGrowthFor(stage);
  const ship =
    growth === 1
      ? baseShip
      : {
          ...baseShip,
          armor: Math.round(baseShip.armor * growth),
          shield: Math.round(baseShip.shield * growth),
          mainGun: {
            ...baseShip.mainGun,
            damage: baseShip.mainGun.damage * growth,
          },
        };
  const segments = Math.max(1, Number(stage.objective.params.segments ?? 1));

  // 目标单位
  let targetUnit: TargetUnit | undefined;
  const unitCfg = getTargetUnitConfig(config, stage);
  if (unitCfg) {
    targetUnit = {
      kind: 'targetUnit',
      alive: true,
      x: SCREEN.width / 2,
      y: stage.objective.type === 'escort' ? 1400 : 700,
      hp: unitCfg.hp,
      maxHp: unitCfg.hp,
      shield: unitCfg.shield,
      maxShield: unitCfg.shield,
      radius: unitCfg.radius,
      speed: unitCfg.speed,
      pathT: 0,
      unitType: stage.objective.type === 'escort' ? 'escort' : 'hold',
      noDamageTimer: 0,
      timeSinceDamage: 99,
      shieldRegen: unitCfg.shieldRegen,
      shieldRegenDelay: 2,
    };
  }

  const world = new BattleWorld({
    ship,
    stage,
    enemyConfigs: config.enemies,
    bossConfigs: config.bosses,
    enemyHpMultiplier: diff.hpMultiplier,
    enemyDamageMultiplier: diff.damageMultiplier,
    enemyBulletSpeedMultiplier: diff.bulletSpeedMultiplier,
    enemyCountMultiplier: diff.countMultiplier,
    targetUnit,
    targetUnitAttack: config.targetUnitAttack,
    timeLimit: stage.timeLimit,
    windPush: Number(stage.objective.params.windPushSpeed ?? 0),
    eliteKillTimeBonus: Number(stage.objective.params.eliteKillTimeBonus ?? 0),
    rngSeed: seed,
  });

  const dt = 1 / 60;
  const maxSeconds = 300;
  let frames = 0;
  const maxFrames = maxSeconds / dt;

  const input: BattleInput = { moveX: 0, moveY: 0, skillPressed: false };

  while (!world.finished && frames < maxFrames) {
    // 策略：横向对准最近敌人（主炮垂直向上，必须对位），纵向保持输出距离
    let nearestX = SCREEN.width / 2;
    let nearestY = 900;
    let bestDist = Infinity;
    world.enemies.forEach((e) => {
      const d = Math.hypot(e.x - world.player.x, e.y - world.player.y);
      if (d < bestDist) {
        bestDist = d;
        nearestX = e.x;
        nearestY = e.y;
      }
    });

    // 纵向：保持与敌人一定距离，太近则后退
    const desiredGap = 300;
    const isVerticalStage =
      stage.objective.type === 'traverse' || stage.objective.type === 'extract';
    let targetY = Math.max(
      SCREEN.playerAreaTop + 80,
      Math.min(SCREEN.playerAreaBottom, nearestY + desiredGap),
    );

    // 纵向推进类关卡：主动向上推进到目标点（不做相对计算，避免振荡）
    if (isVerticalStage) {
      // 目标点为走廊最上端，与 traverseProgress 达 100% 的条件一致
      targetY = Number(stage.objective.params.corridorTopY ?? 60) + 20;
    }

    // 横向：优先对准最近敌人，其次躲避敌弹
    let dx = nearestX - world.player.x;
    let avoidX = 0;
    let closestBulletDist = Infinity;
    world.enemyBullets.forEach((b) => {
      const d = Math.hypot(b.x - world.player.x, b.y - world.player.y);
      if (d < closestBulletDist && d < 150) {
        closestBulletDist = d;
        // 敌弹逼近时向反方向侧移
        avoidX = b.x > world.player.x ? -1 : 1;
      }
    });

    // 躲避权重高于对位（避免撞死），但不完全放弃对位
    // 注意：avoidX 是 -1/1 的方向量，需与 dx 同量纲缩放，否则会压制纵向推进
    if (Math.abs(avoidX) > 0) {
      dx = dx * 0.45 + avoidX * 60;
    }

    let dy = targetY - world.player.y;

    // 纵向推进类关卡：闸门未清时退回战斗站位，清掉守卫后再推进
    if (isVerticalStage) {
      const done = world.traverseProgress >= 1;
      const blocked = !done && gateBlocked(world, segments);
      if (blocked) {
        // 与守卫保持输出距离，避免贴脸碰撞
        targetY = Math.max(
          SCREEN.playerAreaTop + 80,
          Math.min(SCREEN.playerAreaBottom, nearestY + 300),
        );
        const combatY = targetY - world.player.y;
        const len = Math.hypot(dx, combatY);
        if (len > 12) {
          input.moveX = Math.max(-1, Math.min(1, dx / len));
          input.moveY = Math.max(-1, Math.min(1, combatY / len));
        } else {
          input.moveX = 0;
          input.moveY = 0;
        }
      } else {
        input.moveX = Math.max(-1, Math.min(1, dx * 0.3));
        input.moveY = done ? 0 : -1;
      }
      input.skillPressed = false;
      if (world.player.skillCooldown <= 0 && bestDist < 400) {
        world.activateSkill();
      }
      world.update(dt, input);
      frames += 1;
      continue;
    }

    const len = Math.hypot(dx, dy);
    if (len > 12) {
      dx /= len;
      dy /= len;
    } else {
      dx = 0;
      dy = 0;
    }

    input.moveX = Math.max(-1, Math.min(1, dx));
    input.moveY = Math.max(-1, Math.min(1, dy));
    input.skillPressed = false;

    // 技能：冷却完毕且附近有敌人时释放
    if (world.player.skillCooldown <= 0 && bestDist < 400) {
      world.activateSkill();
    }

    world.update(dt, input);
    frames += 1;
  }

  const o = world.outcome;
  return {
    stageId,
    shipId,
    victory: o?.victory ?? false,
    elapsed: o?.elapsed ?? maxSeconds,
    kills: o?.kills ?? 0,
    graze: o?.graze ?? 0,
    damageTaken: o?.damageTaken ?? 0,
    targetHpRatio: o?.targetHpRatio,
    failReason: o?.failReason,
  };
}

// ── 批量执行 ──────────────────────────────────────────────
// V1.0 可遭遇的 5 舰全部纳入平衡（#60）：titan 解锁绑定 galaxy-1（V1.5），仅做配置校验
const ships = targetShip
  ? [targetShip]
  : ['falcon', 'anvil', 'swift', 'thor', 'shade'];
const stages = targetStage ? [targetStage] : config.stageOrder;

interface Agg {
  wins: number;
  times: number[];
  kills: number[];
  graze: number[];
  damage: number[];
  targetRatio: number[];
  failReasons: Map<string, number>;
}

const results: { stageId: string; shipId: string; agg: Agg }[] = [];

for (const stageId of stages) {
  const stage = config.stages.get(stageId)!;
  for (const shipId of ships) {
    const agg: Agg = {
      wins: 0,
      times: [],
      kills: [],
      graze: [],
      damage: [],
      targetRatio: [],
      failReasons: new Map(),
    };
    for (let i = 0; i < runCount; i++) {
      const r = simulate(stageId, shipId, 1000 + i);
      if (r.victory) agg.wins += 1;
      else {
        const reason = r.failReason ?? 'unknown';
        agg.failReasons.set(reason, (agg.failReasons.get(reason) ?? 0) + 1);
      }
      agg.times.push(r.elapsed);
      agg.kills.push(r.kills);
      agg.graze.push(r.graze);
      agg.damage.push(r.damageTaken);
      if (r.targetHpRatio !== undefined) agg.targetRatio.push(r.targetHpRatio);
    }
    results.push({ stageId, shipId, agg });

    const avg = (a: number[]) =>
      a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0;
    const winRate = (agg.wins / runCount) * 100;
    const avgTime = avg(agg.times);
    const expected = config.difficulty.get(stage.difficultyKey)!.expectedDuration;
    const timeDiff = expected > 0 ? ((avgTime - expected) / expected) * 100 : 0;

    // 时长容差 ±50%（期望值取全舰种均值，重装/高速舰固有节奏差异，PRD §A.8.1 理论值）
    const status =
      winRate >= 80 && Math.abs(timeDiff) <= 50 ? 'OK  ' : winRate >= 50 ? 'WARN' : 'BAD ';

    console.log(
      `${status} ${stageId.padEnd(5)} ${stage.name.padEnd(6)} ${shipId.padEnd(7)} ` +
        `胜率 ${winRate.toFixed(0).padStart(3)}%  ` +
        `用时 ${avgTime.toFixed(0).padStart(3)}s (期望 ${expected}s, ${timeDiff >= 0 ? '+' : ''}${timeDiff.toFixed(0)}%)  ` +
        `击杀 ${avg(agg.kills).toFixed(0).padStart(3)}  ` +
        `擦弹 ${avg(agg.graze).toFixed(0).padStart(4)}  ` +
        `承伤 ${avg(agg.damage).toFixed(0).padStart(4)}` +
        (agg.targetRatio.length
          ? `  目标余量 ${(avg(agg.targetRatio) * 100).toFixed(0)}%`
          : ''),
    );

    if (agg.failReasons.size > 0) {
      const detail = [...agg.failReasons.entries()]
        .map(([k, v]) => `${k}×${v}`)
        .join(', ');
      console.log(`      失败原因: ${detail}`);
    }
  }
}

// ── 汇总 ──────────────────────────────────────────────────
console.log('');
const totalRuns = results.length * runCount;
const totalWins = results.reduce((s, r) => s + r.agg.wins, 0);
console.log(`模拟完成：${results.length} 个组合 × ${runCount} 次 = ${totalRuns} 局`);
console.log(`总体胜率 ${((totalWins / totalRuns) * 100).toFixed(1)}%`);

// V6.0 A：按星区分层胜率报告（太阳系 ≥90% 引导 / 近域 80–90% / 银河 70–85% / 深空·界外 60–85%）
// V7.0：界外与深空同档——威胁由新敌人行为谱系（批次 B）承载，不以纯数值加压
const REGION_BANDS: Record<string, [number, number]> = {
  solar: [90, 100],
  near: [80, 90],
  galaxy: [70, 85],
  void: [60, 80],
  beyond: [60, 85],
};
const byRegion = new Map<string, { wins: number; runs: number; bad: string[] }>();
for (const r of results) {
  const stage = config.stages.get(r.stageId)!;
  const region = stage.region;
  const entry = byRegion.get(region) ?? { wins: 0, runs: 0, bad: [] };
  entry.wins += r.agg.wins;
  entry.runs += runCount;
  if (entry.bad.length < 6) entry.bad.push(r.stageId);
  byRegion.set(region, entry);
}
console.log('');
console.log('按星区分层胜率（V6.0 A 难度曲线目标）:');
for (const region of ['solar', 'near', 'galaxy', 'void', 'beyond']) {
  const e = byRegion.get(region);
  if (!e || !e.runs) continue;
  const rate = (e.wins / e.runs) * 100;
  const [lo, hi] = REGION_BANDS[region]!;
  const status = rate >= lo && rate <= hi ? 'OK  ' : rate > hi ? 'EASY' : 'HARD';
  console.log(
    `  ${status} ${region.padEnd(7)} 胜率 ${rate.toFixed(1).padStart(5)}% (目标 ${lo}–${hi}%)`,
  );
}

// 列出需要关注的关卡
const problems = results.filter((r) => {
  const winRate = (r.agg.wins / runCount) * 100;
  return winRate < 80;
});
if (problems.length > 0) {
  console.log('');
  console.log('胜率不足 80% 的组合（需调平衡）:');
  for (const p of problems) {
    const winRate = (p.agg.wins / runCount) * 100;
    const reasons = [...p.agg.failReasons.entries()].map(([k, v]) => `${k}×${v}`).join(', ');
    console.log(`  ${p.stageId} / ${p.shipId}: ${winRate.toFixed(0)}%  ${reasons}`);
  }
}
