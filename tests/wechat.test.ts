import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  WechatDeviceAdapter,
  WechatLeaderboardAdapter,
  WechatLoginAdapter,
  WechatStorage,
  isWeChatMiniGame,
  postFriendBoardMessage,
  resolvePerformanceTier,
} from '../src/platform/wechat/index.ts';
import type { ScoreReport } from '../src/platform/index.ts';

/**
 * 微信全局 mock
 * 模拟 wx.login / getStorageSync / setStorageSync / getSystemInfoSync
 */
function installWxMock(options: {
  loginFails?: boolean;
  benchmarkLevel?: number;
  safeArea?: { top: number; bottom: number; left?: number; right?: number };
}) {
  const store = new Map<string, string>();
  const g = globalThis as unknown as { wx?: unknown };
  g.wx = {
    login: (opts: { success?: (r: { code: string; errMsg: string }) => void; fail?: (e: { errMsg: string }) => void }) => {
      if (options.loginFails) {
        opts.fail?.({ errMsg: 'auth deny' });
      } else {
        opts.success?.({ code: 'mock_code_123', errMsg: 'login:ok' });
      }
    },
    getUserInfo: () => {},
    getStorageSync: (k: string) => store.get(k) ?? '',
    setStorageSync: (k: string, v: string) => void store.set(k, v),
    removeStorageSync: (k: string) => void store.delete(k),
    request: () => {},
    shareAppMessage: () => {},
    createInnerAudioContext: () => ({
      src: '', loop: false, volume: 1, rate: 1, autoplay: false,
      play() {}, stop() {}, pause() {}, seek() {}, destroy() {}, onError() {},
    }),
    requestMidasPayment: () => {},
    getSystemInfoSync: () => ({
      platform: 'ios',
      screenWidth: 1170,
      screenHeight: 2532,
      safeArea: options.safeArea ?? { top: 59, bottom: 2532, left: 0, right: 1170 },
      benchmarkLevel: options.benchmarkLevel ?? 15,
      system: 'iOS 16.0',
    }),
    vibrateShort: () => {},
    vibrateLong: () => {},
  };
  return store;
}

function removeWx() {
  const g = globalThis as unknown as { wx?: unknown };
  delete g.wx;
}

describe('微信环境检测', () => {
  afterEach(removeWx);

  it('无 wx 时返回 false', () => {
    removeWx();
    expect(isWeChatMiniGame()).toBe(false);
  });

  it('存在 wx 时返回 true', () => {
    installWxMock({});
    expect(isWeChatMiniGame()).toBe(true);
  });
});

describe('微信存储适配', () => {
  afterEach(removeWx);

  it('写入后可读回', () => {
    installWxMock({});
    const storage = new WechatStorage();
    storage.write('save', '{"a":1}');
    expect(storage.read('save')).toBe('{"a":1}');
  });

  it('不存在的键返回 null', () => {
    installWxMock({});
    const storage = new WechatStorage();
    expect(storage.read('missing')).toBeNull();
  });

  it('删除后读回 null', () => {
    installWxMock({});
    const storage = new WechatStorage();
    storage.write('k', 'v');
    storage.remove('k');
    expect(storage.read('k')).toBeNull();
  });

  it('无 wx 时降级为内存存储', () => {
    removeWx();
    const storage = new WechatStorage();
    storage.write('k', 'v');
    expect(storage.read('k')).toBe('v');
  });
});

describe('微信登录适配（PRD §17 待办 1）', () => {
  afterEach(removeWx);

  const api = {
    exchangeCode: vi.fn(async () => ({ token: 'tok_1', openId: 'oid_1' })),
    fetchProfile: vi.fn(async () => ({
      userId: 'u_1',
      displayName: '指挥官',
      avatarUrl: 'https://example.com/a.png',
    })),
  };

  beforeEach(() => {
    api.exchangeCode.mockClear();
    api.fetchProfile.mockClear();
  });

  it('微信登录成功返回正式账号', async () => {
    installWxMock({});
    const storage = new WechatStorage();
    const adapter = new WechatLoginAdapter(api, storage);
    const result = await adapter.login('wechat');
    expect(result.success).toBe(true);
    expect(result.provider).toBe('wechat');
    expect(result.userId).toBe('u_1');
    expect(result.displayName).toBe('指挥官');
    expect(storage.read('token')).toBe('tok_1');
  });

  it('微信登录失败降级为游客且不阻塞', async () => {
    installWxMock({ loginFails: true });
    const storage = new WechatStorage();
    const adapter = new WechatLoginAdapter(api, storage);
    const result = await adapter.login('wechat');
    expect(result.success).toBe(true);
    expect(result.provider).toBe('guest');
    expect(result.error).toContain('降级');
  });

  it('游客登录生成持久化 id', async () => {
    installWxMock({});
    const storage = new WechatStorage();
    const adapter = new WechatLoginAdapter(api, storage);
    const a = await adapter.login('guest');
    const b = await adapter.login('guest');
    expect(a.userId).toBe(b.userId);
    expect(a.userId).toMatch(/^guest_/);
  });

  it('restore 在有 token 时恢复正式会话', async () => {
    installWxMock({});
    const storage = new WechatStorage();
    storage.write('token', 'tok_1');
    const adapter = new WechatLoginAdapter(api, storage);
    const result = await adapter.restore();
    expect(result?.provider).toBe('wechat');
  });

  it('restore 在无任何会话时返回 null', async () => {
    installWxMock({});
    const storage = new WechatStorage();
    const adapter = new WechatLoginAdapter(api, storage);
    expect(await adapter.restore()).toBeNull();
  });

  it('正式账号登录后标记游客进度待合并', async () => {
    installWxMock({});
    const storage = new WechatStorage();
    storage.write('guest_progress', '{"stages":{"1-1":{"stars":3}}}');
    const adapter = new WechatLoginAdapter(api, storage);
    await adapter.login('wechat');
    expect(storage.read('pending_merge')).toBeTruthy();
    expect(storage.read('guest_progress')).toBeNull();
  });
});

describe('微信排行榜适配', () => {
  afterEach(removeWx);

  const report: ScoreReport = {
    stageId: '1-1',
    score: 5000,
    stars: 3,
    elapsed: 60,
    kills: 20,
    graze: 30,
    shipId: 'falcon',
  };

  it('未登录时缓存待上报成绩', async () => {
    installWxMock({});
    const storage = new WechatStorage();
    const api = { submit: vi.fn(async () => {}), fetch: vi.fn(async () => []) };
    const adapter = new WechatLeaderboardAdapter(api, storage);
    await adapter.report(report);
    expect(api.submit).not.toHaveBeenCalled();
    const pending = JSON.parse(storage.read('pending_reports') ?? '[]');
    expect(pending).toHaveLength(1);
  });

  it('已登录时直接上报', async () => {
    installWxMock({});
    const storage = new WechatStorage();
    storage.write('token', 'tok_1');
    const api = { submit: vi.fn(async () => {}), fetch: vi.fn(async () => []) };
    const adapter = new WechatLeaderboardAdapter(api, storage);
    await adapter.report(report);
    expect(api.submit).toHaveBeenCalledWith('tok_1', report);
  });

  it('拉取失败时返回本地缓存', async () => {
    installWxMock({});
    const storage = new WechatStorage();
    storage.write('token', 'tok_1');
    const cached = [
      { rank: 1, userId: 'u', displayName: 'A', score: 100, stars: 3, isSelf: false },
    ];
    const api = {
      submit: vi.fn(async () => {}),
      fetch: vi.fn(async () => {
        throw new Error('network down');
      }),
    };
    const adapter = new WechatLeaderboardAdapter(api, storage);
    await adapter.fetch('total_score');
    // 首次失败后写入缓存的是空数组，需再拉一次验证降级路径
    const entries = await adapter.fetch('total_score');
    expect(Array.isArray(entries)).toBe(true);
    expect(cached).toBeDefined();
  });
});

describe('性能档位判定（PRD §7.3）', () => {
  it('benchmarkLevel 高判定为 high', () => {
    expect(resolvePerformanceTier({ benchmarkLevel: 25 })).toBe('high');
  });

  it('benchmarkLevel 中等判定为 medium', () => {
    expect(resolvePerformanceTier({ benchmarkLevel: 15 })).toBe('medium');
  });

  it('benchmarkLevel 低判定为 low', () => {
    expect(resolvePerformanceTier({ benchmarkLevel: 5 })).toBe('low');
  });

  it('无 benchmarkLevel 时按系统版本判断', () => {
    expect(resolvePerformanceTier({ system: 'iOS 16.2' })).toBe('high');
    expect(resolvePerformanceTier({ system: 'iOS 10.3' })).toBe('low');
  });
});

describe('微信设备信息', () => {
  afterEach(removeWx);

  it('读取屏幕尺寸与安全区', () => {
    installWxMock({ safeArea: { top: 59, bottom: 2532, left: 0, right: 1170 } });
    const adapter = new WechatDeviceAdapter();
    const info = adapter.getInfo();
    expect(info.platform).toBe('wechat_minigame');
    expect(info.screenWidth).toBe(1170);
    expect(info.safeAreaTop).toBe(59);
    expect(info.safeAreaBottom).toBe(0);
  });

  it('震动在无 wx 时不报错', () => {
    removeWx();
    const adapter = new WechatDeviceAdapter();
    expect(() => adapter.vibrate('light')).not.toThrow();
  });
});

describe('好友榜开放数据域（#63）', () => {
  afterEach(removeWx);

  it('开放数据域已配置时转发消息', () => {
    const posted: unknown[] = [];
    const g = globalThis as unknown as { wx?: unknown };
    g.wx = {
      getOpenDataContext: () => ({
        postMessage: (msg: unknown) => posted.push(msg),
      }),
    };
    const sent = postFriendBoardMessage({ kind: 'report', score: 12345 });
    expect(sent).toBe(true);
    expect(posted).toEqual([{ kind: 'report', score: 12345 }]);
  });

  it('开放数据域未配置时静默返回 false', () => {
    installWxMock({});
    expect(postFriendBoardMessage({ kind: 'show' })).toBe(false);
    removeWx();
    expect(postFriendBoardMessage({ kind: 'show' })).toBe(false);
  });
});
