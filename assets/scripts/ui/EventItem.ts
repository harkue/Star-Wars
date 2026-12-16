/**
 * 活动条目组件（从 EventsView.ts 拆分）
 *
 * Cocos 3.x 要求一个脚本文件只定义一个 Component。
 */
import { _decorator, Component, Node, Label, instantiate } from 'cc';
import type { EventDisplay, EventState } from '../../../src/core/event/index.ts';
import { buildEventExchangeView } from '../../../src/ui/view-models.ts';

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
  /** V3.0 C2：材料兑换容器（编辑器连线） */
  @property(Node) exchangeContainer: Node | null = null;
  /** 兑换条目模板（编辑器连线，运行时克隆） */
  @property(Node) exchangeTemplate: Node | null = null;
  /** 领取后回调（由宿主注入） */
  onClaimGift: ((eventId: string) => void) | null = null;
  /** V3.0 C2：材料兑换回调（由宿主注入） */
  onExchange: ((eventId: string, exchangeId: string) => void) | null = null;
  private eventId = '';
  private exchangeItems: { node: Node; id: string }[] = [];

  override onLoad(): void {
    this.exchangeItems = [];
  }

  bind(display: EventDisplay, state: EventState): void {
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
    // 登录赠送领取接线（克隆后运行时补线）
    if (this.giftButton) {
      this.giftButton.off('click');
      this.giftButton.on('click', () => this.onClaimGift?.(this.eventId));
    }

    if (this.skinLabel) {
      const skins = display.config.skins.map((s) => s.name).join(' / ');
      this.skinLabel.string = skins || '—';
    }

    // V3.0 C2：材料兑换列表（仅活动进行中显示兑换入口）
    this.renderExchanges(display, state);
  }

  /** 渲染材料兑换条目（V3.0 C2） */
  private renderExchanges(display: EventDisplay, state: EventState): void {
    if (!this.exchangeContainer || !this.exchangeTemplate) return;
    const items = buildEventExchangeView(display.config.id, state);
    if (display.phase !== 'active' || items.length === 0) {
      this.exchangeContainer.active = false;
      return;
    }
    this.exchangeContainer.active = true;

    while (this.exchangeItems.length < items.length) {
      const node = instantiate(this.exchangeTemplate);
      if (!node) break;
      node.active = true;
      this.exchangeContainer.addChild(node);
      this.exchangeItems.push({ node, id: '' });
    }
    for (let i = items.length; i < this.exchangeItems.length; i++) {
      this.exchangeItems[i]!.node.active = false;
    }
    items.forEach((item, i) => {
      const entry = this.exchangeItems[i];
      if (!entry) return;
      entry.id = item.id;
      entry.node.active = true;
      const label = entry.node.getChildByName('exchangeLabel');
      if (label) {
        const lab = label.getComponent(Label);
        if (lab) {
          lab.string = `${item.label}（${item.rewardText}）· 持有 ${item.have}/${item.cost}`;
        }
      }
      const btn = entry.node.getChildByName('exchangeBtn');
      btn?.off('click');
      if (item.affordable) {
        btn?.on('click', () => {
          this.onExchange?.(display.config.id, item.id);
        });
      } else {
        btn?.off('click');
      }
    });
  }
}
