/**
 * 成就界面组件（Cocos，V4.0 F1）
 * PRD §19 F1：一次性长期收集，分组展示 + 领取。
 *
 * 与试玩页（web/）保持一致的信息结构：
 * - 分组（战斗/收集/养成/日常）标题 + 条目列表
 * - 条目：标题/描述/进度/奖励，完成且未领取显示领取按钮
 */
import { _decorator, Component, Node, Label, instantiate } from 'cc';
import { AchievementItem } from './AchievementItem.ts';
import type { AchievementView as AchievementViewData } from '../../../src/core/achievement/index.ts';

const { ccclass, property } = _decorator;

/** 分组定义（与逻辑层 ACHIEVEMENT_GROUPS 对齐） */
const GROUPS: { id: string; label: string }[] = [
  { id: 'battle', label: '战斗' },
  { id: 'collect', label: '收集' },
  { id: 'growth', label: '养成' },
  { id: 'daily', label: '日常' },
];

@ccclass('AchievementView')
export class AchievementView extends Component {
  @property(Node) listRoot: Node | null = null;
  /** 条目模板（运行时克隆） */
  @property(Node) itemTemplate: Node | null = null;
  @property(Label) summaryLabel: Label | null = null;

  private items: AchievementItem[] = [];

  override onLoad(): void {
    this.items = [];
  }

  /** 刷新成就界面 */
  render(views: AchievementViewData[]): void {
    if (this.listRoot && this.itemTemplate) {
      while (this.items.length < views.length) {
        const node = instantiate(this.itemTemplate);
        if (!node) break;
        node.active = true;
        this.listRoot.addChild(node);
        const item = node.getComponent(AchievementItem);
        if (item) {
          item.onClaim = () => {
            this.onClaim?.(item);
          };
          // 领取按钮点击（克隆后接线）
          if (item.claimButton) {
            item.claimButton.on('click', () => item.onClaim?.());
          }
          this.items.push(item);
        }
      }
      // 多余的隐藏
      for (let i = views.length; i < this.items.length; i++) {
        this.items[i]!.node.active = false;
      }
      views.forEach((v, i) => {
        const item = this.items[i];
        if (!item) return;
        item.node.active = true;
        item.bind({
          id: v.id,
          group: v.group,
          title: v.title,
          description: v.description,
          progressText: v.progressText,
          completed: v.completed,
          claimed: v.claimed,
          rewardsText: v.rewardsText,
        });
      });
    }
    if (this.summaryLabel) {
      const done = views.filter((v) => v.completed).length;
      this.summaryLabel.string = `${done}/${views.length}`;
    }
  }

  /** 领取回调（由宿主注入：传入被点击的条目） */
  onClaim: ((item: AchievementItem) => void) | null = null;
}
