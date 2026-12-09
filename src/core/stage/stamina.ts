/**
 * 体力系统（V3.0 A3）
 *
 * 此前扫荡仅由扫荡券门控，关卡挑战无资源限制。本模块提供：
 * - 体力上限与随时间自然恢复（每 N 秒 1 点）
 * - 每日固定补满（按本地日期，跨日只触发一次）
 * - 挑战 / 扫荡消耗与商店晶体补给
 *
 * 逻辑为纯函数：状态对象会被就地更新，调用方负责写盘。
 */
import { staminaData } from '../../config/data.ts';

/** 体力配置 */
export interface StaminaConfig {
  max: number;
  battleCost: number;
  sweepCost: number;
  regenSecondsPerPoint: number;
  dailyRefill: number;
}

/** 体力状态（随存档持久化） */
export interface StaminaState {
  current: number;
  /** 上次更新的时间戳（毫秒） */
  updatedAt: number;
  /** 上次每日补满的本地日期 YYYY-MM-DD */
  lastDailyRefill: string;
}

/** 读取配置 */
export function getStaminaConfig(): StaminaConfig {
  return staminaData as unknown as StaminaConfig;
}

/** 创建初始体力状态（满体力） */
export function createStaminaState(now = Date.now()): StaminaState {
  const cfg = getStaminaConfig();
  return { current: cfg.max, updatedAt: now, lastDailyRefill: '' };
}

/** 本地日期串（与每日签到口径一致） */
function localDay(now: number): string {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * 结算自然恢复与每日补满（就地更新状态）
 *
 * 自然恢复：按距上次更新的秒数 / regenSecondsPerPoint 计算点数。
 * 每日补满：跨日时直接补到 dailyRefill（不超过上限），并记录日期避免重复触发。
 */
export function refreshStamina(state: StaminaState, now = Date.now()): StaminaState {
  const cfg = getStaminaConfig();
  const today = localDay(now);

  if (state.lastDailyRefill !== today) {
    state.current = Math.min(cfg.max, cfg.dailyRefill);
    state.lastDailyRefill = today;
    state.updatedAt = now;
    return state;
  }

  if (state.current < cfg.max) {
    const elapsed = Math.max(0, now - state.updatedAt) / 1000;
    const gained = Math.floor(elapsed / Math.max(1, cfg.regenSecondsPerPoint));
    if (gained > 0) {
      state.current = Math.min(cfg.max, state.current + gained);
      // 保留不足一点的余数时间，避免频繁查询丢失进度
      state.updatedAt = now - ((elapsed % cfg.regenSecondsPerPoint) * 1000);
    }
  } else {
    state.updatedAt = now;
  }
  return state;
}

/** 是否足够消耗 */
export function canSpendStamina(
  state: StaminaState,
  cost: number,
  now = Date.now(),
): boolean {
  return refreshStamina(state, now).current >= cost;
}

/**
 * 消耗体力（就地更新）；不足时返回 false 且不修改状态
 */
export function spendStamina(
  state: StaminaState,
  cost: number,
  now = Date.now(),
): boolean {
  refreshStamina(state, now);
  if (state.current < cost) return false;
  state.current -= cost;
  if (state.updatedAt > now) state.updatedAt = now;
  return true;
}

/** 补充体力（商店道具用），不超过上限 */
export function addStamina(state: StaminaState, amount: number, now = Date.now()): number {
  refreshStamina(state, now);
  const before = state.current;
  state.current = Math.min(getStaminaConfig().max, state.current + amount);
  return state.current - before;
}

/** UI 展示用：当前/上限/距离下一点恢复的秒数 */
export function staminaDisplay(state: StaminaState, now = Date.now()): {
  current: number;
  max: number;
  secondsToNext: number;
} {
  const cfg = getStaminaConfig();
  refreshStamina(state, now);
  const remain =
    state.current >= cfg.max
      ? 0
      : Math.max(
          0,
          cfg.regenSecondsPerPoint - (now - state.updatedAt) / 1000,
        );
  return {
    current: state.current,
    max: cfg.max,
    secondsToNext: Math.ceil(remain),
  };
}
