/**
 * 界面流程状态机
 * PRD §8 UI 界面清单；PRD §15 MVP 交付清单。
 *
 * 本模块只管理「当前处于哪个界面」与「界面间的流转」，
 * 不包含任何具体的渲染代码——渲染由 Cocos 表现层订阅状态变化实现。
 */
import { loadConfig } from '../config/index.ts';
import type { ShipId } from '../core/types.ts';

/** 界面标识 */
export type ScreenId =
  | 'loading' // 启动页
  | 'main_menu' // 主菜单
  | 'stage_map' // 星系地图
  | 'shipyard' // 舰船坞
  | 'stage_briefing' // 关卡准备
  | 'battle' // 战斗
  | 'result' // 结算
  | 'collection' // 图鉴
  | 'leaderboard' // 排行榜
  | 'shop' // 皮肤商店
  | 'redeem' // 兑换码
  | 'signin' // 每日签到
  | 'daily' // 每日挑战
  | 'events' // 节日活动
  | 'achievement' // 成就（V4.0 F1）
  | 'battle_pass' // 赛季通行证（V4.0 F2）
  | 'settings'; // 设置

/** 界面上下文 */
export interface ScreenContext {
  /** 当前选中的关卡 */
  stageId?: string;
  /** 当前选中的舰型 */
  shipId?: ShipId;
  /** 从哪个界面进入当前界面（用于返回） */
  previous?: ScreenId;
}

/** 界面管理器 */
export class ScreenManager {
  private current: ScreenId = 'loading';
  private stack: ScreenId[] = [];
  private ctx: ScreenContext = {};
  private readonly listeners = new Set<(s: ScreenId, c: ScreenContext) => void>();

  /** 当前界面 */
  get screen(): ScreenId {
    return this.current;
  }

  /** 当前上下文 */
  get context(): ScreenContext {
    return this.ctx;
  }

  /** 导航栈深度 */
  get depth(): number {
    return this.stack.length;
  }

  /** 订阅界面变化 */
  subscribe(fn: (s: ScreenId, c: ScreenContext) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  /** 切换界面（压栈，支持返回） */
  navigate(screen: ScreenId, context: ScreenContext = {}): void {
    this.stack.push(this.current);
    this.current = screen;
    this.ctx = { ...context, previous: this.current === 'loading' ? undefined : this.stack[this.stack.length - 1] };
    this.notify();
  }

  /** 替换当前界面（不压栈） */
  replace(screen: ScreenId, context: ScreenContext = {}): void {
    this.current = screen;
    this.ctx = context;
    this.notify();
  }

  /** 返回上一界面 */
  back(): boolean {
    const prev = this.stack.pop();
    if (!prev) return false;
    this.current = prev;
    this.ctx = { ...this.ctx, previous: undefined };
    this.notify();
    return true;
  }

  /** 重置到主菜单 */
  reset(): void {
    this.stack = [];
    this.current = 'main_menu';
    this.ctx = {};
    this.notify();
  }

  private notify(): void {
    for (const fn of this.listeners) {
      fn(this.current, this.ctx);
    }
  }
}

/**
 * 关卡解锁状态
 * PRD §5.5：关卡线性解锁，星域间需通关前一星域。
 */
export interface UnlockState {
  /** 已解锁的关卡 ID 集合 */
  unlockedStages: Set<string>;
  /** 各关卡星级 */
  stars: Record<string, number>;
}

/**
 * 计算应解锁的关卡
 * @param clearedStages 已通关的关卡 ID
 * @param allStageIds 全部关卡 ID（按顺序）
 */
export function computeUnlockedStages(
  clearedStages: Iterable<string>,
  allStageIds: string[],
): Set<string> {
  const cleared = new Set(clearedStages);
  const unlocked = new Set<string>();
  for (const id of allStageIds) {
    if (unlocked.has(id)) continue;
    unlocked.add(id);
    // 当前关卡已通关才解锁下一关
    if (!cleared.has(id)) break;
  }
  return unlocked;
}

/** 舰船解锁条件（PRD §3.2） */
export function computeUnlockedShips(
  clearedStages: Iterable<string>,
): Set<ShipId> {
  const cleared = new Set(clearedStages);
  const unlocked = new Set<ShipId>(['falcon']);

  // 铁砧：通关「小行星带」= 1-5
  if (cleared.has('1-5')) unlocked.add('anvil');
  // 蜂鸟：通关「金星轨道」= 1-1
  if (cleared.has('1-1')) unlocked.add('swift');
  // 雷霆：通关「木星轨道」= 1-7
  if (cleared.has('1-7')) unlocked.add('thor');
  // 幽影：通关「近域星区」首关
  if (cleared.has('near-1')) unlocked.add('shade');
  // 泰坦：通关「银河旋臂」首关
  if (cleared.has('galaxy-1')) unlocked.add('titan');

  return unlocked;
}

/** 舰船可用列表（按 PRD §3.2 顺序） */
export function listShips(): ShipId[] {
  return ['falcon', 'anvil', 'swift', 'thor', 'shade', 'titan'];
}

/** 关卡可用列表 */
export function listStages(): string[] {
  return loadConfig().stageOrder;
}
