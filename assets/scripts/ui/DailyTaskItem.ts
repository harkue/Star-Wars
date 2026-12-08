/**
 * 每日挑战任务条目组件（从 SignInView.ts 拆分）
 *
 * Cocos 3.x 要求一个脚本文件只定义一个 Component。
 */
import { _decorator, Component, Node, Label } from 'cc';

const { ccclass, property } = _decorator;

/** 每日挑战任务 */
@ccclass('DailyTaskItem')
export class DailyTaskItem extends Component {
  @property(Label) titleLabel: Label | null = null;
  @property(Label) progressLabel: Label | null = null;
  @property(Label) rewardLabel: Label | null = null;
  @property(Node) completedMark: Node | null = null;
  @property(Node) claimButton: Node | null = null;

  /** 绑定 */
  bind(task: {
    id: string;
    title: string;
    progress: number;
    threshold: number;
    completed: boolean;
    claimed: boolean;
    rewards: { starCoin: number; alloy: number; crystal: number; skinShard: number };
  }): void {
    if (this.titleLabel) this.titleLabel.string = task.title;
    if (this.progressLabel) {
      this.progressLabel.string = `${Math.min(task.progress, task.threshold)}/${task.threshold}`;
    }
    if (this.rewardLabel) {
      const parts: string[] = [];
      if (task.rewards.starCoin) parts.push(`币${task.rewards.starCoin}`);
      if (task.rewards.alloy) parts.push(`金${task.rewards.alloy}`);
      if (task.rewards.crystal) parts.push(`晶${task.rewards.crystal}`);
      if (task.rewards.skinShard) parts.push(`碎${task.rewards.skinShard}`);
      this.rewardLabel.string = parts.join(' ');
    }
    if (this.completedMark) this.completedMark.active = task.completed;
    if (this.claimButton) {
      // 未完成不可领；完成未领才显示领取按钮
      this.claimButton.active = task.completed && !task.claimed;
    }
  }
}
