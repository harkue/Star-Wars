/**
 * 关卡准备界面组件
 * PRD §8 关卡准备；PRD §5.4 目标判定细则。
 *
 * 展示关卡信息、目标类型、星级条件、敌人构成与推荐舰型。
 */
import { _decorator, Component, Node, Label, Sprite } from 'cc';

const { ccclass, property } = _decorator;

/** 关卡准备页数据（来自 view-models 的 buildStageBriefing） */
export interface StageBriefingData {
  id: string;
  name: string;
  regionLabel: string;
  objective: { type: string; label: string; description: string };
  waveCount: number;
  enemyNames: string[];
  hasBoss: boolean;
  timeLimit: number | null;
  starConditions: { label: string; description: string }[];
  recommendedShipIds: string[];
  totalEnemies: number;
  stars: number;
  bestScore: number;
  bestTime: number;
}

@ccclass('StageBriefingView')
export class StageBriefingView extends Component {
  // ── 关卡信息 ──
  @property(Label) stageNameLabel: Label | null = null;
  @property(Label) regionLabel: Label | null = null;

  // ── 目标 ──
  @property(Label) objectiveLabel: Label | null = null;
  @property(Label) objectiveDescLabel: Label | null = null;
  @property(Label) waveLabel: Label | null = null;
  @property(Label) enemyLabel: Label | null = null;
  @property(Label) timeLimitLabel: Label | null = null;

  // ── 星级条件 ──
  @property(Node) starConditionRoot: Node | null = null;
  @property([Node]) starConditionNodes: Node[] = [];

  // ── 推荐舰型 ──
  @property(Node) recommendRoot: Node | null = null;
  @property([Node]) recommendNodes: Node[] = [];

  // ── 历史记录 ──
  @property(Label) bestRecordLabel: Label | null = null;
  @property(Node) bossBadge: Node | null = null;

  /** 更新关卡准备页 */
  render(data: StageBriefingData): void {
    if (this.stageNameLabel) this.stageNameLabel.string = data.name;
    if (this.regionLabel) this.regionLabel.string = data.regionLabel;

    // 目标
    if (this.objectiveLabel) this.objectiveLabel.string = data.objective.label;
    if (this.objectiveDescLabel) {
      this.objectiveDescLabel.string = data.objective.description;
    }
    if (this.waveLabel) {
      this.waveLabel.string = `${data.waveCount} 波 · ${data.totalEnemies} 敌`;
    }
    if (this.enemyLabel) {
      this.enemyLabel.string = data.enemyNames.join(' / ');
    }
    if (this.timeLimitLabel) {
      this.timeLimitLabel.node.active = data.timeLimit !== null;
      if (data.timeLimit !== null) {
        this.timeLimitLabel.string = `限时 ${data.timeLimit} 秒`;
      }
    }

    // 星级条件
    this.starConditionNodes.forEach((node, i) => {
      const cond = data.starConditions[i];
      node.active = cond !== undefined;
      if (!cond) return;
      const label = node.getComponentInChildren(Label);
      if (label) label.string = `${cond.label} ${cond.description}`;
    });

    // 推荐舰型
    this.recommendNodes.forEach((node, i) => {
      node.active = i < data.recommendedShipIds.length;
    });

    // 历史记录
    if (this.bestRecordLabel) {
      if (data.bestScore > 0) {
        this.bestRecordLabel.string =
          `最佳 ${'★'.repeat(data.stars)}  ${data.bestScore.toLocaleString()} 分  ${data.bestTime}s`;
      } else {
        this.bestRecordLabel.string = '尚未通关';
      }
    }

    // Boss 标记
    if (this.bossBadge) this.bossBadge.active = data.hasBoss;
  }
}
