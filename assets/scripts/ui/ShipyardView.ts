/**
 * 舰船坞界面组件
 * PRD §8 舰船坞；PRD §3.2 舰船数据。
 *
 * 展示已解锁/未解锁舰船列表、属性对比、当前选择。
 */
import { _decorator, Component, Node, Label, Sprite } from 'cc';
import type { ShipSummary } from '../../../src/ui/view-models.ts';
import type { SaveData } from '../../../src/core/save/index.ts';
import { loadPlayerSprite } from '../core/SpriteLoader.ts';

const { ccclass, property } = _decorator;

/** 单个舰船条目节点上的组件 */
@ccclass('ShipyardItem')
export class ShipyardItem extends Component {
  @property(Label) nameLabel: Label | null = null;
  @property(Label) roleLabel: Label | null = null;
  @property(Sprite) shipSprite: Sprite | null = null;
  @property(Label) durabilityLabel: Label | null = null;
  @property(Label) speedLabel: Label | null = null;
  @property(Label) dpsLabel: Label | null = null;
  @property(Label) skillNameLabel: Label | null = null;
  @property(Label) skillDescLabel: Label | null = null;
  @property(Node) lockOverlay: Node | null = null;
  @property(Label) lockHintLabel: Label | null = null;
  @property(Node) selectedMark: Node | null = null;
  @property(Node) lockedDim: Node | null = null;

  /** 绑定的舰船 ID */
  shipId = '';

  /** 绑定舰船数据到条目 */
  bind(ship: ShipSummary): void {
    this.shipId = ship.id;

    if (this.nameLabel) this.nameLabel.string = ship.name;
    if (this.roleLabel) this.roleLabel.string = ship.role;

    if (this.durabilityLabel) {
      this.durabilityLabel.string = String(ship.stats.durability);
    }
    if (this.speedLabel) this.speedLabel.string = String(ship.stats.speed);
    if (this.dpsLabel) this.dpsLabel.string = String(ship.stats.dps);

    if (this.skillNameLabel) this.skillNameLabel.string = ship.skill.name;
    if (this.skillDescLabel) this.skillDescLabel.string = ship.skill.description;

    // 锁定状态
    if (this.lockOverlay) this.lockOverlay.active = !ship.unlocked;
    if (this.lockedDim) this.lockedDim.active = !ship.unlocked;
    if (this.lockHintLabel) {
      this.lockHintLabel.string = ship.lockHint ?? '';
    }

    // 选中标记
    if (this.selectedMark) this.selectedMark.active = ship.selected;
  }
}

@ccclass('ShipyardView')
export class ShipyardView extends Component {
  // ── 舰船列表容器 ──
  @property(Node) listRoot: Node | null = null;
  /** 舰船条目模板（运行时克隆） */
  @property(Node) itemTemplate: Node | null = null;

  // ── 详情面板 ──
  @property(Node) detailPanel: Node | null = null;
  @property(Label) detailNameLabel: Label | null = null;
  @property(Label) detailRoleLabel: Label | null = null;
  @property(Label) detailSkillLabel: Label | null = null;
  @property(Label) detailDescLabel: Label | null = null;
  @property(Node) confirmButton: Node | null = null;

  // ── 运行时条目 ──
  private items: ShipyardItem[] = [];
  private currentShips: ShipSummary[] = [];
  private selectedId = '';

  override onLoad(): void {
    this.items = [];
  }

  /**
   * 刷新舰船坞列表
   * @param ships 舰船列表
   * @param selectedId 当前选中的舰船 ID
   * @param shipsMap 存档舰船状态（传入后条目预览显示当前涂装，#52）
   */
  renderList(ships: ShipSummary[], selectedId: string, shipsMap?: SaveData['ships']): void {
    this.currentShips = ships;
    this.selectedId = selectedId;

    // 按需创建条目节点
    if (this.listRoot && this.itemTemplate) {
      while (this.items.length < ships.length) {
        const node = this.itemTemplate.clone();
        if (!node) break;
        node.active = true;
        this.listRoot.addChild(node);
        const item = node.getComponent(ShipyardItem);
        if (item) this.items.push(item);
      }
      // 多余的隐藏
      for (let i = ships.length; i < this.items.length; i++) {
        this.items[i]!.node.active = false;
      }
    }

    // 填充数据
    ships.forEach((ship, i) => {
      const item = this.items[i];
      if (!item) return;
      item.bind(ship);
      // 条目预览同步当前涂装（#52）：皮肤优先，缺资源回退默认涂装
      if (shipsMap && item.shipSprite) {
        void loadPlayerSprite(shipsMap, ship.id).then((frame) => {
          if (frame) item.shipSprite!.spriteFrame = frame;
        });
      }
    });

    // 详情面板显示当前选中舰船
    const selected = ships.find((s) => s.id === selectedId) ?? ships[0];
    if (selected && this.detailPanel) {
      this.detailPanel.active = true;
      if (this.detailNameLabel) this.detailNameLabel.string = selected.name;
      if (this.detailRoleLabel) this.detailRoleLabel.string = selected.role;
      if (this.detailSkillLabel) {
        this.detailSkillLabel.string = `${selected.skill.name}（CD ${selected.skill.cooldown}s）`;
      }
      if (this.detailDescLabel) {
        this.detailDescLabel.string = selected.skill.description;
      }
      if (this.confirmButton) {
        this.confirmButton.active = selected.unlocked && !selected.selected;
      }
    }
  }

  /** 取某个舰船条目节点（供点击事件绑定） */
  getItemNode(index: number): Node | null {
    return this.items[index]?.node ?? null;
  }

  /** 当前列表 */
  get ships(): ShipSummary[] {
    return this.currentShips;
  }

  /** 当前选中 ID */
  get selected(): string {
    return this.selectedId;
  }
}
