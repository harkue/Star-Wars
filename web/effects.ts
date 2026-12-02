/**
 * 战斗演出效果（渲染层）
 *
 * 负责纯视觉表现，不影响游戏逻辑：
 * - 玩家死亡爆炸序列
 * - 敌人被击破的爆点
 * - 屏幕震动
 * - 顿帧（hit-stop）
 */
import { SCREEN } from '../src/core/types.ts';

/** 演出事件 */
export type EffectKind = 'player_death' | 'enemy_death' | 'hit' | 'explode';

/** 一次特效 */
export interface Effect {
  kind: EffectKind;
  x: number;
  y: number;
  /** 已播放时间（秒） */
  age: number;
  /** 总时长（秒） */
  duration: number;
  /** 起始缩放 */
  scale: number;
  /** 结束时缩放 */
  endScale: number;
  /** 颜色（0=普通爆炸 1=玩家爆炸 2=敌弹命中） */
  variant: number;
}

/** 屏幕震动状态 */
export interface ShakeState {
  /** 剩余时间 */
  time: number;
  /** 总时长 */
  duration: number;
  /** 强度（逻辑像素） */
  strength: number;
}

export class Effects {
  private readonly list: Effect[] = [];
  shake: ShakeState = { time: 0, duration: 0, strength: 0 };
  /** 顿帧剩余时间（秒），期间逻辑暂停但演出继续 */
  hitStop = 0;

  /** 触发玩家死亡爆炸 */
  playerDeath(x: number, y: number): void {
    this.list.push({
      kind: 'player_death',
      x,
      y,
      age: 0,
      duration: 1.1,
      scale: 0.6,
      endScale: 3.2,
      variant: 1,
    });
    this.addShake(0.55, 26);
    this.hitStop = 0.18;
  }

  /** 触发敌人被击破 */
  enemyDeath(x: number, y: number): void {
    this.list.push({
      kind: 'enemy_death',
      x,
      y,
      age: 0,
      duration: 0.42,
      scale: 0.4,
      endScale: 1.5,
      variant: 0,
    });
  }

  /** 触发命中火花 */
  hit(x: number, y: number): void {
    this.list.push({
      kind: 'hit',
      x,
      y,
      age: 0,
      duration: 0.22,
      scale: 0.5,
      endScale: 1.1,
      variant: 2,
    });
  }

  /** 添加屏幕震动 */
  addShake(duration: number, strength: number): void {
    if (strength > this.shake.strength || this.shake.time <= 0) {
      this.shake = { time: duration, duration, strength };
    }
  }

  /** 更新演出（每帧调用） */
  update(dt: number): void {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const e = this.list[i]!;
      e.age += dt;
      if (e.age >= e.duration) this.list.splice(i, 1);
    }
    if (this.shake.time > 0) {
      this.shake.time -= dt;
      if (this.shake.time <= 0) this.shake.strength = 0;
    }
    if (this.hitStop > 0) {
      this.hitStop -= dt;
      if (this.hitStop < 0) this.hitStop = 0;
    }
  }

  /** 当前特效列表 */
  get effects(): readonly Effect[] {
    return this.list;
  }

  /** 是否正在播放玩家死亡演出 */
  get playerDying(): boolean {
    return this.list.some((e) => e.kind === 'player_death');
  }

  /** 屏幕震动偏移（逻辑像素） */
  shakeOffset(time: number): { x: number; y: number } {
    if (this.shake.time <= 0 || this.shake.strength <= 0) {
      return { x: 0, y: 0 };
    }
    const decay = this.shake.time / this.shake.duration;
    const amp = this.shake.strength * decay * decay;
    // 用时间做伪随机，避免每帧同相位
    return {
      x: Math.sin(time * 47.3) * amp,
      y: Math.cos(time * 61.7) * amp,
    };
  }

  /** 清理 */
  clear(): void {
    this.list.length = 0;
    this.shake = { time: 0, duration: 0, strength: 0 };
    this.hitStop = 0;
  }
}

/** 特效的颜色方案（RGBA） */
export const EFFECT_COLORS: { core: string; edge: string }[] = [
  // 0 普通爆炸：橙黄
  { core: 'rgba(255, 236, 150, 0.95)', edge: 'rgba(255, 138, 32, 0.85)' },
  // 1 玩家爆炸：青白 + 深蓝
  { core: 'rgba(226, 248, 255, 0.95)', edge: 'rgba(76, 224, 255, 0.9)' },
  // 2 命中火花：白黄
  { core: 'rgba(255, 255, 255, 0.95)', edge: 'rgba(255, 214, 102, 0.9)' },
];

/** 逻辑坐标 → 画布坐标的比例（供特效绘制使用） */
export function effectScale(world: { width: number; height: number }): number {
  return world.width / SCREEN.width;
}
