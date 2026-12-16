/**
 * 赛季通行证界面组件（Cocos，V4.0 F2）
 * PRD §19 F2：双轨奖励 + 等级进度 + 购买。
 *
 * 与试玩页（web/）保持一致的信息结构：
 * - 赛季名 / 等级 / 经验进度
 * - 免费轨与付费轨两列奖励条目（完成且连续可领）
 * - 购买通行证按钮（星币）
 */
import { _decorator, Component, Node, Label, instantiate } from 'cc';
import type { BattlePassView as BattlePassViewData } from '../../../src/core/battlepass/index.ts';
import { appendRewardChips, createCurrencyChip, CURRENCY_ICON_IDS } from './CurrencyChip.ts';

const { ccclass, property } = _decorator;

/** 轨道条目数据 */
interface PassEntryData {
  level: number;
  /** V4.1.3：结构化奖励（渲染为货币图标 chip） */
  rewardsRaw: Record<string, number>;
  claimed: boolean;
  canClaim: boolean;
  locked: boolean;
}

@ccclass('BattlePassView')
export class BattlePassView extends Component {
  @property(Label) seasonNameLabel: Label | null = null;
  @property(Label) levelLabel: Label | null = null;
  @property(Label) expLabel: Label | null = null;
  @property(Node) freeTrackContainer: Node | null = null;
  @property(Node) freeTrackTemplate: Node | null = null;
  @property(Node) paidTrackContainer: Node | null = null;
  @property(Node) paidTrackTemplate: Node | null = null;
  @property(Node) purchaseButton: Node | null = null;
  @property(Label) purchaseLabel: Label | null = null;

  /** 购买回调（由宿主注入） */
  onPurchase: (() => void) | null = null;
  /** 领取等级奖励回调（由宿主注入） */
  onClaim: ((level: number, track: 'free' | 'paid') => void) | null = null;

  private freeItems: Node[] = [];
  private paidItems: Node[] = [];
  /** V4.1.3：购买按钮价格 chip（重复渲染时清理） */
  private priceChip: Node | null = null;

  override onLoad(): void {
    this.freeItems = [];
    this.paidItems = [];
  }

  /** 刷新通行证界面 */
  render(view: BattlePassViewData): void {
    if (this.seasonNameLabel) this.seasonNameLabel.string = view.seasonName;
    if (this.levelLabel) this.levelLabel.string = `Lv ${view.level}/${view.maxLevel}`;
    if (this.expLabel) {
      this.expLabel.string = view.expToNext > 0
        ? `距下一级 ${view.expToNext} 经验`
        : '已满级';
    }

    // 购买按钮
    if (this.purchaseButton) {
      this.purchaseButton.active = !view.paid;
    }
    if (this.purchaseLabel) {
      if (view.paid) {
        this.purchaseLabel.string = '已购买付费轨';
      } else {
        // V4.1.3：价格改为货币图标 chip（替代「N 星币」纯文本）
        this.purchaseLabel.string = '购买通行证';
        if (this.priceChip) this.priceChip.removeFromParent();
        this.priceChip = createCurrencyChip(
          this.purchaseLabel.node.parent ?? this.node,
          CURRENCY_ICON_IDS.starCoin ?? 'coin',
          view.passPrice.toLocaleString(),
        );
      }
    }

    this.renderTrack(
      this.freeTrackContainer,
      this.freeTrackTemplate,
      this.freeItems,
      view.freeTrack.map((e) => ({
        level: e.level,
        rewardsRaw: e.rewards,
        claimed: e.claimed,
        canClaim: e.affordable && e.level <= view.level,
        locked: false,
      })),
      'free',
    );
    this.renderTrack(
      this.paidTrackContainer,
      this.paidTrackTemplate,
      this.paidItems,
      view.paidTrack.map((e) => ({
        level: e.level,
        rewardsRaw: e.rewards,
        claimed: e.claimed,
        canClaim: view.paid && e.level <= view.level,
        locked: !view.paid,
      })),
      'paid',
    );
  }

  /** 渲染单条轨道（按需克隆模板） */
  private renderTrack(
    container: Node | null,
    template: Node | null,
    items: Node[],
    entries: PassEntryData[],
    track: 'free' | 'paid',
  ): void {
    if (!container || !template) return;
    while (items.length < entries.length) {
      const node = instantiate(template);
      if (!node) break;
      node.active = true;
      container.addChild(node);
      items.push(node);
    }
    for (let i = 0; i < items.length; i++) {
      const entry = entries[i];
      const node = items[i]!;
      if (!entry) {
        node.active = false;
        continue;
      }
      node.active = true;
      const levelLabel = node.getChildByName('level')?.getComponent(Label);
      const rewardsLabel = node.getChildByName('rewards')?.getComponent(Label);
      const claimNode = node.getChildByName('claim');
      if (levelLabel) levelLabel.string = String(entry.level);
      if (rewardsLabel) {
        // V4.1.3：轨道奖励改为货币图标 chip（替代「星币 ×600」纯文本）
        rewardsLabel.node.active = false;
        const holder = rewardsLabel.node.parent ?? node;
        // 清理上一轮渲染的 chip 容器（模板节点复用）
        const stale = holder.getChildByName('reward-chips');
        if (stale) stale.removeFromParent();
        const chipHost = new Node('reward-chips');
        holder.addChild(chipHost);
        appendRewardChips(chipHost, entry.rewardsRaw);
      }
      if (claimNode) {
        claimNode.active = entry.canClaim && !entry.claimed;
        // 领取点击（模板克隆后接线，携带轨道与等级）
        claimNode.off('click');
        claimNode.on('click', () => this.onClaim?.(entry.level, track));
      }
    }
    for (let i = entries.length; i < items.length; i++) {
      items[i]!.active = false;
    }
  }

}
