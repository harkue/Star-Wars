/**
 * 往期商店条目组件（从 EventsView.ts 拆分）
 *
 * Cocos 3.x 要求一个脚本文件只定义一个 Component。
 */
import { _decorator, Component, Label, Node } from 'cc';
import { createCurrencyChip, CURRENCY_ICON_IDS } from './CurrencyChip.ts';

const { ccclass, property } = _decorator;

/** 往期商店条目（用于 Cocos 界面渲染） */
export interface PastShopEntry {
  id: string;
  shipId: string;
  name: string;
  rarity: 'common' | 'rare' | 'epic';
  price: number;
  currency: string;
  image: string;
  eventId: string;
}

/** 往期商店条目 */
@ccclass('PastShopItem')
export class PastShopItem extends Component {
  @property(Label) nameLabel: Label | null = null;
  @property(Label) priceLabel: Label | null = null;
  @property(Label) rarityLabel: Label | null = null;
  /** V3.0 D2：购买按钮（编辑器连线） */
  @property(Node) buyButton: Node | null = null;
  @property(Label) buyButtonLabel: Label | null = null;

  /** V3.0 D2：购买回调（由宿主注入） */
  onPurchase: ((eventId: string, skinId: string) => void) | null = null;

  /** V4.1.3：当前价格 chip 节点（重复绑定时清理） */
  private priceChip: Node | null = null;

  /**
   * 绑定条目（V3.0 D2：starCoin 为当前星币余额，用于购买按钮状态）
   */
  bind(item: PastShopEntry, owned: boolean, starCoin: number): void {
    if (this.nameLabel) this.nameLabel.string = item.name;
    if (this.priceLabel) {
      // V4.1.3：价格改为货币图标 chip（替代「N 星币」纯文本）
      this.priceLabel.node.active = false;
      if (this.priceChip) this.priceChip.removeFromParent();
      const holder = this.priceLabel.node.parent ?? this.node;
      this.priceChip = createCurrencyChip(
        holder,
        CURRENCY_ICON_IDS[item.currency] ?? 'coin',
        `${item.price.toLocaleString()}`,
      );
    }
    if (this.rarityLabel) this.rarityLabel.string = owned ? '已拥有' : item.rarity;

    // V3.0 D2：购买按钮（已拥有隐藏；星币不足置灰文案）
    if (this.buyButton) {
      this.buyButton.active = !owned;
      if (!owned && this.buyButtonLabel) {
        this.buyButtonLabel.string = starCoin >= item.price ? '购买' : '星币不足';
      }
    }
  }
}
