/**
 * 图鉴条目组件（从 CollectionView.ts 拆分）
 *
 * Cocos 3.x 要求一个脚本文件只定义一个 Component。
 */
import { _decorator, Component, Node, Label, Sprite } from 'cc';

const { ccclass, property } = _decorator;

/** 单个图鉴条目 */
@ccclass('CollectionEntry')
export class CollectionEntry extends Component {
  @property(Sprite) portraitSprite: Sprite | null = null;
  @property(Label) nameLabel: Label | null = null;
  @property(Label) descLabel: Label | null = null;
  @property(Node) lockedOverlay: Node | null = null;
  @property(Label) hpLabel: Label | null = null;

  /** 绑定数据 */
  bind(entry: {
    id: string;
    name: string;
    collected: boolean;
    hp: number;
    /** 敌舰为行为描述，Boss 为机制描述 */
    behavior?: string;
    mechanics?: string;
  }): void {
    if (this.nameLabel) {
      // 未收集时隐藏名称，用 ??? 代替（保留探索感）
      this.nameLabel.string = entry.collected ? entry.name : '???';
    }
    if (this.descLabel) {
      this.descLabel.string = entry.collected
        ? (entry.behavior ?? entry.mechanics ?? '')
        : '';
    }
    if (this.hpLabel) {
      this.hpLabel.string = entry.collected ? `HP ${entry.hp}` : '';
    }
    if (this.lockedOverlay) this.lockedOverlay.active = !entry.collected;
    // 未收集时头像压暗
    if (this.portraitSprite) {
      this.portraitSprite.color = entry.collected
        ? { r: 255, g: 255, b: 255, a: 255 }
        : { r: 60, g: 60, b: 60, a: 255 };
    }
  }
}
