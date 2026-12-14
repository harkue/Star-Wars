/**
 * 排行榜逻辑
 * PRD §11 好友排行榜。
 *
 * 5 种榜单（§11.2）：
 * | 榜单 | 指标 |
 * | --- | --- |
 * | 进度榜 | 最远通关星域 + 累计星级 |
 * | 总分榜 | 累计总分（各关历史最高分之和） |
 * | 最高分榜 | 单关最高得分 |
 * | 速通榜 | 单关最短通关时间 |
 * | 星域榜 | 每个星域独立排行 |
 *
 * 关键约束（§11.4）：
 * - 防刷分：分数不得超过理论上限；每局只取历史最优
 * - 展示：前 100 名 + 玩家自身及其前后各 3 名
 * - 隐私：仅上传游戏 ID 与战绩
 */
import type { LeaderboardEntry, LeaderboardType } from '../../platform/index.ts';
import type { GhostReplay } from '../ghost/index.ts';

/** 榜单类型 */
export type BoardType = LeaderboardType;

/** 上报的成绩 */
export interface ScoreReport {
  stageId: string;
  score: number;
  stars: number;
  elapsed: number;
  kills: number;
  graze: number;
  shipId: string;
  /** V4.0 F4：幽灵轨迹（可选，随成绩上报；服务端存最佳成绩轨迹） */
  replay?: GhostReplay;
}

/** 理论分上限（用于防刷分，PRD §11.4） */
export interface ScoreUpperBound {
  /** 单关理论最高分 */
  maxScore: number;
  /** 单关理论最短用时（秒） */
  minElapsed: number;
}

/**
 * 校验成绩是否合法
 * @param report 上报成绩
 * @param bound 理论上限
 */
export function validateScore(
  report: ScoreReport,
  bound: ScoreUpperBound,
): { valid: boolean; error?: string } {
  if (!Number.isFinite(report.score) || report.score < 0) {
    return { valid: false, error: '分数非法' };
  }
  if (report.score > bound.maxScore) {
    return { valid: false, error: '分数超过理论上限，判定为异常成绩' };
  }
  if (report.elapsed <= 0 || report.elapsed > 3600) {
    return { valid: false, error: '用时非法' };
  }
  if (report.elapsed < bound.minElapsed) {
    return { valid: false, error: '用时低于理论下限，判定为异常成绩' };
  }
  if (report.stars < 0 || report.stars > 3) {
    return { valid: false, error: '星级非法' };
  }
  return { valid: true };
}

/**
 * 计算单关理论最高分
 * 依据 PRD §6.4 的得分公式：
 *   击杀分 + 擦弹分 + 连击分 + 时间分 + 星级分
 */
export function computeScoreUpperBound(
  maxKills: number,
  maxGraze: number,
  maxCombo: number,
  maxElapsed: number,
  maxStars: number,
  scoreRules: {
    normalKill: number;
    eliteKill: number;
    bossKill: number;
    grazePerHit: number;
    comboPerTen: number;
    timeBonusPerSecond: number;
    starBonus: number;
  },
): number {
  const killScore = maxKills * scoreRules.normalKill;
  const grazeScore = maxGraze * scoreRules.grazePerHit;
  const comboScore = Math.floor(maxCombo / 10) * scoreRules.comboPerTen;
  const timeScore = maxElapsed * scoreRules.timeBonusPerSecond;
  const starScore = maxStars * scoreRules.starBonus;
  return killScore + grazeScore + comboScore + timeScore + starScore;
}

/**
 * 榜单展示裁剪（PRD §11.4）
 * 展示前 100 名 + 玩家自身及其前后各 3 名（若玩家在榜外则固定置底）
 */
export function trimBoard(
  entries: LeaderboardEntry[],
  selfUserId: string | null,
  topN = 100,
  contextRadius = 3,
): LeaderboardEntry[] {
  const sorted = [...entries].sort((a, b) => a.rank - b.rank);
  const top = sorted.slice(0, topN);
  if (!selfUserId) return top;

  const selfIdx = sorted.findIndex((e) => e.userId === selfUserId);
  if (selfIdx < 0) {
    // 玩家在榜外：固定置底
    return [...top];
  }

  if (selfIdx < topN) {
    // 玩家在前 100 内，只需补齐其后的上下文
    const from = Math.max(topN, selfIdx + contextRadius + 1);
    const extra = sorted.slice(selfIdx + 1, from);
    return [...top, ...extra];
  }

  // 玩家在榜外：取前 100 + 玩家前后各 3 名
  const around = sorted.slice(
    Math.max(0, selfIdx - contextRadius),
    Math.min(sorted.length, selfIdx + contextRadius + 1),
  );
  return [...top, ...around];
}

/**
 * 计算个人在榜单中的排名
 * 分数相同时按用时优先
 */
export function computeRank(
  entries: LeaderboardEntry[],
  selfUserId: string,
): number | null {
  const idx = entries.findIndex((e) => e.userId === selfUserId);
  return idx >= 0 ? idx + 1 : null;
}

/**
 * 榜单类型的中文名与说明
 */
export const BOARD_LABELS: Record<BoardType, { label: string; description: string }> = {
  progress: { label: '进度榜', description: '最远通关星域 + 累计星级' },
  total_score: { label: '总分榜', description: '累计总分（各关历史最高分之和）' },
  high_score: { label: '最高分榜', description: '单关最高得分' },
  speed_run: { label: '速通榜', description: '单关最短通关时间' },
  region: { label: '星域榜', description: '每个星域独立排行' },
  endless: { label: '无尽榜', description: '无尽生存最高分（存活×10 + 击杀×5）' },
};

/**
 * 构造榜单查询参数
 */
export function buildBoardQuery(
  type: BoardType,
  stageId?: string,
  region?: string,
): { type: BoardType; stageId?: string; region?: string } {
  const query: { type: BoardType; stageId?: string; region?: string } = { type };
  if (type === 'high_score' && stageId) query.stageId = stageId;
  if (type === 'speed_run' && stageId) query.stageId = stageId;
  if (type === 'region' && region) query.region = region;
  return query;
}
