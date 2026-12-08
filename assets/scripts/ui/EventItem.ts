/**
 * 活动条目组件（从 EventsView.ts 拆分）
 *
 * Cocos 3.x 要求一个脚本文件只定义一个 Component。
 */
import { _decorator, Component, Node, Label } from 'cc';
import type { EventDisplay } from '../../../src/core/event/index.ts';

const { ccclass, property } = _decorator;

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
