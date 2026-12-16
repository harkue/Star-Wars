/**
 * 关卡准备界面组件
 * PRD §8 关卡准备；PRD §5.4 目标判定细则。
 *
 * 展示关卡信息、目标类型、星级条件、敌人构成与推荐舰型。
 */
import { _decorator, Component, Node, Label, Sprite } from 'cc';
import { createCurrencyChip, CURRENCY_ICON_IDS } from './CurrencyChip.ts';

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
  /** V3.0 E1：扫荡预览（已通关时非 null） */
  sweep: {
    ok: boolean;
    reason?: string;
    rewards: { starCoin: number; alloy: number; crystal: number; skinShard: number; sweepTicket: number };
    ratio: number;
    nextIndex: number;
    sweepCount: number;
  } | null;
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

  // ── V3.0 E1：扫荡 ──
  @property(Node) sweepButton: Node | null = null;
  @property(Label) sweepButtonLabel: Label | null = null;
  /** 开始战斗按钮（运行时接线到宿主注入的 onStart） */
  @property(Node) startButton: Node | null = null;
  /** V4.1.3：扫荡奖励 chip（重复绑定时清理） */
  private sweepChips: Node[] = [];

  /** V3.0 E1：扫荡回调（由宿主注入） */
  onSweep: ((stageId: string) => void) | null = null;
  /** 开始战斗回调（由宿主注入） */
  onStart: (() => void) | null = null;
  /** 当前准备页对应的关卡 ID（render 时记录） */
  private stageId = '';

  /** 更新关卡准备页 */
  render(data: StageBriefingData): void {
    this.stageId = data.id;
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

    // V3.0 E1：扫荡按钮（已通关且可扫荡时显示；V4.1.3 奖励改为图标 chip）
    if (data.sweep && data.sweep.ok && this.sweepButton) {
      this.sweepButton.active = true;
      if (this.sweepButtonLabel) {
        this.sweepButtonLabel.string = '扫荡 ×1';
        if (this.sweepChips) this.sweepChips.forEach((n) => n.removeFromParent());
        this.sweepChips = [];
        if (data.sweep.rewards.starCoin > 0) {
          this.sweepChips.push(createCurrencyChip(this.sweepButton, CURRENCY_ICON_IDS.starCoin ?? 'coin', `+${data.sweep.rewards.starCoin}`));
        }
        if (data.sweep.rewards.alloy > 0) {
          this.sweepChips.push(createCurrencyChip(this.sweepButton, CURRENCY_ICON_IDS.alloy ?? 'alloy', `+${data.sweep.rewards.alloy}`));
        }
      }
    } else if (this.sweepButton) {
      this.sweepButton.active = false;
    }
    // 扫荡 / 开始战斗：运行时接线（克隆与编辑器连线均无法携带每关参数）
    if (this.sweepButton) {
      this.sweepButton.off('click');
      this.sweepButton.on('click', () => this.onSweep?.(this.stageId));
    }
    if (this.startButton) {
      this.startButton.off('click');
      this.startButton.on('click', () => this.onStart?.());
    }
  }
}
