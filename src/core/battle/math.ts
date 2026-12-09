/**
 * 基础数学工具
 * 帧率无关（PRD §16.3）：所有运动由 dt 驱动
 */
import { SCREEN } from '../types.ts';

export interface Vec2 {
  x: number;
  y: number;
}

export function vec(x = 0, y = 0): Vec2 {
  return { x, y };
}

export function add(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x + b.x, y: a.y + b.y };
}

export function sub(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x - b.x, y: a.y - b.y };
}

export function scale(a: Vec2, s: number): Vec2 {
  return { x: a.x * s, y: a.y * s };
}

export function length(a: Vec2): number {
  return Math.hypot(a.x, a.y);
}

export function distance(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function normalize(a: Vec2): Vec2 {
  const len = length(a);
  if (len === 0) return vec(0, 0);
  return { x: a.x / len, y: a.y / len };
}

export function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

/** 将位置限制在矩形区域内 */
export function clampToRect(p: Vec2, rect: { x: number; y: number; w: number; h: number }): Vec2 {
  return {
    x: clamp(p.x, rect.x, rect.x + rect.w),
    y: clamp(p.y, rect.y, rect.y + rect.h),
  };
}

/** 两点间距离平方（避免开方，性能敏感路径使用） */
export function distanceSq(a: Vec2, b: Vec2): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

/** 圆与圆是否重叠 */
export function circlesOverlap(
  ax: number,
  ay: number,
  ar: number,
  bx: number,
  by: number,
  br: number,
): boolean {
  const r = ar + br;
  return distanceSq({ x: ax, y: ay }, { x: bx, y: by }) <= r * r;
}

/** 角度插值（度） */
export function lerpAngle(current: number, target: number, maxStep: number): number {
  let diff = ((target - current + 540) % 360) - 180;
  if (diff > maxStep) diff = maxStep;
  if (diff < -maxStep) diff = -maxStep;
  return current + diff;
}

/** 角度归一到 [-180, 180] */
export function normalizeAngle(deg: number): number {
  return ((deg + 540) % 360) - 180;
}

/**
 * 玩家活动区（全屏幕可活动，取消 PRD §6.5 原「下半 60%」上界限制）
 *
 * 原设计把玩家钳在 y ∈ [768, 1856]（下方 60%），导致敌人悬停/俯冲时
 * 掉在上半屏的拾取物（能量/弹药/护盾/碎片等）够不到。改为允许玩家
 * 在整个屏幕高度内机动（保留 40px 纵向缓冲与横向边界），
 * 这样上半屏掉落的道具可以拾取。
 * 初始位置仍锚定在屏幕下方（见 PLAYER_START_RATIO），避免开局顶到敌机出生区。
 */
export const PLAYER_AREA = {
  x: 0,
  y: 0,
  w: SCREEN.width,
  h: SCREEN.height,
} as const;

/** 敌人生成区（屏幕上方，屏幕外缓冲区在 -120 ~ 0） */
export const ENEMY_SPAWN_BAND = {
  x: -60,
  y: -120,
  w: SCREEN.width + 120,
  h: 120,
} as const;

/**
 * 生成路径插值
 * PRD §6.7：直线俯冲 / 弧线绕行 / 侧向切入 / 悬停 / 背后绕后
 * 返回 t ∈ [0,1] 进度对应的位置
 */
export function pathPosition(
  kind: string,
  t: number,
  startX: number,
  startY: number,
  endX: number,
  endY: number,
): Vec2 {
  switch (kind) {
    case 'straight_dive': {
      const tt = Math.min(1, t);
      return { x: startX + (endX - startX) * tt, y: startY + (endY - startY) * tt };
    }
    case 'arc': {
      // 二次贝塞尔，中点向外偏移
      const midX = (startX + endX) / 2;
      const midY = (startY + endY) / 2;
      const offset = Math.abs(endX - startX) * 0.25 + 60;
      const ctrl = { x: midX + offset, y: midY };
      const u = 1 - t;
      return {
        x: u * u * startX + 2 * u * t * ctrl.x + t * t * endX,
        y: u * u * startY + 2 * u * t * ctrl.y + t * t * endY,
      };
    }
    case 'side_cut': {
      // 从侧边切入后转向下方
      const u = 1 - t;
      const ctrl = { x: endX + (startX - endX) * 0.3, y: startY };
      return {
        x: u * u * startX + 2 * u * t * ctrl.x + t * t * endX,
        y: u * u * startY + 2 * u * t * ctrl.y + t * t * endY,
      };
    }
    case 'flank': {
      // 背后绕后：从上方绕到玩家侧后方
      const u = 1 - t;
      const ctrl = { x: endX + 200, y: endY - 300 };
      return {
        x: u * u * startX + 2 * u * t * ctrl.x + t * t * endX,
        y: u * u * startY + 2 * u * t * ctrl.y + t * t * endY,
      };
    }
    case 'hover':
    default: {
      // 悬停：在目标点附近做小幅漂移
      const drift = Math.sin(t * Math.PI * 4) * 30;
      return {
        x: startX + (endX - startX) * t + drift,
        y: startY + (endY - startY) * t,
      };
    }
  }
}

/** 确定性伪随机（保证模拟可复现，PRD §16.4 数值模拟需要） */
export class Rng {
  private state: number;

  constructor(seed = 1) {
    this.state = seed >>> 0 || 1;
  }

  /** [0, 1) */
  next(): number {
    // xorshift32
    let x = this.state;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    this.state = x >>> 0;
    return this.state / 0x100000000;
  }

  /** [min, max) */
  range(min: number, max: number): number {
    return min + this.next() * (max - min);
  }

  /** [min, max] 整数 */
  int(min: number, max: number): number {
    return Math.floor(this.range(min, max + 1));
  }

  pick<T>(arr: readonly T[]): T {
    return arr[Math.floor(this.next() * arr.length)]!;
  }
}
