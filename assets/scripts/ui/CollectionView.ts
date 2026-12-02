/**
 * 图鉴界面组件
 * PRD §8 图鉴。
 *
 * 展示已收集与未收集的敌舰 / Boss。
 */
import { _decorator, Component, Node, Label, Sprite } from 'cc';
import type { CollectionViewModel } from '../../../src/ui/view-models.ts';

const { ccclass, property } = _decorator;

/** 图鉴条目 */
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

@ccclass('CollectionView')
export class CollectionView extends Component {
  // ── 敌舰列表 ──
  @property(Node) enemyListRoot: Node | null = null;
  @property(Node) enemyEntryTemplate: Node | null = null;
  @property(Label) enemyProgressLabel: Label | null = null;

  // ── Boss 列表 ──
  @property(Node) bossListRoot: Node | null = null;
  @property(Node) bossEntryTemplate: Node | null = null;
  @property(Label) bossProgressLabel: Label | null = null;

  // ── 皮肤 ──
  @property(Label) skinProgressLabel: Label | null = null;

  private enemyEntries: CollectionEntry[] = [];
  private bossEntries: CollectionEntry[] = [];

  override onLoad(): void {
    this.enemyEntries = [];
    this.bossEntries = [];
  }

  /** 渲染图鉴 */
  render(vm: CollectionViewModel): void {
    // 敌舰
    if (this.enemyListRoot && this.enemyEntryTemplate) {
      while (this.enemyEntries.length < vm.enemies.length) {
        const node = this.enemyEntryTemplate.clone();
        if (!node) break;
        node.active = true;
        this.enemyListRoot.addChild(node);
        const entry = node.getComponent(CollectionEntry);
        if (entry) this.enemyEntries.push(entry);
      }
      vm.enemies.forEach((e, i) => this.enemyEntries[i]?.bind(e));
    }
    if (this.enemyProgressLabel) {
      this.enemyProgressLabel.string =
        `${vm.counts.enemies.collected}/${vm.counts.enemies.total}`;
    }

    // Boss
    if (this.bossListRoot && this.bossEntryTemplate) {
      while (this.bossEntries.length < vm.bosses.length) {
        const node = this.bossEntryTemplate.clone();
        if (!node) break;
        node.active = true;
        this.bossListRoot.addChild(node);
        const entry = node.getComponent(CollectionEntry);
        if (entry) this.bossEntries.push(entry);
      }
      vm.bosses.forEach((b, i) => this.bossEntries[i]?.bind(b));
    }
    if (this.bossProgressLabel) {
      this.bossProgressLabel.string =
        `${vm.counts.bosses.collected}/${vm.counts.bosses.total}`;
    }

    // 皮肤
    if (this.skinProgressLabel) {
      this.skinProgressLabel.string =
        vm.counts.skins.total > 0
          ? `${vm.counts.skins.collected}/${vm.counts.skins.total}`
          : '未开放';
    }
  }
}
