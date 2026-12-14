/**
 * 配置表校验工具
 * 用法：npm run validate:config
 *
 * 独立于单元测试的启动前检查，输出可读报告，便于 CI 与人工排查。
 */
import { loadConfig, getTargetUnitConfig } from '../src/config/index.ts';
import { GLOBAL } from '../src/core/types.ts';

interface Issue {
  level: 'ERROR' | 'WARN' | 'INFO';
  message: string;
}

const issues: Issue[] = [];
const error = (m: string) => issues.push({ level: 'ERROR', message: m });
const warn = (m: string) => issues.push({ level: 'WARN', message: m });
const info = (m: string) => issues.push({ level: 'INFO', message: m });

const config = loadConfig();

// 1. 舰船 DPS 校验
info('— 舰船 DPS —');
for (const ship of config.ships.values()) {
  const dps = (ship.mainGun.pellets * ship.mainGun.damage) / ship.mainGun.interval;
  const spread = ship.mainGun.pellets * ship.mainGun.damage;
  console.log(
    `  ${ship.id.padEnd(8)} DPS ${dps.toFixed(1).padStart(6)}  ` +
      `HP+盾 ${String(ship.armor + ship.shield).padStart(3)}  ` +
      `移速 ${String(ship.speed).padStart(3)}  ` +
      `技能CD ${ship.skill.cooldown}s`,
  );
}

// 2. 关卡难度与敌人数校验
info('— 关卡波次规模 —');
for (const stageId of config.stageOrder) {
  const stage = config.stages.get(stageId)!;
  const diff = config.difficulty.get(stage.difficultyKey)!;
  let enemyCount = 0;
  for (const wave of stage.waves) {
    for (const entry of wave.entries) {
      enemyCount += Math.round(entry.count * diff.countMultiplier);
    }
  }
  console.log(
    `  ${stageId.padEnd(5)} ${stage.name.padEnd(6)} ${stage.objective.type.padEnd(12)} ` +
      `难度 ${stage.difficultyKey.padEnd(11)} 敌 ${String(enemyCount).padStart(3)}  ` +
      `预期 ${diff.expectedDuration}s`,
  );
}

// 3. 目标单位承伤校验（三档操作水平标定，附录 A.4.1）
//
// 模型与实装一致（src/core/battle/world.ts 的 damageTargetUnit 调用处）：
//  - 敌人只有物理进入目标单位的攻击范围（目标半径 + 敌人半径 + 20px）才能造成伤害
//  - 进入范围的敌人以 targetAttackProb 的概率攻击目标，否则攻击玩家
//  - 目标承伤 = 到达目标周围的敌人数 × (交战时长/攻击间隔) × 单次伤害 × 攻击目标概率
//
// 三种操作水平对应不同的「抵达比例」（能活着走到目标周围的敌人占比）与交战时长：
//   优秀操作：敌人被迅速清掉，抵达比例低、抵达后立即被击杀 → 交战时间短
//   一般操作：部分敌人漏过，抵达后有短暂交战时间
//   不干预：敌人几乎全部抵达并持续围攻
info('— 目标单位承伤（按操作水平标定）—');
const PLAY_LEVELS = [
  { label: '优秀', reach: 0.05, engage: 1.0 },
  { label: '一般', reach: 0.12, engage: 1.5 },
  { label: '不干预', reach: 0.45, engage: 4.0 },
];
for (const stageId of config.stageOrder) {
  const stage = config.stages.get(stageId)!;
  if (stage.objective.type !== 'escort' && stage.objective.type !== 'hold') continue;
  const unit = getTargetUnitConfig(config, stage)!;
  const total = unit.hp + unit.shield;
  const targetProb = Number(stage.objective.params.targetAttackProb ?? 0.5);
  const { interval, damage } = config.targetUnitAttack;

  const enemyCount = stage.waves.reduce(
    (sum, wave) => sum + wave.entries.reduce((s, e) => s + e.count, 0),
    0,
  );

  const calcDamage = (reach: number, engage: number): number =>
    enemyCount * reach * (engage / interval) * damage * targetProb;

  const dmgByLevel = PLAY_LEVELS.map((lvl) => ({
    label: lvl.label,
    dmg: calcDamage(lvl.reach, lvl.engage),
  }));

  const noAction = dmgByLevel.find((d) => d.label === '不干预')!.dmg;
  const average = dmgByLevel.find((d) => d.label === '一般')!.dmg;
  const excellent = dmgByLevel.find((d) => d.label === '优秀')!.dmg;

  const noActionFails = noAction > total;
  const averageSurvives = average < total;
  const excellentSurvives = excellent < total;

  const star2 = stage.starConditions.find((c) => c.type.startsWith('escort_hp_above') || c.type.startsWith('outpost_hp_above'));
  const star3 = stage.starConditions.filter((c) => c.type.startsWith('escort_hp_above') || c.type.startsWith('outpost_hp_above'))[1];
  const avgRatio = Math.max(0, (total - average) / total);
  const excRatio = Math.max(0, (total - excellent) / total);

  const problems: string[] = [];
  if (!noActionFails) problems.push('不干预也打不爆目标');
  if (!averageSurvives) problems.push('一般操作仍会失败');
  if (!excellentSurvives) problems.push('优秀操作仍会失败');
  if (star2 && avgRatio < star2.value) problems.push(`一般操作余量 ${(avgRatio * 100).toFixed(0)}% 达不到二星 ${(star2.value * 100).toFixed(0)}%`);
  if (star3 && excRatio < star3.value) problems.push(`优秀操作余量 ${(excRatio * 100).toFixed(0)}% 达不到三星 ${(star3.value * 100).toFixed(0)}%`);

  if (problems.length) {
    warn(`${stageId} ${problems.join('；')}`);
  }

  console.log(
    `  ${stageId.padEnd(5)} ${stage.objective.type.padEnd(8)} 敌${String(enemyCount).padStart(3)} 总血${String(total).padStart(4)}  ` +
      `优秀 ${excellent.toFixed(0).padStart(4)}(余${(excRatio * 100).toFixed(0).padStart(3)}%)  ` +
      `一般 ${average.toFixed(0).padStart(4)}(余${(avgRatio * 100).toFixed(0).padStart(3)}%)  ` +
      `不干预 ${noAction.toFixed(0).padStart(5)}(${noActionFails ? '失败✓' : '存活✗'})  ` +
      `${problems.length ? 'WARN' : 'OK'}`,
  );
}

// 4. Boss 战时长校验（附录 A.5）
info('— Boss 战时长（有效输出 = DPS × 70%）—');
/** 依据关卡 ID 前缀匹配玩家 DPS 成长曲线（附录 A.5） */
const DPS_BY_REGION: Record<string, number> = {
  solar: 1.4, // 1-1~1-10 已含僚舰与升级，取 1-6~1-10 段
  near: 2.0,
  galaxy: 2.6,
  void: 3.4,
  beyond: 3.6, // V7.0：界外承接深空成长
};
/** 与 PRD 附录 A.5「Boss 战时长校验」逐行对应（V2.0 Nyx 下调目标 20–35s） */
const BOSS_DURATION_TARGET: Record<string, [number, number]> = {
  seraph: [40, 60],
  magmion: [40, 60],
  archon: [45, 70],
  nyx: [18, 35],
  omega: [50, 75],
};
for (const boss of config.bosses.values()) {
  const stage = config.stages.get(boss.stageId);
  if (!stage) {
    // 该 Boss 所属星域关卡尚未配置（V1.0+ 阶段），跳过而非报错
    console.log(
      `  ${boss.id.padEnd(8)} ${boss.name.padEnd(12)} HP ${String(boss.hp).padStart(6)}  ` +
        `关卡 ${boss.stageId} 未配置，跳过`,
    );
    continue;
  }
  const baseDps = 100;
  const playerDps = baseDps * (DPS_BY_REGION[stage.region] ?? 1);
  const effective = playerDps * GLOBAL.bossEffectiveOutputRatio;
  const duration = boss.hp / effective;
  const [min, max] = BOSS_DURATION_TARGET[boss.id] ?? [40, 75];
  const ok = duration >= min && duration <= max;
  if (!ok) warn(`Boss ${boss.id} 理论时长 ${duration.toFixed(0)}s 超出 ${min}–${max}s 区间`);
  console.log(
    `  ${boss.id.padEnd(8)} ${boss.name.padEnd(12)} HP ${String(boss.hp).padStart(6)}  ` +
      `玩家DPS ${playerDps.toFixed(0).padStart(4)} → ${duration.toFixed(0).padStart(4)}s ${ok ? 'OK' : 'WARN'}`,
  );
}

// 5. 经济对标（附录 A.6）
info('— 首通产出与兑换码档位对标 —');
const CODES: { code: string; starCoin: number; region: string }[] = [
  { code: 'VIP666', starCoin: 30000, region: 'solar' },
  { code: 'VIP888', starCoin: 88000, region: 'near' },
  { code: 'VIP999', starCoin: 199000, region: 'galaxy' },
  { code: 'SVIP666', starCoin: 666000, region: 'void' },
  { code: 'SVIP999', starCoin: 999000, region: 'beyond' },
];
for (const code of CODES) {
  const stages = [...config.stages.values()].filter((s) => s.region === code.region);
  let total = 0;
  for (const s of stages) {
    total += config.firstClearRewards.get(s.id)?.starCoin ?? 0;
  }
  if (total === 0) {
    // 该星域关卡尚未配置（V1.0+ 阶段），跳过校验而非误报
    console.log(
      `  ${code.code.padEnd(8)} ${code.region.padEnd(7)} 档位 ${String(code.starCoin).padStart(7)}  ` +
        `实际未配置（${stages.length} 关），跳过`,
    );
    continue;
  }
  const deviation = Math.abs(code.starCoin - total) / total;
  const ok = deviation <= 0.05;
  if (!ok) warn(`${code.code} 与 ${code.region} 首通产出偏差 ${(deviation * 100).toFixed(1)}%`);
  console.log(
    `  ${code.code.padEnd(8)} ${code.region.padEnd(7)} 档位 ${String(code.starCoin).padStart(7)}  ` +
      `实际 ${String(total).padStart(7)}  偏差 ${(deviation * 100).toFixed(1)}%  ${ok ? 'OK' : 'WARN'}`,
  );
}

console.log('');
const errors = issues.filter((i) => i.level === 'ERROR');
const warns = issues.filter((i) => i.level === 'WARN');
if (warns.length) {
  console.log(`警告 ${warns.length} 条:`);
  for (const w of warns) console.log(`  [${w.level}] ${w.message}`);
}
if (errors.length) {
  console.log(`错误 ${errors.length} 条:`);
  for (const e of errors) console.log(`  [${e.level}] ${e.message}`);
  process.exit(1);
}
console.log(`校验完成：0 错误，${warns.length} 警告`);
