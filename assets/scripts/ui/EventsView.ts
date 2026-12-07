/**
 * 节日活动界面组件（Cocos）
 * PRD §12.3 节日主题活动。
 *
 * 与试玩页（web/）保持一致的信息结构：
 * - 当前可见活动列表（预告 / 进行中），含登录赠送领取
 * - 往期商店条目（已结束活动的限定皮肤）
 */
import { _decorator, Component, Node, Label } from 'cc';
import type { EventDisplay } from '../../../src/core/event/index.ts';
import type { EventState } from '../../../src/core/event/index.ts';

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

/** 单条活动 */
@ccclass('EventItem')
export class EventItem extends Component {
  @property(Label) nameLabel: Label | null = null;
  @property(Label) phaseLabel: Label | null = null;
  @property(Label) descLabel: Label | null = null;
  @property(Label) skinLabel: Label | null = null;
  @property(Node) giftButton: Node | null = null;
  @property(Label) giftButtonLabel: Label | null = null;
  /** 领取后回调（由宿主注入） */
  onClaimGift: ((eventId: string) => void) | null = null;
  private eventId = '';

  bind(display: EventDisplay, ownedSkinIds: string[]): void {
    this.eventId = display.config.id;
    if (this.nameLabel) this.nameLabel.string = display.config.name;

    if (this.phaseLabel) {
      this.phaseLabel.string =
        display.phase === 'active'
          ? `进行中 · 剩 ${display.daysRemaining} 天`
          : `预告 · ${display.daysRemaining} 天后开始`;
    }

    if (this.descLabel) this.descLabel.string = display.config.description;

    if (this.giftButtonLabel) {
      this.giftButtonLabel.string = display.giftClaimed
        ? '已领取'
        : display.phase === 'active'
          ? '领取登录赠送'
          : '活动未开始';
    }
    if (this.giftButton) this.giftButton.active = !display.giftClaimed;

    if (this.skinLabel) {
      const skins = display.config.skins.map((s) => s.name).join(' / ');
      this.skinLabel.string = skins || '—';
    }
    void ownedSkinIds;
  }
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

@ccclass('EventsView')
export class EventsView extends Component {
  // ── 当期活动 ──
  @property(Node) activeContainer: Node | null = null;
  @property(Node) activeTemplate: Node | null = null;
  @property(Label) emptyLabel: Label | null = null;

  // ── 往期商店 ──
  @property(Node) pastShopContainer: Node | null = null;
  @property(Node) pastShopTemplate: Node | null = null;

  /** 领取登录赠送的回调（由宿主注入） */
  onClaimGift: ((eventId: string) => void) | null = null;

  private activeItems: EventItem[] = [];
  private pastItems: PastShopItem[] = [];

  override onLoad(): void {
    this.activeItems = [];
    this.pastItems = [];
  }

  /** 刷新活动界面 */
  render(list: EventDisplay[], state: EventState, pastShop: PastShopEntry[]): void {
    if (this.emptyLabel) {
      this.emptyLabel.string = list.length === 0 ? '暂无进行中的活动，敬请期待' : '';
    }

    if (this.activeContainer && this.activeTemplate) {
      while (this.activeItems.length < list.length) {
        const node = this.activeTemplate.clone();
        if (!node) break;
        node.active = true;
        this.activeContainer.addChild(node);
        const item = node.getComponent(EventItem);
        if (item) {
          item.onClaimGift = (eventId) => {
            this.onClaimGift?.(eventId);
          };
          this.activeItems.push(item);
        }
      }
      list.forEach((display, i) => {
        this.activeItems[i]?.bind(display, state.ownedEventSkins);
      });
    }

    if (this.pastShopContainer && this.pastShopTemplate) {
      while (this.pastItems.length < pastShop.length) {
        const node = this.pastShopTemplate.clone();
        if (!node) break;
        node.active = true;
        this.pastShopContainer.addChild(node);
        const item = node.getComponent(PastShopItem);
        if (item) this.pastItems.push(item);
      }
      pastShop.forEach((entry, i) => {
        this.pastItems[i]?.bind(entry, state.ownedEventSkins.includes(entry.id));
      });
    }
  }

  /** 取某条活动节点（供编辑器连线） */
  getActiveItemNode(index: number): Node | null {
    return this.activeItems[index]?.node ?? null;
  }
}
