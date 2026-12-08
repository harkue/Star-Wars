/**
 * 签到格条目组件（从 SignInView.ts 拆分）
 *
 * Cocos 3.x 要求一个脚本文件只定义一个 Component。
 */
import { _decorator, Component, Node, Label, Sprite } from 'cc';

const { ccclass, property } = _decorator;

/** 签到格 */
@ccclass('SignInCell')
export class SignInCell extends Component {
  @property(Label) dayLabel: Label | null = null;
  @property(Label) rewardLabel: Label | null = null;
  @property(Sprite) iconSprite: Sprite | null = null;
  @property(Node) claimedMark: Node | null = null;
  @property(Node) todayMark: Node | null = null;
  @property(Node) lockedOverlay: Node | null = null;

  /** 绑定 */
  bind(
    day: number,
    reward: { starCoin: number; alloy: number; crystal: number; skinShard: number; sweepTicket: number },
    claimed: boolean,
    isToday: boolean,
  ): void {
    if (this.dayLabel) this.dayLabel.string = String(day);

    if (this.rewardLabel) {
      const parts: string[] = [];
      if (reward.starCoin) parts.push(`币${reward.starCoin}`);
      if (reward.alloy) parts.push(`金${reward.alloy}`);
      if (reward.crystal) parts.push(`晶${reward.crystal}`);
      if (reward.skinShard) parts.push(`碎${reward.skinShard}`);
      if (reward.sweepTicket) parts.push(`券${reward.sweepTicket}`);
      this.rewardLabel.string = parts.join(' ');
    }

    if (this.claimedMark) this.claimedMark.active = claimed;
    if (this.todayMark) this.todayMark.active = isToday;
    if (this.lockedOverlay) this.lockedOverlay.active = day > 28;
  }
}
