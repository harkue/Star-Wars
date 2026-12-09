/**
 * 舰船突破系统（V3.0 A1）
 *
 * 晶体是纯产出货币（Boss 掉落 / 签到 / 每日挑战 / 兑换码），此前无消耗出口。
 * 本模块把晶体接入「突破」养成：消耗晶体 + 合金提升舰船突破阶位，
 * 每阶提供装甲 / 护盾 / 主炮伤害 / 技能冷却的永久加成。
 *
 * 数值配置：config/breakthrough.json（由 npm run sync:config 编译到 data.ts）。
 */
import { breakthroughData } from '../../config/data.ts';
import type { SaveData } from '../save/index.ts';
import { CURRENCY_NAMES, type Currency } from '../shop/index.ts';
import { EVENTS, track } from '../analytics/index.ts';

/** 单阶突破配置 */
export interface BreakthroughTier {
  tier: number;
  name: string;
  crystalCost: number;
  alloyCost: number;
  /** 装甲加成比例 */
  armorRatio: number;
  /** 护盾加成比例 */
  shieldRatio: number;
  /** 主炮伤害加成比例 */
  damageRatio: number;
  /** 技能冷却缩减比例 */
  skillCooldownRatio: number;
}

/** 突破配置 */
export interface BreakthroughConfig {
  maxTier: number;
  tiers: BreakthroughTier[];
}

/** 读取突破配置 */
export function getBreakthroughConfig(): BreakthroughConfig {
  return breakthroughData as unknown as BreakthroughConfig;
}

/** 查找指定阶位配置 */
export function findBreakthroughTier(tier: number): BreakthroughTier | null {
  return getBreakthroughConfig().tiers.find((t) => t.tier === tier) ?? null;
}

/** 下一阶突破的消耗（已满阶返回 null） */
export function getBreakthroughCost(currentTier: number): {
  crystal: number;
  alloy: number;
  nextTier: number;
} | null {
  const cfg = getBreakthroughConfig();
  if (currentTier >= cfg.maxTier) return null;
  const next = findBreakthroughTier(currentTier + 1);
  if (!next) return null;
  return { crystal: next.crystalCost, alloy: next.alloyCost, nextTier: next.tier };
}

/** 突破结果 */
export interface BreakthroughResult {
  success: boolean;
  error?: string;
  spent?: Partial<Record<Currency, number>>;
  tier?: number;
}

/** 突破属性加成（供 loadout 合成） */
export interface BreakthroughBonus {
  armorRatio: number;
  shieldRatio: number;
  damageRatio: number;
  skillCooldownRatio: number;
}

/** 取阶位对应的属性加成（非法阶位回退 0 阶 = 无加成） */
export function breakthroughBonus(tier: number): BreakthroughBonus {
  const t = findBreakthroughTier(tier) ?? findBreakthroughTier(0)!;
  return {
    armorRatio: t.armorRatio,
    shieldRatio: t.shieldRatio,
    damageRatio: t.damageRatio,
    skillCooldownRatio: t.skillCooldownRatio,
  };
}

/**
 * 对舰船执行突破（直接修改存档，调用方负责 flush）
 *
 * 校验顺序：舰船存在且解锁 → 未满阶 → 晶体/合金充足 → 扣款 → 升阶。
 * 任一步失败都不修改存档。
 */
export function applyBreakthrough(
  save: SaveData,
  shipId: string,
): BreakthroughResult {
  track(EVENTS.SHIP_BREAKTHROUGH_CLICK, { shipId });

  const record = save.ships[shipId];
  if (!record?.unlocked) {
    return fail('舰船未解锁');
  }
  const cost = getBreakthroughCost(record.breakthrough ?? 0);
  if (!cost) return fail('已达最高突破阶位');

  if (save.currencies.crystal < cost.crystal) {
    return fail(`${CURRENCY_NAMES.crystal}不足`);
  }
  if (save.currencies.alloy < cost.alloy) {
    return fail(`${CURRENCY_NAMES.alloy}不足`);
  }

  save.currencies.crystal -= cost.crystal;
  save.currencies.alloy -= cost.alloy;
  record.breakthrough = cost.nextTier;
  save.ships[shipId] = record;

  const result: BreakthroughResult = {
    success: true,
    spent: { crystal: cost.crystal, alloy: cost.alloy },
    tier: cost.nextTier,
  };
  track(EVENTS.SHIP_BREAKTHROUGH_RESULT, {
    shipId,
    tier: cost.nextTier,
    success: true,
  });
  return result;
}

function fail(error: string): BreakthroughResult {
  track(EVENTS.SHIP_BREAKTHROUGH_RESULT, { success: false, reason: error });
  return { success: false, error };
}
