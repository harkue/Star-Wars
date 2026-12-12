/**
 * 成就条目组件（Cocos，V4.0 F1）
 * 从 AchievementView.ts 拆出（Cocos 3.x 一文件一类）。
 */
import { _decorator, Component, Node, Label } from 'cc';
import { appendRewardChips } from './CurrencyChip.ts';

const { ccclass, property } = _decorator;

/** 成就视图数据（与 src/core/achievement 的 AchievementView 结构一致） */
export interface AchievementItemData {
  id: string;
  group: string;
  title: string;
  description: string;
  progressText: string;
  completed: boolean;
  claimed: boolean;
  rewardsText: string;
}

@ccclass('AchievementItem')
export class AchievementItem extends Component {
  @property(Label) titleLabel: Label | null = null;
  @property(Label) descLabel: Label | null = null;
  @property(Label) progressLabel: Label | null = null;
  @property(Label) rewardsLabel: Label | null = null;
  @property(Node) claimButton: Node | null = null;

  /** 领取回调（由宿主注入） */
  onClaim: (() => void) | null = null;

  /** 绑定的成就 ID */
  id = '';

  /** 绑定成就数据 */
  bind(data: AchievementItemData): void {
    this.id = data.id;
    if (this.titleLabel) this.titleLabel.string = data.title;
    if (this.descLabel) this.descLabel.string = data.description;
    if (this.progressLabel) {
      this.progressLabel.string = `${data.progressText}${data.completed ? ' ✓' : ''}`;
    }
    if (this.rewardsLabel) {
      // V4.1.3：奖励改为货币图标 chip（替代「星币 ×800」文本）
      this.rewardsLabel.node.active = false;
      const holder = this.rewardsLabel.node.parent ?? this.node;
      const stale = holder.getChildByName('reward-chips');
      if (stale) stale.removeFromParent();
      const chipHost = new Node('reward-chips');
      holder.addChild(chipHost);
      appendRewardChips(chipHost, data.rewardsText);
    }
    if (this.claimButton) {
      // 完成且未领取才显示领取按钮
      this.claimButton.active = data.completed && !data.claimed;
    }
  }
}
