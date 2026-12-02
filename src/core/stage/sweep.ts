/**
 * 扫荡功能
 * PRD §5.9 扫荡规则。
 *
 * 设计约束（PRD §5.9 + §11.4）：
 * - 只允许已通关的关卡扫荡
 * - 消耗 1 张扫荡券
 * - 产出按「重复挑战产出表」，且随次数衰减（前 3 次 100%，之后 ×0.6，最低 10%）
 * - 不含首通奖励（星币首通加成、图纸、稀有晶体不掉落）
 * - 扫荡不产生新成绩，不计入好友榜（防止刷分）
 * - **扫荡本身不产出扫荡券**：券只能来自战斗掉落、签到、兑换码与商店。
 *   若扫荡自产券，则「消耗 1 张券」会被抵消，扫荡次数失去上限意义。
 */
import { loadConfig } from '../../config/index.ts';
import type { SaveData } from '../save/index.ts';

/** 扫荡结果 */
export interface SweepResult {
  success: boolean;
  error?: string;
  /** 实际发放的奖励 */
  rewards: {
    starCoin: number;
    alloy: number;
    crystal: number;
    skinShard: number;
    sweepTicket: number;
  };
  /** 本次是第几次扫荡（从 1 开始） */
  sweepIndex: number;
  /** 本次的产出比例（相对满额） */
  ratio: number;
}

/**
 * 计算第 n 次扫荡的产出比例
 * 前 3 次 100%，之后每次 ×0.6，最低 10%
 */
export function sweepRatio(sweepIndex: number, cfg: {
  freeFullRuns: number;
  decayFactor: number;
  minRatio: number;
}): number {
  if (sweepIndex <= cfg.freeFullRuns) return 1;
  const decayed = cfg.decayFactor ** (sweepIndex - cfg.freeFullRuns);
  return Math.max(cfg.minRatio, decayed);
}

/**
 * 检查关卡是否可扫荡
 * @returns 不可扫荡时返回原因
 */
export function checkSweepable(
  stageId: string,
  save: SaveData,
): { ok: boolean; reason?: string } {
  const config = loadConfig();
  const stage = config.stages.get(stageId);
  if (!stage) return { ok: false, reason: '关卡不存在' };

  const progress = save.stages[stageId];
  if (!progress?.cleared) {
    return { ok: false, reason: '关卡尚未通关，无法扫荡' };
  }
  if (save.currencies.sweepTicket < 1) {
    return { ok: false, reason: '扫荡券不足' };
  }
  return { ok: true };
}

/**
 * 执行一次扫荡
 * @param save 存档（会被就地修改）
 * @returns 扫荡结果
 */
export function performSweep(stageId: string, save: SaveData): SweepResult {
  const config = loadConfig();
  const stage = config.stages.get(stageId);
  if (!stage) {
    return {
      success: false,
      error: '关卡不存在',
      rewards: emptyRewards(),
      sweepIndex: 0,
      ratio: 0,
    };
  }

  const check = checkSweepable(stageId, save);
  if (!check.ok) {
    return {
      success: false,
      error: check.reason,
      rewards: emptyRewards(),
      sweepIndex: 0,
      ratio: 0,
    };
  }

  // 扫荡次数
  const sweepIndex = (save.stages[stageId]?.sweepCount ?? 0) + 1;
  const ratio = sweepRatio(sweepIndex, config.sweep);

  // 产出基于「重复挑战产出表」，不含首通奖励
  const repeat = config.repeatRewards.get(stageId);
  const rewards = {
    starCoin: Math.floor((repeat?.starCoin ?? 0) * ratio),
    alloy: Math.floor((repeat?.alloy ?? 0) * ratio),
    // 扫荡不产出晶体与图纸（首通专属）
    crystal: 0,
    skinShard: 0,
    // 扫荡不产出扫荡券（券来自战斗掉落/签到/兑换码/商店）
    sweepTicket: 0,
  };

  // 写入存档
  save.currencies.sweepTicket -= 1;
  save.currencies.starCoin += rewards.starCoin;
  save.currencies.alloy += rewards.alloy;
  save.currencies.crystal += rewards.crystal;
  save.currencies.skinShard += rewards.skinShard;
  save.currencies.sweepTicket += rewards.sweepTicket;

  const progress = save.stages[stageId]!;
  progress.sweepCount = sweepIndex;
  // 扫荡不产生新成绩：不更新 stars / bestScore / bestTime（防刷分，PRD §11.4）

  return { success: true, rewards, sweepIndex, ratio };
}

/** 空奖励 */
function emptyRewards(): SweepResult['rewards'] {
  return {
    starCoin: 0,
    alloy: 0,
    crystal: 0,
    skinShard: 0,
    sweepTicket: 0,
  };
}

/**
 * 批量扫荡
 * @param count 扫荡次数
 */
export function performBatchSweep(
  stageId: string,
  count: number,
  save: SaveData,
): SweepResult[] {
  const results: SweepResult[] = [];
  for (let i = 0; i < count; i++) {
    const result = performSweep(stageId, save);
    results.push(result);
    if (!result.success) break;
  }
  return results;
}

/**
 * 扫荡预览（不实际执行）
 * 用于 UI 展示「下一次扫荡可得多少」
 */
export function previewSweep(
  stageId: string,
  save: SaveData,
): {
  ok: boolean;
  reason?: string;
  rewards: SweepResult['rewards'];
  ratio: number;
  nextIndex: number;
} {
  const config = loadConfig();
  const stage = config.stages.get(stageId);
  if (!stage) {
    return {
      ok: false,
      reason: '关卡不存在',
      rewards: emptyRewards(),
      ratio: 0,
      nextIndex: 0,
    };
  }

  const check = checkSweepable(stageId, save);
  const nextIndex = (save.stages[stageId]?.sweepCount ?? 0) + 1;
  const ratio = sweepRatio(nextIndex, config.sweep);
  const repeat = config.repeatRewards.get(stageId);

  return {
    ok: check.ok,
    reason: check.reason,
    rewards: {
      starCoin: Math.floor((repeat?.starCoin ?? 0) * ratio),
      alloy: Math.floor((repeat?.alloy ?? 0) * ratio),
      crystal: 0,
      skinShard: 0,
      sweepTicket: 0,
    },
    ratio,
    nextIndex,
  };
}
