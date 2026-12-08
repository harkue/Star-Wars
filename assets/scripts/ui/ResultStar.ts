/**
 * 结算星级组件（从 ResultViewPanel.ts 拆分）
 *
 * Cocos 3.x 要求一个脚本文件只定义一个 Component。
 */
import { _decorator, Component, Sprite } from 'cc';

const { ccclass, property } = _decorator;

/** 单颗星 */
@ccclass('ResultStar')
export class ResultStar extends Component {
  @property(Sprite) litSprite: Sprite | null = null;
  @property(Sprite) emptySprite: Sprite | null = null;

  /** 设置点亮状态 */
  setLit(lit: boolean): void {
    if (this.litSprite) this.litSprite.node.active = lit;
    if (this.emptySprite) this.emptySprite.node.active = !lit;
  }
}
