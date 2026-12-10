/**
 * 战斗渲染组件
 * PRD §16.3：逻辑与表现分离。BattleWorld 只管状态，本组件负责显示。
 *
 * 性能策略（PRD §7.3）：
 * - 敌舰 / 弹幕 / 拾取物全部对象池化，运行期零分配
 * - 视差背景按层滚动
 * - 弹幕使用图集合批渲染
 */
import { _decorator, Component, Node, Sprite, SpriteFrame, UITransform, Vec2, Vec3 } from 'cc';
import type { BattleWorld } from '../../../src/core/battle/world.ts';
import { SCREEN } from '../../../src/core/types.ts';
import type { SaveData } from '../../../src/core/save/index.ts';
import { sampleGhostAt } from '../../../src/core/ghost/index.ts';
import type { GhostReplay } from '../../../src/core/ghost/index.ts';
import { loadPlayerSprite } from '../core/SpriteLoader.ts';

const { ccclass, property } = _decorator;

/** 节点池 */
class NodePool {
  private readonly free: Node[] = [];

  constructor(
    private readonly parent: Node,
    private readonly factory: () => Node,
  ) {}

  obtain(): Node {
    const node = this.free.pop() ?? this.factory();
    node.active = true;
    return node;
  }

  release(node: Node): void {
    node.active = false;
    this.free.push(node);
  }
}

@ccclass('BattleView')
export class BattleView extends Component {
  // ── 节点模板（在编辑器中绑定）──
  @property(Node) enemyTemplate: Node | null = null;
  @property(Node) playerBulletTemplate: Node | null = null;
  @property(Node) enemyBulletTemplate: Node | null = null;
  @property(Node) pickupTemplate: Node | null = null;
  @property(Node) playerNode: Node | null = null;
  @property(Node) targetUnitNode: Node | null = null;
  /** V4.0 F4：好友幽灵节点（半透明叠加在玩家层之下；可选绑定） */
  @property(Node) ghostNode: Node | null = null;

  // ── 视差背景 ──
  @property([Node]) parallaxLayers: Node[] = [];

  // ── 对象池 ──
  private enemyPool!: NodePool;
  private playerBulletPool!: NodePool;
  private enemyBulletPool!: NodePool;
  private pickupPool!: NodePool;

  /** 上一帧活跃节点，用于回收 */
  private activeEnemies: Node[] = [];
  private activePlayerBullets: Node[] = [];
  private activeEnemyBullets: Node[] = [];
  private activePickups: Node[] = [];

  /** 逻辑坐标 → 节点坐标的换算比例 */
  private scaleFactor = 1;

  /** 当前请求中的玩家贴图舰型（防止异步换肤竞态，#52） */
  private playerSkinRequest: string | null = null;
  /** V4.0 F4：当前竞速对手幽灵（null = 无对手，不显示） */
  private rivalGhost: GhostReplay | null = null;

  override onLoad(): void {
    this.enemyPool = new NodePool(this.node, () => this.instantiate(this.enemyTemplate));
    this.playerBulletPool = new NodePool(this.node, () =>
      this.instantiate(this.playerBulletTemplate),
    );
    this.enemyBulletPool = new NodePool(this.node, () =>
      this.instantiate(this.enemyBulletTemplate),
    );
    this.pickupPool = new NodePool(this.node, () => this.instantiate(this.pickupTemplate));

    // 视差层隐藏
    for (const layer of this.parallaxLayers) layer.active = false;
  }

  /** 实例化模板节点 */
  private instantiate(template: Node | null): Node {
    if (template) {
      const node = new Node(template.name);
      const sprite = node.addComponent(Sprite);
      sprite.spriteFrame = template.getComponent(Sprite)?.spriteFrame ?? null;
      const templateTransform = template.getComponent(UITransform);
      node.addComponent(UITransform).setContentSize(
        templateTransform?.width ?? 64,
        templateTransform?.height ?? 64,
      );
      this.node.addChild(node);
      return node;
    }
    const node = new Node('entity');
    node.addComponent(Sprite);
    node.addComponent(UITransform).setContentSize(64, 64);
    this.node.addChild(node);
    return node;
  }

  /** 同步战场实体到显示节点 */
  syncBattle(world: BattleWorld | null): void {
    if (!world) {
      this.hideAll();
      return;
    }

    // 玩家
    if (this.playerNode) {
      this.playerNode.setPosition(
        world.player.x * this.scaleFactor,
        world.player.y * this.scaleFactor,
        0,
      );
    }

    // V4.0 F4：好友幽灵（半透明叠加，按回放时间轴采样位置）
    if (this.ghostNode) {
      const ghost = this.rivalGhost ? sampleGhostAt(this.rivalGhost, world.elapsed) : null;
      this.ghostNode.active = !!ghost;
      if (ghost) {
        this.ghostNode.setPosition(
          ghost.x * this.scaleFactor,
          ghost.y * this.scaleFactor,
          0,
        );
        const ghostSprite = this.ghostNode.getComponent(Sprite);
        if (ghostSprite) ghostSprite.color = { r: 127, g: 232, b: 255, a: 100 };
      }
    }

    // 目标单位
    if (this.targetUnitNode) {
      const t = world.targetUnit;
      this.targetUnitNode.active = !!t;
      if (t) {
        this.targetUnitNode.setPosition(t.x * this.scaleFactor, t.y * this.scaleFactor, 0);
        // 用透明度表现血量
        const sprite = this.targetUnitNode.getComponent(Sprite);
        if (sprite) sprite.color = { r: 255, g: 255, b: 255, a: 255 };
      }
    }

    // 回收上一帧未使用的节点
    this.recycleEnemies(world);
    this.recyclePlayerBullets(world);
    this.recycleEnemyBullets(world);
    this.recyclePickups(world);

    // 视差滚动
    this.updateParallax(world.elapsed);
  }

  private hideAll(): void {
    for (const n of this.activeEnemies) this.enemyPool.release(n);
    for (const n of this.activePlayerBullets) this.playerBulletPool.release(n);
    for (const n of this.activeEnemyBullets) this.enemyBulletPool.release(n);
    for (const n of this.activePickups) this.pickupPool.release(n);
    this.activeEnemies = [];
    this.activePlayerBullets = [];
    this.activeEnemyBullets = [];
    this.activePickups = [];
  }

  /**
   * 敌人渲染
   * BattleWorld 的 enemies 是 ActiveList，没有索引访问，
   * 这里用 forEach 遍历并维护游标，把已渲染的节点与实体对应。
   */
  private enemyCursor = 0;
  private enemyNodes: Node[] = [];

  private recycleEnemies(world: BattleWorld): void {
    let index = 0;
    world.enemies.forEach((e) => {
      let node = this.enemyNodes[index];
      if (!node) {
        node = this.enemyPool.obtain();
        this.enemyNodes[index] = node;
      }
      node.setPosition(e.x * this.scaleFactor, e.y * this.scaleFactor, 0);
      node.active = true;
      // 血量条：按比例缩放 Y 轴
      const bar = node.getChildByName('hp_bar');
      if (bar) {
        const ratio = Math.max(0, e.hp / e.maxHp);
        bar.setScale(ratio, 1, 1);
      }
      index += 1;
    });

    // 多余的节点回收
    for (let i = index; i < this.enemyNodes.length; i++) {
      const node = this.enemyNodes[i]!;
      node.active = false;
      this.enemyPool.release(node);
    }
    this.enemyNodes.length = index;
  }

  private bulletCursor = 0;
  private playerBulletNodes: Node[] = [];

  private recyclePlayerBullets(world: BattleWorld): void {
    let index = 0;
    world.playerBullets.forEach((b) => {
      let node = this.playerBulletNodes[index];
      if (!node) {
        node = this.playerBulletPool.obtain();
        this.playerBulletNodes[index] = node;
      }
      node.setPosition(b.x * this.scaleFactor, b.y * this.scaleFactor, 0);
      node.active = true;
      index += 1;
    });
    for (let i = index; i < this.playerBulletNodes.length; i++) {
      const node = this.playerBulletNodes[i]!;
      node.active = false;
      this.playerBulletPool.release(node);
    }
    this.playerBulletNodes.length = index;
  }

  private enemyBulletCursor = 0;
  private enemyBulletNodes: Node[] = [];

  private recycleEnemyBullets(world: BattleWorld): void {
    let index = 0;
    world.enemyBullets.forEach((b) => {
      let node = this.enemyBulletNodes[index];
      if (!node) {
        node = this.enemyBulletPool.obtain();
        this.enemyBulletNodes[index] = node;
      }
      node.setPosition(b.x * this.scaleFactor, b.y * this.scaleFactor, 0);
      node.active = true;
      index += 1;
    });
    for (let i = index; i < this.enemyBulletNodes.length; i++) {
      const node = this.enemyBulletNodes[i]!;
      node.active = false;
      this.enemyBulletPool.release(node);
    }
    this.enemyBulletNodes.length = index;
  }

  private pickupCursor = 0;
  private pickupNodes: Node[] = [];

  /** 拾取物按 item 的配色（V3.0 C3：八种掉落一眼可辨；cc.Color 为 interface，直接用字面量） */
  private static readonly PICKUP_COLORS: Record<string, { r: number; g: number; b: number; a: number }> = {
    energy: { r: 255, g: 217, b: 74, a: 255 },
    ammo: { r: 125, g: 255, b: 138, a: 255 },
    star_coin: { r: 255, g: 207, b: 92, a: 255 },
    material: { r: 143, g: 168, b: 255, a: 255 },
    crystal: { r: 196, g: 107, b: 255, a: 255 },
    shield_module: { r: 76, g: 224, b: 255, a: 255 },
    blueprint: { r: 255, g: 157, b: 92, a: 255 },
    skin_shard: { r: 255, g: 122, b: 217, a: 255 },
  };

  private recyclePickups(world: BattleWorld): void {
    let index = 0;
    world.pickups.forEach((p) => {
      let node = this.pickupNodes[index];
      if (!node) {
        node = this.pickupPool.obtain();
        this.pickupNodes[index] = node;
      }
      node.setPosition(p.x * this.scaleFactor, p.y * this.scaleFactor, 0);
      // 按 item 染色（模板贴图统一，靠颜色区分种类）
      const sprite = node.getComponentInChildren(Sprite);
      if (sprite) {
        sprite.color = BattleView.PICKUP_COLORS[p.item] ?? { r: 125, g: 255, b: 138, a: 255 };
      }
      node.active = true;
      index += 1;
    });
    for (let i = index; i < this.pickupNodes.length; i++) {
      const node = this.pickupNodes[i]!;
      node.active = false;
      this.pickupPool.release(node);
    }
    this.pickupNodes.length = index;
  }

  /** 视差背景滚动 */
  private updateParallax(elapsed: number): void {
    this.parallaxLayers.forEach((layer, i) => {
      if (!layer.active) return;
      const speed = 8 + i * 12;
      const y = -((elapsed * speed) % 200);
      layer.setPosition(0, y, 0);
    });
  }

  /** 设置逻辑坐标 → 节点坐标的缩放 */
  setScaleFactor(factor: number): void {
    this.scaleFactor = factor;
  }

  /** V4.0 F4：设置竞速对手幽灵（null 清除；进关时由 GameApp 预取后传入） */
  setRivalGhost(replay: GhostReplay | null): void {
    this.rivalGhost = replay;
    if (this.ghostNode) this.ghostNode.active = !!replay;
  }

  /**
   * 按存档装备状态加载玩家贴图（#52）
   * 皮肤优先；皮肤资源缺失时回退默认涂装。
   * 开战与换肤时调用，异步完成不阻塞渲染。
   */
  setPlayerImage(ships: SaveData['ships'], shipId: string): void {
    if (this.playerSkinRequest === shipId) return;
    this.playerSkinRequest = shipId;
    void loadPlayerSprite(ships, shipId).then((frame) => {
      if (this.playerSkinRequest !== shipId) return;
      this.applyPlayerFrame(frame);
    });
  }

  /** 应用玩家贴图；加载失败时保留默认帧（不做任何处理） */
  private applyPlayerFrame(frame: SpriteFrame | null): void {
    if (!frame) return;
    const sprite = this.playerNode?.getComponent(Sprite);
    if (sprite) sprite.spriteFrame = frame;
  }

  /** 逻辑分辨率常量（供外部换算） */
  static readonly LOGICAL_WIDTH = SCREEN.width;
}
