/**
 * 无尽生存模式（V4.0 F3）
 *
 * PRD §19 F3：通关深空终章后解锁；波次无限生成、难度递增；无通关概念，死亡结算。
 * 无尽分 = 存活时长 × 10 + 击杀 × 5，独立纪录存存档（stats.endlessBest）。
 */
import type { SaveData } from '../save/index.ts';

/** 无尽纪录 */
export interface EndlessRecord {
  /** 最高无尽分 */
  score: number;
  /** 纪录对应存活秒数 */
  elapsed: number;
  /** 纪录对应击杀数 */
  kills: number;
  /** 达成波数 */
  waves: number;
}

/** 无尽分口径（PRD §19 F3） */
export function endlessScore(elapsed: number, kills: number): number {
  return Math.round(elapsed * 10 + kills * 5);
}

/** 深空终章（void-8）通关后解锁无尽模式 */
export function isEndlessUnlocked(save: SaveData): boolean {
  return save.stages['void-8']?.cleared === true;
}

/** 结算无尽模式：更新最高纪录（直接修改存档，调用方负责 flush） */
export function settleEndless(
  save: SaveData,
  result: { elapsed: number; kills: number; waves: number },
): EndlessRecord {
  const score = endlessScore(result.elapsed, result.kills);
  const best = save.stats.endlessBest;
  if (!best || score > best.score) {
    save.stats.endlessBest = { score, elapsed: Math.round(result.elapsed), kills: result.kills, waves: result.waves };
    return save.stats.endlessBest;
  }
  return best;
}

/** 无尽模式状态（界面渲染用） */
export function endlessState(save: SaveData): {
  unlocked: boolean;
  best: EndlessRecord | null;
} {
  return {
    unlocked: isEndlessUnlocked(save),
    best: save.stats.endlessBest ?? null,
  };
}
