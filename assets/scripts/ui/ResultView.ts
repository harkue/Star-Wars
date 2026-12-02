/**
 * 结算界面组件
 * PRD §8 结算页；PRD §6.4 得分与评星。
 *
 * 展示星级动画、得分明细、战斗统计、奖励与破纪录提示。
 */
import { _decorator, Component, Node, Label, Sprite } from 'cc';
import type { ResultViewModel } from '../../../src/ui/view-models.ts';

const { ccclass, property } = _decorator;

/** 星级节点（第 N 颗星） */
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

@ccclass('ResultView')
export class ResultView extends Component {
  // ── 标题 ──
  @property(Label) titleLabel: Label | null = null;
  @property(Label) failReasonLabel: Label | null = null;
  @property(Node) successRoot: Node | null = null;
  @property(Node) failRoot: Node | null = null;

  // ── 星级 ──
  @property([Node]) starNodes: Node[] = [];
  @property(Label) starConditionLabel: Label | null = null;

  // ── 得分 ──
  @property(Label) scoreTotalLabel: Label | null = null;
  @property(Label) scoreKillLabel: Label | null = null;
  @property(Label) scoreGrazeLabel: Label | null = null;
  @property(Label) scoreComboLabel: Label | null = null;
  @property(Label) scoreTimeLabel: Label | null = null;
  @property(Label) scoreStarLabel: Label | null = null;

  // ── 统计 ──
  @property(Label) statTimeLabel: Label | null = null;
  @property(Label) statKillLabel: Label | null = null;
  @property(Label) statGrazeLabel: Label | null = null;
  @property(Label) statComboLabel: Label | null = null;
  @property(Label) statDamageLabel: Label | null = null;

  // ── 奖励 ──
  @property(Node) rewardRoot: Node | null = null;
  @property(Label) rewardCoinLabel: Label | null = null;
  @property(Label) rewardAlloyLabel: Label | null = null;
  @property(Label) rewardCrystalLabel: Label | null = null;
  @property(Label) rewardShardLabel: Label | null = null;
  @property(Node) firstClearBadge: Node | null = null;
  @property(Node) newRecordBadge: Node | null = null;

  // ── 按钮 ──
  @property(Node) retryButton: Node | null = null;
  @property(Node) homeButton: Node | null = null;

  /** 更新结算界面 */
  render(vm: ResultViewModel): void {
    // 标题
    if (this.titleLabel) {
      this.titleLabel.string = vm.victory ? '任务完成' : '任务失败';
    }
    if (this.successRoot) this.successRoot.active = vm.victory;
    if (this.failRoot) this.failRoot.active = !vm.victory;
    if (this.failReasonLabel) {
      this.failReasonLabel.string = vm.failMessage ?? '';
    }

    // 星级
    this.starNodes.forEach((node, i) => {
      const star = node.getComponent(StarItem);
      star?.setLit(i < vm.stars.value);
    });
    if (this.starConditionLabel) {
      const met = vm.stars.details.filter((d) => d.met).length;
      this.starConditionLabel.string = `${met}/${vm.stars.details.length} 项条件达成`;
    }

    // 得分明细
    if (this.scoreTotalLabel) {
      this.scoreTotalLabel.string = vm.score.total.toLocaleString();
    }
    if (this.scoreKillLabel) this.scoreKillLabel.string = String(vm.score.killScore);
    if (this.scoreGrazeLabel) this.scoreGrazeLabel.string = String(vm.score.grazeScore);
    if (this.scoreComboLabel) this.scoreComboLabel.string = String(vm.score.comboScore);
    if (this.scoreTimeLabel) this.scoreTimeLabel.string = String(vm.score.timeScore);
    if (this.scoreStarLabel) this.scoreStarLabel.string = String(vm.score.starBonus);

    // 统计
    if (this.statTimeLabel) {
      const t = vm.stats.elapsed;
      this.statTimeLabel.string = `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
    }
    if (this.statKillLabel) {
      this.statKillLabel.string = String(vm.stats.kills);
    }
    if (this.statGrazeLabel) this.statGrazeLabel.string = String(vm.stats.graze);
    if (this.statComboLabel) this.statComboLabel.string = String(vm.stats.maxCombo);
    if (this.statDamageLabel) this.statDamageLabel.string = String(vm.stats.damageTaken);

    // 奖励
    if (this.rewardRoot) this.rewardRoot.active = vm.rewards !== null;
    if (vm.rewards) {
      if (this.rewardCoinLabel) {
        this.rewardCoinLabel.string = `+${vm.rewards.starCoin}`;
      }
      if (this.rewardAlloyLabel) {
        this.rewardAlloyLabel.string = `+${vm.rewards.alloy}`;
      }
      if (this.rewardCrystalLabel) {
        this.rewardCrystalLabel.string = `+${vm.rewards.crystal}`;
      }
      if (this.rewardShardLabel) {
        this.rewardShardLabel.string = `+${vm.rewards.skinShard}`;
      }
    }
    if (this.firstClearBadge) this.firstClearBadge.active = vm.isFirstClear;
    if (this.newRecordBadge) {
      this.newRecordBadge.active = vm.newRecords.score || vm.newRecords.time;
    }

    // 失败时隐藏重试之外的操作（仍可返回主菜单）
    if (this.retryButton) this.retryButton.active = true;
  }
}
