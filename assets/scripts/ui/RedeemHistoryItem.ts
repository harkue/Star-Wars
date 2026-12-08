/**
 * 兑换记录条目组件（从 RedeemView.ts 拆分）
 *
 * Cocos 3.x 要求一个脚本文件只定义一个 Component。
 */
import { _decorator, Component, Label } from 'cc';

const { ccclass, property } = _decorator;

/** 兑换记录条目 */
@ccclass('RedeemHistoryItem')
export class RedeemHistoryItem extends Component {
  @property(Label) codeLabel: Label | null = null;
  @property(Label) rewardLabel: Label | null = null;
  @property(Label) timeLabel: Label | null = null;

  /** 绑定 */
  bind(entry: { code: string; rewardText: string; timeText: string }): void {
    if (this.codeLabel) this.codeLabel.string = entry.code;
    if (this.rewardLabel) this.rewardLabel.string = entry.rewardText;
    if (this.timeLabel) this.timeLabel.string = entry.timeText;
  }
}
