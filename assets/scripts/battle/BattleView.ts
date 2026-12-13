/**
 * 战斗渲染组件
 * PRD §16.3：逻辑与表现分离。BattleWorld 只管状态，本组件负责显示。
 *
 * 性能策略（PRD §7.3）：
 * - 敌舰 / 弹幕 / 拾取物全部对象池化，运行期零分配
 * - 视差背景按层滚动
 * - 弹幕使用图集合批渲染
 */
import { _decorator, Component, Label, Node, Sprite, SpriteFrame, UITransform, Vec2, Vec3 } from 'cc';
import { WEAK_POINT_LABEL, weakPointOffset } from '../../../src/core/battle/entities.ts';
import type { BattleWorld } from '../../../src/core/battle/world.ts';
import { SCREEN } from '../../../src/core/types.ts';
import type { SaveData } from '../../../src/core/save/index.ts';
import { sampleGhostAt, GhostEventPlayer } from '../../../src/core/ghost/index.ts';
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
  /** V5.0 B3：残影诱饵模板（可选；缺省复用玩家弹模板并染青色） */
  @property(Node) decoyTemplate: Node | null = null;
  @property(Node) playerNode: Node | null = null;
  @property(Node) targetUnitNode: Node | null = null;
  /** V4.0 F4：好友幽灵节点（半透明叠加在玩家层之下；可选绑定） */
  @property(Node) ghostNode: Node | null = null;
  /** V4.0 F4：幽灵开火闪光节点（可选绑定） */
  @property(Node) ghostShootNode: Node | null = null;
  /** V4.0 F4：幽灵技能环节点（可选绑定） */
  @property(Node) ghostSkillNode: Node | null = null;

  // ── 视差背景 ──
  @property([Node]) parallaxLayers: Node[] = [];

  // ── 对象池 ──
  private enemyPool!: NodePool;
  private playerBulletPool!: NodePool;
  private enemyBulletPool!: NodePool;
  private pickupPool!: NodePool;
  private decoyPool!: NodePool;

  /** 上一帧活跃节点，用于回收 */
  private activeEnemies: Node[] = [];
  private activePlayerBullets: Node[] = [];
  private activeEnemyBullets: Node[] = [];
  private activePickups: Node[] = [];
  private activeDecoys: Node[] = [];

  /** 逻辑坐标 → 节点坐标的换算比例 */
  private scaleFactor = 1;

  /** 当前请求中的玩家贴图舰型（防止异步换肤竞态，#52） */
  private playerSkinRequest: string | null = null;
  /** V4.0 F4：当前竞速对手幽灵（null = 无对手，不显示） */
  private rivalGhost: GhostReplay | null = null;
  /** V4.0 F4：幽灵事件播放器（按回放时间轴同步开火/技能） */
  private readonly ghostEvents = new GhostEventPlayer();
  /** V4.0 F4：幽灵开火闪光剩余时间（秒） */
  private ghostShootTimer = 0;
  /** V4.0 F4：幽灵技能环剩余时间（秒） */
  private ghostSkillTimer = 0;
  /** V4.0 F4：上一帧世界时间（用于推算演出推进步长） */
  private lastWorldElapsed = 0;
  /** V4.0 F3：播报标签（波次 / Boss 出场共用，程序化创建，无需场景绑定） */
  private announceLabel: Label | null = null;
  /** 播报剩余展示时间（秒） */
  private announceTimer = 0;

  override onLoad(): void {
    this.enemyPool = new NodePool(this.node, () => this.instantiate(this.enemyTemplate));
    this.playerBulletPool = new NodePool(this.node, () =>
      this.instantiate(this.playerBulletTemplate),
    );
    this.enemyBulletPool = new NodePool(this.node, () =>
      this.instantiate(this.enemyBulletTemplate),
    );
    this.pickupPool = new NodePool(this.node, () => this.instantiate(this.pickupTemplate));
    this.decoyPool = new NodePool(this.node, () =>
      this.instantiate(this.decoyTemplate ?? this.playerBulletTemplate),
    );

    // 视差层隐藏
    for (const layer of this.parallaxLayers) layer.active = false;

    // V4.0 F3：播报标签（程序化创建，居中大字；无需场景绑定）
    const bannerNode = new Node('announce');
    bannerNode.addComponent(UITransform).setContentSize(SCREEN.width, 120);
    bannerNode.setPosition(SCREEN.width / 2, SCREEN.height * 0.68, 0);
    const banner = bannerNode.addComponent(Label);
    banner.string = '';
    banner.color = { r: 76, g: 224, b: 255, a: 255 };
    bannerNode.active = false;
    this.node.addChild(bannerNode);
    this.announceLabel = banner;
  }

  /** V4.0 F3：波次播报（「波次 N」，约 1.4s 后自动隐藏） */
  showWaveAnnounce(wave: number): void {
    this.showAnnounce(`波次 ${wave}`, 'wave');
  }

  /** V4.1.4：Boss 出场播报（红色警示大字，约 1.8s） */
  showBossAnnounce(name: string): void {
    this.showAnnounce(`BOSS 来袭 · ${name}`, 'boss');
  }

  /** V5.0 A1：弱点命中播报（金色 ×2，短促） */
  showWeakHit(weakPoint?: 'engine' | 'armor' | 'core' | 'hull' | null): void {
    const label = weakPoint ? WEAK_POINT_LABEL[weakPoint] : '';
    this.showAnnounce(`${label ? label + ' ' : ''}弱点 ×2`, 'weak');
  }

  /** 通用播报（kind 区分配色与时长） */
  private showAnnounce(text: string, kind: 'wave' | 'boss' | 'weak'): void {
    if (!this.announceLabel) return;
    this.announceLabel.string = text;
    this.announceLabel.color =
      kind === 'boss'
        ? { r: 255, g: 90, b: 90, a: 255 }
        : kind === 'weak'
          ? { r: 255, g: 211, b: 77, a: 255 }
          : { r: 76, g: 224, b: 255, a: 255 };
    this.announceLabel.node.active = true;
    this.announceTimer = kind === 'boss' ? 1.8 : kind === 'weak' ? 0.6 : 1.4;
  }

  /** 播报倒计时（每帧调用，syncBattle 内） */
  private tickAnnounce(dt: number): void {
    if (this.announceTimer <= 0) return;
    this.announceTimer -= dt;
    if (this.announceTimer <= 0) {
      this.announceTimer = 0;
      if (this.announceLabel) this.announceLabel.node.active = false;
    }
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

  /** 同步战场实体到显示节点（dt = 帧时长，用于演出倒计时） */
  syncBattle(world: BattleWorld | null, dt = 1 / 60): void {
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

    // V4.0 F4：幽灵开火/技能演出（按回放时间轴同步）
    this.syncGhostEvents(world);

    // V4.0 F5：目标单位（护送货船 / 据点）——按类型配色，血量越低越偏红
    if (this.targetUnitNode) {
      const t = world.targetUnit;
      this.targetUnitNode.active = !!t;
      if (t) {
        this.targetUnitNode.setPosition(t.x * this.scaleFactor, t.y * this.scaleFactor, 0);
        const sprite = this.targetUnitNode.getComponent(Sprite);
        if (sprite) {
          const ratio = t.maxHp > 0 ? Math.max(0, t.hp / t.maxHp) : 1;
          // 货船青色、据点蓝色；血量 ≤30% 转红
          const base =
            t.unitType === 'escort'
              ? { r: 80, g: 220, b: 255 }
              : { r: 120, g: 170, b: 255 };
          const color = ratio <= 0.3 ? { r: 248, g: 113, b: 113 } : base;
          sprite.color = { ...color, a: 255 };
        }
      }
    }

    // 回收上一帧未使用的节点
    this.recycleEnemies(world);
    this.recyclePlayerBullets(world);
    this.recycleEnemyBullets(world);
    this.recyclePickups(world);
    this.recycleDecoys(world);

    // 视差滚动
    this.updateParallax(world.elapsed);

    // V4.0 F3 / V4.1.4：播报倒计时（波次 / Boss 出场）
    this.tickAnnounce(dt);
  }

  private hideAll(): void {
    for (const n of this.activeEnemies) this.enemyPool.release(n);
    for (const n of this.activePlayerBullets) this.playerBulletPool.release(n);
    for (const n of this.activeEnemyBullets) this.enemyBulletPool.release(n);
    for (const n of this.activePickups) this.pickupPool.release(n);
    for (const n of this.activeDecoys) this.decoyPool.release(n);
    this.activeEnemies = [];
    this.activePlayerBullets = [];
    this.activeEnemyBullets = [];
    this.activePickups = [];
    this.activeDecoys = [];
    // V4.0 F4：幽灵演出节点一并隐藏
    if (this.ghostShootNode) this.ghostShootNode.active = false;
    if (this.ghostSkillNode) this.ghostSkillNode.active = false;
    this.ghostShootTimer = 0;
    this.ghostSkillTimer = 0;
  }

  /**
   * 敌人渲染
   * BattleWorld 的 enemies 是 ActiveList，没有索引访问，
   * 这里用 forEach 遍历并维护游标，把已渲染的节点与实体对应。
   */
  private enemyCursor = 0;
  private enemyNodes: Node[] = [];

  /** V5.0 A1：取得（必要时程序化创建）敌人节点上的弱点提示标签 */
  private ensureWeakHint(node: Node): Node {
    const existing = node.getChildByName('weak_hint');
    if (existing) return existing;
    const hint = new Node('weak_hint');
    hint.addComponent(UITransform).setContentSize(80, 24);
    const label = hint.addComponent(Label);
    label.string = '';
    label.fontSize = 14;
    label.color = { r: 255, g: 211, b: 77, a: 255 };
    hint.active = false;
    node.addChild(hint);
    return hint;
  }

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
      // V5.0 A1：弱点程序化提示（无需美术覆盖图 / Prefab 绑定）
      const weakNode = this.ensureWeakHint(node);
      if (e.weakPoint) {
        const off = weakPointOffset(e);
        weakNode.setPosition(off.x * this.scaleFactor, off.y * this.scaleFactor, 0);
        const label = weakNode.getComponent(Label);
        if (label) label.string = `◎${WEAK_POINT_LABEL[e.weakPoint]}`;
        weakNode.active = true;
      } else {
        weakNode.active = false;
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

  /** V5.0 B3：残影诱饵（半透明青色，血量低转红；模板缺省复用玩家弹） */
  private recycleDecoys(world: BattleWorld): void {
    let index = 0;
    world.decoys.forEach((d) => {
      let node = this.activeDecoys[index];
      if (!node) {
        node = this.decoyPool.obtain();
        this.activeDecoys[index] = node;
      }
      node.setPosition(d.x * this.scaleFactor, d.y * this.scaleFactor, 0);
      node.setScale(1.4, 1.4, 1);
      const sprite = node.getComponentInChildren(Sprite);
      if (sprite) {
        const ratio = d.maxHp > 0 ? Math.max(0, d.hp / d.maxHp) : 1;
        sprite.color = ratio <= 0.3
          ? { r: 248, g: 113, b: 113, a: 120 }
          : { r: 127, g: 232, b: 255, a: 120 };
      }
      node.active = true;
      index += 1;
    });
    for (let i = index; i < this.activeDecoys.length; i++) {
      const node = this.activeDecoys[i]!;
      node.active = false;
      this.decoyPool.release(node);
    }
    this.activeDecoys.length = index;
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
    this.ghostEvents.setReplay(replay);
    this.ghostShootTimer = 0;
    this.ghostSkillTimer = 0;
    this.lastWorldElapsed = 0;
    if (this.ghostNode) this.ghostNode.active = !!replay;
    if (this.ghostShootNode) this.ghostShootNode.active = false;
    if (this.ghostSkillNode) this.ghostSkillNode.active = false;
  }

  /**
   * V4.0 F4：同步幽灵开火/技能演出
   *
   * 按回放时间轴推进事件游标：新跨过的开火事件触发枪口闪光，
   * 技能事件触发技能环；两者按剩余时间淡出。
   */
  private syncGhostEvents(world: BattleWorld): void {
    // 推进闪光计时（用世界时间差推算步长，兼容不同帧率）
    const dt = Math.max(0, Math.min(0.1, world.elapsed - this.lastWorldElapsed));
    this.lastWorldElapsed = world.elapsed;
    if (this.ghostShootTimer > 0) this.ghostShootTimer = Math.max(0, this.ghostShootTimer - dt);
    if (this.ghostSkillTimer > 0) this.ghostSkillTimer = Math.max(0, this.ghostSkillTimer - dt);

    // 新事件触发
    for (const ev of this.ghostEvents.advance(world.elapsed)) {
      const p = this.rivalGhost ? sampleGhostAt(this.rivalGhost, ev.t) : null;
      const x = (ev.x ?? p?.x ?? 0) * this.scaleFactor;
      const y = (ev.y ?? p?.y ?? 0) * this.scaleFactor;
      if (ev.kind === 'shoot') {
        this.ghostShootTimer = 0.18;
        if (this.ghostShootNode) {
          this.ghostShootNode.active = true;
          this.ghostShootNode.setPosition(x, y, 0);
        }
      } else {
        this.ghostSkillTimer = 0.6;
        if (this.ghostSkillNode) {
          this.ghostSkillNode.active = true;
          this.ghostSkillNode.setPosition(x, y, 0);
        }
      }
    }

    // 淡出呈现
    if (this.ghostShootNode) {
      this.ghostShootNode.active = this.ghostShootTimer > 0;
      if (this.ghostShootTimer > 0) {
        const sprite = this.ghostShootNode.getComponent(Sprite);
        if (sprite) {
          sprite.color = { r: 255, g: 214, b: 102, a: Math.round(200 * (this.ghostShootTimer / 0.18)) };
        }
      }
    }
    if (this.ghostSkillNode) {
      this.ghostSkillNode.active = this.ghostSkillTimer > 0;
      if (this.ghostSkillTimer > 0) {
        const k = this.ghostSkillTimer / 0.6;
        const sprite = this.ghostSkillNode.getComponent(Sprite);
        if (sprite) {
          sprite.color = { r: 127, g: 232, b: 255, a: Math.round(200 * k) };
        }
        this.ghostSkillNode.setScale(1 + (1 - k) * 1.6, 1 + (1 - k) * 1.6, 1);
      }
    }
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
