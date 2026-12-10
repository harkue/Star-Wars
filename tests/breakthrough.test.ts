import { describe, expect, it } from 'vitest';
import {
  applyBreakthrough,
  breakthroughBonus,
  findBreakthroughTier,
  getBreakthroughConfig,
  getBreakthroughCost,
} from '../src/core/ship/breakthrough.ts';
import { computeLoadoutStats, createDefaultLoadout } from '../src/core/ship/loadout.ts';
import { createDefaultSave, migrate, SaveManager, MemoryStorage } from '../src/core/save/index.ts';
import type { SaveData } from '../src/core/save/index.ts';
import { loadConfig } from '../src/config/index.ts';
import { buildShipyard } from '../src/ui/view-models.ts';

/** 造一份带解锁舰船与充足货币的存档 */
function richSave(): SaveData {
  const save = createDefaultSave();
  save.ships.falcon = {
    unlocked: true,
    equippedSkin: 'default',
    modules: [],
    level: 1,
    breakthrough: 0,
    weaponMode: 'standard',
  };
  save.currencies.crystal = 200;
  save.currencies.alloy = 20000;
  return save;
}

describe('突破配置（V3.0 A1）', () => {
  it('配置含 0–3 阶，且消耗递增', () => {
    const cfg = getBreakthroughConfig();
    expect(cfg.maxTier).toBe(3);
    expect(cfg.tiers.map((t) => t.tier)).toEqual([0, 1, 2, 3]);
    expect(findBreakthroughTier(0)?.crystalCost).toBe(0);
    const c1 = getBreakthroughCost(0)!;
    const c2 = getBreakthroughCost(1)!;
    const c3 = getBreakthroughCost(2)!;
    expect(c1.crystal).toBeLessThan(c2.crystal);
    expect(c2.crystal).toBeLessThan(c3.crystal);
    expect(getBreakthroughCost(3)).toBeNull();
  });
});

describe('执行突破', () => {
  it('扣除晶体与合金并升阶', () => {
    const save = richSave();
    const cost = getBreakthroughCost(0)!;
    const result = applyBreakthrough(save, 'falcon');
    expect(result.success, result.error).toBe(true);
    expect(save.ships.falcon!.breakthrough).toBe(1);
    expect(save.currencies.crystal).toBe(200 - cost.crystal);
    expect(save.currencies.alloy).toBe(20000 - cost.alloy);
    expect(result.spent).toEqual({ crystal: cost.crystal, alloy: cost.alloy });
  });

  it('晶体不足时失败且不改存档', () => {
    const save = richSave();
    save.currencies.crystal = 1;
    const before = JSON.stringify(save);
    const result = applyBreakthrough(save, 'falcon');
    expect(result.success).toBe(false);
    expect(result.error).toContain('晶体不足');
    expect(JSON.stringify(save)).toBe(before);
  });

  it('舰船未解锁时失败', () => {
    const save = richSave();
    save.ships.anvil = {
      unlocked: false,
      equippedSkin: 'default',
      modules: [],
      level: 1,
      breakthrough: 0,
      weaponMode: 'standard',
    };
    const result = applyBreakthrough(save, 'anvil');
    expect(result.success).toBe(false);
    expect(result.error).toContain('未解锁');
  });

  it('满阶后无法继续突破', () => {
    const save = richSave();
    save.ships.falcon!.breakthrough = 3;
    const result = applyBreakthrough(save, 'falcon');
    expect(result.success).toBe(false);
    expect(result.error).toContain('最高');
  });
});

describe('突破属性加成', () => {
  it('高阶位提升装甲/护盾/伤害并降低技能冷却', () => {
    const falcon = loadConfig().ships.get('falcon')!;
    const loadout = createDefaultLoadout('falcon');
    const base = computeLoadoutStats(falcon, loadout, 0);
    const tier3 = computeLoadoutStats(falcon, loadout, 3);
    const bonus = breakthroughBonus(3);

    expect(tier3.armor).toBeGreaterThan(base.armor);
    expect(tier3.shield).toBeGreaterThan(base.shield);
    expect(tier3.gunDamage).toBeGreaterThan(base.gunDamage);
    expect(tier3.skillCooldown).toBeLessThan(base.skillCooldown);
    expect(bonus.armorRatio).toBeGreaterThan(0);
  });

  it('非法阶位回退到无加成', () => {
    expect(breakthroughBonus(99).armorRatio).toBe(0);
  });
});

describe('存档迁移与视图模型', () => {
  it('v3 存档迁移后舰船突破阶位为 0', () => {
    const legacy = createDefaultSave();
    legacy.schema_version = 3;
    legacy.ships.falcon = {
      unlocked: true,
      equippedSkin: 'default',
      modules: [],
      level: 5,
    } as never; // 模拟旧存档无 breakthrough 字段
    const migrated = migrate(legacy);
    expect(migrated.schema_version).toBe(11);
    expect(migrated.ships.falcon!.breakthrough).toBe(0);
    expect(migrated.ships.falcon!.level).toBe(5);
  });

  it('新存档突破字段默认 0', () => {
    const storage = new MemoryStorage();
    const manager = new SaveManager(storage);
    expect(manager.snapshot.schema_version).toBe(11);
    manager.unlockShip('falcon');
    expect(manager.snapshot.ships.falcon!.breakthrough).toBe(0);
  });

  it('舰船坞视图模型暴露阶位与下一阶消耗', () => {
    const save = richSave();
    const list = buildShipyard(save).ships.find((s) => s.id === 'falcon')!;
    expect(list.breakthrough.tier).toBe(0);
    expect(list.breakthrough.maxTier).toBe(3);
    expect(list.breakthrough.cost?.crystal).toBeGreaterThan(0);
  });
});
