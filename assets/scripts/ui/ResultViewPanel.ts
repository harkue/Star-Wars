/**
 * Cocos 结算与死亡演出组件
 * PRD §6.4 得分与评星；PRD §8 结算页。
 *
 * 与试玩页（web/）保持一致的演出时序：
 *   玩家死亡 → 爆炸 + 震动 + 顿帧（约 1.1s）→ 弹出结算面板
 */
import { _decorator, Component, Node, Label, Sprite } from 'cc';
import type { ResultViewModel } from '../../../src/ui/view-models.ts';

const { ccclass, property } = _decorator;

/** 死亡演出时长（秒），与 web/effects.ts 保持一致 */
export const DEATH_DURATION = 1.1;
/** 结算面板延迟弹出时长 */
export const RESULT_DELAY = 1.2;

/** 星级节点 */
@ccclass('ResultStar')
export class ResultStar extends Component {
  @property(Sprite) litSprite: Sprite | null = null;
  @property(Sprite) emptySprite: Sprite | null = null;

  /** 设置点亮状态 */
  setLit(lit: boolean): void {
    if (this.litSprite) this.litSprite.node.active = lit;
    if (this.emptySprite) this.emptySprite.node.active = !lit;
  }
}

@ccclass('ResultViewPanel')
export class ResultViewPanel extends Component {
  @property(Node) panelRoot: Node | null = null;

  @property(Label) titleLabel: Label | null = null;
  @property(Label) reasonLabel: Label | null = null;
  @property([Node]) starNodes: Node[] = [];
  @property(Label) conditionsLabel: Label | null = null;

  @property(Label) scoreKillLabel: Label | null = null;
  @property(Label) scoreGrazeLabel: Label | null = null;
  @property(Label) scoreComboLabel: Label | null = null;
  @property(Label) scoreTimeLabel: Label | null = null;
  @property(Label) scoreStarLabel: Label | null = null;
  @property(Label) scoreTotalLabel: Label | null = null;

  @property(Label) statTimeLabel: Label | null = null;
  @property(Label) statKillLabel: Label | null = null;
  @property(Label) statGrazeLabel: Label | null = null;
  @property(Label) statDamageLabel: Label | null = null;

  @property(Node) rewardRoot: Node | null = null;
  @property(Label) rewardCoinLabel: Label | null = null;
  @property(Label) rewardAlloyLabel: Label | null = null;
  @property(Label) rewardCrystalLabel: Label | null = null;

  /** 结算结果（等待演出结束后显示） */
  private pending: ResultViewModel | null = null;
  private timer = 0;
  private showing = false;

  /**
   * 收到结算结果
   * 失败时延迟更久 —— 需要播完死亡爆炸演出
   */
  present(result: ResultViewModel): void {
    this.pending = result;
    this.timer = result.victory ? 0.5 : RESULT_DELAY;
    this.showing = false;
    if (this.panelRoot) this.panelRoot.active = false;
  }

  override update(dt: number): void {
    if (this.showing || !this.pending) return;
    this.timer -= dt;
    if (this.timer > 0) return;

    this.showing = true;
    this.render(this.pending);
  }

  /** 渲染结算内容 */
  render(vm: ResultViewModel): void {
    if (this.panelRoot) this.panelRoot.active = true;

    if (this.titleLabel) {
      this.titleLabel.string = vm.victory ? '任务完成' : '任务失败';
      const sprite = this.titleLabel.node.getComponent(Sprite);
      if (sprite) {
        sprite.color = vm.victory
          ? { r: 74, g: 222, b: 128, a: 255 }
          : { r: 248, g: 113, b: 113, a: 255 };
      }
    }
    if (this.reasonLabel) {
      this.reasonLabel.string = vm.failMessage ?? '';
    }

    // 星级
    this.starNodes.forEach((node, i) => {
      const star = node.getComponent(ResultStar);
      star?.setLit(i < vm.stars.value);
    });

    if (this.conditionsLabel) {
      const met = vm.stars.details.filter((d) => d.met).length;
      this.conditionsLabel.string =
        `${met}/${vm.stars.details.length} 项条件达成` +
        (vm.stars.details.length
          ? '\n' +
            vm.stars.details
              .map((d) => `${d.met ? '✓' : '✗'} ${d.description}`)
              .join('\n')
          : '');
    }

    // 得分
    if (this.scoreKillLabel) this.scoreKillLabel.string = String(vm.score.killScore);
    if (this.scoreGrazeLabel) this.scoreGrazeLabel.string = String(vm.score.grazeScore);
    if (this.scoreComboLabel) this.scoreComboLabel.string = String(vm.score.comboScore);
    if (this.scoreTimeLabel) this.scoreTimeLabel.string = String(vm.score.timeScore);
    if (this.scoreStarLabel) this.scoreStarLabel.string = String(vm.score.starBonus);
    if (this.scoreTotalLabel) this.scoreTotalLabel.string = String(vm.score.total);

    // 统计
    if (this.statTimeLabel) this.statTimeLabel.string = `${vm.stats.elapsed}s`;
    if (this.statKillLabel) this.statKillLabel.string = String(vm.stats.kills);
    if (this.statGrazeLabel) this.statGrazeLabel.string = String(vm.stats.graze);
    if (this.statDamageLabel) this.statDamageLabel.string = String(vm.stats.damageTaken);

    // 奖励
    if (this.rewardRoot) this.rewardRoot.active = vm.rewards !== null;
    if (vm.rewards) {
      if (this.rewardCoinLabel) this.rewardCoinLabel.string = `+${vm.rewards.starCoin}`;
      if (this.rewardAlloyLabel) this.rewardAlloyLabel.string = `+${vm.rewards.alloy}`;
      if (this.rewardCrystalLabel) this.rewardCrystalLabel.string = `+${vm.rewards.crystal}`;
    }
  }

  /** 关闭面板 */
  close(): void {
    this.pending = null;
    this.showing = false;
    if (this.panelRoot) this.panelRoot.active = false;
  }
}
