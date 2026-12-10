/**
 * 赛季通行证（V4.0 F2）
 *
 * PRD §19 F2：周期 6–8 周（配置 seasonLengthDays=42），免费轨 + 付费轨双轨奖励。
 * 推进：通关 / 每日挑战全达成 / 活动兑换产出赛季经验。
 * 赛季切换：旧赛季未领付费轨奖励折星币入账，进度重置。
 *
 * 数值配置：config/battle-pass.json（由 npm run sync:config 编译到 data.ts）。
 */
import { battlePassData } from '../../config/data.ts';
import type { SaveData } from '../save/index.ts';
import { EVENTS, track } from '../analytics/index.ts';

/** 单级奖励 */
export interface PassLevelReward {
  level: number;
  rewards: Record<string, number>;
}

/** 通行证配置 */
export interface BattlePassConfig {
  passPrice: number;
  expPerBattle: number;
  expPerDailyPerfect: number;
  expPerEventExchange: number;
  maxLevel: number;
  baseExpPerLevel: number;
  expGrowthPerLevel: number;
  freeTrack: PassLevelReward[];
  paidTrack: PassLevelReward[];
  seasonLengthDays: number;
  seasonName: string;
}

/** 通行证存档状态 */
export interface BattlePassSave {
  /** 当前赛季 ID（赛季起始日期 YYYY-MM-DD） */
  seasonId: string;
  /** 当前等级 */
  level: number;
  /** 当前等级内累计经验 */
  exp: number;
  /** 是否购买付费轨 */
  paid: boolean;
  /** 免费轨已领取的最高连续等级 */
  claimedFree: number;
  /** 付费轨已领取的最高连续等级 */
  claimedPaid: number;
}

/** 通行证视图（界面渲染用） */
export interface BattlePassView {
  seasonId: string;
  seasonName: string;
  level: number;
  maxLevel: number;
  /** 当前等级内经验进度 0..1 */
  levelProgress: number;
  /** 距下一级所需经验（满级为 0） */
  expToNext: number;
  paid: boolean;
  /** 免费轨奖励（含领取状态） */
  freeTrack: { level: number; rewards: Record<string, number>; claimed: boolean; affordable: boolean }[];
  /** 付费轨奖励（含领取状态） */
  paidTrack: { level: number; rewards: Record<string, number>; claimed: boolean }[];
  /** 通行证价格（星币） */
  passPrice: number;
}

/** 读取通行证配置 */
export function loadBattlePassConfig(): BattlePassConfig {
  return battlePassData as unknown as BattlePassConfig;
}

/** 默认通行证存档 */
export function createBattlePassState(seasonId: string): BattlePassSave {
  return { seasonId, level: 1, exp: 0, paid: false, claimedFree: -1, claimedPaid: -1 };
}

/** 计算某日期所属赛季 ID（42 天周期；赛季边界按北京时间日期，锚点 2026-01-05） */
export function seasonIdOf(date: Date, lengthDays = loadBattlePassConfig().seasonLengthDays): string {
  const DAY = 24 * 3600 * 1000;
  // 锚点：北京时间 2026-01-05 00:00 对应的 UTC 时刻
  const anchor = Date.UTC(2026, 0, 4, 16);
  // 统一转成北京时间再取整，避免 ±8h 偏移跨天
  const shifted = date.getTime() + 8 * 3600 * 1000 - anchor;
  const index = Math.floor(shifted / (lengthDays * DAY));
  const startBeijing = anchor + index * lengthDays * DAY + 8 * 3600 * 1000;
  const start = new Date(startBeijing);
  return `${start.getUTCFullYear()}-${String(start.getUTCMonth() + 1).padStart(2, '0')}-${String(start.getUTCDate()).padStart(2, '0')}`;
}

/** 升到指定累计经验所需的等级（1 基） */
export function levelForExp(totalExp: number, cfg: BattlePassConfig = loadBattlePassConfig()): number {
  let level = 1;
  let need = cfg.baseExpPerLevel;
  let remaining = totalExp;
  while (level < cfg.maxLevel) {
    if (remaining < need) break;
    remaining -= need;
    level += 1;
    need += cfg.expGrowthPerLevel;
  }
  return level;
}

/** 当前等级升到下一级所需经验（满级返回 0） */
export function expToNextLevel(level: number, cfg: BattlePassConfig = loadBattlePassConfig()): number {
  if (level >= cfg.maxLevel) return 0;
  return cfg.baseExpPerLevel + (level - 1) * cfg.expGrowthPerLevel;
}

/** 赛季切换结算：旧赛季未领付费轨奖励折星币（PRD §19 F2 结算规则） */
function settleOldSeason(save: SaveData, old: BattlePassSave, cfg: BattlePassConfig): number {
  let refundedStarCoin = 0;
  for (const entry of cfg.paidTrack) {
    if (entry.level > old.claimedPaid && old.level >= entry.level) {
      const starCoin = entry.rewards.starCoin ?? 0;
      refundedStarCoin += Math.round(starCoin * 0.5);
    }
  }
  if (refundedStarCoin > 0) save.currencies.starCoin += refundedStarCoin;
  return refundedStarCoin;
}

/** 确保赛季状态（跨赛季自动结算并重启） */
export function ensureBattlePassSeason(
  save: SaveData,
  now: Date = new Date(),
  cfg: BattlePassConfig = loadBattlePassConfig(),
): BattlePassSave {
  if (!save.battlePass || save.battlePass.seasonId === '') {
    save.battlePass = createBattlePassState(seasonIdOf(now, cfg.seasonLengthDays));
    return save.battlePass;
  }
  const current = seasonIdOf(now, cfg.seasonLengthDays);
  if (save.battlePass.seasonId === current) return save.battlePass;

  // 跨赛季：结算旧赛季未领付费奖励（折星币），重置进度
  settleOldSeason(save, save.battlePass, cfg);
  save.battlePass = createBattlePassState(current);
  return save.battlePass;
}

/** 推进赛季经验（自动升档） */
export function addBattlePassExp(save: SaveData, amount: number): void {
  const bp = ensureBattlePassSeason(save);
  const cfg = loadBattlePassConfig();
  const needAt = (lv: number): number => cfg.baseExpPerLevel + (lv - 1) * cfg.expGrowthPerLevel;
  // 累计经验口径：exp 为当前等级内经验；跨级时结转
  let exp = bp.exp + amount;
  let level = bp.level;
  while (level < cfg.maxLevel && exp >= needAt(level)) {
    exp -= needAt(level);
    level += 1;
  }
  if (level >= cfg.maxLevel) {
    level = cfg.maxLevel;
    exp = 0;
  }
  bp.level = level;
  bp.exp = exp;
}

/** 通关推进（结算调用；amount 缺省取配置值） */
export function addBattleExp(save: SaveData, amount = loadBattlePassConfig().expPerBattle): void {
  addBattlePassExp(save, amount);
}

/** 每日挑战全达成推进 */
export function addDailyPerfectExp(save: SaveData): void {
  addBattlePassExp(save, loadBattlePassConfig().expPerDailyPerfect);
}

/** 活动兑换推进 */
export function addExchangeExp(save: SaveData): void {
  addBattlePassExp(save, loadBattlePassConfig().expPerEventExchange);
}

/** 组装通行证视图（界面渲染用） */
export function buildBattlePassView(save: SaveData): BattlePassView {
  const cfg = loadBattlePassConfig();
  const bp = ensureBattlePassSeason(save);
  const needAt = (lv: number): number => cfg.baseExpPerLevel + (lv - 1) * cfg.expGrowthPerLevel;
  const expToNext = bp.level >= cfg.maxLevel ? 0 : needAt(bp.level) - bp.exp;

  const track = (
    list: PassLevelReward[],
    claimedIndex: number,
  ): { level: number; rewards: Record<string, number>; claimed: boolean; affordable: boolean }[] =>
    list.map((entry, index) => ({
      level: entry.level,
      rewards: entry.rewards,
      claimed: index <= claimedIndex,
      // 可领：等级达成且按条目顺序连续（索引 <= claimedIndex + 1）
      affordable: index <= claimedIndex + 1 && entry.level <= bp.level,
    }));

  return {
    seasonId: bp.seasonId,
    seasonName: cfg.seasonName.replace('{seasonId}', bp.seasonId),
    level: bp.level,
    maxLevel: cfg.maxLevel,
    levelProgress: expToNext === 0 ? 1 : 1 - expToNext / needAt(bp.level),
    expToNext,
    paid: bp.paid,
    freeTrack: track(cfg.freeTrack, bp.claimedFree),
    paidTrack: track(cfg.paidTrack, bp.claimedPaid).map((e) => ({
      level: e.level,
      rewards: e.rewards,
      claimed: e.claimed,
    })),
    passPrice: cfg.passPrice,
  };
}

/** 购买通行证（星币扣减，调用方负责 flush） */
export function purchasePass(save: SaveData): { success: boolean; error?: string } {
  const cfg = loadBattlePassConfig();
  const bp = ensureBattlePassSeason(save);
  if (bp.paid) return { success: false, error: '已购买本赛季通行证' };
  if (save.currencies.starCoin < cfg.passPrice) {
    return { success: false, error: '星币不足' };
  }
  save.currencies.starCoin -= cfg.passPrice;
  bp.paid = true;
  track(EVENTS.EVENT_SKIN_PURCHASE, { kind: 'battle_pass', seasonId: bp.seasonId });
  return { success: true };
}

/** 领取轨道奖励（按配置条目顺序连续；付费轨需已购买） */
export function claimPassLevel(
  save: SaveData,
  level: number,
  track: 'free' | 'paid',
): { success: boolean; error?: string; rewards?: Record<string, number> } {
  const cfg = loadBattlePassConfig();
  const bp = ensureBattlePassSeason(save);
  if (track === 'paid' && !bp.paid) return { success: false, error: '未购买通行证' };
  const claimedKey = track === 'free' ? 'claimedFree' : 'claimedPaid';
  const list = track === 'free' ? cfg.freeTrack : cfg.paidTrack;
  const entryIndex = list.findIndex((e) => e.level === level);
  if (entryIndex < 0) return { success: false, error: '奖励等级不存在' };
  if (list[entryIndex]!.level > bp.level) return { success: false, error: '等级未达成' };
  // 按配置条目顺序连续（无奖励等级自动跳过）
  if (entryIndex > 0 && entryIndex > bp[claimedKey] + 1) {
    return { success: false, error: '请先领取上一奖励等级' };
  }
  if (entryIndex <= bp[claimedKey]) return { success: false, error: '奖励已领取' };

  bp[claimedKey] = entryIndex;
  return { success: true, rewards: list[entryIndex]!.rewards };
}
