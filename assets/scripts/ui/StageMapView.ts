/**
 * 关卡选择界面组件（Cocos）
 * PRD §8 星系地图 / 关卡选择。
 *
 * 与试玩页（web/router.ts 的 renderStageList）保持一致的信息结构：
 * 关卡序号、名称、目标类型标签、Boss 标记、限时标记、波次数、星级、锁定状态。
 */
import { _decorator, Component, Node, Label, instantiate } from 'cc';
import type { StageSummary } from '../../../src/ui/view-models.ts';
import { StageMapItem } from './StageMapItem.ts';

const { ccclass, property } = _decorator;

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

  /** 关卡条目点击回调（由宿主注入；参数为关卡 ID） */
  onStageClick: ((stageId: string) => void) | null = null;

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
        const node = instantiate(this.itemTemplate);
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
      const item = this.items[i];
      if (!item) return;
      item.bind(stage);
      // 条目点击进入关卡准备页（克隆后运行时接线）
      item.node.off('click');
      item.node.on('click', () => this.onStageClick?.(item.stageId));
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
