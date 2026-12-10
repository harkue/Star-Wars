/**
 * V4.0 F1：成就系统
 * - 配置加载与分组
 * - 视图组装：初始未完成 / 战斗结算推进（擦弹/击杀/无伤/使用舰船）
 * - 推导型：首通 / 星区 / Boss / 图鉴 / 突破 / 签到连续
 * - recordBattleResult 仅胜利累计
 * - 领取：未完成失败 / 已领取失败 / 成功返回奖励
 */
import { describe, expect, it } from 'vitest';
import {
  ACHIEVEMENT_GROUPS,
  buildAchievementViews,
  claimAchievement,
  loadAchievements,
  recordBattleResult,
  unclaimedAchievementCount,
} from '../src/core/achievement/index.ts';
import { createDefaultSave } from '../src/core/save/index.ts';
import type { SaveData } from '../src/core/save/index.ts';
import { loadConfig } from '../src/config/index.ts';

function freshSave(): SaveData {
  return createDefaultSave();
}

/** 模拟一场胜利战斗（无伤） */
function winBattle(save: SaveData, stageId: string, shipId = 'falcon'): void {
  recordBattleResult(save, {
    stageId,
    victory: true,
    damageTaken: 0,
    graze: 10,
    kills: 5,
    shipId,
  });
}

describe('成就系统 · 配置', () => {
  it('配置加载：17 个成就覆盖四组', () => {
    const list = loadAchievements();
    expect(list.length).toBeGreaterThanOrEqual(15);
    for (const g of ACHIEVEMENT_GROUPS) {
      expect(list.some((a) => a.group === g.id)).toBe(true);
    }
  });

  it('视图组装：初始全部未完成未领取', () => {
    const views = buildAchievementViews(freshSave());
    expect(views.length).toBe(loadAchievements().length);
    expect(views.every((v) => !v.completed && !v.claimed)).toBe(true);
  });
});

describe('成就系统 · 战斗结算推进', () => {
  it('累计擦弹与击杀推进进度', () => {
    const save = freshSave();
    for (let i = 0; i < 100; i++) {
      winBattle(save, '1-1');
    }
    const graze = buildAchievementViews(save).find((v) => v.id === 'at_graze_1000')!;
    expect(graze.progress).toBe(1000);
    expect(graze.completed).toBe(true);
    const kills = buildAchievementViews(save).find((v) => v.id === 'at_kill_1000')!;
    expect(kills.progress).toBe(500);
    expect(kills.completed).toBe(false);
  });

  it('无伤通关记录与舰船使用', () => {
    const save = freshSave();
    winBattle(save, '1-1', 'falcon');
    winBattle(save, '1-2', 'anvil');
    const noDamage = buildAchievementViews(save).find((v) => v.id === 'at_no_damage')!;
    expect(noDamage.completed).toBe(false); // 目标是 1-10
    winBattle(save, '1-10', 'anvil');
    expect(buildAchievementViews(save).find((v) => v.id === 'at_no_damage')!.completed).toBe(true);
    const useShip = buildAchievementViews(save).find((v) => v.id === 'at_ship_use_3')!;
    expect(useShip.progress).toBe(2); // falcon + anvil
  });

  it('失败战斗不累计', () => {
    const save = freshSave();
    recordBattleResult(save, {
      stageId: '1-1', victory: false, damageTaken: 100, graze: 50, kills: 20, shipId: 'falcon',
    });
    const graze = buildAchievementViews(save).find((v) => v.id === 'at_graze_1000')!;
    expect(graze.progress).toBe(0);
  });
});

describe('成就系统 · 推导型进度', () => {
  it('首通与星区首通', () => {
    const save = freshSave();
    save.stages['1-1'] = { stars: 3, bestScore: 100, bestTime: 60, cleared: true, sweepCount: 0 };
    const first = buildAchievementViews(save).find((v) => v.id === 'at_first_clear')!;
    expect(first.completed).toBe(true);
    expect(buildAchievementViews(save).find((v) => v.id === 'at_clear_near')!.completed).toBe(false);

    save.stages['near-1'] = { stars: 3, bestScore: 100, bestTime: 60, cleared: true, sweepCount: 0 };
    expect(buildAchievementViews(save).find((v) => v.id === 'at_clear_near')!.completed).toBe(true);
  });

  it('Boss 击杀（图鉴 Boss 记录）', () => {
    const save = freshSave();
    expect(buildAchievementViews(save).find((v) => v.id === 'at_boss_kill')!.completed).toBe(false);
    save.collection.bosses = ['seraph'];
    expect(buildAchievementViews(save).find((v) => v.id === 'at_boss_kill')!.completed).toBe(true);
  });

  it('图鉴全收集与舰船全收集', () => {
    const save = freshSave();
    // 敌舰全收集：配置敌舰数
    const enemyTotal = loadConfig().enemies.size;
    save.collection.enemies = Array.from({ length: enemyTotal }, (_, i) => `e${i}`);
    expect(buildAchievementViews(save).find((v) => v.id === 'at_enemy_all')!.completed).toBe(true);

    // 舰船全收集：存档记录 6 舰
    for (const id of ['falcon', 'anvil', 'swift', 'thor', 'shade', 'titan']) {
      save.ships[id] = {
        unlocked: true, equippedSkin: 'default', modules: [], level: 1, breakthrough: 0, weaponMode: 'standard',
      };
    }
    expect(buildAchievementViews(save).find((v) => v.id === 'at_ship_all')!.completed).toBe(true);
  });

  it('突破阶位与签到连续', () => {
    const save = freshSave();
    save.ships.falcon = {
      unlocked: true, equippedSkin: 'default', modules: [], level: 1, breakthrough: 3, weaponMode: 'standard',
    };
    const bt = buildAchievementViews(save).find((v) => v.id === 'at_breakthrough_3')!;
    expect(bt.completed).toBe(true);

    save.signin.streakDays = 7;
    expect(buildAchievementViews(save).find((v) => v.id === 'at_signin_7')!.completed).toBe(true);
  });

  it('周挑战连续周数来自会话覆盖', () => {
    const save = freshSave();
    const views = buildAchievementViews(save, { weeklyStreak: 4 });
    const weekly = views.find((v) => v.id === 'at_weekly_4')!;
    expect(weekly.completed).toBe(true);
    expect(weekly.progressText).toBe('4/4 周');
  });
});

describe('成就系统 · 领取', () => {
  it('未完成不能领取', () => {
    const save = freshSave();
    const r = claimAchievement(save, 'at_first_clear');
    expect(r.success).toBe(false);
    expect(r.error).toBeTruthy();
  });

  it('完成后领取成功并返回奖励', () => {
    const save = freshSave();
    save.stages['1-1'] = { stars: 3, bestScore: 100, bestTime: 60, cleared: true, sweepCount: 0 };
    const r = claimAchievement(save, 'at_first_clear');
    expect(r.success).toBe(true);
    expect(r.rewards).toEqual({ starCoin: 1000, alloy: 100 });
    expect(save.achievements.claimed).toContain('at_first_clear');
  });

  it('不能重复领取', () => {
    const save = freshSave();
    save.stages['1-1'] = { stars: 3, bestScore: 100, bestTime: 60, cleared: true, sweepCount: 0 };
    claimAchievement(save, 'at_first_clear');
    const second = claimAchievement(save, 'at_first_clear');
    expect(second.success).toBe(false);
  });

  it('红点计数：完成未领取', () => {
    const save = freshSave();
    expect(unclaimedAchievementCount(save)).toBe(0);
    save.stages['1-1'] = { stars: 3, bestScore: 100, bestTime: 60, cleared: true, sweepCount: 0 };
    expect(unclaimedAchievementCount(save)).toBe(1);
    claimAchievement(save, 'at_first_clear');
    expect(unclaimedAchievementCount(save)).toBe(0);
  });
});
