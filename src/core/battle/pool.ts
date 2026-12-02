/**
 * 简单对象池
 * PRD §16.3：子弹、敌人、特效、掉落物全部池化复用，杜绝运行时 GC 抖动。
 */
export class ObjectPool<T> {
  private readonly items: T[] = [];
  private readonly factory: () => T;
  private readonly reset: (item: T) => void;
  private allocatedCount = 0;

  constructor(factory: () => T, reset: (item: T) => void, initialSize = 0) {
    this.factory = factory;
    this.reset = reset;
    for (let i = 0; i < initialSize; i++) {
      this.items.push(this.factory());
    }
  }

  /** 取出一个可用对象 */
  obtain(): T {
    const item = this.items.pop();
    if (item) {
      this.reset(item);
      return item;
    }
    this.allocatedCount += 1;
    const created = this.factory();
    this.reset(created);
    return created;
  }

  /** 归还对象 */
  release(item: T): void {
    this.items.push(item);
  }

  /** 当前池中可用对象数 */
  get available(): number {
    return this.items.length;
  }

  /** 累计分配次数（用于监控池是否需要扩容） */
  get allocated(): number {
    return this.allocatedCount;
  }
}

/**
 * 定长活跃列表
 * 避免每帧 filter 产生新数组，同时保持稳定的遍历顺序。
 *
 * 性能：aliveCount 缓存活跃实体数，使 countAlive() 为 O(1)。
 * 在千级实体的场景下（PRD §7.3 同屏 120 敌 + 300 弹），
 * 逐帧遍历计数会成为主要瓶颈。
 */
export class ActiveList<T extends { alive: boolean }> {
  private readonly items: T[] = [];
  /** 活跃实体数缓存 */
  private aliveCount = 0;

  add(item: T): void {
    this.items.push(item);
    if (item.alive) this.aliveCount += 1;
  }

  /** 遍历全部（调用方自行跳过 alive=false） */
  forEach(fn: (item: T) => void): void {
    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i]!;
      if (item.alive) fn(item);
    }
  }

  /** 移除已失效对象（每帧末尾调用一次） */
  compact(): void {
    let write = 0;
    let alive = 0;
    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i]!;
      if (item.alive) {
        this.items[write++] = item;
        alive += 1;
      }
    }
    this.items.length = write;
    this.aliveCount = alive;
  }

  get size(): number {
    return this.items.length;
  }

  /** 活跃对象数（O(1)） */
  countAlive(): number {
    return this.aliveCount;
  }

  clear(): void {
    this.items.length = 0;
    this.aliveCount = 0;
  }
}
