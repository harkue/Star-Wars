import { describe, expect, it } from 'vitest';
import {
  SIGN_IN_CYCLE,
  SIGN_IN_REWARDS,
  claimSignIn,
  createSignInState,
  cycleTotals,
  querySignIn,
  streakBonus,
} from '../src/core/stage/signin.ts';
import {
  DIFFICULTY_TIERS,
  applyBattleToChallenges,
  claimTask,
  createDailyChallengeState,
  ensureDailyTasks,
  generateDailyTasks,
  isAllCompleted,
  resolveTier,
} from '../src/core/stage/daily-challenge.ts';

/** 构造指定日期的服务端时间（UTC+8 当天 10:00） */
function atDate(y: number, m: number, d: number, hour = 10): Date {
  return new Date(Date.UTC(y, m - 1, d, hour - 8));
}

describe('签到奖励表（PRD §18.1）', () => {
  it('共 28 天', () => {
    expect(SIGN_IN_REWARDS).toHaveLength(28);
    expect(SIGN_IN_CYCLE).toBe(28);
  });

  it('每条奖励至少有一项非零', () => {
    for (const r of SIGN_IN_REWARDS) {
      const sum = r.starCoin + r.alloy + r.crystal + r.skinShard + r.sweepTicket;
      expect(sum).toBeGreaterThan(0);
    }
  });

  it('第 7 / 21 / 28 天含稀有晶体', () => {
    expect(SIGN_IN_REWARDS[6]!.crystal).toBeGreaterThan(0);
    expect(SIGN_IN_REWARDS[20]!.crystal).toBeGreaterThan(0);
    expect(SIGN_IN_REWARDS[27]!.crystal).toBeGreaterThan(0);
  });

  it('整轮产出与 PRD 一致', () => {
    const totals = cycleTotals();
    expect(totals.starCoin).toBe(17500);
    expect(totals.alloy).toBe(1500);
    expect(totals.crystal).toBe(21);
    expect(totals.sweepTicket).toBe(6);
    expect(totals.skinShard).toBe(43);
  });
});

describe('连续签到加成（PRD §18.1）', () => {
  it('1–6 天无加成', () => {
    expect(streakBonus(1)).toBe(0);
    expect(streakBonus(6)).toBe(0);
  });

  it('7–13 天 +10%', () => {
    expect(streakBonus(7)).toBe(0.1);
    expect(streakBonus(13)).toBe(0.1);
  });

  it('14–20 天 +20%', () => {
    expect(streakBonus(14)).toBe(0.2);
  });

  it('21–27 天 +30%，28 天 +50%', () => {
    expect(streakBonus(21)).toBe(0.3);
    expect(streakBonus(28)).toBe(0.5);
  });
});

describe('签到流程', () => {
  it('首次签到得到第 1 天奖励', () => {
    const state = createSignInState();
    const result = claimSignIn(state, atDate(2026, 12, 1));
    expect(result.success).toBe(true);
    expect(result.reward?.starCoin).toBe(500);
    expect(state.cycleDay).toBe(1);
    expect(state.streakDays).toBe(1);
  });

  it('同一天不能重复签到', () => {
    const state = createSignInState();
    claimSignIn(state, atDate(2026, 12, 1));
    const second = claimSignIn(state, atDate(2026, 12, 1, 20));
    expect(second.success).toBe(false);
    expect(second.error).toContain('已签到');
  });

  it('连续签到天数递增', () => {
    const state = createSignInState();
    claimSignIn(state, atDate(2026, 12, 1));
    claimSignIn(state, atDate(2026, 12, 2));
    claimSignIn(state, atDate(2026, 12, 3));
    expect(state.streakDays).toBe(3);
    expect(state.cycleDay).toBe(3);
  });

  it('28 天轮完回到第 1 天', () => {
    const state = createSignInState();
    for (let i = 0; i < 28; i++) {
      claimSignIn(state, atDate(2026, 12, 1 + i));
    }
    expect(state.cycleDay).toBe(28);
    // 第 29 天回到第 1 天
    claimSignIn(state, atDate(2026, 12, 29));
    expect(state.cycleDay).toBe(1);
  });

  it('断签后连续天数归零但仍可签到', () => {
    const state = createSignInState();
    claimSignIn(state, atDate(2026, 12, 1));
    claimSignIn(state, atDate(2026, 12, 2));
    // 跳过 12-03、12-04
    const result = claimSignIn(state, atDate(2026, 12, 5));
    expect(result.success).toBe(true);
    expect(result.usedMakeup).toBe(true);
    expect(state.streakDays).toBe(1);
  });

  it('断签消耗补签卡', () => {
    const state = createSignInState();
    expect(state.makeupTickets).toBe(1);
    claimSignIn(state, atDate(2026, 12, 1));
    const result = claimSignIn(state, atDate(2026, 12, 5));
    expect(result.usedMakeup).toBe(true);
    expect(state.makeupTickets).toBe(0);
  });

  it('无补签卡时断签无法领取', () => {
    const state = createSignInState();
    claimSignIn(state, atDate(2026, 12, 1));
    state.makeupTickets = 0;
    const result = claimSignIn(state, atDate(2026, 12, 5));
    expect(result.success).toBe(false);
    expect(result.error).toContain('补签卡');
  });

  it('跨月重置补签卡', () => {
    const state = createSignInState();
    state.makeupTickets = 0;
    state.makeupMonth = '2026-12';
    const result = claimSignIn(state, atDate(2027, 1, 3));
    expect(result.success).toBe(true);
    expect(state.makeupTickets).toBe(1);
  });

  it('连续 7 天后星币获得加成', () => {
    const state = createSignInState();
    for (let i = 0; i < 6; i++) claimSignIn(state, atDate(2026, 12, 1 + i));
    const seventh = claimSignIn(state, atDate(2026, 12, 7));
    // 第 7 天基础奖励 3 晶体，无星币
    expect(seventh.reward?.crystal).toBe(3);
    // 第 8 天是星币 1000，此时连续 8 天 → +10%
    const eighth = claimSignIn(state, atDate(2026, 12, 8));
    expect(eighth.reward?.starCoin).toBe(1100);
  });

  it('加成只作用于星币', () => {
    const state = createSignInState();
    for (let i = 0; i < 6; i++) claimSignIn(state, atDate(2026, 12, 1 + i));
    const seventh = claimSignIn(state, atDate(2026, 12, 7));
    expect(seventh.reward?.crystal).toBe(3); // 晶体不放大
  });
});

describe('签到状态查询', () => {
  it('未签到时可领', () => {
    const state = createSignInState();
    const status = querySignIn(state, atDate(2026, 12, 1));
    expect(status.claimedToday).toBe(false);
    expect(status.todayDay).toBe(1);
    expect(status.canMakeup).toBe(true);
  });

  it('已签到时显示今日已领', () => {
    const state = createSignInState();
    claimSignIn(state, atDate(2026, 12, 1));
    const status = querySignIn(state, atDate(2026, 12, 1));
    expect(status.claimedToday).toBe(true);
    expect(status.todayDay).toBe(1);
  });

  it('断签时标记 streakBroken', () => {
    const state = createSignInState();
    claimSignIn(state, atDate(2026, 12, 1));
    const status = querySignIn(state, atDate(2026, 12, 5));
    expect(status.streakBroken).toBe(true);
    expect(status.streakDays).toBe(0);
  });

  it('连续签到时 streak 不中断', () => {
    const state = createSignInState();
    claimSignIn(state, atDate(2026, 12, 1));
    const status = querySignIn(state, atDate(2026, 12, 2));
    expect(status.streakBroken).toBe(false);
    expect(status.streakDays).toBe(1);
  });
});

describe('每日挑战难度分档（PRD §18.2）', () => {
  it('按已通关关卡数分档', () => {
    expect(resolveTier(0)).toBe(1);
    expect(resolveTier(3)).toBe(1);
    expect(resolveTier(4)).toBe(2);
    expect(resolveTier(7)).toBe(3);
    expect(resolveTier(10)).toBe(4);
  });

  it('奖励系数递增', () => {
    const mults = DIFFICULTY_TIERS.map((t) => t.multiplier);
    for (let i = 1; i < mults.length; i++) {
      expect(mults[i]!).toBeGreaterThan(mults[i - 1]!);
    }
  });
});

describe('每日挑战任务生成', () => {
  it('每日生成 3 个任务', () => {
    const tasks = generateDailyTasks('2026-12-01', 3);
    expect(tasks).toHaveLength(3);
  });

  it('同一天生成的任务稳定一致', () => {
    const a = generateDailyTasks('2026-12-01', 3, 'player1');
    const b = generateDailyTasks('2026-12-01', 3, 'player1');
    expect(a.map((t) => t.id)).toEqual(b.map((t) => t.id));
  });

  it('不同玩家生成的任务可不同', () => {
    const a = generateDailyTasks('2026-12-01', 3, 'player1');
    const b = generateDailyTasks('2026-12-01', 3, 'player2');
    // 不强制不同，但至少不报错且各自合法
    expect(a).toHaveLength(3);
    expect(b).toHaveLength(3);
  });

  it('任务奖励随难度档位放大', () => {
    const easy = generateDailyTasks('2026-12-01', 0);
    const hard = generateDailyTasks('2026-12-01', 10);
    const easyTotal = easy.reduce((s, t) => s + t.rewards.starCoin, 0);
    const hardTotal = hard.reduce((s, t) => s + t.rewards.starCoin, 0);
    expect(hardTotal).toBeGreaterThan(easyTotal);
  });

  it('任务类型合法', () => {
    for (const t of generateDailyTasks('2026-12-01', 5)) {
      expect(['clear_stage', 'condition', 'use_ship']).toContain(t.type);
      expect(t.title.length).toBeGreaterThan(0);
    }
  });
});

describe('每日挑战进度推进', () => {
  it('通关指定关卡完成任务', () => {
    const state = createDailyChallengeState();
    state.date = '2026-12-01';
    state.tasks = generateDailyTasks('2026-12-01', 3);
    const stageTask = state.tasks.find((t) => t.type === 'clear_stage')!;
    const completed = applyBattleToChallenges(state, {
      stageId: stageTask.target,
      shipId: 'falcon',
      victory: true,
      kills: 10,
      graze: 0,
      maxCombo: 0,
      damageTaken: 0,
    });
    expect(completed.length).toBeGreaterThan(0);
    expect(stageTask.completed).toBe(true);
  });

  it('失败不完成通关类任务', () => {
    const state = createDailyChallengeState();
    state.date = '2026-12-01';
    state.tasks = generateDailyTasks('2026-12-01', 3);
    const stageTask = state.tasks.find((t) => t.type === 'clear_stage')!;
    applyBattleToChallenges(state, {
      stageId: stageTask.target,
      shipId: 'falcon',
      victory: false,
      kills: 5,
      graze: 0,
      maxCombo: 0,
      damageTaken: 50,
    });
    expect(stageTask.completed).toBe(false);
  });

  it('擦弹条件累计达成', () => {
    const state = createDailyChallengeState();
    state.date = '2026-12-01';
    state.tasks = [
      {
        id: 'condition_graze_over',
        type: 'condition',
        target: 'graze_over',
        threshold: 30,
        progress: 0,
        completed: false,
        claimed: false,
        title: '单局擦弹 ≥ 30 次',
        rewards: { starCoin: 600, alloy: 40, crystal: 0, skinShard: 0 },
      },
    ];
    applyBattleToChallenges(state, {
      stageId: '1-1', shipId: 'falcon', victory: true,
      kills: 0, graze: 20, maxCombo: 0, damageTaken: 0,
    });
    expect(state.tasks[0]!.completed).toBe(false);
    applyBattleToChallenges(state, {
      stageId: '1-1', shipId: 'falcon', victory: true,
      kills: 0, graze: 15, maxCombo: 0, damageTaken: 0,
    });
    expect(state.tasks[0]!.progress).toBe(20); // 取最大值而非累加
    expect(state.tasks[0]!.completed).toBe(false);
  });

  it('击杀数条件累加', () => {
    const state = createDailyChallengeState();
    state.date = '2026-12-01';
    state.tasks = [
      {
        id: 'condition_kill_count',
        type: 'condition',
        target: 'kill_count',
        threshold: 100,
        progress: 0,
        completed: false,
        claimed: false,
        title: '累计击杀 100 个敌人',
        rewards: { starCoin: 500, alloy: 30, crystal: 0, skinShard: 0 },
      },
    ];
    applyBattleToChallenges(state, {
      stageId: '1-1', shipId: 'falcon', victory: true,
      kills: 60, graze: 0, maxCombo: 0, damageTaken: 0,
    });
    applyBattleToChallenges(state, {
      stageId: '1-1', shipId: 'falcon', victory: true,
      kills: 50, graze: 0, maxCombo: 0, damageTaken: 0,
    });
    expect(state.tasks[0]!.progress).toBe(110);
    expect(state.tasks[0]!.completed).toBe(true);
  });

  it('无伤条件需要通关', () => {
    const state = createDailyChallengeState();
    state.date = '2026-12-01';
    state.tasks = [
      {
        id: 'condition_no_damage',
        type: 'condition',
        target: 'no_damage',
        threshold: 1,
        progress: 0,
        completed: false,
        claimed: false,
        title: '单局无伤通关',
        rewards: { starCoin: 1200, alloy: 80, crystal: 2, skinShard: 0 },
      },
    ];
    applyBattleToChallenges(state, {
      stageId: '1-1', shipId: 'falcon', victory: false,
      kills: 0, graze: 0, maxCombo: 0, damageTaken: 0,
    });
    expect(state.tasks[0]!.completed).toBe(false);
    applyBattleToChallenges(state, {
      stageId: '1-1', shipId: 'falcon', victory: true,
      kills: 0, graze: 0, maxCombo: 0, damageTaken: 0,
    });
    expect(state.tasks[0]!.completed).toBe(true);
  });
});

describe('每日挑战领取与跨日', () => {
  it('完成的任务可领取且不能重复领', () => {
    const state = createDailyChallengeState();
    state.date = '2026-12-01';
    state.tasks = generateDailyTasks('2026-12-01', 3);
    state.tasks[0]!.completed = true;
    const first = claimTask(state, state.tasks[0]!.id);
    expect(first.success).toBe(true);
    expect(first.rewards).toBeDefined();
    const second = claimTask(state, state.tasks[0]!.id);
    expect(second.success).toBe(false);
  });

  it('未完成不能领取', () => {
    const state = createDailyChallengeState();
    state.date = '2026-12-01';
    state.tasks = generateDailyTasks('2026-12-01', 3);
    const result = claimTask(state, state.tasks[0]!.id);
    expect(result.success).toBe(false);
    expect(result.error).toContain('未完成');
  });

  it('跨日重置任务', () => {
    const state = createDailyChallengeState();
    ensureDailyTasks(state, atDate(2026, 12, 1));
    expect(state.tasks).toHaveLength(3);
    const firstIds = state.tasks.map((t) => t.id);
    ensureDailyTasks(state, atDate(2026, 12, 2));
    expect(state.date).toBe('2026-12-02');
    expect(state.tasks.map((t) => t.id)).not.toEqual(firstIds);
  });

  it('昨日全完成则连续 +1，否则归零', () => {
    const state = createDailyChallengeState();
    ensureDailyTasks(state, atDate(2026, 12, 1));
    for (const t of state.tasks) t.completed = true;
    ensureDailyTasks(state, atDate(2026, 12, 2));
    expect(state.perfectStreak).toBe(1);

    // 昨日未全完成
    state.tasks[0]!.completed = false;
    ensureDailyTasks(state, atDate(2026, 12, 3));
    expect(state.perfectStreak).toBe(0);
  });

  it('全部完成时 isAllCompleted 为 true', () => {
    const state = createDailyChallengeState();
    ensureDailyTasks(state, atDate(2026, 12, 1));
    expect(isAllCompleted(state)).toBe(false);
    for (const t of state.tasks) t.completed = true;
    expect(isAllCompleted(state)).toBe(true);
  });
});
