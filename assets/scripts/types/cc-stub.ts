/**
 * Cocos Creator 模块类型存根
 *
 * 用途：在没有 Cocos Creator 编辑器的环境（如 CI、Node 工具链）中，
 * 对 `assets/scripts/` 做语法与基础类型检查。
 *
 * **这不是运行时实现** —— 真实实现由 Cocos Creator 在编辑器内提供。
 * 在 Cocos Creator 中打开工程时，编辑器会用自己的类型覆盖本文件。
 *
 * 引入方式：在 tsconfig.cocos.json 的 paths 中把 'cc' 指向本文件。
 */

/** 装饰器命名空间 */
export const _decorator: {
  ccclass(name: string): ClassDecorator;
  /**
   * Cocos 的 property 装饰器支持两种用法：
   *   @property            简写
   *   @property(Node)      指定类型
   *   @property(Node, 'x') 指定类型与属性名
   */
  property(
    typeOrTarget?: unknown,
    propertyKey?: string,
  ): any;
} = {
  ccclass: () => (target: unknown): void => {
    // 存根不做任何事，仅为满足类型检查
  },
  property:
    () =>
    (_target: object, _key: string | symbol): void => {
      // 存根不做任何事，仅为满足类型检查
    },
};

/** 二维向量 */
export class Vec2 {
  constructor(
    public x = 0,
    public y = 0,
  ) {}
  set(x: number, y: number): Vec2 {
    this.x = x;
    this.y = y;
    return this;
  }
  clone(): Vec2 {
    return new Vec2(this.x, this.y);
  }
}

/** 三维向量 */
export class Vec3 {
  constructor(
    public x = 0,
    public y = 0,
    public z = 0,
  ) {}
  set(x: number, y: number, z: number): Vec3 {
    this.x = x;
    this.y = y;
    this.z = z;
    return this;
  }
}

/** 颜色 */
export class Color {
  constructor(
    public r = 255,
    public g = 255,
    public b = 255,
    public a = 255,
  ) {}

  static readonly WHITE = new Color(255, 255, 255, 255);
}

/** 渲染层级 */
export const Layers = {
  Enum: {
    UI_2D: 1073741824,
  },
} as const;

/** 尺寸 */
export class Size {
  constructor(
    public width = 0,
    public height = 0,
  ) {}
}

/** UI 变换 */
export class UITransform {
  contentSize: Size = new Size();
  anchorPoint: Vec2 = new Vec2(0.5, 0.5);
  position: Vec3 = new Vec3();
  setContentSize(w: number, h?: number): UITransform {
    this.contentSize = new Size(w, h ?? w);
    return this;
  }

  setAnchorPoint(x: number, y?: number): UITransform {
    this.anchorPoint = new Vec2(x, y ?? x);
    return this;
  }

  get width(): number {
    return this.contentSize.width;
  }

  get height(): number {
    return this.contentSize.height;
  }
}

/** 节点 */
export class Node {
  name = '';
  active = true;
  layer = 0;
  parent: Node | null = null;
  children: Node[] = [];
  components: unknown[] = [];

  constructor(name = '') {
    this.name = name;
  }

  addChild(node: Node): void {
    node.parent = this;
    this.children.push(node);
  }

  removeChild(node: Node): void {
    const i = this.children.indexOf(node);
    if (i >= 0) this.children.splice(i, 1);
    node.parent = null;
  }

  clone(): Node {
    const copy = new Node(this.name);
    for (const child of this.children) copy.addChild(child.clone());
    return copy;
  }

  getChildByName(name: string): Node | null {
    return this.children.find((c) => c.name === name) ?? null;
  }

  /** 从父节点移除（真实 Cocos API） */
  removeFromParent(): void {
    if (this.parent) this.parent.removeChild(this);
  }

  addComponent<T>(cls: new (...args: never[]) => T): T {
    const instance = new cls();
    this.components.push(instance);
    return instance;
  }

  getComponent<T>(cls: new (...args: never[]) => T): T | null {
    return (this.components.find((c) => c instanceof cls) as T) ?? null;
  }

  getComponentInChildren<T>(cls: new (...args: never[]) => T): T | null {
    return this.getComponent(cls);
  }

  // ── 事件（镜像 Cocos Node.on/off，供代码层动态绑定点击） ──
  private readonly listeners = new Map<string, Set<() => void>>();

  on(type: string, fn: () => void): void {
    let set = this.listeners.get(type);
    if (!set) {
      set = new Set();
      this.listeners.set(type, set);
    }
    set.add(fn);
  }

  off(type: string, fn?: () => void): void {
    const set = this.listeners.get(type);
    if (!set) return;
    if (fn) set.delete(fn);
    else set.clear();
  }

  emit(type: string): void {
    const set = this.listeners.get(type);
    if (!set) return;
    for (const fn of [...set]) fn();
  }

  setPosition(x: number | Vec3, y?: number, z?: number): void {
    void x;
    void y;
    void z;
  }

  /** 世界/本地位置（真实 Cocos API） */
  get position(): Vec3 {
    return new Vec3();
  }

  setScale(x: number, y: number, z: number): void {
    void x;
    void y;
    void z;
  }

  get scene(): unknown {
    return null;
  }
}

/** 组件基类 */
export class Component {
  node: Node = new Node();
  enabled = true;

  onLoad(): void {}
  start(): void {}
  update(dt: number): void {
    void dt;
  }
  onDestroy(): void {}
}

/**  Graphics：无需贴图即可绘制纯色矩形（预览占位背景用） */
export class Graphics extends Component {
  fillColor: Color = { r: 255, g: 255, b: 255, a: 255 };

  rect(_x: number, _y: number, _width: number, _height: number): void {}
  fill(): void {}
  clear(): void {}
}

/** 精灵 */
export class Sprite extends Component {
  spriteFrame: SpriteFrame | null = null;
  color: Color = { r: 255, g: 255, b: 255, a: 255 };
  sizeMode: number = 0;
  /** 真实 Cocos 的 Sprite.SizeMode 枚举（实测 3.8.8：CUSTOM=0 / TRIMMED=1 / RAW=2） */
  static readonly SizeMode = { CUSTOM: 0, TRIMMED: 1, RAW: 2 } as const;
}

/** 精灵帧 */
export class SpriteFrame {
  name = '';
  texture: Texture2D | null = null;
}

/** 纹理（真实引擎可由 ImageAsset 包装而来） */
export class Texture2D {
  image: unknown = null;
  width = 0;
  height = 0;
}

/** 进度条 */
export class ProgressBar extends Component {
  progress = 0;
}

/** 文本 */
export class Label extends Component {
  string = '';
  color: Color = { r: 255, g: 255, b: 255, a: 255 };
  fontSize: number = 20;
  lineHeight: number = 24;
}

/** 音频片段 */
export class AudioClip {
  name = '';
}

/** 音频源 */
export class AudioSource extends Component {
  clip: AudioClip | null = null;
  volume = 1;
  loop = false;
  playing = false;

  play(): void {
    this.playing = true;
  }

  stop(): void {
    this.playing = false;
  }

  playOneShot(clip: AudioClip, volumeScale = 1): void {
    void clip;
    void volumeScale;
  }
}

/** 触摸事件 */
export class EventTouch {
  getUILocation(): Vec2 {
    return new Vec2();
  }
}

/** 输入事件类型 */
export const Input = {
  EventType: {
    TOUCH_START: 'touch-start',
    TOUCH_MOVE: 'touch-move',
    TOUCH_END: 'touch-end',
    TOUCH_CANCEL: 'touch-cancel',
  },
};

/** 全局输入 */
export const input = {
  on(
    type: string,
    cb: (...args: never[]) => void,
    target?: unknown,
  ): void {
    void type;
    void cb;
    void target;
  },
  off(
    type: string,
    cb: (...args: never[]) => void,
    target?: unknown,
  ): void {
    void type;
    void cb;
    void target;
  },
};

/** 资源管理 */
interface ResourceLoader {
  getAllWithPath(path: string): unknown[];
  load<T>(
    path: string,
    onComplete?: (err: Error | null, asset: T | null) => void,
  ): void;
  load<T>(
    path: string,
    type: new (...args: never[]) => T,
    onComplete?: (err: Error | null, asset: T | null) => void,
  ): void;
}

export const resources: ResourceLoader = {
  getAllWithPath(path: string): unknown[] {
    void path;
    return [];
  },
  load(path: string, typeOrCb?: unknown, cb?: unknown): void {
    void path;
    void typeOrCb;
    void cb;
  },
};

/** 视图 */
export class View {
  /** 窗口帧尺寸（像素，真实引擎 API 名） */
  getFrameSize(): Size {
    return new Size(1080, 1920);
  }
  getFrameSizeInPixels(): Size {
    return new Size(1080, 1920);
  }
  getVisibleSize(): Size {
    return new Size(1080, 1920);
  }
  getDesignResolutionSize(): Size {
    return new Size(1080, 1920);
  }
  setDesignResolutionSize(w: number, h: number, policy?: number): void {
    void w;
    void h;
    void policy;
  }

  /** 设置窗口帧尺寸（真实引擎经 screenAdapter 更新 GameDiv 与设计适配） */
  setFrameSize(w: number, h: number): void {
    void w;
    void h;
  }
}

/** 屏幕信息（真实引擎 windowSize 为窗口像素尺寸） */
export const screen = {
  windowSize: new Size(0, 0),
};

/** 分辨率适配策略（实测引擎常量：FIXED_WIDTH=4 / FIXED_HEIGHT=3） */
export const ResolutionPolicy = {
  FIXED_WIDTH: 4,
  FIXED_HEIGHT: 3,
} as const;

/** 克隆节点（对齐真实引擎 cc.instantiate；stub 内复用 Node.clone） */
export function instantiate<T extends Node>(node: T): T {
  return node.clone() as T;
}

/** 全局视图实例 */
export const view = new View();

/** 获取当前视图 */
export function getView(): View {
  return view;
}

/** 导演 */
export const director = {
  addPersistRootNode(node: Node): void {
    void node;
  },
};

/** 游戏实例 */
export const game = {
  frameRate: 60,
};
