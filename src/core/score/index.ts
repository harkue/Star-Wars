/**
 * 得分与评星
 * PRD §6.4：排行榜口径的得分计算与星级评定。
 *
 * 关键约束（PRD §6.4 / §11.4）：
 * - 得分仅用于排行榜展示，不兑换任何游戏内货币
 * - 累计总分取各关历史最高分之和（防重复刷分）
 */
import type { BattleOutcome } from '../battle/world.ts';
import type { PlayerStats } from '../battle/entities.ts';
import type { StarCondition, StageConfig } from '../types.ts';

/** 击杀分系数（PRD §6.4） */
export const SCORE = {
  normalKill: 100,
  eliteKill: 500,
  bossKill: 5000,
  grazePerHit: 10,
  comboPerTen: 50,
  timeBonusPerSecond: 5,
  starBonus: 1000,
} as const;

/** 得分明细 */
export interface ScoreBreakdown {
  killScore: number;
  grazeScore: number;
  comboScore: number;
  timeScore: number;
  starBonus: number;
  total: number;
}

/** 评星结果 */
export interface StarResult {
  stars: number;
  /** 各星级条件的达成情况 */
  conditions: {
    condition: StarCondition;
    met: boolean;
    actual: number;
    required: number;
  }[];
}

/** 星级条件求值上下文 */
export interface StarContext {
  /** 是否通关（失败则一律 0 星） */
  victory: boolean;
  /** 关卡得分 */
  score: number;
  /** 通关用时（秒） */
  elapsed: number;
  /** 承受伤害 */
  damageTaken: number;
  /** 玩家最大 HP + 护盾 */
  maxHp: number;
  /** 擦弹数 */
  graze: number;
  /** 目标单位剩余血量比例（护送/防守） */
  targetHpRatio?: number;
  /** 剩余时间（撤离） */
  timeRemaining?: number;
}

/**
 * 计算关卡得分
 * 公式与 PRD §6.4 一致
 */
export function calculateStageScore(
  outcome: BattleOutcome,
  starCount: number,
): ScoreBreakdown {
  // 击杀分：普通 / 精英 / Boss 各自计数
  const normalKills = Math.max(
    0,
    outcome.kills - outcome.eliteKills - outcome.bossKills,
  );
  const killScore =
    normalKills * SCORE.normalKill +
    outcome.eliteKills * SCORE.eliteKill +
    outcome.bossKills * SCORE.bossKill;

  const grazeScore = outcome.graze * SCORE.grazePerHit;

  // 连击分：每 10 段额外 +50
  const comboScore =
    Math.floor(outcome.maxCombo / 10) * SCORE.comboPerTen;

  // 时间分：达成三星时间内的剩余时间每秒 +5
  const timeScore = Math.max(0, Math.round(outcome.elapsed)) * SCORE.timeBonusPerSecond;

  const starBonus = starCount * SCORE.starBonus;

  return {
    killScore,
    grazeScore,
    comboScore,
    timeScore,
    starBonus,
    total: killScore + grazeScore + comboScore + timeScore + starBonus,
  };
}

/**
 * 战斗中的实时得分（PRD §6.4 HUD 展示）
 *
 * 与结算口径一致，但尚未通关，因此不计星级奖励。
 */
export function calculateLiveScore(
  stats: Pick<
    PlayerStats,
    'kills' | 'eliteKills' | 'bossKills' | 'graze' | 'maxCombo'
  >,
  elapsed: number,
): number {
  return calculateStageScore(
    {
      victory: false,
      elapsed,
      kills: stats.kills,
      eliteKills: stats.eliteKills,
      bossKills: stats.bossKills,
      graze: stats.graze,
      maxCombo: stats.maxCombo,
      damageTaken: 0,
    },
    0,
  ).total;
}

/**
 * 评定星级
 * PRD §6.4：★ 完成关卡；★★ 满足时间/低损条件之一；★★★ 满足时间 + 低损 + 擦弹阈值
 *
 * 实现规则：`starConditions` 按星级顺序排列，第 N 条对应 N 星，
 * 逐级递进——达成第 N 条即得 N 星。因此：
 *   第 1 条 = clear（完成关卡）→ ★
 *   第 2 条 = time_under / low_damage 等 → ★★
 *   第 3 条 = graze_over / escort_hp_above 等 → ★★★
 * 新增星级条件只需在配置中追加，无需改动本函数。
 */
export function evaluateStars(
  stage: StageConfig,
  context: StarContext,
): StarResult {
  const conditions = stage.starConditions.map((condition) => {
    const { actual, required, met } = evaluateCondition(condition, context);
    return { condition, met, actual, required };
  });

  // 逐级递进：连续达成前 N 条才得 N 星
  let stars = 0;
  for (const c of conditions) {
    if (!c.met) break;
    stars += 1;
  }
  stars = Math.min(3, stars);

  return { stars, conditions };
}

/** 单条星级条件求值 */
function evaluateCondition(
  condition: StarCondition,
  ctx: StarContext,
): { actual: number; required: number; met: boolean } {
  switch (condition.type) {
    case 'clear':
      // 「完成关卡」= 通关；失败时该条件不达成
      return { actual: ctx.victory ? 1 : 0, required: 1, met: ctx.victory };

    case 'time_under':
      return {
        actual: Math.round(ctx.elapsed),
        required: condition.value,
        met: ctx.elapsed <= condition.value,
      };

    case 'low_damage': {
      // 承受伤害比例低于阈值（阈值 0.7 = 承伤不超过 70% 最大生命）
      const ratio = ctx.maxHp > 0 ? ctx.damageTaken / ctx.maxHp : 1;
      return {
        actual: Number(ratio.toFixed(3)),
        required: condition.value,
        met: ratio <= condition.value,
      };
    }

    case 'no_damage':
      return {
        actual: ctx.damageTaken,
        required: 0,
        met: ctx.damageTaken <= condition.value,
      };

    case 'graze_over':
      return {
        actual: ctx.graze,
        required: condition.value,
        met: ctx.graze >= condition.value,
      };

    case 'escort_hp_above':
    case 'outpost_hp_above': {
      const ratio = ctx.targetHpRatio ?? 0;
      return {
        actual: Number(ratio.toFixed(3)),
        required: condition.value,
        met: ratio >= condition.value,
      };
    }

    case 'time_remaining_over':
      return {
        actual: Math.round(ctx.timeRemaining ?? 0),
        required: condition.value,
        met: (ctx.timeRemaining ?? 0) >= condition.value,
      };

    default:
      return { actual: 0, required: condition.value, met: false };
  }
}

/**
 * 累计总分
 * PRD §11.2：各关历史最高分之和（仅取最优成绩，防重复刷分）
 */
export function calculateTotalScore(
  bestScores: Record<string, number>,
): number {
  return Object.values(bestScores).reduce((sum, v) => sum + v, 0);
}
