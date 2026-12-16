/**
 * 节日活动界面组件（Cocos）
 * PRD §12.3 节日主题活动。
 *
 * 与试玩页（web/）保持一致的信息结构：
 * - 当前可见活动列表（预告 / 进行中），含登录赠送领取
 * - 往期商店条目（已结束活动的限定皮肤）
 */
import { _decorator, Component, Node, Label, instantiate } from 'cc';
import type { EventDisplay } from '../../../src/core/event/index.ts';
import type { EventState } from '../../../src/core/event/index.ts';
import { EventItem } from './EventItem.ts';
import { PastShopItem, PastShopEntry } from './PastShopItem.ts';

const { ccclass, property } = _decorator;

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
  /** V3.0 C2：材料兑换回调（由宿主注入） */
  onExchange: ((eventId: string, exchangeId: string) => void) | null = null;
  /** V3.0 D2：往期商店皮肤购买回调（由宿主注入） */
  onPurchase: ((eventId: string, skinId: string) => void) | null = null;

  private activeItems: EventItem[] = [];
  private pastItems: PastShopItem[] = [];

  override onLoad(): void {
    this.activeItems = [];
    this.pastItems = [];
  }

  /** 刷新活动界面（V3.0 D2：starCoin 为星币余额，用于往期商店购买按钮） */
  render(
    list: EventDisplay[],
    state: EventState,
    pastShop: PastShopEntry[],
    starCoin: number,
  ): void {
    if (this.emptyLabel) {
      this.emptyLabel.string = list.length === 0 ? '暂无进行中的活动，敬请期待' : '';
    }

    if (this.activeContainer && this.activeTemplate) {
      while (this.activeItems.length < list.length) {
        const node = instantiate(this.activeTemplate);
        if (!node) break;
        node.active = true;
        this.activeContainer.addChild(node);
        const item = node.getComponent(EventItem);
        if (item) {
          item.onClaimGift = (eventId) => {
            this.onClaimGift?.(eventId);
          };
          item.onExchange = (eventId, exchangeId) => {
            this.onExchange?.(eventId, exchangeId);
          };
          this.activeItems.push(item);
        }
      }
      list.forEach((display, i) => {
        this.activeItems[i]?.bind(display, state);
      });
    }

    if (this.pastShopContainer && this.pastShopTemplate) {
      while (this.pastItems.length < pastShop.length) {
        const node = instantiate(this.pastShopTemplate);
        if (!node) break;
        node.active = true;
        this.pastShopContainer.addChild(node);
        const item = node.getComponent(PastShopItem);
        if (item) this.pastItems.push(item);
      }
      pastShop.forEach((entry, i) => {
        const pastItem = this.pastItems[i];
        if (!pastItem) return;
        pastItem.bind(entry, state.ownedEventSkins.includes(entry.id), starCoin);
        // V3.0 D2：购买按钮点击（已拥有时按钮隐藏，无需解绑）
        if (pastItem.buyButton) {
          pastItem.buyButton.off('click');
          pastItem.buyButton.on('click', () => {
            this.onPurchase?.(entry.eventId, entry.id);
          });
        }
      });
    }
  }

  /** 取某条活动节点（供编辑器连线） */
  getActiveItemNode(index: number): Node | null {
    return this.activeItems[index]?.node ?? null;
  }
}
