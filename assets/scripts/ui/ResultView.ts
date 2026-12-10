/**
 * 结算界面组件
 * PRD §8 结算页；PRD §6.4 得分与评星。
 *
 * 展示星级动画、得分明细、战斗统计、奖励与破纪录提示。
 */
import { _decorator, Component, Node, Label } from 'cc';
import type { ResultViewModel } from '../../../src/ui/view-models.ts';
import type { GhostReplay } from '../../../src/core/ghost/index.ts';
import { StarItem } from './StarItem.ts';

const { ccclass, property } = _decorator;

/** 星级节点（第 N 颗星） */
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

  // ── V4.0 F3：无尽模式（无星级/得分明细/奖励，仅无尽分与波数） ──
  /** 标准结算块根节点（无尽时隐藏；可选绑定） */
  @property(Node) standardRoot: Node | null = null;
  /** 无尽块根节点（可选绑定） */
  @property(Node) endlessRoot: Node | null = null;
  @property(Label) endlessScoreLabel: Label | null = null;
  @property(Label) endlessWavesLabel: Label | null = null;
  @property(Label) endlessElapsedLabel: Label | null = null;
  @property(Label) endlessKillsLabel: Label | null = null;
  @property(Label) endlessRecordLabel: Label | null = null;

  // ── V4.0 F4：幽灵竞速对比 + 分享 ──
  /** 幽灵对比行（无对手/无尽时隐藏；可选绑定） */
  @property(Label) ghostCompareLabel: Label | null = null;
  /** 分享成绩按钮（编辑器绑到 GameApp.onShareResult；可选绑定） */
  @property(Node) shareButton: Node | null = null;

  // ── 按钮 ──
  @property(Node) retryButton: Node | null = null;
  @property(Node) homeButton: Node | null = null;

  /** V4.0 F4：结算时的竞速对手幽灵（GameApp 渲染前注入） */
  private rivalGhost: GhostReplay | null = null;

  /** V4.0 F4：注入竞速对手幽灵（结算渲染前调用；null 清除） */
  setRivalGhost(replay: GhostReplay | null): void {
    this.rivalGhost = replay;
  }

  /** 更新结算界面 */
  render(vm: ResultViewModel): void {
    // V4.0 F3：无尽模式——无星级/得分明细/奖励，仅无尽分与波数
    if (vm.endless) {
      if (this.titleLabel) this.titleLabel.string = '无尽结束';
      if (this.successRoot) this.successRoot.active = false;
      if (this.failRoot) this.failRoot.active = false;
      if (this.failReasonLabel) this.failReasonLabel.string = vm.failMessage ?? '';
      this.starNodes.forEach((node) => {
        node.active = false;
      });
      if (this.starConditionLabel) this.starConditionLabel.string = '';
      if (this.standardRoot) this.standardRoot.active = false;
      if (this.rewardRoot) this.rewardRoot.active = false;
      if (this.firstClearBadge) this.firstClearBadge.active = false;
      if (this.newRecordBadge) this.newRecordBadge.active = false;
      if (this.endlessRoot) this.endlessRoot.active = true;
      if (this.endlessScoreLabel) {
        this.endlessScoreLabel.string = String(vm.endless.score);
      }
      if (this.endlessWavesLabel) {
        this.endlessWavesLabel.string = `波数 ${vm.endless.waves}`;
      }
      if (this.endlessElapsedLabel) {
        this.endlessElapsedLabel.string = `存活 ${vm.endless.elapsed}s`;
      }
      if (this.endlessKillsLabel) {
        this.endlessKillsLabel.string = `击杀 ${vm.endless.kills}`;
      }
      if (this.endlessRecordLabel) {
        this.endlessRecordLabel.string = vm.endless.isRecord
          ? `新纪录！最高无尽分 ${vm.endless.best.score}`
          : `最高无尽分 ${vm.endless.best.score}`;
      }
      // V4.0 F4：无尽模式无幽灵对比/分享
      if (this.ghostCompareLabel) this.ghostCompareLabel.node.active = false;
      if (this.shareButton) this.shareButton.active = false;
      if (this.retryButton) this.retryButton.active = true;
      return;
    }
    if (this.endlessRoot) this.endlessRoot.active = false;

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

    // V4.0 F4：幽灵竞速对比（有对手幽灵且同关卡时显示胜负）
    const ghost = this.rivalGhost;
    if (ghost && ghost.stageId === vm.stageId && this.ghostCompareLabel) {
      const beat = vm.score.total >= ghost.score;
      this.ghostCompareLabel.node.active = true;
      this.ghostCompareLabel.string = beat
        ? `击败幽灵！得分 ${vm.score.total}（幽灵 ${ghost.score}）· 用时 ${vm.stats.elapsed}s（幽灵 ${ghost.elapsed}s）`
        : `惜败幽灵：得分 ${vm.score.total}（幽灵 ${ghost.score}）· 用时 ${vm.stats.elapsed}s（幽灵 ${ghost.elapsed}s）`;
      this.ghostCompareLabel.color = beat
        ? { r: 74, g: 222, b: 128, a: 255 }
        : { r: 248, g: 113, b: 113, a: 255 };
    } else if (this.ghostCompareLabel) {
      this.ghostCompareLabel.node.active = false;
    }
    // V4.0 F4：分享按钮（无尽模式已隐藏）
    if (this.shareButton) this.shareButton.active = true;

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
