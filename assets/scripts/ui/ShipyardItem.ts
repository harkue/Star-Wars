/**
 * 舰船坞条目组件（从 ShipyardView.ts 拆分）
 *
 * Cocos 3.x 要求一个脚本文件只定义一个 Component，
 * 条目组件必须与主视图分文件（PRD §8 舰船坞）。
 */
import { _decorator, Component, Node, Label, Sprite } from 'cc';
import type { ShipSummary } from '../../../src/ui/view-models.ts';
import { createCurrencyChip, CURRENCY_ICON_IDS } from './CurrencyChip.ts';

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
  /** 突破阶位标签（V3.0 A1，可选绑定） */
  @property(Label) breakthroughLabel: Label | null = null;

  /** 绑定的舰船 ID */
  shipId = '';

  /** V4.1.3：突破消耗 chip 列表（重复绑定时清理） */
  private costChips: Node[] | null = null;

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

    // 突破阶位与加成（V3.0 A1 / E3；V4.1.3：消耗改为货币图标 chip）
    if (this.breakthroughLabel) {
      const bt = ship.breakthrough;
      const pct = (r: number): string => `${Math.round(r * 100)}%`;
      const bonusText =
        `装甲+${pct(bt.bonus.armorRatio)} 护盾+${pct(bt.bonus.shieldRatio)} ` +
        `伤害+${pct(bt.bonus.damageRatio)} 冷却-${pct(bt.bonus.skillCooldownRatio)}`;
      this.breakthroughLabel.string = bt.cost
        ? `${bt.name}（${bonusText}）→ `
        : `${bt.name} · 已满阶（${bonusText}）`;
      if (bt.cost) {
        if (this.costChips) this.costChips.forEach((n) => n.removeFromParent());
        const holder = this.breakthroughLabel.node.parent ?? this.node;
        this.costChips = [
          createCurrencyChip(holder, CURRENCY_ICON_IDS.crystal ?? 'crystal', String(bt.cost.crystal)),
          createCurrencyChip(holder, CURRENCY_ICON_IDS.alloy ?? 'alloy', bt.cost.alloy.toLocaleString()),
        ];
      }
    }

    // 选中标记
    if (this.selectedMark) this.selectedMark.active = ship.selected;
  }
}
