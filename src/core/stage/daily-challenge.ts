/**
 * 每日挑战
 * PRD §18.2 每日挑战。
 *
 * 规则要点：
 * - 每日 3 个任务，按玩家进度匹配难度
 * - 自然日重置（UTC+8），未完成作废
 * - 连续达成全部 3 个任务，第二天难度档位 +1
 * - 难度档位按玩家已通关的最高关卡索引划分，奖励系数 1.0 / 1.3 / 1.6 / 2.0
 */
import { loadConfig } from '../../config/index.ts';
import type { ShipId } from '../types.ts';

/** 任务类型 */
export type DailyTaskType =
  | 'clear_stage' // 通关指定关卡
  | 'condition' // 达成指定条件
  | 'use_ship'; // 使用指定舰船

/** 条件类型 */
export type DailyConditionType =
  | 'graze_over' // 单局擦弹数
  | 'no_damage' // 单局无伤
  | 'kill_count' // 累计击杀
  | 'combo_over'; // 单局最高连击

/** 挑战任务 */
export interface DailyTask {
  id: string;
  type: DailyTaskType;
  /** 目标参数：关卡 ID / 条件类型 / 舰型 ID */
  target: string;
  /** 条件阈值 */
  threshold: number;
  /** 当前进度 */
  progress: number;
  completed: boolean;
  claimed: boolean;
  rewards: { starCoin: number; alloy: number; crystal: number; skinShard: number };
  /** 展示用文案 */
  title: string;
}

/** 每日挑战状态 */
export interface DailyChallengeState {
  /** 挑战日期（YYYY-MM-DD，UTC+8） */
  date: string;
  tasks: DailyTask[];
  /** 连续达成全部任务的天数 */
  perfectStreak: number;
  /** 难度档位 1–4 */
  tier: number;
  /** 本周挑战完成情况 */
  weekly: {
    /** 连续完成周数 */
    streak: number;
    /** 本周任务 */
    task: DailyTask | null;
    claimed: boolean;
  };
}

/** 难度档位与奖励系数（PRD §18.2） */
export const DIFFICULTY_TIERS = [
  { tier: 1, multiplier: 1.0, label: '初级', maxStageIndex: 3 },
  { tier: 2, multiplier: 1.3, label: '进阶', maxStageIndex: 6 },
  { tier: 3, multiplier: 1.6, label: '困难', maxStageIndex: 9 },
  { tier: 4, multiplier: 2.0, label: '专家', maxStageIndex: Number.MAX_SAFE_INTEGER },
] as const;

/** 任务模板 */
interface TaskTemplate {
  type: DailyTaskType;
  target: string;
  threshold: number;
  title: string;
  baseRewards: { starCoin: number; alloy: number; crystal: number; skinShard: number };
}

/** 条件任务模板池 */
const CONDITION_TEMPLATES: TaskTemplate[] = [
  {
    type: 'condition',
    target: 'graze_over',
    threshold: 30,
    title: '单局擦弹 ≥ 30 次',
    baseRewards: { starCoin: 600, alloy: 40, crystal: 0, skinShard: 0 },
  },
  {
    type: 'condition',
    target: 'graze_over',
    threshold: 50,
    title: '单局擦弹 ≥ 50 次',
    baseRewards: { starCoin: 900, alloy: 60, crystal: 0, skinShard: 2 },
  },
  {
    type: 'condition',
    target: 'no_damage',
    threshold: 1,
    title: '单局无伤通关',
    baseRewards: { starCoin: 1200, alloy: 80, crystal: 2, skinShard: 0 },
  },
  {
    type: 'condition',
    target: 'kill_count',
    threshold: 100,
    title: '累计击杀 100 个敌人',
    baseRewards: { starCoin: 500, alloy: 30, crystal: 0, skinShard: 0 },
  },
  {
    type: 'condition',
    target: 'combo_over',
    threshold: 30,
    title: '单局最高连击 ≥ 30',
    baseRewards: { starCoin: 700, alloy: 50, crystal: 0, skinShard: 0 },
  },
];

/** 舰船任务模板池 */
const SHIP_TEMPLATES: TaskTemplate[] = [
  {
    type: 'use_ship',
    target: 'anvil',
    threshold: 1,
    title: '用铁砧通关任意关卡',
    baseRewards: { starCoin: 700, alloy: 50, crystal: 0, skinShard: 3 },
  },
  {
    type: 'use_ship',
    target: 'falcon',
    threshold: 1,
    title: '用猎隼通关任意关卡',
    baseRewards: { starCoin: 700, alloy: 50, crystal: 0, skinShard: 3 },
  },
  {
    type: 'use_ship',
    target: 'swift',
    threshold: 1,
    title: '用蜂鸟通关任意关卡',
    baseRewards: { starCoin: 700, alloy: 50, crystal: 0, skinShard: 3 },
  },
  {
    type: 'use_ship',
    target: 'thor',
    threshold: 1,
    title: '用雷霆通关任意关卡',
    baseRewards: { starCoin: 800, alloy: 60, crystal: 1, skinShard: 3 },
  },
  {
    type: 'use_ship',
    target: 'shade',
    threshold: 1,
    title: '用幽影通关任意关卡',
    baseRewards: { starCoin: 900, alloy: 70, crystal: 2, skinShard: 4 },
  },
  {
    type: 'use_ship',
    target: 'titan',
    threshold: 1,
    title: '用泰坦通关任意关卡',
    baseRewards: { starCoin: 1000, alloy: 80, crystal: 3, skinShard: 5 },
  },
];

/** 创建初始状态 */
export function createDailyChallengeState(): DailyChallengeState {
  return {
    date: '',
    tasks: [],
    perfectStreak: 0,
    tier: 1,
    weekly: { streak: 0, task: null, claimed: false },
  };
}

/** 按日期计算（UTC+8） */
function dateKey(d: Date): string {
  const shifted = new Date(d.getTime() + 8 * 3600 * 1000);
  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, '0')}-${String(shifted.getUTCDate()).padStart(2, '0')}`;
}

/**
 * 计算玩家应处的难度档位
 * @param clearedStageCount 已通关关卡数
 */
export function resolveTier(clearedStageCount: number): number {
  for (const t of DIFFICULTY_TIERS) {
    if (clearedStageCount <= t.maxStageIndex) return t.tier;
  }
  return 4;
}

/** 生成任务的确定性伪随机（同一天同一玩家生成同一批） */
function seededRandom(seed: number): () => number {
  let state = seed >>> 0 || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 0x100000000;
  };
}

/** 把字符串哈希成种子 */
function hashSeed(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * 生成当日任务
 * @param date 日期字符串
 * @param clearedStageCount 已通关关卡数
 * @param playerId 玩家标识（用于稳定随机）
 */
export function generateDailyTasks(
  date: string,
  clearedStageCount: number,
  playerId = 'default',
): DailyTask[] {
  const config = loadConfig();
  const tier = resolveTier(clearedStageCount);
  const tierCfg = DIFFICULTY_TIERS.find((t) => t.tier === tier)!;
  const rand = seededRandom(hashSeed(`${playerId}:${date}:${tier}`));

  // 可用关卡（不超过玩家已解锁的最高难度）
  const stageIds = config.stageOrder.slice(0, Math.max(3, clearedStageCount + 2));
  const unlockedCount = Math.max(1, clearedStageCount);

  const tasks: DailyTask[] = [];

  // 任务 1：通关指定关卡
  const stageId = stageIds[Math.floor(rand() * Math.min(stageIds.length, unlockedCount))]!;
  tasks.push(
    makeTask(
      {
        type: 'clear_stage',
        target: stageId,
        threshold: 1,
        title: `通关「${config.stages.get(stageId)?.name ?? stageId}」`,
        baseRewards: { starCoin: 800, alloy: 50, crystal: 0, skinShard: 0 },
      },
      `clear_stage_${stageId}`,
      tierCfg.multiplier,
    ),
  );

  // 任务 2：条件达成
  const condition = CONDITION_TEMPLATES[Math.floor(rand() * CONDITION_TEMPLATES.length)]!;
  tasks.push(makeTask(condition, `condition_${condition.target}`, tierCfg.multiplier));

  // 任务 3：使用指定舰船（若无可用舰船则改为条件任务）
  // 解锁顺序：falcon（默认）→ swift（1 关）→ anvil（5 关）→ thor（7 关）→ shade（近域 1 关）→ titan（银河 1 关）
  const unlockedShips: ShipId[] = ['falcon'];
  if (clearedStageCount >= 1) unlockedShips.push('swift');
  if (clearedStageCount >= 5) unlockedShips.push('anvil');
  if (clearedStageCount >= 7) unlockedShips.push('thor');
  if (clearedStageCount >= 10) unlockedShips.push('shade');
  if (clearedStageCount >= 19) unlockedShips.push('titan');
  const shipPool = SHIP_TEMPLATES.filter((t) =>
    unlockedShips.includes(t.target as ShipId),
  );
  if (shipPool.length > 0) {
    const shipTask = shipPool[Math.floor(rand() * shipPool.length)]!;
    tasks.push(makeTask(shipTask, `use_ship_${shipTask.target}`, tierCfg.multiplier));
  } else {
    const fallback = CONDITION_TEMPLATES[Math.floor(rand() * CONDITION_TEMPLATES.length)]!;
    tasks.push(makeTask(fallback, `condition_${fallback.target}`, tierCfg.multiplier));
  }

  return tasks;
}

/** 构造任务并应用难度系数 */
function makeTask(
  template: TaskTemplate,
  id: string,
  multiplier: number,
): DailyTask {
  return {
    id,
    type: template.type,
    target: template.target,
    threshold: template.threshold,
    progress: 0,
    completed: false,
    claimed: false,
    title: template.title,
    rewards: {
      starCoin: Math.round(template.baseRewards.starCoin * multiplier),
      alloy: Math.round(template.baseRewards.alloy * multiplier),
      crystal: Math.round(template.baseRewards.crystal * multiplier),
      skinShard: Math.round(template.baseRewards.skinShard * multiplier),
    },
  };
}

/**
 * 确保当日任务已生成
 * 跨日则重置任务并按连续达成情况调整档位
 */
export function ensureDailyTasks(
  state: DailyChallengeState,
  now: Date = new Date(),
  playerId = 'default',
): DailyChallengeState {
  const today = dateKey(now);

  if (state.date === today && state.tasks.length > 0) {
    return state;
  }

  // 跨日结算：昨日全部完成则连续 +1，否则归零
  if (state.date && state.date !== today) {
    const allDone = state.tasks.length > 0 && state.tasks.every((t) => t.completed);
    state.perfectStreak = allDone ? state.perfectStreak + 1 : 0;
  }

  state.date = today;
  state.tier = resolveTier(state.tier - 1 + state.perfectStreak);
  state.tasks = generateDailyTasks(today, state.tier - 1, playerId);
  return state;
}

/** 战斗结果，用于推进任务进度 */
export interface ChallengeProgress {
  stageId: string;
  shipId: string;
  victory: boolean;
  kills: number;
  graze: number;
  maxCombo: number;
  damageTaken: number;
}

/**
 * 用一场战斗的结果推进任务进度
 * @returns 本次完成的任务（可领取）
 */
export function applyBattleToChallenges(
  state: DailyChallengeState,
  result: ChallengeProgress,
): DailyTask[] {
  const completed: DailyTask[] = [];

  for (const task of state.tasks) {
    if (task.completed) continue;

    let progressed = false;
    switch (task.type) {
      case 'clear_stage':
        if (result.victory && result.stageId === task.target) {
          task.progress = task.threshold;
          progressed = true;
        }
        break;

      case 'use_ship':
        if (result.victory && result.shipId === task.target) {
          task.progress = task.threshold;
          progressed = true;
        }
        break;

      case 'condition':
        switch (task.target) {
          case 'graze_over':
            task.progress = Math.max(task.progress, result.graze);
            progressed = task.progress >= task.threshold;
            break;
          case 'no_damage':
            if (result.victory && result.damageTaken <= 0) {
              task.progress = task.threshold;
              progressed = true;
            }
            break;
          case 'kill_count':
            task.progress += result.kills;
            progressed = task.progress >= task.threshold;
            break;
          case 'combo_over':
            task.progress = Math.max(task.progress, result.maxCombo);
            progressed = task.progress >= task.threshold;
            break;
          default:
            break;
        }
        break;
    }

    if (progressed && task.progress >= task.threshold) {
      task.completed = true;
      completed.push(task);
    }
  }

  return completed;
}

/** 领取任务奖励 */
export function claimTask(state: DailyChallengeState, taskId: string): {
  success: boolean;
  error?: string;
  rewards?: DailyTask['rewards'];
} {
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task) return { success: false, error: '任务不存在' };
  if (!task.completed) return { success: false, error: '任务未完成' };
  if (task.claimed) return { success: false, error: '奖励已领取' };

  task.claimed = true;
  return { success: true, rewards: task.rewards };
}

/** 当日是否全部完成 */
export function isAllCompleted(state: DailyChallengeState): boolean {
  return state.tasks.length > 0 && state.tasks.every((t) => t.completed);
}

/**
 * 周挑战（PRD §18.2）
 *
 * | 项 | 规则 |
 * | --- | --- |
 * | 周期 | 每周一 00:00（UTC+8）重置 |
 * | 内容 | 1 个高难度任务 |
 * | 奖励 | 星币 ×3000 + 稀有晶体 ×5 + 皮肤碎片 ×10 |
 * | 连续 | 连续完成周数达 4，额外奖励皮肤碎片 ×30 |
 */

/** 周挑战状态 */
export interface WeeklyChallengeState {
  /** 本周起始日期（周一，YYYY-MM-DD） */
  weekStart: string;
  /** 本周任务 */
  task: DailyTask | null;
  /** 是否已领取本周任务奖励 */
  claimed: boolean;
  /** 连续完成的周数 */
  streak: number;
  /** 上一周是否已完成（用于结算连续周数） */
  lastWeekCompleted: boolean;
}

/** 连续周数达标线 */
export const WEEKLY_STREAK_BONUS_WEEKS = 4;
/** 连续周数额外奖励 */
export const WEEKLY_STREAK_BONUS = { skinShard: 30 };

/** 计算某日期所在周的周一（UTC+8） */
export function weekStartOf(date: Date): string {
  const shifted = new Date(date.getTime() + 8 * 3600 * 1000);
  const day = shifted.getUTCDay(); // 0=周日
  const daysSinceMonday = (day + 6) % 7;
  shifted.setUTCDate(shifted.getUTCDate() - daysSinceMonday);
  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, '0')}-${String(shifted.getUTCDate()).padStart(2, '0')}`;
}

/** 生成周挑战任务（高难度） */
function generateWeeklyTask(weekStart: string, clearedCount: number): DailyTask {
  // 从已完成关卡中挑一关作为目标，条件更严苛
  const stageId = `1-${Math.max(1, Math.min(10, clearedCount || 1))}`;
  return {
    id: `weekly_${weekStart}`,
    type: 'condition',
    target: 'no_damage',
    threshold: 1,
    progress: 0,
    completed: false,
    claimed: false,
    title: `本周挑战：${stageId} 无伤通关`,
    rewards: { starCoin: 3000, alloy: 200, crystal: 5, skinShard: 10 },
  };
}

/**
 * 确保周挑战已刷新（跨周则重置并结算连续周数）
 */
export function ensureWeeklyChallenge(
  state: WeeklyChallengeState,
  now: Date = new Date(),
  clearedCount = 0,
): WeeklyChallengeState {
  const currentWeek = weekStartOf(now);
  if (state.weekStart === currentWeek && state.task) {
    return state;
  }

  // 跨周：结算上一周
  if (state.weekStart && state.lastWeekCompleted) {
    state.streak += 1;
  } else if (state.weekStart) {
    state.streak = 0;
  }

  state.weekStart = currentWeek;
  state.task = generateWeeklyTask(currentWeek, clearedCount);
  state.claimed = false;
  state.lastWeekCompleted = false;
  return state;
}

/**
 * 用战斗结果推进周挑战
 */
export function applyBattleToWeekly(
  state: WeeklyChallengeState,
  result: {
    stageId: string;
    victory: boolean;
    damageTaken: number;
    kills: number;
    graze: number;
    maxCombo: number;
  },
): boolean {
  const task = state.task;
  if (!task || task.completed) return false;

  let progressed = false;
  switch (task.target) {
    case 'no_damage':
      if (result.victory && result.damageTaken <= 0) {
        task.progress = task.threshold;
        progressed = true;
      }
      break;
    case 'graze_over':
      task.progress = Math.max(task.progress, result.graze);
      progressed = task.progress >= task.threshold;
      break;
    case 'kill_count':
      task.progress += result.kills;
      progressed = task.progress >= task.threshold;
      break;
    case 'combo_over':
      task.progress = Math.max(task.progress, result.maxCombo);
      progressed = task.progress >= task.threshold;
      break;
    default:
      break;
  }

  if (progressed) {
    task.completed = true;
    state.lastWeekCompleted = true;
  }
  return progressed;
}

/**
 * 领取周挑战奖励
 * 连续完成周数达标时额外发放碎片奖励
 */
export function claimWeeklyChallenge(state: WeeklyChallengeState): {
  success: boolean;
  error?: string;
  rewards?: DailyTask['rewards'];
} {
  const task = state.task;
  if (!task) return { success: false, error: '本周挑战不存在' };
  if (!task.completed) return { success: false, error: '挑战未完成' };
  if (state.claimed) return { success: false, error: '奖励已领取' };

  state.claimed = true;
  const rewards = { ...task.rewards };
  if (state.streak + 1 >= WEEKLY_STREAK_BONUS_WEEKS) {
    rewards.skinShard = (rewards.skinShard ?? 0) + WEEKLY_STREAK_BONUS.skinShard;
  }
  return { success: true, rewards };
}
