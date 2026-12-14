import { describe, expect, it } from 'vitest';
import { GameSession } from '../src/ui/app-flow.ts';
import type { SessionEvent } from '../src/ui/app-flow.ts';
import { StageRunner } from '../src/core/stage/runner.ts';
import type { BattleWorld } from '../src/core/battle/world.ts';
import { loadConfig } from '../src/config/index.ts';
import {
  endlessScore,
  endlessState,
  isEndlessUnlocked,
  settleEndless,
} from '../src/core/endless/index.ts';
import type { EndlessRecord } from '../src/core/endless/index.ts';
import { MemoryStorage, SaveManager } from '../src/core/save/index.ts';
import type { BattleInput } from '../src/core/battle/world.ts';
import { buildMainMenu } from '../src/ui/view-models.ts';

const IDLE: BattleInput = { moveX: 0, moveY: 0, skillPressed: false };
const config = loadConfig();

function makeSave(): SaveManager {
  return new SaveManager(new MemoryStorage());
}

/** 通关深空终章（void-8）→ 解锁无尽 */
function clearVoid8(save: SaveManager): void {
  save.mutate((d) => {
    d.stages['void-8'] = {
      stars: 3,
      bestScore: 1,
      bestTime: 1,
      cleared: true,
      sweepCount: 0,
    };
  });
}

/** 每帧清空敌人，强制推进无尽波次 */
function advanceWaves(world: BattleWorld, frames: number): void {
  for (let i = 0; i < frames; i++) {
    world.update(1 / 60, IDLE);
    world.enemies.forEach((e) => {
      e.alive = false;
    });
  }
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

describe('无尽模式 · 解锁与计分（V4.0 F3）', () => {
  it('无尽分口径：存活×10 + 击杀×5', () => {
    expect(endlessScore(60, 20)).toBe(700);
    expect(endlessScore(0, 0)).toBe(0);
    expect(endlessScore(12.4, 3)).toBe(139); // 124 + 15，四舍五入
  });

  it('默认存档未解锁无尽', () => {
    expect(isEndlessUnlocked(makeSave().snapshot)).toBe(false);
  });

  it('通关深空终章（void-8）后解锁', () => {
    const save = makeSave();
    expect(isEndlessUnlocked(save.snapshot)).toBe(false);
    clearVoid8(save);
    expect(isEndlessUnlocked(save.snapshot)).toBe(true);
  });

  it('endlessState 返回解锁状态与最高纪录', () => {
    const save = makeSave();
    const locked = endlessState(save.snapshot);
    expect(locked).toEqual({ unlocked: false, best: null });

    clearVoid8(save);
    settleEndless(save.snapshot, { elapsed: 100, kills: 10, waves: 8 });
    const unlocked = endlessState(save.snapshot);
    expect(unlocked.unlocked).toBe(true);
    expect(unlocked.best?.score).toBe(1050);
  });

  it('主菜单视图模型带最高无尽分（V4.0 F3 双端展示）', () => {
    const save = makeSave();
    // 未解锁且无纪录
    const fresh = buildMainMenu(save.snapshot);
    expect(fresh.endlessUnlocked).toBe(false);
    expect(fresh.endlessBest).toBeNull();

    // 解锁并结算后主菜单带出纪录
    clearVoid8(save);
    settleEndless(save.snapshot, { elapsed: 100, kills: 10, waves: 8 });
    const vm = buildMainMenu(save.snapshot);
    expect(vm.endlessUnlocked).toBe(true);
    expect(vm.endlessBest?.score).toBe(1050);
    expect(vm.endlessBest?.waves).toBe(8);
  });
});

describe('无尽模式 · 纪录结算', () => {
  it('首次结算写入纪录', () => {
    const save = makeSave();
    const record = settleEndless(save.snapshot, { elapsed: 100, kills: 10, waves: 8 });
    expect(record).toEqual({ score: 1050, elapsed: 100, kills: 10, waves: 8 });
    expect(save.snapshot.stats.endlessBest).toEqual(record);
  });

  it('低分不覆盖最高纪录', () => {
    const save = makeSave();
    settleEndless(save.snapshot, { elapsed: 100, kills: 10, waves: 8 });
    const record = settleEndless(save.snapshot, { elapsed: 50, kills: 2, waves: 4 });
    expect(record.score).toBe(1050);
    expect(record.elapsed).toBe(100);
    expect(record.waves).toBe(8);
  });

  it('高分更新纪录', () => {
    const save = makeSave();
    settleEndless(save.snapshot, { elapsed: 100, kills: 10, waves: 8 });
    const record = settleEndless(save.snapshot, { elapsed: 200, kills: 30, waves: 15 });
    expect(record).toEqual({ score: 2150, elapsed: 200, kills: 30, waves: 15 });
  });
});

describe('无尽模式 · 世界波次递增', () => {
  it('锚点关卡存在（objective type endless）', () => {
    const stage = config.stages.get('endless');
    expect(stage).toBeDefined();
    expect(stage!.objective.type).toBe('endless');
  });

  it('清波后追加下一波且波数递增', () => {
    const runner = new StageRunner('endless', 'falcon');
    runner.skipBriefing();
    const world = runner.battleWorld!;
    expect(world.waveProgress.current).toBe(1);

    // 生成间隔决定波次推进速度：15s 足够推进到第 2 波
    advanceWaves(world, 1500);
    expect(world.waveProgress.current).toBeGreaterThanOrEqual(2);
  });

  it('无尽模式 total=0 标记「无尽」（HUD 只显示已达波数）', () => {
    const runner = new StageRunner('endless', 'falcon');
    runner.skipBriefing();
    const world = runner.battleWorld!;
    // 波数无限 → total 无意义，用 0 标记；表现层据此只展示 current
    expect(world.waveProgress.total).toBe(0);
    expect(world.waveProgress.remaining).toBe(0);
    expect(world.waveProgress.current).toBeGreaterThanOrEqual(1);
  });

  it('普通关卡波次进度语义不变（total 为波次总数）', () => {
    const runner = new StageRunner('1-1', 'falcon');
    runner.skipBriefing();
    const world = runner.battleWorld!;
    expect(world.waveProgress.total).toBeGreaterThan(0);
    expect(world.waveProgress.remaining).toBeGreaterThan(0);
  });

  it('每 5 波追加 striker 混合波（威胁递进）', () => {
    const runner = new StageRunner('endless', 'falcon');
    runner.skipBriefing();
    const world = runner.battleWorld!;
    const seenTypes = new Set<string>();
    // 累计约 117s 模拟（V6.0 A：void-8 密度系数 ×1.3→×1.7，波次生成时间变长，需更长窗口推进过第 5 波）
    for (let i = 0; i < 7000; i++) {
      world.update(1 / 60, IDLE);
      world.enemies.forEach((e) => {
        seenTypes.add(e.typeId);
        e.alive = false;
      });
    }
    expect(world.waveProgress.current).toBeGreaterThanOrEqual(5);
    expect(seenTypes.has('swarmling')).toBe(true);
    expect(seenTypes.has('striker')).toBe(true);
  });

  it('V6.0 B：敌人池按波数分层解锁（10 波 interceptor / 25 波 phantom）', () => {
    const runner = new StageRunner('endless', 'falcon');
    runner.skipBriefing();
    const world = runner.battleWorld!;
    const seenTypes = new Set<string>();
    // 25 波解锁 phantom：每波约 20~40s（数量递增 + 分层追加波），留足窗口推进过第 25 波
    for (let i = 0; i < 90000; i++) {
      world.update(1 / 60, IDLE);
      world.enemies.forEach((e) => {
        seenTypes.add(e.typeId);
        e.alive = false;
      });
    }
    expect(world.waveProgress.current).toBeGreaterThanOrEqual(25);
    // 分层爬坡：10 波解锁 interceptor，15 波 bomber，20 波 elite，25 波 phantom
    expect(seenTypes.has('interceptor')).toBe(true);
    expect(seenTypes.has('bomber')).toBe(true);
    expect(seenTypes.has('elite')).toBe(true);
    expect(seenTypes.has('phantom')).toBe(true);
  });

  it('每推进一波发出 waveAnnounce 播报事件（波数递增）', () => {
    const runner = new StageRunner('endless', 'falcon');
    runner.skipBriefing();
    const world = runner.battleWorld!;
    const announced: number[] = [];
    // 收集事件并清波推进（波间隔按真实生成节奏，需 60s+ 模拟 3 波）
    for (let i = 0; i < 4200 && announced.length < 3; i++) {
      world.update(1 / 60, IDLE);
      for (const ev of world.drainEvents()) {
        if (ev.type === 'waveAnnounce') announced.push(ev.wave);
      }
      world.enemies.forEach((e) => {
        e.alive = false;
      });
    }
    expect(announced.length).toBeGreaterThanOrEqual(2);
    // 播报波数严格递增（2、3…）
    for (let i = 1; i < announced.length; i++) {
      expect(announced[i]!).toBeGreaterThan(announced[i - 1]!);
    }
    expect(announced[0]).toBeGreaterThanOrEqual(2);
  });

  it('无尽模式无通关概念：长时间清波后仍在战斗中', () => {
    const runner = new StageRunner('endless', 'falcon');
    runner.skipBriefing();
    const world = runner.battleWorld!;
    advanceWaves(world, 1500);
    expect(runner.currentPhase).toBe('combat');
    expect(runner.stageResult).toBeNull();
    expect(world.waveProgress.current).toBeGreaterThan(1);
  });

  it('玩家阵亡后产生失败结算（无尽分支）', () => {
    const runner = new StageRunner('endless', 'falcon');
    runner.skipBriefing();
    const world = runner.battleWorld!;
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
    world.update(1 / 60, IDLE);
    runner.update(1 / 60, IDLE);
    expect(runner.currentPhase).toBe('failed');
    expect(runner.stageResult!.victory).toBe(false);
  });
});

describe('无尽模式 · 会话接线', () => {
  function makeSession(): { session: GameSession; save: SaveManager } {
    const save = new SaveManager(new MemoryStorage());
    return { session: new GameSession(save), save };
  }

  it('未解锁时 startEndless 拒绝并提示', async () => {
    const { session } = makeSession();
    await session.initialize();
    expect(session.startEndless()).toBe(false);
    expect(session.flowError).toBe('通关深空终章后解锁无尽模式');
    expect(session.screens.screen).toBe('main_menu');
  });

  it('解锁后 startEndless 进入战斗', () => {
    const { session, save } = makeSession();
    clearVoid8(save);
    expect(session.startEndless()).toBe(true);
    expect(session.screens.screen).toBe('battle');
    expect(session.currentRunner?.stage.id).toBe('endless');
  });

  it('死亡结算派发 stageFinished 且携带无尽数据', () => {
    const { session, save } = makeSession();
    clearVoid8(save);
    const events: SessionEvent[] = [];
    session.on((e) => events.push(e));
    session.startEndless();
    session.skipBriefing();
    // 预置存活时长，保证无尽分 > 0
    session.currentRunner!.battleWorld!.elapsed = 120;
    killPlayer(session);

    const finished = events.find((e) => e.type === 'stageFinished');
    expect(finished).toBeDefined();
    expect(finished!.result.stageId).toBe('endless');
    expect(finished!.result.endless).toBeDefined();
    expect(finished!.result.endless!.score).toBeGreaterThan(0);
    expect(session.screens.screen).toBe('result');
    // 纪录已写盘
    expect(save.snapshot.stats.endlessBest).not.toBeNull();
  });

  it('无尽结算不推进关卡进度（无 stages.endless 记录）', () => {
    const { session, save } = makeSession();
    clearVoid8(save);
    session.startEndless();
    killPlayer(session);
    expect(save.snapshot.stages['endless']).toBeUndefined();
    expect(session.snapshot.stages['void-8']?.cleared).toBe(true);
  });

  it('再来一局重开无尽（endlessMode 保持）', () => {
    const { session, save } = makeSession();
    clearVoid8(save);
    session.startEndless();
    killPlayer(session);
    expect(session.screens.screen).toBe('result');
    session.retry();
    expect(session.screens.screen).toBe('battle');
    expect(session.currentRunner?.stage.id).toBe('endless');
  });

  it('无尽模式不消耗体力（V4.2.1）', () => {
    const { session, save } = makeSession();
    clearVoid8(save);
    const before = save.snapshot.stamina.current;
    expect(session.startEndless()).toBe(true);
    expect(save.snapshot.stamina.current).toBe(before);
    killPlayer(session);
    // 结算后重开也不消耗
    session.retry();
    expect(save.snapshot.stamina.current).toBe(before);
  });

  it('无尽击杀/擦弹累计进成就统计（V4.2.2）', () => {
    const { session, save } = makeSession();
    clearVoid8(save);
    session.startEndless();
    session.skipBriefing();
    // 制造击杀与擦弹后阵亡
    const world = session.currentRunner!.battleWorld!;
    world.enemies.forEach((e) => {
      e.alive = false; // 清场避免干扰
    });
    world.player.stats.kills = 7;
    world.player.stats.graze = 13;
    killPlayer(session);
    const stats = save.snapshot.stats;
    expect(stats.totalKills).toBe(7);
    expect(stats.totalGraze).toBe(13);
    expect(stats.shipsUsed).toContain(session.snapshot.selectedShip);
    // noDamageStages 不记（无尽无「无伤通关」语义）
    expect(stats.noDamageStages).not.toContain('endless');
  });

  it('体力为 0 时仍可开启无尽（对比普通关卡会被拒绝）', () => {
    const { session, save } = makeSession();
    clearVoid8(save);
    save.mutate((d) => {
      d.stamina.current = 0;
    });
    expect(session.startEndless()).toBe(true);
    expect(session.currentRunner?.stage.id).toBe('endless');
  });

  it('V6.0 B：无尽结算以 stageId=endless 上报好友榜', async () => {
    const save = makeSave();
    clearVoid8(save);
    const submitted: Array<{ stageId: string; score: number }> = [];
    const session = new GameSession(save);
    session.leaderboardApi = {
      submit: async (_token, report) => {
        submitted.push({ stageId: report.stageId, score: report.score });
      },
      fetch: async () => [],
    };
    session.storage = {
      read: (key) => (key === 'token' ? 'test-token' : null),
      write: () => {},
    };
    session.startEndless();
    session.skipBriefing();
    session.currentRunner!.battleWorld!.elapsed = 120;
    killPlayer(session);
    // 上报为异步，等待微任务队列排空
    await new Promise((r) => setTimeout(r, 0));
    expect(submitted).toHaveLength(1);
    expect(submitted[0]!.stageId).toBe('endless');
    expect(submitted[0]!.score).toBeGreaterThan(0);
  });

  it('V6.0 B：无尽模式不录制幽灵轨迹', () => {
    const { session, save } = makeSession();
    clearVoid8(save);
    session.startEndless();
    // 幽灵录制器仅普通关卡创建
    expect((session as unknown as { ghostRecorder: unknown }).ghostRecorder).toBeNull();
  });
});
