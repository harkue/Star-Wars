/**
 * 每日签到
 * PRD §18.1 每日签到。
 *
 * 规则要点：
 * - 自然日重置，按服务端时区（UTC+8）
 * - 连续签到累计「连续天数」，断签归零
 * - 28 天一轮，轮完回到第 1 天
 * - 每月 1 张补签卡，可补回前一天（断签当月内使用）
 * - 连续天数只对星币加成
 */

/** 奖励结构 */
export interface SignInReward {
  starCoin: number;
  alloy: number;
  crystal: number;
  skinShard: number;
  sweepTicket: number;
}

/** 28 天奖励表（PRD §18.1） */
export const SIGN_IN_REWARDS: readonly SignInReward[] = [
  { starCoin: 500, alloy: 0, crystal: 0, skinShard: 0, sweepTicket: 0 },
  { starCoin: 0, alloy: 60, crystal: 0, skinShard: 0, sweepTicket: 0 },
  { starCoin: 800, alloy: 0, crystal: 0, skinShard: 0, sweepTicket: 0 },
  { starCoin: 0, alloy: 80, crystal: 0, skinShard: 0, sweepTicket: 0 },
  { starCoin: 0, alloy: 0, crystal: 0, skinShard: 0, sweepTicket: 1 },
  { starCoin: 0, alloy: 100, crystal: 0, skinShard: 0, sweepTicket: 0 },
  { starCoin: 0, alloy: 0, crystal: 3, skinShard: 0, sweepTicket: 0 },
  { starCoin: 1000, alloy: 0, crystal: 0, skinShard: 0, sweepTicket: 0 },
  { starCoin: 0, alloy: 120, crystal: 0, skinShard: 0, sweepTicket: 0 },
  { starCoin: 1200, alloy: 0, crystal: 0, skinShard: 0, sweepTicket: 0 },
  { starCoin: 0, alloy: 140, crystal: 0, skinShard: 0, sweepTicket: 0 },
  { starCoin: 0, alloy: 0, crystal: 0, skinShard: 5, sweepTicket: 0 },
  { starCoin: 1400, alloy: 0, crystal: 0, skinShard: 0, sweepTicket: 0 },
  { starCoin: 0, alloy: 160, crystal: 0, skinShard: 0, sweepTicket: 0 },
  { starCoin: 0, alloy: 0, crystal: 0, skinShard: 0, sweepTicket: 2 },
  { starCoin: 1600, alloy: 0, crystal: 0, skinShard: 0, sweepTicket: 0 },
  { starCoin: 0, alloy: 180, crystal: 0, skinShard: 0, sweepTicket: 0 },
  { starCoin: 0, alloy: 0, crystal: 0, skinShard: 8, sweepTicket: 0 },
  { starCoin: 1800, alloy: 0, crystal: 0, skinShard: 0, sweepTicket: 0 },
  { starCoin: 0, alloy: 200, crystal: 0, skinShard: 0, sweepTicket: 0 },
  { starCoin: 0, alloy: 0, crystal: 8, skinShard: 0, sweepTicket: 0 },
  { starCoin: 2000, alloy: 0, crystal: 0, skinShard: 0, sweepTicket: 0 },
  { starCoin: 0, alloy: 220, crystal: 0, skinShard: 0, sweepTicket: 0 },
  { starCoin: 0, alloy: 0, crystal: 0, skinShard: 10, sweepTicket: 0 },
  { starCoin: 2200, alloy: 0, crystal: 0, skinShard: 0, sweepTicket: 0 },
  { starCoin: 0, alloy: 240, crystal: 0, skinShard: 0, sweepTicket: 0 },
  { starCoin: 0, alloy: 0, crystal: 0, skinShard: 0, sweepTicket: 3 },
  { starCoin: 5000, alloy: 0, crystal: 10, skinShard: 20, sweepTicket: 0 },
];

/** 签到周期长度 */
export const SIGN_IN_CYCLE = SIGN_IN_REWARDS.length;

/**
 * 连续签到的星币加成（PRD §18.1）
 * 只作用于星币，避免晶体与碎片价值被放大。
 */
export function streakBonus(streakDays: number): number {
  if (streakDays >= 28) return 0.5;
  if (streakDays >= 21) return 0.3;
  if (streakDays >= 14) return 0.2;
  if (streakDays >= 7) return 0.1;
  return 0;
}

/** 签到状态 */
export interface SignInState {
  /** 当前连续签到天数（断签归零） */
  streakDays: number;
  /** 本轮已签到天数 1–28（0 表示尚未签到） */
  cycleDay: number;
  /** 最后签到的日期（YYYY-MM-DD，服务端时区） */
  lastSignInDate: string;
  /** 本月剩余补签卡数量 */
  makeupTickets: number;
  /** 本月已使用补签次数 */
  makeupUsedThisMonth: number;
  /** 补签卡发放的月份（YYYY-MM），用于跨月重置 */
  makeupMonth: string;
}

/** 创建初始签到状态 */
export function createSignInState(): SignInState {
  const now = new Date();
  return {
    streakDays: 0,
    cycleDay: 0,
    lastSignInDate: '',
    makeupTickets: 1,
    makeupUsedThisMonth: 0,
    makeupMonth: `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`,
  };
}

/** 日期工具：按 UTC+8 计算自然日 */
function dateKey(d: Date): string {
  // 加上 8 小时偏移到 UTC+8，再取日期
  const shifted = new Date(d.getTime() + 8 * 3600 * 1000);
  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, '0')}-${String(shifted.getUTCDate()).padStart(2, '0')}`;
}

/** 计算两个日期相差的天数（b - a） */
function daysBetween(a: string, b: string): number {
  const ta = Date.parse(`${a}T00:00:00Z`);
  const tb = Date.parse(`${b}T00:00:00Z`);
  return Math.round((tb - ta) / 86400000);
}

/** 签到查询结果 */
export interface SignInStatus {
  /** 今天是否已签到 */
  claimedToday: boolean;
  /** 今天可领的天数（1–28） */
  todayDay: number;
  /** 今天可领的奖励（含连续加成） */
  todayReward: SignInReward;
  /** 当前连续天数（断签后为 0） */
  streakDays: number;
  /** 连续是否已中断（今天可签但昨天没签） */
  streakBroken: boolean;
  /** 是否可以使用补签卡 */
  canMakeup: boolean;
  /** 本月剩余补签卡 */
  makeupTickets: number;
  /** 完整 28 天奖励表（供界面展示） */
  rewards: readonly SignInReward[];
  /** 已领取的天数（1–28） */
  claimedDays: number[];
}

/**
 * 查询签到状态
 * @param state 当前签到状态
 * @param now 服务端时间
 */
export function querySignIn(
  state: SignInState,
  now: Date = new Date(),
): SignInStatus {
  const today = dateKey(now);
  const gap = state.lastSignInDate
    ? daysBetween(state.lastSignInDate, today)
    : Infinity;

  // 跨月重置补签卡
  const month = today.slice(0, 7);
  const makeupTickets =
    state.makeupMonth === month ? state.makeupTickets : 1;
  const makeupUsedThisMonth =
    state.makeupMonth === month ? state.makeupUsedThisMonth : 0;

  const claimedToday = gap === 0;
  const isFirstEver = state.lastSignInDate === '';
  const streakBroken = !isFirstEver && gap > 1;

  // 连续天数：昨天签过则延续，否则归零
  const streakDays = gap === 1 ? state.streakDays : 0;

  // 今天是本轮第几天
  const todayDay = claimedToday
    ? state.cycleDay
    : (state.cycleDay % SIGN_IN_CYCLE) + 1;

  const base = SIGN_IN_REWARDS[todayDay - 1] ?? SIGN_IN_REWARDS[0]!;
  const bonus = streakBonus(streakDays + (claimedToday || isFirstEver ? 0 : 1));

  return {
    claimedToday,
    todayDay,
    todayReward: {
      ...base,
      starCoin: Math.round(base.starCoin * (1 + bonus)),
    },
    streakDays,
    streakBroken,
    canMakeup: !claimedToday && makeupTickets > 0,
    makeupTickets,
    rewards: SIGN_IN_REWARDS,
    claimedDays: [],
  };
}

/** 领取签到的结果 */
export interface SignInClaimResult {
  success: boolean;
  error?: string;
  reward?: SignInReward;
  /** 连续天数 */
  streakDays?: number;
  /** 是否用掉了补签卡 */
  usedMakeup?: boolean;
}

/**
 * 领取当日签到奖励
 * @param state 签到状态（会被就地修改）
 * @param now 服务端时间
 */
export function claimSignIn(
  state: SignInState,
  now: Date = new Date(),
): SignInClaimResult {
  const today = dateKey(now);
  const month = today.slice(0, 7);

  // 跨月重置补签卡
  if (state.makeupMonth !== month) {
    state.makeupMonth = month;
    state.makeupTickets = 1;
    state.makeupUsedThisMonth = 0;
  }

  const gap = state.lastSignInDate
    ? daysBetween(state.lastSignInDate, today)
    : Infinity;

  if (gap === 0) {
    return { success: false, error: '今日已签到' };
  }

  // 断签需要补签卡。首次签到（从未签过）不算断签。
  const isFirstEver = state.lastSignInDate === '';
  const needsMakeup = !isFirstEver && gap > 1;
  if (needsMakeup) {
    if (state.makeupTickets <= 0) {
      return { success: false, error: '已断签且无补签卡，签到连续天数已归零' };
    }
    state.makeupTickets -= 1;
    state.makeupUsedThisMonth += 1;
  }

  // 连续天数：昨天签过则延续，否则从 1 开始
  state.streakDays = gap === 1 ? state.streakDays + 1 : 1;
  state.cycleDay = (state.cycleDay % SIGN_IN_CYCLE) + 1;
  state.lastSignInDate = today;

  const base = SIGN_IN_REWARDS[state.cycleDay - 1] ?? SIGN_IN_REWARDS[0]!;
  const bonus = streakBonus(state.streakDays);
  const reward: SignInReward = {
    ...base,
    starCoin: Math.round(base.starCoin * (1 + bonus)),
  };

  return {
    success: true,
    reward,
    streakDays: state.streakDays,
    usedMakeup: needsMakeup,
  };
}

/** 整轮产出统计（用于经济校验） */
export function cycleTotals(): {
  starCoin: number;
  alloy: number;
  crystal: number;
  skinShard: number;
  sweepTicket: number;
} {
  return SIGN_IN_REWARDS.reduce(
    (acc, r) => ({
      starCoin: acc.starCoin + r.starCoin,
      alloy: acc.alloy + r.alloy,
      crystal: acc.crystal + r.crystal,
      skinShard: acc.skinShard + r.skinShard,
      sweepTicket: acc.sweepTicket + r.sweepTicket,
    }),
    { starCoin: 0, alloy: 0, crystal: 0, skinShard: 0, sweepTicket: 0 },
  );
}
