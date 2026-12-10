/**
 * 成就系统（V4.0 F1）
 *
 * PRD §19 F1：一次性长期收集（与每日挑战区分，§18.3），
 * 分组：战斗 / 收集 / 养成 / 日常；完成即点亮，奖励可领取。
 *
 * 进度两类来源：
 * - 事件型：战斗结算时 recordBattleResult 更新累计统计（擦弹/击杀/无伤关/使用舰船）
 * - 推导型：buildAchievementViews 直接从存档推导（首通/星区/图鉴/突破/签到连续）
 *
 * 数值配置：config/achievements.json（由 npm run sync:config 编译到 data.ts）。
 */
import { achievementsData } from '../../config/data.ts';
import { loadConfig } from '../../config/index.ts';
import type { SaveData } from '../save/index.ts';
import { CURRENCY_NAMES } from '../shop/index.ts';

/** 成就条件 */
export interface AchievementCondition {
  type:
    | 'first_clear'
    | 'zone_clear'
    | 'no_damage'
    | 'boss_kill'
    | 'graze_total'
    | 'kill_total'
    | 'ship_all'
    | 'enemy_all'
    | 'boss_all'
    | 'breakthrough_tier'
    | 'ship_use_count'
    | 'signin_streak'
    | 'daily_perfect_streak'
    | 'weekly_streak';
  /** 指定关卡（first_clear / no_damage） */
  stageId?: string;
  /** 星区前缀（zone_clear：near / galaxy / void） */
  zone?: string;
  /** 阈值（graze_total / kill_total / ship_use_count） */
  count?: number;
  /** 突破阶位（breakthrough_tier） */
  tier?: number;
  /** 连续天数（signin_streak / daily_perfect_streak） */
  days?: number;
  /** 连续周数（weekly_streak） */
  weeks?: number;
}

/** 成就定义 */
export interface AchievementDef {
  id: string;
  group: 'battle' | 'collect' | 'growth' | 'daily';
  title: string;
  description: string;
  condition: AchievementCondition;
  rewards: Record<string, number>;
}

/** 成就视图（界面渲染用） */
export interface AchievementView {
  id: string;
  group: AchievementDef['group'];
  title: string;
  description: string;
  /** 进度文本（如 3/1000 或 已完成） */
  progressText: string;
  /** 进度数值（用于进度条） */
  progress: number;
  /** 满进度 */
  target: number;
  /** 是否已完成 */
  completed: boolean;
  /** 是否已领取 */
  claimed: boolean;
  /** 奖励文案 */
  rewardsText: string;
}

/** 读取成就配置（兼容 { achievements: [] } 包装与裸数组） */
export function loadAchievements(): AchievementDef[] {
  const raw = achievementsData as unknown as Partial<AchievementDef[]> & { achievements?: AchievementDef[] };
  return raw.achievements ?? (raw as unknown as AchievementDef[]);
}

/** 分组顺序（界面展示用） */
export const ACHIEVEMENT_GROUPS: { id: AchievementDef['group']; label: string }[] = [
  { id: 'battle', label: '战斗' },
  { id: 'collect', label: '收集' },
  { id: 'growth', label: '养成' },
  { id: 'daily', label: '日常' },
];

/** 战斗结算结果（成就进度来源） */
export interface BattleAchievementResult {
  stageId: string;
  victory: boolean;
  damageTaken: number;
  graze: number;
  kills: number;
  shipId: string;
}

/** 奖励文案（币800 金50 晶2 碎10 券3） */
function rewardsText(rewards: Record<string, number>): string {
  const parts: string[] = [];
  for (const [key, val] of Object.entries(rewards)) {
    if (!val) continue;
    parts.push(`${CURRENCY_NAMES[key as keyof typeof CURRENCY_NAMES] ?? key} ×${val}`);
  }
  return parts.join('　');
}

/** 推导上下文（从存档与配置汇总） */
interface AchievementContext {
  cleared: Set<string>;
  noDamageStages: Set<string>;
  bossKills: Set<string>;
  shipsUsed: string[];
  totalGraze: number;
  totalKills: number;
  enemyTotal: number;
  bossTotal: number;
  /** 已解锁舰船数（存档记录） */
  shipTotal: number;
  /** 配置舰船总数 */
  shipConfigured: number;
  maxBreakthrough: number;
  signinStreak: number;
  dailyPerfectStreak: number;
}

function buildContext(save: SaveData): AchievementContext {
  const config = loadConfig();
  const cleared = new Set(
    Object.entries(save.stages)
      .filter(([, p]) => p.cleared)
      .map(([id]) => id),
  );
  const stats = save.stats;
  const maxBreakthrough = Object.values(save.ships).reduce(
    (m, rec) => Math.max(m, rec.breakthrough ?? 0),
    0,
  );
  return {
    cleared,
    noDamageStages: new Set(stats.noDamageStages),
    bossKills: new Set(save.collection.bosses),
    shipsUsed: stats.shipsUsed,
    totalGraze: stats.totalGraze,
    totalKills: stats.totalKills,
    enemyTotal: config.enemies.size,
    bossTotal: config.bosses.size,
    // 已解锁舰船数（存档记录按解锁实体化）vs 配置舰船总数
    shipTotal: Object.keys(save.ships).length,
    shipConfigured: config.ships.size,
    maxBreakthrough,
    signinStreak: save.signin.streakDays,
    dailyPerfectStreak: save.daily.perfectStreak,
  };
}

/** 会话层覆盖项（内存态状态，如周挑战不落盘） */
export interface AchievementOverrides {
  /** 周挑战连续周数（会话内存态） */
  weeklyStreak?: number;
}

/** 组装成就视图（界面渲染用） */
export function buildAchievementViews(
  save: SaveData,
  overrides: AchievementOverrides = {},
): AchievementView[] {
  const ctx = buildContext(save);
  const claimed = new Set(save.achievements.claimed);
  return loadAchievements().map((def) => {
    const c = def.condition;
    let progress = 0;
    let target = 1;
    let progressText = '';

    switch (c.type) {
      case 'first_clear':
        progress = ctx.cleared.has(c.stageId ?? '') ? 1 : 0;
        progressText = progress ? '已完成' : '未完成';
        break;
      case 'zone_clear': {
        const prefix = `${c.zone ?? ''}-`;
        progress = [...ctx.cleared].some((id) => id.startsWith(prefix)) ? 1 : 0;
        progressText = progress ? '已完成' : '未完成';
        break;
      }
      case 'no_damage':
        progress = ctx.noDamageStages.has(c.stageId ?? '') ? 1 : 0;
        progressText = progress ? '已完成' : '未完成';
        break;
      case 'boss_kill':
        progress = ctx.bossKills.size > 0 ? 1 : 0;
        progressText = progress ? '已完成' : '未完成';
        break;
      case 'graze_total':
        target = c.count ?? 0;
        progress = Math.min(ctx.totalGraze, target);
        progressText = `${progress}/${target}`;
        break;
      case 'kill_total':
        target = c.count ?? 0;
        progress = Math.min(ctx.totalKills, target);
        progressText = `${progress}/${target}`;
        break;
      case 'ship_all':
        progress = ctx.shipTotal >= ctx.shipConfigured ? 1 : 0;
        progressText = `${ctx.shipTotal}/${ctx.shipConfigured}`;
        break;
      case 'enemy_all':
        progress = save.collection.enemies.length >= ctx.enemyTotal ? 1 : 0;
        progressText = `${save.collection.enemies.length}/${ctx.enemyTotal}`;
        break;
      case 'boss_all':
        progress = save.collection.bosses.length >= ctx.bossTotal ? 1 : 0;
        progressText = `${save.collection.bosses.length}/${ctx.bossTotal}`;
        break;
      case 'breakthrough_tier':
        progress = ctx.maxBreakthrough >= (c.tier ?? 0) ? 1 : 0;
        progressText = `最高突破 Lv${ctx.maxBreakthrough}`;
        break;
      case 'ship_use_count':
        target = c.count ?? 0;
        progress = Math.min(ctx.shipsUsed.length, target);
        progressText = `${ctx.shipsUsed.length}/${target}`;
        break;
      case 'signin_streak':
        target = c.days ?? 0;
        progress = Math.min(ctx.signinStreak, target);
        progressText = `${ctx.signinStreak}/${target} 天`;
        break;
      case 'daily_perfect_streak':
        target = c.days ?? 0;
        progress = Math.min(ctx.dailyPerfectStreak, target);
        progressText = `${ctx.dailyPerfectStreak}/${target} 天`;
        break;
      case 'weekly_streak': {
        target = c.weeks ?? 0;
        const streak = overrides.weeklyStreak ?? 0;
        progress = Math.min(streak, target);
        progressText = `${streak}/${target} 周`;
        break;
      }
    }

    return {
      id: def.id,
      group: def.group,
      title: def.title,
      description: def.description,
      progressText,
      progress,
      target,
      completed: progress >= target,
      claimed: claimed.has(def.id),
      rewardsText: rewardsText(def.rewards),
    };
  });
}

/**
 * 战斗结算推进成就进度（累计统计写回存档，调用方负责 flush）
 * 仅胜利时累计；无伤通关记录 noDamageStages；使用舰船记入 shipsUsed。
 */
export function recordBattleResult(save: SaveData, result: BattleAchievementResult): void {
  if (!result.victory) return;
  const stats = save.stats;
  stats.totalGraze += result.graze;
  stats.totalKills += result.kills;
  if (!stats.shipsUsed.includes(result.shipId)) stats.shipsUsed.push(result.shipId);
  if (result.damageTaken <= 0 && !stats.noDamageStages.includes(result.stageId)) {
    stats.noDamageStages.push(result.stageId);
  }
}

/**
 * 领取成就奖励（标记领取并返回奖励，货币入账由会话层负责）
 * 校验：成就存在 → 未领取 → 已完成 → 标记。
 */
export function claimAchievement(
  save: SaveData,
  id: string,
  overrides: AchievementOverrides = {},
): { success: boolean; error?: string; rewards?: Record<string, number> } {
  const def = loadAchievements().find((a) => a.id === id);
  if (!def) return { success: false, error: '成就不存在' };
  if (save.achievements.claimed.includes(id)) {
    return { success: false, error: '奖励已领取' };
  }
  const view = buildAchievementViews(save, overrides).find((v) => v.id === id);
  if (!view?.completed) return { success: false, error: '成就尚未达成' };

  save.achievements.claimed.push(id);
  return { success: true, rewards: def.rewards };
}

/** 成就进度汇总（主菜单红点：存在可领取奖励） */
export function unclaimedAchievementCount(
  save: SaveData,
  overrides: AchievementOverrides = {},
): number {
  return buildAchievementViews(save, overrides)
    .filter((v) => v.completed && !v.claimed)
    .length;
}
