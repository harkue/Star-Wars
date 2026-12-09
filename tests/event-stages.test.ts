/**
 * V3.0 C1：活动专属关卡
 * - 活动期才可进入（startBattle 解析为 baseStage 创建运行器）
 * - 非活动期 / 未知 ID 拒绝
 * - 通关发放 limitMaterial
 * - 关卡地图摘要叠加活动关卡（unlocked=true，不进线性解锁链）
 */
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { GameSession } from '../src/ui/app-flow.ts';
import { MemoryStorage, SaveManager } from '../src/core/save/index.ts';
import {
  getActiveEventStage,
  listActiveEventStages,
} from '../src/core/event/index.ts';
import { buildStageSummary } from '../src/ui/view-models.ts';
import type { BattleInput } from '../src/core/battle/world.ts';

const IDLE: BattleInput = { moveX: 0, moveY: 0, skillPressed: false };

/** 星际庆典活动进行中（2027-01-01 ~ 2027-02-10） */
const ACTIVE_TIME = new Date('2027-01-15T00:00:00+08:00');
/** 活动尚未开始 */
const INACTIVE_TIME = new Date('2026-12-31T00:00:00+08:00');

function makeSession(): { session: GameSession; save: SaveManager } {
  const save = new SaveManager(new MemoryStorage());
  return { session: new GameSession(save), save };
}

/** 驱动战斗至结束（每帧清空敌人，强制推进波次） */
function runBattleToEnd(session: GameSession, maxFrames = 30000): void {
  session.skipBriefing();
  for (let i = 0; i < maxFrames; i++) {
    session.update(1 / 60, IDLE);
    // finishBattle 结束后 runner 置空、进入结算界面
    if (session.screens.screen === 'result') return;
    const world = session.currentRunner?.battleWorld;
    if (world) {
      world.enemies.forEach((e) => {
        e.alive = false;
      });
    }
  }
}

describe('活动专属关卡 · 解析', () => {
  beforeEach(() => vi.setSystemTime(ACTIVE_TIME));
  afterEach(() => vi.useRealTimers());

  it('活动期解析活动关卡（返回活动与关卡配置）', () => {
    const r = getActiveEventStage('event_new_year_1', ACTIVE_TIME);
    expect(r).not.toBeNull();
    expect(r!.event.id).toBe('new_year_2027');
    expect(r!.stage.id).toBe('event_new_year_1');
    expect(r!.stage.baseStage).toBe('1-7');
    expect(r!.stage.limitMaterial).toBe('festival_token');
    expect(r!.stage.limitMaterialAmount).toBe(10);
  });

  it('非活动期返回 null', () => {
    expect(getActiveEventStage('event_new_year_1', INACTIVE_TIME)).toBeNull();
  });

  it('普通关卡返回 null', () => {
    expect(getActiveEventStage('1-7', ACTIVE_TIME)).toBeNull();
  });

  it('未知 ID 返回 null', () => {
    expect(getActiveEventStage('event_none', ACTIVE_TIME)).toBeNull();
  });

  it('listActiveEventStages 只含进行中活动', () => {
    const active = listActiveEventStages(ACTIVE_TIME);
    expect(active.length).toBeGreaterThan(0);
    expect(active.every((e) => e.event.id === 'new_year_2027')).toBe(true);
    expect(listActiveEventStages(INACTIVE_TIME)).toEqual([]);
  });
});

describe('活动专属关卡 · 关卡地图摘要', () => {
  it('活动关卡摘要 unlocked=true 且携带活动信息', () => {
    const save = new SaveManager(new MemoryStorage());
    const summary = buildStageSummary('event_new_year_1', save.snapshot, ACTIVE_TIME);
    expect(summary).not.toBeNull();
    expect(summary!.unlocked).toBe(true);
    expect(summary!.event).toEqual({
      eventId: 'new_year_2027',
      eventName: '星际庆典',
      limitMaterial: 'festival_token',
      limitMaterialAmount: 10,
    });
    // 复用 baseStage 的波次/目标
    expect(summary!.waveCount).toBeGreaterThan(0);
    expect(summary!.objective.label).toBeTruthy();
  });

  it('活动关卡 cleared 跟随 baseStage 进度', () => {
    const save = new SaveManager(new MemoryStorage());
    save.mutate((d) => {
      d.stages['1-7'] = {
        stars: 3, bestScore: 900, bestTime: 60, cleared: true, sweepCount: 0,
      };
    });
    const summary = buildStageSummary('event_new_year_1', save.snapshot, ACTIVE_TIME);
    expect(summary!.cleared).toBe(true);
    expect(summary!.stars).toBe(3);
  });

  it('普通关卡摘要无 event 字段', () => {
    const save = new SaveManager(new MemoryStorage());
    const summary = buildStageSummary('1-1', save.snapshot, ACTIVE_TIME);
    expect(summary).not.toBeNull();
    expect(summary!.event).toBeUndefined();
  });

  it('非活动期活动关卡摘要为 null（不显示）', () => {
    const save = new SaveManager(new MemoryStorage());
    expect(
      buildStageSummary('event_new_year_1', save.snapshot, INACTIVE_TIME),
    ).toBeNull();
  });
});

describe('活动专属关卡 · 进入与结算', () => {
  beforeEach(() => vi.setSystemTime(ACTIVE_TIME));
  afterEach(() => vi.useRealTimers());

  it('活动期可进入活动关卡（运行器使用 baseStage 配置）', () => {
    const { session } = makeSession();
    expect(session.startBattle('event_new_year_1')).toBe(true);
    expect(session.screens.screen).toBe('battle');
    expect(session.currentRunner?.stage.id).toBe('1-7');
  });

  it('非活动期进入活动关卡被拒绝', () => {
    vi.setSystemTime(INACTIVE_TIME);
    const { session } = makeSession();
    expect(session.startBattle('event_new_year_1')).toBe(false);
    expect(session.screens.screen).not.toBe('battle');
  });

  it('活动关卡通关发放 limitMaterial', () => {
    const { session, save } = makeSession();
    expect(session.startBattle('event_new_year_1')).toBe(true);

    runBattleToEnd(session);

    expect(session.screens.screen).toBe('result');
    expect(save.snapshot.events.materials.festival_token).toBe(10);
    // 进度记在 baseStage 上（不污染活动关卡解锁链）
    expect(save.snapshot.stages['1-7']?.cleared).toBe(true);
    expect(save.snapshot.stages['event_new_year_1']).toBeUndefined();
  });

  it('活动关卡失败不发放材料', () => {
    const { session, save } = makeSession();
    expect(session.startBattle('event_new_year_1')).toBe(true);
    session.skipBriefing();
    // 玩家直接阵亡
    const world = session.currentRunner!.battleWorld!;
    world.player.invincibleTimer = 0;
    world.player.shield = 0;
    world.player.hp = 1;
    world.enemyBullets.add({
      kind: 'enemyBullet',
      alive: true,
      x: world.player.x,
      y: world.player.y,
      vx: 0,
      vy: 0,
      radius: 10,
      damage: 99,
      gravity: 0,
      pattern: 'direct',
      life: 5,
    });
    session.update(1 / 60, IDLE);

    expect(session.screens.screen).toBe('result');
    expect(save.snapshot.events.materials.festival_token).toBeUndefined();
  });
});
