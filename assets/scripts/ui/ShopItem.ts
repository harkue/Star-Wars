/**
 * 商店条目组件（从 ShopView.ts 拆分）
 *
 * Cocos 3.x 要求一个脚本文件只定义一个 Component。
 */
import { _decorator, Component, Node, Label } from 'cc';
import type { ShopEntry } from '../../../src/core/shop/index.ts';

const { ccclass, property } = _decorator;

/** 货币显示名（与 ShopView 保持一致） */
const CURRENCY_LABELS: Record<string, string> = {
  starCoin: '星币',
  alloy: '合金',
  crystal: '晶体',
  skinShard: '皮肤碎片',
  sweepTicket: '扫荡券',
  free: '免费',
};

/** 单个商品条目 */
@ccclass('ShopItem')
export class ShopItem extends Component {
  @property(Label) nameLabel: Label | null = null;
  @property(Label) descLabel: Label | null = null;
  @property(Label) rarityLabel: Label | null = null;
  @property(Label) priceLabel: Label | null = null;
  @property(Label) stateLabel: Label | null = null;
  @property(Node) buyButton: Node | null = null;
  @property(Node) ownedMark: Node | null = null;
  @property(Node) lockedOverlay: Node | null = null;

  /** 绑定的商品 ID（供 GameApp 层点击回调取用） */
  entryId = '';

  /** 绑定商品数据 */
  bind(entry: ShopEntry): void {
    this.entryId = entry.id;

    if (this.nameLabel) this.nameLabel.string = entry.name;
    if (this.descLabel) this.descLabel.string = entry.description;
    if (this.rarityLabel) {
      this.rarityLabel.string =
        entry.rarity === 'epic' ? '史诗' : entry.rarity === 'rare' ? '稀有' : '普通';
    }
    if (this.priceLabel) {
      const currencyName = CURRENCY_LABELS[entry.currency] ?? entry.currency;
      this.priceLabel.string = `${entry.price} ${currencyName}`;
    }
    if (this.ownedMark) this.ownedMark.active = entry.owned;
    if (this.lockedOverlay) this.lockedOverlay.active = !entry.purchasable && !entry.owned;
    if (this.stateLabel) {
      if (entry.owned) {
        this.stateLabel.string = '已拥有';
      } else if (!entry.purchasable) {
        this.stateLabel.string = entry.lockedReason ?? '暂不可购';
      } else {
        this.stateLabel.string = '';
      }
    }
    if (this.buyButton) {
      this.buyButton.active = entry.purchasable && !entry.owned;
    }
  }
}
