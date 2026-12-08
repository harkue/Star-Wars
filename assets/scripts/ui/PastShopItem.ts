/**
 * 往期商店条目组件（从 EventsView.ts 拆分）
 *
 * Cocos 3.x 要求一个脚本文件只定义一个 Component。
 */
import { _decorator, Component, Label } from 'cc';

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

  bind(item: PastShopEntry, owned: boolean): void {
    if (this.nameLabel) this.nameLabel.string = item.name;
    if (this.priceLabel) this.priceLabel.string = `${item.price.toLocaleString()} ${item.currency}`;
    if (this.rarityLabel) this.rarityLabel.string = owned ? '已拥有' : item.rarity;
  }
}
