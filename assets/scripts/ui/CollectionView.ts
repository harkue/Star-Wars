/**
 * 图鉴界面组件
 * PRD §8 图鉴。
 *
 * 展示已收集与未收集的敌舰 / Boss。
 */
import { _decorator, Component, Node, Label, instantiate } from 'cc';
import type { CollectionViewModel } from '../../../src/ui/view-models.ts';
import { CollectionEntry } from './CollectionEntry.ts';

const { ccclass, property } = _decorator;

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
        const node = instantiate(this.enemyEntryTemplate);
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
        const node = instantiate(this.bossEntryTemplate);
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
