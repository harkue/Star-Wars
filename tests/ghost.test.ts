import { describe, expect, it } from 'vitest';
import {
  GhostRecorder,
  GhostEventPlayer,
  ghostEventsUpTo,
  sampleGhostAt,
} from '../src/core/ghost/index.ts';
import type { GhostReplay } from '../src/core/ghost/index.ts';
import type { BattleEvent } from '../src/core/battle/world.ts';
import { GameSession } from '../src/ui/app-flow.ts';
import type { SessionEvent } from '../src/ui/app-flow.ts';
import { MemoryStorage, SaveManager } from '../src/core/save/index.ts';
import type { BattleInput } from '../src/core/battle/world.ts';
import { loadConfig } from '../src/config/index.ts';

const IDLE: BattleInput = { moveX: 0, moveY: 0, skillPressed: false };
const config = loadConfig();
/** 第一个常规关卡（普通关卡录幽灵；无尽不录） */
const STAGE = config.stageOrder[0]!;

/** 录制器测试用世界快照 */
function fakeWorld(
  elapsed: number,
  player: { x: number; y: number },
  events: BattleEvent[] = [],
): { elapsed: number; player: { x: number; y: number }; events: BattleEvent[] } {
  return { elapsed, player, events };
}

function makeSave(): SaveManager {
  return new SaveManager(new MemoryStorage());
}

/** 推进若干帧（让录制器在 combat 阶段采样） */
function runFrames(session: GameSession, frames: number): void {
  for (let i = 0; i < frames; i++) session.update(1 / 60, IDLE);
}

/** 强制结束当前战斗（模拟玩家阵亡） */
function killPlayer(session: GameSession): void {
  const runner = session.currentRunner;
  if (!runner) return;
  session.skipBriefing();
  const world = runner.battleWorld;
  if (!world) return;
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
}

describe('幽灵录制器 · 位置降采样', () => {
  it('按 0.1s 间隔降采样位置', () => {
    const r = new GhostRecorder();
    r.record(fakeWorld(0, { x: 1, y: 2 }));
    r.record(fakeWorld(0.05, { x: 3, y: 4 })); // 间隔不足，跳过
    r.record(fakeWorld(0.1, { x: 5, y: 6 }));
    r.record(fakeWorld(0.2, { x: 7, y: 8 }));
    expect(r.finish('solar-1', 'falcon', { elapsed: 0.2, score: 10 }).samples).toEqual([
      { t: 0, x: 1, y: 2 },
      { t: 0.1, x: 5, y: 6 },
      { t: 0.2, x: 7, y: 8 },
    ]);
  });

  it('采样点超过上限后不再记录（防存档膨胀）', () => {
    const r = new GhostRecorder(0.125); // 二进制精确间隔，避免浮点漂移漏采
    for (let i = 0; i < 2000; i++) {
      r.record(fakeWorld(i * 0.125, { x: i, y: 0 }));
    }
    const replay = r.finish('solar-1', 'falcon', { elapsed: 250, score: 1 });
    expect(replay.samples.length).toBe(1200);
    // 首点保留，末点封顶
    expect(replay.samples[0]).toEqual({ t: 0, x: 0, y: 0 });
    expect(replay.samples[1199]).toEqual({ t: 149.875, x: 1199, y: 0 });
  });
});

describe('幽灵录制器 · 事件去重', () => {
  it('同一事件对象多次 record 只记一次（身份去重）', () => {
    const r = new GhostRecorder();
    const ev: BattleEvent = { type: 'shoot', x: 10, y: 20 };
    r.record(fakeWorld(1, { x: 0, y: 0 }, [ev]));
    r.record(fakeWorld(1.05, { x: 0, y: 0 }, [ev])); // 同一对象重复入队
    const replay = r.finish('solar-1', 'falcon', { elapsed: 1.05, score: 0 });
    expect(replay.events).toEqual([{ t: 1, kind: 'shoot', x: 10, y: 20 }]);
  });

  it('开火与技能事件均按时间轴记录', () => {
    const r = new GhostRecorder();
    r.record(
      fakeWorld(2, { x: 0, y: 0 }, [
        { type: 'shoot', x: 5, y: 6 },
        { type: 'skillActivated', skillId: 'nova' },
      ]),
    );
    const replay = r.finish('solar-1', 'falcon', { elapsed: 2, score: 0 });
    expect(replay.events).toEqual([
      { t: 2, kind: 'shoot', x: 5, y: 6 },
      { t: 2, kind: 'skill', skillId: 'nova' },
    ]);
  });
});

describe('幽灵回放采样', () => {
  const replay: GhostReplay = {
    stageId: 'solar-1',
    shipId: 'falcon',
    elapsed: 10,
    score: 100,
    samples: [
      { t: 0, x: 0, y: 0 },
      { t: 10, x: 100, y: 50 },
    ],
    events: [{ t: 5, kind: 'shoot', x: 50, y: 25 }],
  };

  it('线性插值取中间时刻位置', () => {
    expect(sampleGhostAt(replay, 5)).toEqual({ x: 50, y: 25 });
  });

  it('早于首点取首点，晚于末点取末点', () => {
    expect(sampleGhostAt(replay, -1)).toEqual({ x: 0, y: 0 });
    expect(sampleGhostAt(replay, 99)).toEqual({ x: 100, y: 50 });
  });

  it('无样本返回 null', () => {
    expect(sampleGhostAt({ ...replay, samples: [] }, 5)).toBeNull();
  });

  it('ghostEventsUpTo 返回该时刻之前的事件', () => {
    expect(ghostEventsUpTo(replay, 4.9)).toEqual([]);
    expect(ghostEventsUpTo(replay, 5)).toEqual([{ t: 5, kind: 'shoot', x: 50, y: 25 }]);
    expect(ghostEventsUpTo(replay, 10)).toHaveLength(1);
  });
});

describe('幽灵事件播放器 · 时间轴推进（V4.0 F4）', () => {
  const replay: GhostReplay = {
    stageId: 'solar-1',
    shipId: 'falcon',
    elapsed: 10,
    score: 100,
    samples: [],
    events: [
      { t: 1, kind: 'shoot', x: 10, y: 20 },
      { t: 3, kind: 'skill', skillId: 'nova' },
      { t: 5, kind: 'shoot', x: 30, y: 40 },
    ],
  };

  it('按时间轴逐次触发事件（不重复）', () => {
    const p = new GhostEventPlayer();
    p.setReplay(replay);
    expect(p.advance(0.5)).toEqual([]);
    expect(p.advance(1.5)).toEqual([{ t: 1, kind: 'shoot', x: 10, y: 20 }]);
    expect(p.advance(2.5)).toEqual([]);
    expect(p.advance(3.5)).toEqual([{ t: 3, kind: 'skill', skillId: 'nova' }]);
    expect(p.advance(6)).toEqual([{ t: 5, kind: 'shoot', x: 30, y: 40 }]);
    // 已触发过的事件不再重复
    expect(p.advance(10)).toEqual([]);
  });

  it('一次跨越多个事件时全部返回', () => {
    const p = new GhostEventPlayer();
    p.setReplay(replay);
    expect(p.advance(6)).toHaveLength(3);
  });

  it('时间回退时重置游标（重开战斗不丢事件）', () => {
    const p = new GhostEventPlayer();
    p.setReplay(replay);
    p.advance(6);
    expect(p.advance(6)).toEqual([]);
    // 时间回退到 2s → 游标重置，1s 的事件应重新触发
    expect(p.advance(2)).toEqual([{ t: 1, kind: 'shoot', x: 10, y: 20 }]);
  });

  it('切换回放时重置游标', () => {
    const p = new GhostEventPlayer();
    p.setReplay(replay);
    p.advance(6);
    p.setReplay(replay);
    expect(p.advance(6)).toHaveLength(3);
  });

  it('无回放时不触发任何事件', () => {
    const p = new GhostEventPlayer();
    expect(p.advance(10)).toEqual([]);
    p.setReplay(null);
    expect(p.advance(10)).toEqual([]);
  });
});

describe('幽灵竞速 · 会话接线（V4.0 F4）', () => {
  it('普通关卡战斗结束封存回放并写入存档（首破纪录）', () => {
    const save = makeSave();
    const session = new GameSession(save);
    const events: SessionEvent[] = [];
    session.on((e) => events.push(e));
    session.startBattle(STAGE);
    session.skipBriefing();
    runFrames(session, 30); // 0.5s：录制器至少采样若干点
    killPlayer(session);

    const finished = events.find((e) => e.type === 'stageFinished');
    expect(finished).toBeDefined();
    const replay = save.snapshot.stats.ghostReplays[STAGE];
    expect(replay).toBeDefined();
    expect(replay!.stageId).toBe(STAGE);
    expect(replay!.samples.length).toBeGreaterThan(0);
    expect(session.ghostReplay(STAGE)?.score).toBe(replay!.score);
  });

  it('更低分不覆盖已有最佳回放', () => {
    const save = makeSave();
    save.mutate((d) => {
      d.stats.ghostReplays[STAGE] = {
        stageId: STAGE,
        shipId: 'falcon',
        elapsed: 999,
        score: 999999,
        samples: [{ t: 0, x: 0, y: 0 }],
        events: [],
      };
    });
    const session = new GameSession(save);
    session.startBattle(STAGE);
    session.skipBriefing();
    runFrames(session, 30);
    killPlayer(session);
    // 存档里的高分回放未被覆盖
    expect(save.snapshot.stats.ghostReplays[STAGE]!.score).toBe(999999);
  });

  it('无尽模式不录制幽灵', () => {
    const save = makeSave();
    save.mutate((d) => {
      d.stages['void-8'] = {
        stars: 3,
        bestScore: 1,
        bestTime: 1,
        cleared: true,
        sweepCount: 0,
      };
    });
    const session = new GameSession(save);
    const events: SessionEvent[] = [];
    session.on((e) => events.push(e));
    session.startEndless();
    killPlayer(session);

    const finished = events.find((e) => e.type === 'stageFinished');
    expect(finished!.result.stageId).toBe('endless');
    expect(save.snapshot.stats.ghostReplays['endless']).toBeUndefined();
    expect(session.ghostReplay('endless')).toBeNull();
  });

  it('离线时 fetchGhostRival 回退本地最佳', async () => {
    const save = makeSave();
    save.mutate((d) => {
      d.stats.ghostReplays[STAGE] = {
        stageId: STAGE,
        shipId: 'falcon',
        elapsed: 42,
        score: 77,
        samples: [{ t: 0, x: 0, y: 0 }],
        events: [],
      };
    });
    const session = new GameSession(save);
    const rival = await session.fetchGhostRival(STAGE);
    expect(rival?.score).toBe(77);
  });

  it('无本地幽灵且无在线榜时返回 null', async () => {
    const session = new GameSession(makeSave());
    expect(await session.fetchGhostRival(STAGE)).toBeNull();
  });

  it('fetchStageRank 离线回退本地榜（自己即第 1 名）', async () => {
    const save = makeSave();
    save.mutate((d) => {
      d.stages[STAGE] = {
        stars: 3,
        bestScore: 1000,
        bestTime: 60,
        cleared: true,
        sweepCount: 0,
      };
    });
    const session = new GameSession(save);
    expect(await session.fetchStageRank(STAGE)).toBe(1);
  });

  it('fetchStageRank 未上榜时返回 null', async () => {
    const session = new GameSession(makeSave());
    expect(await session.fetchStageRank(STAGE)).toBeNull();
  });
});
