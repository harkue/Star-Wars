/**
 * 赛季通行证界面组件（Cocos，V4.0 F2）
 * PRD §19 F2：双轨奖励 + 等级进度 + 购买。
 *
 * 与试玩页（web/）保持一致的信息结构：
 * - 赛季名 / 等级 / 经验进度
 * - 免费轨与付费轨两列奖励条目（完成且连续可领）
 * - 购买通行证按钮（星币）
 */
import { _decorator, Component, Node, Label } from 'cc';
import type { BattlePassView as BattlePassViewData } from '../../../src/core/battlepass/index.ts';

const { ccclass, property } = _decorator;

/** 轨道条目数据 */
interface PassEntryData {
  level: number;
  rewardsText: string;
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

  private freeItems: Node[] = [];
  private paidItems: Node[] = [];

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
      this.purchaseLabel.string = view.paid ? '已购买付费轨' : `购买通行证（${view.passPrice} 星币）`;
    }

    this.renderTrack(
      this.freeTrackContainer,
      this.freeTrackTemplate,
      this.freeItems,
      view.freeTrack.map((e) => ({
        level: e.level,
        rewardsText: this.rewardsText(e.rewards),
        claimed: e.claimed,
        canClaim: e.affordable && e.level <= view.level,
        locked: false,
      })),
    );
    this.renderTrack(
      this.paidTrackContainer,
      this.paidTrackTemplate,
      this.paidItems,
      view.paidTrack.map((e) => ({
        level: e.level,
        rewardsText: this.rewardsText(e.rewards),
        claimed: e.claimed,
        canClaim: view.paid && e.level <= view.level,
        locked: !view.paid,
      })),
    );
  }

  /** 渲染单条轨道（按需克隆模板） */
  private renderTrack(
    container: Node | null,
    template: Node | null,
    items: Node[],
    entries: PassEntryData[],
  ): void {
    if (!container || !template) return;
    while (items.length < entries.length) {
      const node = template.clone();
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
      if (rewardsLabel) rewardsLabel.string = entry.rewardsText;
      if (claimNode) claimNode.active = entry.canClaim && !entry.claimed;
    }
    for (let i = entries.length; i < items.length; i++) {
      items[i]!.active = false;
    }
  }

  /** 奖励文案（星币 ×600　合金 ×100） */
  private rewardsText(rewards: Record<string, number>): string {
    const names: Record<string, string> = {
      starCoin: '星币',
      alloy: '合金',
      crystal: '晶体',
      skinShard: '碎片',
      sweepTicket: '扫荡券',
    };
    return Object.entries(rewards)
      .map(([k, v]) => `${names[k] ?? k} ×${v ?? 0}`)
      .join('　');
  }
}
