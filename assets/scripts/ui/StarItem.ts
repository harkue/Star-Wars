/**
 * 结算星级条目组件（从 ResultView.ts 拆分）
 *
 * Cocos 3.x 要求一个脚本文件只定义一个 Component。
 */
import { _decorator, Component, Sprite } from 'cc';

const { ccclass, property } = _decorator;

/** 单颗星组件 */
@ccclass('StarItem')
export class StarItem extends Component {
  @property(Sprite) starSprite: Sprite | null = null;
  @property(Sprite) emptySprite: Sprite | null = null;
  /** 弹跳动画时长（秒） */
  @property
  popDuration = 0.25;

  /** 设置点亮状态 */
  setLit(lit: boolean): void {
    if (this.starSprite) this.starSprite.node.active = lit;
    if (this.emptySprite) this.emptySprite.node.active = !lit;
  }
}
