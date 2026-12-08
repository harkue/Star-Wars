/**
 * 排行榜条目组件（从 LeaderboardView.ts 拆分）
 *
 * Cocos 3.x 要求一个脚本文件只定义一个 Component。
 */
import { _decorator, Component, Node, Label, Sprite } from 'cc';
import type { LeaderboardEntry } from '../../../src/platform/index.ts';

const { ccclass, property } = _decorator;

/** 榜单条目 */
@ccclass('LeaderboardItem')
export class LeaderboardItem extends Component {
  @property(Label) rankLabel: Label | null = null;
  @property(Label) nameLabel: Label | null = null;
  @property(Label) scoreLabel: Label | null = null;
  @property(Label) starsLabel: Label | null = null;
  @property(Node) selfHighlight: Node | null = null;
  @property(Sprite) avatarSprite: Sprite | null = null;

  /** 绑定 */
  bind(entry: LeaderboardEntry, isSelf: boolean): void {
    if (this.rankLabel) this.rankLabel.string = String(entry.rank);
    if (this.nameLabel) this.nameLabel.string = entry.displayName;
    if (this.scoreLabel) this.scoreLabel.string = entry.score.toLocaleString();
    if (this.starsLabel) this.starsLabel.string = '★'.repeat(entry.stars);
    if (this.selfHighlight) this.selfHighlight.active = isSelf;
  }
}
