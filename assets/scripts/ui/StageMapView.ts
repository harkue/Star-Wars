/**
 * 关卡选择界面组件（Cocos）
 * PRD §8 星系地图 / 关卡选择。
 *
 * 与试玩页（web/router.ts 的 renderStageList）保持一致的信息结构：
 * 关卡序号、名称、目标类型标签、Boss 标记、限时标记、波次数、星级、锁定状态。
 */
import { _decorator, Component, Node, Label, Sprite } from 'cc';
import type { StageSummary } from '../../../src/ui/view-models.ts';

const { ccclass, property } = _decorator;

/** 单个关卡条目 */
@ccclass('StageMapItem')
export class StageMapItem extends Component {
  @property(Label) numberLabel: Label | null = null;
  @property(Label) nameLabel: Label | null = null;
  @property(Label) tagLabel: Label | null = null;
  @property(Node) bossTagNode: Node | null = null;
  @property(Node) timeTagNode: Node | null = null;
  @property(Label) timeTagLabel: Label | null = null;
  @property(Label) waveLabel: Label | null = null;
  @property([Node]) starNodes: Node[] = [];
  @property(Node) lockNode: Node | null = null;

  /** 绑定的关卡 ID */
  stageId = '';

  /** 绑定数据 */
  bind(stage: StageSummary): void {
    this.stageId = stage.id;

    if (this.numberLabel) {
      this.numberLabel.string = stage.unlocked
        ? stage.id.replace(/^[a-z]+-/, '')
        : '锁';
    }
    if (this.nameLabel) {
      this.nameLabel.string = stage.unlocked ? stage.name : '未解锁';
    }
    if (this.tagLabel) {
      this.tagLabel.string = stage.objective.label;
    }
    if (this.bossTagNode) this.bossTagNode.active = stage.hasBoss;
    if (this.timeTagNode) this.timeTagNode.active = stage.timeLimit !== null;
    if (this.timeTagLabel && stage.timeLimit !== null) {
      this.timeTagLabel.string = `限时 ${stage.timeLimit}s`;
    }
    if (this.waveLabel) {
      this.waveLabel.string = `${stage.waveCount} 波`;
    }

    // 星级
    this.starNodes.forEach((node, i) => {
      const sprite = node.getComponent(Sprite);
      if (!sprite) return;
      sprite.color =
        i < stage.stars
          ? { r: 251, g: 191, b: 36, a: 255 }
          : { r: 42, g: 53, b: 80, a: 255 };
    });

    // 锁定
    if (this.lockNode) this.lockNode.active = !stage.unlocked;
  }
}

@ccclass('StageMapView')
export class StageMapView extends Component {
  // ── 列表容器 ──
  @property(Node) listRoot: Node | null = null;
  /** 关卡条目模板（运行时克隆） */
  @property(Node) itemTemplate: Node | null = null;

  // ── 顶部信息 ──
  @property(Label) regionLabel: Label | null = null;
  @property(Label) progressLabel: Label | null = null;

  // ── 运行时条目 ──
  private items: StageMapItem[] = [];

  override onLoad(): void {
    this.items = [];
  }

  /**
   * 刷新关卡列表
   * @param stages 关卡摘要
   */
  refresh(stages: StageSummary[]): void {
    if (this.listRoot && this.itemTemplate) {
      while (this.items.length < stages.length) {
        const node = this.itemTemplate.clone();
        if (!node) break;
        node.active = true;
        this.listRoot.addChild(node);
        const item = node.getComponent(StageMapItem);
        if (item) this.items.push(item);
      }
      // 多余的隐藏
      for (let i = stages.length; i < this.items.length; i++) {
        this.items[i]!.node.active = false;
      }
    }

    stages.forEach((stage, i) => {
      this.items[i]?.bind(stage);
    });

    const cleared = stages.filter((s) => s.cleared).length;
    if (this.progressLabel) {
      this.progressLabel.string = `${cleared}/${stages.length}`;
    }
    if (this.regionLabel) {
      this.regionLabel.string = stages[0]?.regionLabel ?? '太阳系';
    }
  }

  /** 取某个条目节点（供点击事件绑定） */
  getItemNode(index: number): Node | null {
    return this.items[index]?.node ?? null;
  }

  /** 条目对应的关卡 ID */
  getItemStageId(index: number): string {
    return this.items[index]?.stageId ?? '';
  }
}
