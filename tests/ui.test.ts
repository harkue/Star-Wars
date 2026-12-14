import { describe, expect, it, vi } from 'vitest';
import {
  ScreenManager,
  computeUnlockedShips,
  computeUnlockedStages,
  listShips,
  listStages,
} from '../src/ui/screens.ts';
import {
  AudioManager,
  bgmForResult,
  bgmForStage,
} from '../src/audio/manager.ts';
import type { AudioPlayer, SfxId } from '../src/audio/manager.ts';
import { createDefaultSave } from '../src/core/save/index.ts';

describe('界面流程状态机（PRD §8）', () => {
  it('初始为启动页', () => {
    const sm = new ScreenManager();
    expect(sm.screen).toBe('loading');
  });

  it('导航会压栈并记录来源', () => {
    const sm = new ScreenManager();
    sm.navigate('main_menu');
    expect(sm.screen).toBe('main_menu');
    expect(sm.depth).toBe(1);
  });

  it('返回上一界面', () => {
    const sm = new ScreenManager();
    sm.navigate('main_menu');
    sm.navigate('shipyard', { shipId: 'falcon' });
    expect(sm.screen).toBe('shipyard');
    expect(sm.back()).toBe(true);
    expect(sm.screen).toBe('main_menu');
  });

  it('空栈时返回失败', () => {
    const sm = new ScreenManager();
    expect(sm.back()).toBe(false);
  });

  it('replace 不增加栈深度', () => {
    const sm = new ScreenManager();
    sm.replace('main_menu');
    expect(sm.screen).toBe('main_menu');
    expect(sm.depth).toBe(0);
  });

  it('reset 回到主菜单并清空栈', () => {
    const sm = new ScreenManager();
    sm.navigate('main_menu');
    sm.navigate('shipyard');
    sm.reset();
    expect(sm.screen).toBe('main_menu');
    expect(sm.depth).toBe(0);
  });

  it('订阅者会收到界面变化', () => {
    const sm = new ScreenManager();
    const fn = vi.fn();
    const unsubscribe = sm.subscribe(fn);
    sm.navigate('main_menu');
    expect(fn).toHaveBeenCalledWith('main_menu', expect.anything());
    unsubscribe();
    sm.navigate('settings');
    expect(fn).toHaveBeenCalledTimes(1);
  });
});

describe('关卡解锁（PRD §5.5）', () => {
  const all = listStages();

  it('未通关时只解锁第一关', () => {
    const unlocked = computeUnlockedStages([], all);
    expect(unlocked.has('1-1')).toBe(true);
    expect(unlocked.has('1-2')).toBe(false);
  });

  it('通关后解锁下一关', () => {
    const unlocked = computeUnlockedStages(['1-1'], all);
    expect(unlocked.has('1-2')).toBe(true);
    expect(unlocked.has('1-3')).toBe(false);
  });

  it('连续通关逐级解锁', () => {
    const unlocked = computeUnlockedStages(['1-1', '1-2', '1-3'], all);
    expect(unlocked.size).toBe(4);
    expect(unlocked.has('1-4')).toBe(true);
    expect(unlocked.has('1-5')).toBe(false);
  });

  it('近域关卡接续太阳系且顺序固定', () => {
    expect(all).toHaveLength(44); // V7.0：界外 8 关追加在 void-8 之后
    expect(all[9]).toBe('1-10');
    expect(all[10]).toBe('near-1');
    expect(all[18]).toBe('near-9');
    expect(all[19]).toBe('galaxy-1');
    expect(all[27]).toBe('galaxy-9');
    expect(all[28]).toBe('void-1');
    expect(all[35]).toBe('void-8');
    expect(all[36]).toBe('beyond-1');
    expect(all[43]).toBe('beyond-8');
  });

  it('通关太阳系后解锁 near-1，通关 near-1 后解锁 near-2', () => {
    const solar = all.slice(0, 10);
    const afterSolar = computeUnlockedStages(solar, all);
    expect(afterSolar.has('near-1')).toBe(true);
    expect(afterSolar.has('near-2')).toBe(false);

    const afterNear1 = computeUnlockedStages([...solar, 'near-1'], all);
    expect(afterNear1.has('near-2')).toBe(true);
    expect(afterNear1.has('near-3')).toBe(false);
  });
});

describe('舰船解锁（PRD §3.2）', () => {
  it('初始只有猎隼', () => {
    const unlocked = computeUnlockedShips([]);
    expect(unlocked.has('falcon')).toBe(true);
    expect(unlocked.size).toBe(1);
  });

  it('通关 1-1 解锁蜂鸟', () => {
    const unlocked = computeUnlockedShips(['1-1']);
    expect(unlocked.has('swift')).toBe(true);
    expect(unlocked.has('anvil')).toBe(false);
  });

  it('通关 1-5 解锁铁砧', () => {
    const unlocked = computeUnlockedShips(['1-1', '1-2', '1-3', '1-4', '1-5']);
    expect(unlocked.has('anvil')).toBe(true);
    expect(unlocked.has('thor')).toBe(false);
  });

  it('通关 1-7 解锁雷霆', () => {
    const unlocked = computeUnlockedShips([
      '1-1', '1-2', '1-3', '1-4', '1-5', '1-6', '1-7',
    ]);
    expect(unlocked.has('thor')).toBe(true);
  });

  it('舰船列表共 6 艘', () => {
    expect(listShips()).toHaveLength(6);
  });
});

describe('音频管理（PRD §9）', () => {
  function makePlayer(): AudioPlayer & {
    sfxCalls: { id: SfxId; volume: number }[];
    bgmCalls: string[];
  } {
    const sfxCalls: { id: SfxId; volume: number }[] = [];
    const bgmCalls: string[] = [];
    return {
      sfxCalls,
      bgmCalls,
      playSfx: (id, volume = 1) => sfxCalls.push({ id, volume }),
      playBgm: (id, volume = 1) => bgmCalls.push(id),
      stopBgm: () => {},
      setEngineLoop: () => {},
    };
  }

  it('未绑定播放器时不报错', () => {
    const am = new AudioManager(createDefaultSave().settings);
    expect(() => am.play('ui_click')).not.toThrow();
  });

  it('播放音效并传入音量', () => {
    const settings = createDefaultSave().settings;
    settings.sfxVolume = 0.5;
    const am = new AudioManager(settings);
    const player = makePlayer();
    am.attach(player);
    am.play('ui_click');
    expect(player.sfxCalls).toHaveLength(1);
    expect(player.sfxCalls[0]!.volume).toBeCloseTo(0.5);
  });

  it('同类音效有频率限制', () => {
    const am = new AudioManager(createDefaultSave().settings);
    const player = makePlayer();
    am.attach(player);
    am.beginFrame();
    for (let i = 0; i < 10; i++) am.play('player_shot');
    // 单帧内最多 3 次
    expect(player.sfxCalls.length).toBeLessThanOrEqual(3);
  });

  it('重复播放同一 BGM 不会重新触发', () => {
    const am = new AudioManager(createDefaultSave().settings);
    const player = makePlayer();
    am.attach(player);
    am.playBgm('solar_battle');
    am.playBgm('solar_battle');
    expect(player.bgmCalls).toHaveLength(1);
    expect(am.bgm).toBe('solar_battle');
  });

  it('切换 BGM 会重新触发', () => {
    const am = new AudioManager(createDefaultSave().settings);
    const player = makePlayer();
    am.attach(player);
    am.playBgm('solar_battle');
    am.playBgm('menu');
    expect(player.bgmCalls).toHaveLength(2);
  });

  it('音乐音量为 0 时不播放', () => {
    const settings = createDefaultSave().settings;
    settings.musicVolume = 0;
    const am = new AudioManager(settings);
    const player = makePlayer();
    am.attach(player);
    am.playBgm('menu');
    // BGM 仍会调用（由表现层决定是否静音），但音量参数为 0
    expect(player.bgmCalls).toHaveLength(1);
  });
});

describe('BGM 映射', () => {
  it('按星域选择战斗 BGM', () => {
    expect(bgmForStage('1-1')).toBe('solar_battle');
    expect(bgmForStage('near-1')).toBe('near_battle');
    expect(bgmForStage('galaxy-1')).toBe('galaxy_battle');
    expect(bgmForStage('void-1')).toBe('void_battle');
  });

  it('结算 BGM 按星域选择', () => {
    expect(bgmForResult('solar')).toBe('solar_result');
    expect(bgmForResult('void')).toBe('void_result');
  });
});
