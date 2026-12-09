/**
 * 节日主题活动
 * PRD §12.3 节日主题活动。
 *
 * 活动流程：
 *   预告（previewDays）→ 进行中 → 已结束
 *
 * | 阶段 | 内容 |
 * | --- | --- |
 * | 预告 | 展示即将到来的活动，可预热 |
 * | 进行中 | 主题商店（限定涂装）、主题关卡装饰、限时活动关卡、主题 BGM；登录赠送限定皮肤 |
 * | 已结束 | 限定皮肤进入「往期商店」永久可购；限定材料用于兑换永久内容 |
 */
import { eventsData } from '../../config/data.ts';

/** 活动配置 */
export interface EventConfig {
  id: string;
  name: string;
  description: string;
  /** 开始日期 YYYY-MM-DD */
  startDate: string;
  /** 结束日期 YYYY-MM-DD */
  endDate: string;
  /** 预告提前天数 */
  previewDays: number;
  theme: {
    backgroundLocation: string;
    bgmId: string;
    enemySkin: string;
    playerSkin: string;
  };
  stages: {
    id: string;
    name: string;
    baseStage: string;
    limitMaterial: string;
    limitMaterialAmount: number;
  }[];
  skins: {
    id: string;
    shipId: string;
    name: string;
    rarity: 'common' | 'rare' | 'epic';
    price: number;
    currency: string;
    image: string;
  }[];
  loginGift: {
    shipId: string;
    skinId: string;
    materials: Record<string, number>;
  };
  pastShopItems: {
    id: string;
    shipId: string;
    name: string;
    rarity: 'common' | 'rare' | 'epic';
    price: number;
    currency: string;
    image: string;
  }[];
  /**
   * V3.0 C2：活动材料兑换目录（限定材料 → 永久内容）
   * 活动结束后材料仍可兑换（PRD §12.3）
   */
  exchange?: {
    /** 兑换项 ID */
    id: string;
    /** 消耗的活动材料 */
    material: string;
    /** 消耗数量 */
    cost: number;
    /** 奖励（货币键 → 数量） */
    reward: Record<string, number>;
    /** 展示名 */
    label?: string;
  }[];
}

/** 读取活动配置 */
export function getEventConfig(): { events: EventConfig[] } {
  return eventsData as unknown as { events: EventConfig[] };
}

/** 活动阶段 */
export type EventPhase = 'upcoming' | 'active' | 'ended';

/** 日期转天数（便于比较） */
function toDayNumber(date: string): number {
  const [y, m, d] = date.split('-').map(Number);
  return Date.UTC(y ?? 2026, (m ?? 1) - 1, d ?? 1) / 86400000;
}

/** 当前日期字符串（UTC+8） */
export function todayKey(now: Date = new Date()): string {
  const shifted = new Date(now.getTime() + 8 * 3600 * 1000);
  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, '0')}-${String(shifted.getUTCDate()).padStart(2, '0')}`;
}

/**
 * 判断活动阶段
 */
export function eventPhase(
  event: EventConfig,
  now: Date = new Date(),
): EventPhase {
  const today = toDayNumber(todayKey(now));
  const start = toDayNumber(event.startDate);
  const end = toDayNumber(event.endDate);

  // 预告期是「即将开始」阶段的子区间，用于显示倒计时，
  // 因此开始前一律算 upcoming。
  if (today < start) return 'upcoming';
  if (today <= end) return 'active';
  return 'ended';
}

/** 活动展示信息 */
export interface EventDisplay {
  config: EventConfig;
  phase: EventPhase;
  /** 剩余天数（进行中）/ 距开始天数（预告） */
  daysRemaining: number;
  /** 进行中且已领取登录赠送 */
  giftClaimed: boolean;
}

/** 活动状态（存档） */
export interface EventState {
  /** 已领取登录赠送的活动 ID */
  claimedGifts: string[];
  /** 已获取的活动专属材料 */
  materials: Record<string, number>;
  /** 已拥有的活动皮肤 */
  ownedEventSkins: string[];
}

/** 创建初始状态 */
export function createEventState(): EventState {
  return { claimedGifts: [], materials: {}, ownedEventSkins: [] };
}

/**
 * 列出当前可见的活动
 * @param state 活动状态
 * @param now 当前时间
 */
export function listEvents(state: EventState, now: Date = new Date()): EventDisplay[] {
  return getEventConfig()
    .events.map((config) => {
      const phase = eventPhase(config, now);
      const today = toDayNumber(todayKey(now));
      const start = toDayNumber(config.startDate);
      const end = toDayNumber(config.endDate);
      const daysRemaining =
        phase === 'active' ? end - today : Math.max(0, start - today);
      return {
        config,
        phase,
        daysRemaining,
        giftClaimed: state.claimedGifts.includes(config.id),
      };
    })
    // 只展示预告中与进行中的活动（往期活动通过往期商店单独入口）
    .filter((e) => e.phase !== 'ended');
}

/**
 * 往期商店条目
 * 已结束活动的限定皮肤永久可购，价格上浮（PRD §12.3）
 */
export function listPastShop(): {
  id: string;
  shipId: string;
  name: string;
  rarity: 'common' | 'rare' | 'epic';
  price: number;
  currency: string;
  image: string;
  /** 所属活动 ID */
  eventId: string;
}[] {
  const result: ReturnType<typeof listPastShop> = [];
  for (const event of getEventConfig().events) {
    for (const item of event.pastShopItems) {
      result.push({ ...item, eventId: event.id });
    }
  }
  return result;
}

/**
 * 领取活动登录赠送
 * @param state 活动状态（会被修改）
 * @param eventId 活动 ID
 */
export function claimEventLoginGift(
  state: EventState,
  eventId: string,
  now: Date = new Date(),
): {
  success: boolean;
  error?: string;
  skinId?: string;
  materials?: Record<string, number>;
} {
  const event = getEventConfig().events.find((e) => e.id === eventId);
  if (!event) return { success: false, error: '活动不存在' };
  if (eventPhase(event, now) !== 'active') {
    return { success: false, error: '活动未在进行中' };
  }
  if (state.claimedGifts.includes(eventId)) {
    return { success: false, error: '已领取过本次活动的登录赠送' };
  }

  state.claimedGifts.push(eventId);
  if (!state.ownedEventSkins.includes(event.loginGift.skinId)) {
    state.ownedEventSkins.push(event.loginGift.skinId);
  }
  for (const [material, amount] of Object.entries(event.loginGift.materials)) {
    state.materials[material] = (state.materials[material] ?? 0) + amount;
  }
  return {
    success: true,
    skinId: event.loginGift.skinId,
    materials: { ...event.loginGift.materials },
  };
}

/**
 * 活动专属关卡
 * @param eventId 活动 ID
 */
export function listEventStages(eventId: string): EventConfig['stages'] {
  const event = getEventConfig().events.find((e) => e.id === eventId);
  return event ? event.stages : [];
}

/**
 * V3.0 C2：活动材料兑换目录
 * @param eventId 活动 ID
 */
export function listEventExchanges(
  eventId: string,
): NonNullable<EventConfig['exchange']> {
  const event = getEventConfig().events.find((e) => e.id === eventId);
  return event?.exchange ?? [];
}

/**
 * V3.0 C1：解析活动专属关卡
 * 若 stageId 是某进行中活动的专属关卡，返回该活动与关卡配置；
 * 否则返回 null（普通关卡）。
 * 活动关卡复用 baseStage 的波次/难度/目标，仅活动期可进入、通关发 limitMaterial。
 */
export function getActiveEventStage(
  stageId: string,
  now: Date = new Date(),
): { event: EventConfig; stage: EventConfig['stages'][number] } | null {
  for (const event of getEventConfig().events) {
    if (eventPhase(event, now) !== 'active') continue;
    const stage = event.stages.find((s) => s.id === stageId);
    if (stage) return { event, stage };
  }
  return null;
}

/**
 * 列出所有进行中活动的专属关卡（供关卡列表叠加展示）
 */
export function listActiveEventStages(
  now: Date = new Date(),
): { event: EventConfig; stage: EventConfig['stages'][number] }[] {
  const result: { event: EventConfig; stage: EventConfig['stages'][number] }[] = [];
  for (const event of getEventConfig().events) {
    if (eventPhase(event, now) !== 'active') continue;
    for (const stage of event.stages) {
      result.push({ event, stage });
    }
  }
  return result;
}

/**
 * 活动专属材料累计
 * 限时活动关卡产出的材料用于兑换永久内容
 */
export function addEventMaterial(
  state: EventState,
  material: string,
  amount: number,
): number {
  state.materials[material] = (state.materials[material] ?? 0) + amount;
  return state.materials[material]!;
}

/**
 * V3.0 D1：战斗主题解析
 * 活动关卡本身或其 baseStage 处于进行中活动时，返回活动主题（背景/BGM/敌人配色）；
 * 否则返回 null（普通战斗）。
 */
export function themeForBattle(
  stageId: string,
  now: Date = new Date(),
): EventConfig['theme'] | null {
  const direct = getActiveEventStage(stageId, now);
  if (direct) return direct.event.theme;
  return eventThemeFor(stageId, now);
}

/**
 * 活动主题装饰（PRD §12.3：背景替换 + 专属敌人配色）
 */
export function eventThemeFor(
  stageId: string,
  now: Date = new Date(),
): EventConfig['theme'] | null {
  for (const event of getEventConfig().events) {
    if (eventPhase(event, now) !== 'active') continue;
    if (event.stages.some((s) => s.baseStage === stageId)) {
      return event.theme;
    }
  }
  return null;
}

/**
 * 用活动材料兑换永久内容
 */
export function exchangeEventMaterial(
  state: EventState,
  material: string,
  cost: number,
  reward: { skinId?: string; materials?: Record<string, number> },
): { success: boolean; error?: string } {
  const have = state.materials[material] ?? 0;
  if (have < cost) {
    return { success: false, error: '活动材料不足' };
  }
  state.materials[material] = have - cost;
  if (reward.skinId && !state.ownedEventSkins.includes(reward.skinId)) {
    state.ownedEventSkins.push(reward.skinId);
  }
  if (reward.materials) {
    for (const [m, amount] of Object.entries(reward.materials)) {
      state.materials[m] = (state.materials[m] ?? 0) + amount;
    }
  }
  return { success: true };
}
