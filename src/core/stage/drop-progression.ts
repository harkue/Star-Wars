/**
 * 掉落分级与保底（V3.0 A2）
 *
 * 原掉落表为静态概率：普通敌舰能量 8% / 弹药 12% / 星币 30%，皮肤碎片 3%。
 * 本模块提供两项成长：
 * - 星区加成：越靠后的星区，普通掉落概率越高（config/drop-progression.json）
 * - 稀有保底：连续未掉皮肤碎片时逐次提高概率，掉出后清零；计数跨关持久化
 */
import { dropProgressionData } from '../../config/data.ts';

/** 稀有掉落保底配置 */
export interface RareDropConfig {
  baseChance: number;
  pityKills: number;
  bonusPerKill: number;
}

/** 掉落分级配置 */
export interface DropProgressionConfig {
  regionBonus: Record<string, number>;
  rareDrops: Record<string, RareDropConfig>;
}

/** 读取配置 */
export function getDropProgressionConfig(): DropProgressionConfig {
  return dropProgressionData as unknown as DropProgressionConfig;
}

/** 星区对应的普通掉落概率加成（未知星区回退 0） */
export function regionDropBonus(region: string): number {
  return getDropProgressionConfig().regionBonus[region] ?? 0;
}

/** 计算稀有掉落当前概率：基础值 + 保底计数加成（上限 1） */
export function rareDropChance(item: string, pityCount: number): number {
  const cfg = getDropProgressionConfig().rareDrops[item];
  if (!cfg) return 0;
  const capped = Math.min(Math.max(0, pityCount), cfg.pityKills);
  return Math.min(1, cfg.baseChance + capped * cfg.bonusPerKill);
}

/** 保底上限（达到后概率封顶，但仍为概率掉落而非必掉） */
export function pityLimit(item: string): number {
  return getDropProgressionConfig().rareDrops[item]?.pityKills ?? 0;
}
