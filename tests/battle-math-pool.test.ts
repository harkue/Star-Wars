import { describe, expect, it } from 'vitest';
import {
  circlesOverlap,
  clamp,
  clampToRect,
  distance,
  distanceSq,
  lerpAngle,
  normalize,
  normalizeAngle,
  pathPosition,
  Rng,
  vec,
} from '../src/core/battle/math.ts';
import { ActiveList, ObjectPool } from '../src/core/battle/pool.ts';

describe('战斗数学工具（V5.0 A3）', () => {
  it('向量基础运算与零向量归一化', () => {
    expect(vec(3, 4)).toEqual({ x: 3, y: 4 });
    expect(distance({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5);
    expect(distanceSq({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(25);
    expect(normalize({ x: 0, y: 0 })).toEqual({ x: 0, y: 0 });
    expect(normalize({ x: 3, y: 4 })).toEqual({ x: 0.6, y: 0.8 });
  });

  it('clamp 与 clampToRect 限制在矩形内', () => {
    expect(clamp(5, 0, 3)).toBe(3);
    expect(clamp(-1, 0, 3)).toBe(0);
    expect(clampToRect({ x: -10, y: 500 }, { x: 0, y: 0, w: 100, h: 200 })).toEqual({ x: 0, y: 200 });
  });

  it('圆重叠判定含相切边界', () => {
    expect(circlesOverlap(0, 0, 10, 20, 0, 10)).toBe(true);
    expect(circlesOverlap(0, 0, 10, 21, 0, 10)).toBe(false);
  });

  it('角度插值与归一走最短路径', () => {
    expect(normalizeAngle(370)).toBe(10);
    expect(normalizeAngle(-190)).toBe(170);
    expect(lerpAngle(350, 10, 5)).toBe(355); // 从 350° 向 10° 走 +5°
    expect(lerpAngle(0, 180, 1000)).toBe(-180); // 180° 归一到 [-180,180) 区间
  });

  it('生成路径端点精确', () => {
    expect(pathPosition('straight_dive', 0, 0, 0, 100, 200)).toEqual({ x: 0, y: 0 });
    expect(pathPosition('straight_dive', 1, 0, 0, 100, 200)).toEqual({ x: 100, y: 200 });
    for (const kind of ['arc', 'side_cut', 'flank', 'hover']) {
      const p = pathPosition(kind, 1, 0, 0, 100, 200);
      expect(p.x).toBeCloseTo(100, 6);
      expect(p.y).toBeCloseTo(200, 6);
    }
  });

  it('Rng 同种子可复现、范围与整数边界', () => {
    const a = new Rng(42);
    const b = new Rng(42);
    for (let i = 0; i < 20; i++) expect(a.next()).toBe(b.next());
    const r = new Rng(7);
    for (let i = 0; i < 100; i++) {
      const v = r.next();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
      const n = r.int(3, 5);
      expect(n).toBeGreaterThanOrEqual(3);
      expect(n).toBeLessThanOrEqual(5);
    }
  });
});

describe('对象池与活跃列表（V5.0 A3）', () => {
  it('ObjectPool 复用对象并调用 reset', () => {
    let created = 0;
    const pool = new ObjectPool<{ id: number }>(
      () => ({ id: ++created }),
      (o) => { o.id = 0; },
      2,
    );
    expect(pool.available).toBe(2);
    expect(pool.allocated).toBe(0);
    const a = pool.obtain();
    expect(a.id).toBe(0);
    expect(pool.available).toBe(1);
    pool.release(a);
    expect(pool.available).toBe(2);
    const b = pool.obtain();
    expect(b).toBe(a);
    expect(pool.allocated).toBe(0);
    // 池空时新建并计数（两次取空 + fresh 共新建 2 个）
    pool.obtain();
    pool.obtain();
    const fresh = pool.obtain();
    expect(fresh.id).toBe(0);
    expect(pool.allocated).toBe(2);
  });

  it('ActiveList 只遍历活跃对象、compact 后计数 O(1)', () => {
    const list = new ActiveList<{ id: number; alive: boolean }>();
    const a = { id: 1, alive: true };
    const b = { id: 2, alive: false };
    const c = { id: 3, alive: true };
    list.add(a);
    list.add(b);
    list.add(c);
    expect(list.countAlive()).toBe(2);
    const seen: number[] = [];
    list.forEach((o) => seen.push(o.id));
    expect(seen).toEqual([1, 3]);
    b.alive = true;
    expect(list.countAlive()).toBe(2); // 外部直接改 alive 不自动更新缓存
    list.compact();
    expect(list.countAlive()).toBe(3);
    expect(list.size).toBe(3);
    c.alive = false;
    list.compact();
    expect(list.countAlive()).toBe(2);
    expect(list.size).toBe(2);
    list.clear();
    expect(list.countAlive()).toBe(0);
    expect(list.size).toBe(0);
  });
});
