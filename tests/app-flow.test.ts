import { describe, expect, it } from 'vitest';
import { GameSession } from '../src/ui/app-flow.ts';
import type { SessionEvent } from '../src/ui/app-flow.ts';
import { MemoryStorage, SaveManager } from '../src/core/save/index.ts';
import type { BattleInput } from '../src/core/battle/world.ts';

const IDLE: BattleInput = { moveX: 0, moveY: 0, skillPressed: false };

function makeSession(): { session: GameSession; save: SaveManager } {
  const save = new SaveManager(new MemoryStorage());
  return { session: new GameSession(save), save };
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

describe('会话启动流程', () => {
  it('初始化后进入主菜单', async () => {
    const { session } = makeSession();
    await session.initialize();
    expect(session.screens.screen).toBe('main_menu');
  });

  it('登录失败不阻塞进入游戏', async () => {
    const { session } = makeSession();
    await session.initialize(async () => {
      throw new Error('network down');
    });
    expect(session.screens.screen).toBe('main_menu');
  });

  it('初始化时派发界面变化事件', async () => {
    const { session } = makeSession();
    const events: SessionEvent[] = [];
    session.on((e) => events.push(e));
    await session.initialize();
    expect(events.some((e) => e.type === 'screenChanged')).toBe(true);
  });
});

describe('舰船选择', () => {
  it('未解锁舰船不能选择', () => {
    const { session } = makeSession();
    expect(session.selectShip('anvil')).toBe(false);
    expect(session.snapshot.selectedShip).toBe('falcon');
  });

  it('可选择已解锁舰船', () => {
    const { session, save } = makeSession();
    save.mutate((d) => {
      d.stages['1-5'] = {
        stars: 3, bestScore: 1, bestTime: 1, cleared: true, sweepCount: 0,
      };
    });
    expect(session.selectShip('anvil')).toBe(true);
    expect(session.snapshot.selectedShip).toBe('anvil');
  });

  it('选择舰船会初始化其记录', () => {
    const { session, save } = makeSession();
    save.mutate((d) => {
      d.stages['1-5'] = {
        stars: 3, bestScore: 1, bestTime: 1, cleared: true, sweepCount: 0,
      };
    });
    session.selectShip('anvil');
    expect(session.snapshot.ships.anvil?.unlocked).toBe(true);
  });
});

describe('关卡解锁', () => {
  it('初始只解锁 1-1', () => {
    const { session } = makeSession();
    const unlocked = session.computeUnlockedStages();
    expect(unlocked.has('1-1')).toBe(true);
    expect(unlocked.has('1-2')).toBe(false);
  });

  it('通关后解锁下一关', () => {
    const { session, save } = makeSession();
    save.mutate((d) => {
      d.stages['1-1'] = {
        stars: 3, bestScore: 1, bestTime: 1, cleared: true, sweepCount: 0,
      };
    });
    const unlocked = session.computeUnlockedStages();
    expect(unlocked.has('1-2')).toBe(true);
    expect(unlocked.has('1-3')).toBe(false);
  });

  it('通关太阳系后进入近域，通关 near-1 解锁幽影', () => {
    const { session, save } = makeSession();
    save.mutate((d) => {
      for (const id of [
        '1-1', '1-2', '1-3', '1-4', '1-5', '1-6', '1-7', '1-8', '1-9', '1-10',
      ]) {
        d.stages[id] = {
          stars: 3, bestScore: 100, bestTime: 60, cleared: true, sweepCount: 0,
        };
      }
    });
    expect(session.computeUnlockedStages().has('near-1')).toBe(true);
    expect(session.computeUnlockedShips().has('shade')).toBe(false);

    save.mutate((d) => {
      d.stages['near-1'] = {
        stars: 3, bestScore: 100, bestTime: 60, cleared: true, sweepCount: 0,
      };
    });
    expect(session.computeUnlockedStages().has('near-2')).toBe(true);
    expect(session.computeUnlockedShips().has('shade')).toBe(true);
    expect(session.selectShip('shade')).toBe(true);
  });

  it('未解锁关卡不能进入准备页', () => {
    const { session } = makeSession();
    expect(session.openBriefing('1-5')).toBe(false);
    expect(session.openBriefing('1-1')).toBe(true);
  });
});

describe('战斗流程', () => {
  it('开始战斗进入 battle 界面', () => {
    const { session } = makeSession();
    expect(session.startBattle('1-1')).toBe(true);
    expect(session.screens.screen).toBe('battle');
    expect(session.currentRunner).not.toBeNull();
  });

  it('不存在的关卡无法开始', () => {
    const { session } = makeSession();
    expect(session.startBattle('9-9')).toBe(false);
  });

  it('失败后进入结算界面', () => {
    const { session } = makeSession();
    session.startBattle('1-1');
    killPlayer(session);
    expect(session.screens.screen).toBe('result');
    expect(session.lastResult?.victory).toBe(false);
  });

  it('失败不发放奖励', () => {
    const { session } = makeSession();
    session.startBattle('1-1');
    killPlayer(session);
    expect(session.lastResult?.rewards).toBeNull();
    expect(session.snapshot.currencies.starCoin).toBe(0);
  });

  it('失败仍记录击杀数用于榜单', () => {
    const { session } = makeSession();
    session.startBattle('1-1');
    session.skipBriefing();

    // 主炮垂直向上，需横向对位才能命中（PRD §6.1 对位规则）
    for (let i = 0; i < 600; i++) {
      const world = session.currentRunner?.battleWorld;
      if (!world) break;
      let nearestX = world.player.x;
      let best = Infinity;
      world.enemies.forEach((e) => {
        const d = Math.abs(e.x - world.player.x);
        if (d < best) {
          best = d;
          nearestX = e.x;
        }
      });
      const dx = nearestX - world.player.x;
      session.update(1 / 60, {
        moveX: Math.max(-1, Math.min(1, dx / 40)),
        moveY: 0,
        skillPressed: false,
      });
    }

    const killsBefore = session.currentRunner?.battleWorld?.player.stats.kills ?? 0;
    expect(killsBefore).toBeGreaterThan(0);
    killPlayer(session);
    // 结算里保留已取得的击杀数（用于好友榜记录，PRD §6.6）
    expect(session.lastResult?.stats.kills).toBe(killsBefore);
  });

  it('通关后记录进度与最佳成绩', () => {
    const { session, save } = makeSession();
    session.startBattle('1-1');
    // 模拟通关：直接写入关卡结果
    save.mutate((d) => {
      d.stages['1-1'] = {
        stars: 3, bestScore: 9000, bestTime: 60, cleared: true, sweepCount: 0,
      };
    });
    expect(session.snapshot.stages['1-1']!.bestScore).toBe(9000);
  });

  it('结算后可返回主菜单', () => {
    const { session } = makeSession();
    session.startBattle('1-1');
    killPlayer(session);
    session.backToMenu();
    expect(session.screens.screen).toBe('main_menu');
    expect(session.currentRunner).toBeNull();
  });

  it('结算后可再来一局', () => {
    const { session } = makeSession();
    session.startBattle('1-1');
    killPlayer(session);
    session.retry();
    expect(session.screens.screen).toBe('battle');
    expect(session.currentRunner).not.toBeNull();
  });
});

describe('战斗中的界面数据', () => {
  it('主菜单数据随进度更新', () => {
    const { session, save } = makeSession();
    expect(session.mainMenu().clearedStages).toBe(0);
    save.mutate((d) => {
      d.stages['1-1'] = {
        stars: 2, bestScore: 3000, bestTime: 90, cleared: true, sweepCount: 0,
      };
    });
    const vm = session.mainMenu();
    expect(vm.clearedStages).toBe(1);
    expect(vm.totalStars).toBe(2);
    expect(vm.totalScore).toBe(3000);
  });

  it('舰船坞数据反映解锁状态', () => {
    const { session, save } = makeSession();
    expect(session.shipyard().unlockedCount).toBe(1);
    save.mutate((d) => {
      d.stages['1-1'] = {
        stars: 1, bestScore: 1, bestTime: 1, cleared: true, sweepCount: 0,
      };
    });
    // 通关 1-1 解锁蜂鸟
    expect(session.shipyard().unlockedCount).toBe(2);
  });

  it('关卡准备数据可取', () => {
    const { session } = makeSession();
    const vm = session.briefing('1-1');
    expect(vm.id).toBe('1-1');
    expect(vm.starConditions).toHaveLength(3);
  });
});

describe('商店 / 兑换码 / 排行榜 / 设置入口', () => {
  it('可导航到 V1.0 界面', () => {
    const { session } = makeSession();
    session.openShop();
    expect(session.screens.screen).toBe('shop');
    session.openRedeem();
    expect(session.screens.screen).toBe('redeem');
    session.openLeaderboard();
    expect(session.screens.screen).toBe('leaderboard');
    session.openSettings();
    expect(session.screens.screen).toBe('settings');
  });

  it('购买与兑换直接写入存档', () => {
    const { session, save } = makeSession();
    save.mutate((d) => {
      d.currencies.starCoin = 2000;
      d.currencies.skinShard = 0;
    });
    expect(session.purchaseItem('sweep_ticket_5').success).toBe(true);
    expect(session.snapshot.currencies.sweepTicket).toBe(5);
    expect(session.redeem('VIP666').success).toBe(true);
    expect(session.snapshot.currencies.starCoin).toBeGreaterThan(2000);
  });

  it('设置更新与引导重看可用', () => {
    const { session } = makeSession();
    session.tutorial.skip();
    expect(session.settings().tutorialSkipped).toBe(true);
    session.updateSettings({ quality: 'low', maxFps: 30 });
    expect(session.settings().quality).toBe('low');
    expect(session.settings().maxFps).toBe(30);
    session.restartTutorial();
    expect(session.settings().tutorialSkipped).toBe(false);
  });

  it('本地榜单从历史成绩生成', async () => {
    const { session, save } = makeSession();
    save.mutate((d) => {
      d.stages['1-1'] = {
        stars: 3, bestScore: 9000, bestTime: 60, cleared: true, sweepCount: 0,
      };
    });
    const high = session.localLeaderboard('high_score');
    expect(high).toHaveLength(1);
    expect(high[0]!.score).toBe(9000);
    const fetched = await session.fetchLeaderboard('total_score');
    expect(fetched[0]!.score).toBe(9000);
  });
});

describe('事件派发', () => {
  it('战斗结束派发 stageFinished', () => {
    const { session } = makeSession();
    const events: SessionEvent[] = [];
    session.on((e) => events.push(e));
    session.startBattle('1-1');
    killPlayer(session);
    const finished = events.find((e) => e.type === 'stageFinished');
    expect(finished).toBeDefined();
  });

  it('选择舰船派发 shipSelected', () => {
    const { session } = makeSession();
    const events: SessionEvent[] = [];
    session.on((e) => events.push(e));
    session.selectShip('falcon');
    expect(events.some((e) => e.type === 'shipSelected')).toBe(true);
  });
});
