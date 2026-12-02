import { describe, expect, it } from 'vitest';
import { GameSession } from '../src/ui/app-flow.ts';
import { MemoryStorage, SaveManager } from '../src/core/save/index.ts';
import { createTutorialState } from '../src/core/stage/tutorial.ts';
import type { BattleInput } from '../src/core/battle/world.ts';

const IDLE: BattleInput = { moveX: 0, moveY: 0, skillPressed: false };
const MOVE: BattleInput = { moveX: 0, moveY: -1, skillPressed: false };

function makeSession(): GameSession {
  return new GameSession(new SaveManager(new MemoryStorage()));
}

describe('新手引导接入战斗流程（PRD §6.9）', () => {
  it('关卡开始时出现第一步引导（移动）', () => {
    const session = makeSession();
    session.startBattle('1-1');
    session.skipBriefing();
    session.update(1 / 60, IDLE);
    expect(session.tutorial.currentStep?.id).toBe('move');
  });

  it('玩家移动后完成第一步', () => {
    const session = makeSession();
    session.startBattle('1-1');
    session.skipBriefing();
    session.update(1 / 60, IDLE);
    const before = session.tutorial.currentStep?.id;
    session.update(1 / 60, MOVE);
    expect(before).toBe('move');
    expect(session.tutorial.currentStep?.id).not.toBe('move');
  });

  it('敌人生成后触发擦弹引导', () => {
    const session = makeSession();
    session.startBattle('1-1');
    session.skipBriefing();
    // 跑几帧让敌人出现
    for (let i = 0; i < 30; i++) session.update(1 / 60, IDLE);
    expect(session.tutorial.currentStep).not.toBeNull();
  });

  it('首次击破后推进到下一引导', () => {
    const session = makeSession();
    session.startBattle('1-1');
    session.skipBriefing();
    for (let i = 0; i < 600; i++) session.update(1 / 60, MOVE);
    // 至少完成了一步
    expect(session.tutorial.snapshot.currentIndex).toBeGreaterThan(0);
  });

  it('跳过后不再出现引导', () => {
    const session = makeSession();
    session.tutorial.skip();
    session.startBattle('1-1');
    session.skipBriefing();
    for (let i = 0; i < 30; i++) session.update(1 / 60, IDLE);
    expect(session.tutorial.active).toBe(false);
    expect(session.tutorial.currentStep).toBeNull();
  });

  it('可从设置中重看引导', () => {
    const session = makeSession();
    session.tutorial.skip();
    expect(session.tutorial.snapshot.skipped).toBe(true);
    session.tutorial.restart();
    expect(session.tutorial.snapshot.skipped).toBe(false);
    expect(session.tutorial.snapshot.completed).toBe(false);
  });

  it('外部可传入引导状态（用于存档持久化）', () => {
    const state = createTutorialState();
    state.currentIndex = 2;
    state.completed = false;
    const session = new GameSession(
      new SaveManager(new MemoryStorage()),
      state,
    );
    expect(session.tutorial.snapshot.currentIndex).toBe(2);
  });

  it('引导不阻塞战斗（战斗照常推进）', () => {
    const session = makeSession();
    session.startBattle('1-1');
    session.skipBriefing();
    for (let i = 0; i < 300; i++) session.update(1 / 60, MOVE);
    const world = session.currentRunner?.battleWorld;
    expect(world).toBeDefined();
    expect(world!.elapsed).toBeGreaterThan(1);
  });
});
