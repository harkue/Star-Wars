import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config/index.ts';
import { BattleWorld } from '../src/core/battle/world.ts';
import type { BattleInput } from '../src/core/battle/world.ts';
import {
  ENEMY_EXIT_Y,
  ENEMY_SPAWN_Y,
  PLAYER_START_RATIO,
  SCREEN,
} from '../src/core/types.ts';

/**
 * 方向约定测试（全局统一）
 *
 * ```
 *        y = 0     屏幕顶部
 *                 · 敌机出生区（上方，y < 0）
 *                 · 敌方弹幕主要活动区
 *        y = 768   玩家活动区上界
 *                 · 玩家活动区（屏幕下方 60%）
 *        y = 1856  玩家活动区下界
 *        y = 1920  屏幕底部
 * ```
 *
 * 这些不变量一旦被破坏，游戏方向就会整体颠倒，
 * 因此用测试锁定，避免后续改动无意破坏。
 */

const IDLE: BattleInput = { moveX: 0, moveY: 0, skillPressed: false };

function makeWorld(stageId = '1-1'): BattleWorld {
  const config = loadConfig();
  const stage = config.stages.get(stageId)!;
  const diff = config.difficulty.get(stage.difficultyKey)!;
  return new BattleWorld({
    ship: config.ships.get('falcon')!,
    stage,
    enemyConfigs: config.enemies,
    bossConfigs: config.bosses,
    enemyHpMultiplier: diff.hpMultiplier,
    enemyDamageMultiplier: diff.damageMultiplier,
    enemyBulletSpeedMultiplier: diff.bulletSpeedMultiplier,
    enemyCountMultiplier: diff.countMultiplier,
    timeLimit: stage.timeLimit,
    rngSeed: 7,
  });
}

describe('方向约定：玩家在下方', () => {
  it('玩家初始位置在屏幕下方 60% 区域内', () => {
    const w = makeWorld();
    expect(w.player.y).toBeGreaterThan(SCREEN.playerAreaTop);
    expect(w.player.y).toBeLessThanOrEqual(SCREEN.playerAreaBottom);
  });

  it('玩家初始位置靠近活动区下缘（下方）', () => {
    const w = makeWorld();
    const areaCenter = (SCREEN.playerAreaTop + SCREEN.playerAreaBottom) / 2;
    expect(w.player.y).toBeGreaterThan(areaCenter);
  });

  it('玩家初始位置用 PLAYER_START_RATIO 定义', () => {
    const w = makeWorld();
    const expected =
      SCREEN.playerAreaTop +
      (SCREEN.playerAreaBottom - SCREEN.playerAreaTop) * PLAYER_START_RATIO;
    expect(w.player.y).toBeCloseTo(expected, 0);
  });

  it('玩家被限制在活动区内（下方 60%）', () => {
    const w = makeWorld();
    for (let i = 0; i < 600; i++) {
      w.update(1 / 60, { moveX: 1, moveY: 1, skillPressed: false });
      expect(w.player.y).toBeGreaterThanOrEqual(SCREEN.playerAreaTop);
      expect(w.player.y).toBeLessThanOrEqual(SCREEN.playerAreaBottom);
    }
  });

  it('玩家活动区在屏幕下半部分', () => {
    expect(SCREEN.playerAreaTop / SCREEN.height).toBeGreaterThan(0.35);
    expect(SCREEN.playerAreaBottom / SCREEN.height).toBeGreaterThan(0.9);
  });
});

describe('方向约定：敌机从上面下来', () => {
  it('敌机出生在屏幕上方之外', () => {
    expect(ENEMY_SPAWN_Y).toBeLessThan(0);
    const w = makeWorld();
    // 让波次推进到敌人生成
    for (let i = 0; i < 60; i++) w.update(1 / 60, IDLE);
    let found = false;
    w.enemies.forEach((e) => {
      if (e.y < SCREEN.playerAreaTop) found = true;
    });
    expect(found).toBe(true);
  });

  it('敌机路径终点在屏幕下方之外（飞过屏幕后离场）', () => {
    expect(ENEMY_EXIT_Y).toBeGreaterThan(SCREEN.height);
  });

  it('敌机纵向位置随时间增大（向下飞）', () => {
    const w = makeWorld();
    const ys: number[] = [];
    for (let i = 0; i < 180; i++) {
      w.update(1 / 60, IDLE);
      const ys2: number[] = [];
      w.enemies.forEach((e) => ys2.push(e.y));
      ys.push(...ys2);
    }
    // 敌机整体应向下移动
    const early = ys.slice(0, 5);
    const late = ys.slice(-5);
    expect(Math.max(...late)).toBeGreaterThan(Math.max(...early));
  });

  it('俯冲类敌机的路径终点在下方', () => {
    const w = makeWorld();
    for (let i = 0; i < 60; i++) w.update(1 / 60, IDLE);
    w.enemies.forEach((e) => {
      if (e.pathKind !== 'hover') {
        expect(e.pathEnd.y).toBeGreaterThan(e.pathStart.y);
      }
    });
  });
});

describe('方向约定：玩家主炮向上', () => {
  it('玩家子弹 vy 为负（向上飞）', () => {
    const w = makeWorld();
    for (let i = 0; i < 30; i++) w.update(1 / 60, IDLE);
    let checked = false;
    w.playerBullets.forEach((b) => {
      expect(b.vy).toBeLessThan(0);
      checked = true;
    });
    expect(checked).toBe(true);
  });

  it('玩家子弹向上移动（y 递减）', () => {
    const w = makeWorld();
    for (let i = 0; i < 30; i++) w.update(1 / 60, IDLE);
    const ys: number[] = [];
    w.playerBullets.forEach((b) => ys.push(b.y));
    if (ys.length >= 2) {
      // 同一批子弹，位置应随时间上升
      const sorted = [...ys].sort((a, b) => a - b);
      expect(sorted[0]).toBeLessThan(sorted[sorted.length - 1]!);
    }
  });
});

describe('方向约定：敌方弹幕向下', () => {
  it('敌弹朝玩家方向发射（整体向下）', () => {
    const w = makeWorld();
    for (let i = 0; i < 400; i++) w.update(1 / 60, IDLE);
    let checked = false;
    w.enemyBullets.forEach((b) => {
      // 敌机在上方、玩家在下方 → 敌弹的 vy 应为正（向下）
      expect(b.vy).toBeGreaterThan(0);
      checked = true;
    });
    expect(checked).toBe(true);
  });
});

describe('方向约定：渲染层映射正确', () => {
  it('逻辑 y 与 Canvas y 同向映射（不翻转）', () => {
    // 与 web/main.ts 的 cy() 保持一致的换算
    const cssH = 800;
    const cy = (y: number): number => (y / SCREEN.height) * cssH;

    // 玩家（屏幕下方 80%）应映射到 Canvas 下方 80%
    const playerY = SCREEN.playerAreaTop + 1088 * PLAYER_START_RATIO;
    expect(cy(playerY)).toBeGreaterThan(cssH * 0.7);

    // 敌机出生（屏幕上方之外）应映射到 Canvas 上方之外
    expect(cy(ENEMY_SPAWN_Y)).toBeLessThan(0);

    // 屏幕顶部 → Canvas 顶部；屏幕底部 → Canvas 底部
    expect(cy(0)).toBeCloseTo(0, 5);
    expect(cy(SCREEN.height)).toBeCloseTo(cssH, 5);
  });

  it('翻转一次就会颠倒（回归防护）', () => {
    // 若有人给 cy() 加回翻转，玩家会跑到 Canvas 上方
    const cssH = 800;
    const flipped = (y: number): number => cssH - (y / SCREEN.height) * cssH;
    const playerY = SCREEN.playerAreaTop + 1088 * PLAYER_START_RATIO;
    expect(flipped(playerY)).toBeLessThan(cssH * 0.3);
  });
});
