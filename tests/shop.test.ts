import { describe, expect, it } from 'vitest';
import { createDefaultSave } from '../src/core/save/index.ts';
import type { SaveData } from '../src/core/save/index.ts';
import { EVENTS, initAnalytics, MemoryTransport } from '../src/core/analytics/index.ts';
import {
  equipSkin,
  getShopConfig,
  listShop,
  ownedSkins,
  purchase,
  redeemCode,
  verifyRedeemTierBalance,
} from '../src/core/shop/index.ts';

function makeSave(overrides: Partial<SaveData> = {}): SaveData {
  const save = createDefaultSave();
  save.ships = {
    falcon: { unlocked: true, equippedSkin: 'default', modules: [], level: 1, breakthrough: 0, weaponMode: 'standard' },
    anvil: { unlocked: true, equippedSkin: 'default', modules: [], level: 1, breakthrough: 0, weaponMode: 'standard' },
  };
  save.currencies.starCoin = 100000;
  save.currencies.skinShard = 100;
  return { ...save, ...overrides };
}

describe('商店配置（PRD §12.2）', () => {
  it('包含皮肤 / 主题包 / 便利道具三类', () => {
    const cfg = getShopConfig();
    expect(cfg.skins.length).toBeGreaterThan(0);
    expect(cfg.bundles.length).toBeGreaterThan(0);
    expect(cfg.convenience.length).toBeGreaterThan(0);
  });

  it('每个舰型都有经典涂装', () => {
    const cfg = getShopConfig();
    for (const shipId of ['falcon', 'anvil', 'swift', 'thor', 'shade', 'titan']) {
      const has = cfg.skins.some((s) => s.shipId === shipId && s.currency === 'free');
      expect(has, `${shipId} 缺少经典涂装`).toBe(true);
    }
  });

  it('皮肤可按舰型筛选', () => {
    const save = makeSave();
    const all = listShop(save);
    const falconOnly = listShop(save, 'falcon');
    expect(falconOnly.length).toBeLessThan(all.length);
    expect(
      falconOnly.filter((e) => e.kind === 'skin').every((e) => e.id.includes('falcon')),
    ).toBe(true);
  });
});

describe('皮肤购买与装备（PRD §12）', () => {
  it('星币与碎片均不足时购买失败', () => {
    const save = makeSave();
    save.currencies.starCoin = 10;
    save.currencies.skinShard = 0;
    const r = purchase(save, 'falcon_blue_white');
    expect(r.success).toBe(false);
    expect(r.error).toContain('不足');
  });

  it('星币充足时购买成功并扣除货币', () => {
    const save = makeSave();
    save.currencies.skinShard = 0;
    const before = save.currencies.starCoin;
    const r = purchase(save, 'falcon_blue_white');
    expect(r.success).toBe(true);
    expect(save.currencies.starCoin).toBe(before - 6000);
  });

  it('皮肤碎片可兑换稀有皮肤（免费获取路径 PRD §12.4）', () => {
    const save = makeSave();
    const before = save.currencies.skinShard;
    const r = purchase(save, 'falcon_victory');
    expect(r.success).toBe(true);
    expect(save.currencies.skinShard).toBe(before - 30);
  });

  it('不能重复购买同一皮肤', () => {
    const save = makeSave();
    expect(purchase(save, 'falcon_blue_white').success).toBe(true);
    expect(purchase(save, 'falcon_blue_white').success).toBe(false);
  });

  it('舰型未解锁时不能购买其皮肤', () => {
    const save = makeSave();
    delete save.ships.titan;
    const r = purchase(save, 'titan_classic');
    expect(r.success).toBe(false);
  });

  it('购买后自动装备', () => {
    const save = makeSave();
    purchase(save, 'falcon_blue_white');
    expect(save.ships.falcon?.equippedSkin).toBe('falcon_blue_white');
  });

  it('可装备已拥有的皮肤', () => {
    const save = makeSave();
    purchase(save, 'falcon_blue_white');
    purchase(save, 'falcon_victory');
    const r = equipSkin(save, 'falcon', 'falcon_victory');
    expect(r.success).toBe(true);
    expect(save.ships.falcon?.equippedSkin).toBe('falcon_victory');
  });

  it('不能装备未拥有的皮肤', () => {
    const save = makeSave();
    const r = equipSkin(save, 'falcon', 'falcon_victory');
    expect(r.success).toBe(false);
  });

  it('装备皮肤上报点击与结果埋点（#56）', () => {
    const transport = new MemoryTransport();
    initAnalytics({ transport });

    const save = makeSave();
    purchase(save, 'falcon_victory');
    equipSkin(save, 'falcon', 'falcon_victory');
    equipSkin(save, 'falcon', 'falcon_blue_white');

    const names = transport.events.map((e) => e.name);
    expect(names).toContain(EVENTS.SHOP_EQUIP_CLICK);
    expect(names).toContain(EVENTS.SHOP_EQUIP_RESULT);
    const okResult = transport.events.find(
      (e) => e.name === EVENTS.SHOP_EQUIP_RESULT && e.params.success === true,
    );
    expect(okResult?.params.skinId).toBe('falcon_victory');
    const failResult = transport.events.find(
      (e) => e.name === EVENTS.SHOP_EQUIP_RESULT && e.params.success === false,
    );
    expect(failResult?.params.reason).toBe('尚未拥有该皮肤');
  });

  it('经典涂装默认拥有', () => {
    const save = makeSave();
    expect(ownedSkins(save).has('falcon_classic')).toBe(true);
  });
});

describe('便利道具', () => {
  it('扫荡券购买后到账', () => {
    const save = makeSave();
    const before = save.currencies.sweepTicket;
    const r = purchase(save, 'sweep_ticket_5');
    expect(r.success).toBe(true);
    expect(save.currencies.sweepTicket).toBe(before + 5);
  });
});

describe('兑换码（PRD §13.3）', () => {
  it('有效兑换码发放奖励', () => {
    const save = makeSave();
    const before = save.currencies.starCoin;
    const r = redeemCode(save, 'VIP666');
    expect(r.success).toBe(true);
    expect(save.currencies.starCoin).toBe(before + 30000);
  });

  it('大小写不敏感', () => {
    const save = makeSave();
    expect(redeemCode(save, 'vip666').success).toBe(true);
  });

  it('无效兑换码被拒绝', () => {
    const save = makeSave();
    const r = redeemCode(save, 'NOT_A_CODE');
    expect(r.success).toBe(false);
    expect(r.error).toContain('无效');
  });

  it('一次性码不能重复使用', () => {
    const save = makeSave();
    expect(redeemCode(save, 'VIP888').success).toBe(true);
    const second = redeemCode(save, 'VIP888');
    expect(second.success).toBe(false);
    expect(second.error).toContain('已使用');
  });

  it('每日码同一天只能兑换一次', () => {
    const save = makeSave();
    const now = new Date('2026-12-01T10:00:00Z');
    expect(redeemCode(save, 'DAILY888', now).success).toBe(true);
    const second = redeemCode(save, 'DAILY888', now);
    expect(second.success).toBe(false);
  });

  it('每日码隔天可再次兑换', () => {
    const save = makeSave();
    expect(redeemCode(save, 'DAILY888', new Date('2026-12-01T10:00:00Z')).success).toBe(true);
    expect(
      redeemCode(save, 'DAILY888', new Date('2026-12-02T10:00:00Z')).success,
    ).toBe(true);
  });
});

describe('兑换码档位与星域产出对标（PRD 附录 A.6）', () => {
  it('兑换码量级等于对应星域首通产出（偏差 ≤ 5%）', () => {
    const rows = verifyRedeemTierBalance();
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      if (!row.regionConfigured) {
        // 星域关卡尚未配置（V1.0+ 阶段），无法校验
        continue;
      }
      expect(
        row.balanced,
        `${row.code} 奖励 ${row.reward} vs 首通 ${row.regionTotal}`,
      ).toBe(true);
    }
  });

  it('已配置的太阳系兑换码已通过平衡校验', () => {
    const rows = verifyRedeemTierBalance();
    const solar = rows.find((r) => r.code === 'VIP666');
    expect(solar).toBeDefined();
    expect(solar!.regionConfigured).toBe(true);
    expect(solar!.balanced).toBe(true);
  });

  it('VIP888 与近域 9 关首通产出对标', () => {
    const rows = verifyRedeemTierBalance();
    const near = rows.find((r) => r.code === 'VIP888');
    expect(near).toBeDefined();
    expect(near!.regionConfigured).toBe(true);
    expect(near!.regionTotal).toBe(88200);
    expect(near!.reward).toBe(88000);
    expect(near!.balanced).toBe(true);
  });
});
