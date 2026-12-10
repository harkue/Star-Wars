import { describe, expect, it, vi } from 'vitest';
import {
  addStamina,
  canSpendStamina,
  createStaminaState,
  getStaminaConfig,
  refreshStamina,
  spendStamina,
  staminaDisplay,
} from '../src/core/stage/stamina.ts';
import { createDefaultSave, MemoryStorage, migrate, SaveManager } from '../src/core/save/index.ts';
import { GameSession } from '../src/ui/app-flow.ts';
import { purchase } from '../src/core/shop/index.ts';

const T0 = new Date('2026-12-09T10:00:00').getTime();

describe('体力配置与恢复（V3.0 A3）', () => {
  it('初始满体力，配置含挑战/扫荡消耗', () => {
    const cfg = getStaminaConfig();
    const s = createStaminaState(T0);
    expect(s.current).toBe(cfg.max);
    expect(cfg.battleCost).toBeGreaterThan(0);
    expect(cfg.sweepCost).toBeGreaterThan(0);
  });

  it('随时间自然恢复，且不超过上限', () => {
    const cfg = getStaminaConfig();
    const s = createStaminaState(T0);
    s.current = 0;
    s.updatedAt = T0;
    s.lastDailyRefill = '2026-12-09';
    refreshStamina(s, T0 + cfg.regenSecondsPerPoint * 2 * 1000 + 100);
    expect(s.current).toBe(Math.min(cfg.max, 2));

    s.current = cfg.max - 1;
    s.updatedAt = T0;
    refreshStamina(s, T0 + cfg.regenSecondsPerPoint * 1000 * 100);
    expect(s.current).toBe(cfg.max);
  });

  it('跨日补满且同日不重复', () => {
    const cfg = getStaminaConfig();
    const s = createStaminaState(T0);
    s.current = 1;
    s.lastDailyRefill = '2026-12-08';
    refreshStamina(s, T0);
    expect(s.current).toBe(cfg.dailyRefill);
    expect(s.lastDailyRefill).toBe('2026-12-09');

    s.current = 2;
    const again = refreshStamina(s, T0 + 1000);
    expect(again.current).toBe(2);
  });
});

describe('体力消耗与补给', () => {
  it('足够时扣除，不足时不修改', () => {
    const s = createStaminaState(T0);
    const cfg = getStaminaConfig();
    expect(canSpendStamina(s, cfg.battleCost, T0)).toBe(true);
    expect(spendStamina(s, cfg.battleCost, T0)).toBe(true);
    expect(s.current).toBe(cfg.max - cfg.battleCost);

    s.current = 1;
    expect(spendStamina(s, cfg.battleCost, T0)).toBe(false);
    expect(s.current).toBe(1);
  });

  it('补给不超过上限，UI 展示倒计时', () => {
    const s = createStaminaState(T0);
    s.current = 0;
    s.updatedAt = T0;
    s.lastDailyRefill = '2026-12-09';
    expect(addStamina(s, 5, T0 + 1000)).toBe(5);
    expect(staminaDisplay(s, T0 + 1000).secondsToNext).toBeGreaterThan(0);
    expect(addStamina(s, 999, T0 + 1000)).toBe(getStaminaConfig().max - 5);
  });

  it('商店晶体补给道具补充体力并扣晶体', () => {
    // 固定系统时间到 T0 当天：lastDailyRefill 与「今天」一致，避免跨日补满干扰
    vi.setSystemTime(T0);
    const save = createDefaultSave();
    save.currencies.crystal = 24;
    save.stamina.current = 5;
    save.stamina.lastDailyRefill = '2026-12-09';
    const result = purchase(save, 'stamina_refill');
    expect(result.success, result.error).toBe(true);
    expect(result.spent?.crystal).toBe(12);
    expect(save.stamina.current).toBe(35);
    vi.useRealTimers();
  });
});

describe('会话层接线', () => {
  it('新会话可开局且扣除体力；体力耗尽后拒绝', () => {
    const session = new GameSession(new SaveManager(new MemoryStorage()));
    const cfg = getStaminaConfig();
    const start = session.staminaState().current;
    // 连续开局直到耗尽（每次 new GameSession 之外不再补充）
    let started = 0;
    while (session.startBattle('1-1')) {
      started += 1;
      session.backToMenu();
      if (started > cfg.max / cfg.battleCost + 1) break;
    }
    expect(started).toBe(Math.floor(start / cfg.battleCost));
    expect(session.flowError).toContain('体力不足');
  });

  it('存档迁移补出体力状态', () => {
    const legacy = createDefaultSave();
    legacy.schema_version = 5;
    const migrated = migrate(legacy as never);
    expect(migrated.schema_version).toBe(12);
    expect(migrated.stamina.current).toBe(getStaminaConfig().max);
  });
});
