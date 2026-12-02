/**
 * 签到与每日挑战界面组件（Cocos）
 * PRD §18 签到与每日挑战。
 *
 * 与试玩页（web/）保持一致的信息结构：
 * - 签到：28 格奖励表、今日状态、连续天数、补签入口
 * - 每日挑战：3 个任务、难度档位、连续达成天数
 */
import { _decorator, Component, Node, Label, Sprite } from 'cc';
import type { SignInStatus } from '../../../src/core/stage/signin.ts';
import type { DailyChallengeState } from '../../../src/core/stage/daily-challenge.ts';

const { ccclass, property } = _decorator;

/** 签到格 */
@ccclass('SignInCell')
export class SignInCell extends Component {
  @property(Label) dayLabel: Label | null = null;
  @property(Label) rewardLabel: Label | null = null;
  @property(Sprite) iconSprite: Sprite | null = null;
  @property(Node) claimedMark: Node | null = null;
  @property(Node) todayMark: Node | null = null;
  @property(Node) lockedOverlay: Node | null = null;

  /** 绑定 */
  bind(
    day: number,
    reward: { starCoin: number; alloy: number; crystal: number; skinShard: number; sweepTicket: number },
    claimed: boolean,
    isToday: boolean,
  ): void {
    if (this.dayLabel) this.dayLabel.string = String(day);

    if (this.rewardLabel) {
      const parts: string[] = [];
      if (reward.starCoin) parts.push(`币${reward.starCoin}`);
      if (reward.alloy) parts.push(`金${reward.alloy}`);
      if (reward.crystal) parts.push(`晶${reward.crystal}`);
      if (reward.skinShard) parts.push(`碎${reward.skinShard}`);
      if (reward.sweepTicket) parts.push(`券${reward.sweepTicket}`);
      this.rewardLabel.string = parts.join(' ');
    }

    if (this.claimedMark) this.claimedMark.active = claimed;
    if (this.todayMark) this.todayMark.active = isToday;
    if (this.lockedOverlay) this.lockedOverlay.active = day > 28;
  }
}

/** 每日挑战任务 */
@ccclass('DailyTaskItem')
export class DailyTaskItem extends Component {
  @property(Label) titleLabel: Label | null = null;
  @property(Label) progressLabel: Label | null = null;
  @property(Label) rewardLabel: Label | null = null;
  @property(Node) completedMark: Node | null = null;
  @property(Node) claimButton: Node | null = null;

  /** 绑定 */
  bind(task: {
    id: string;
    title: string;
    progress: number;
    threshold: number;
    completed: boolean;
    claimed: boolean;
    rewards: { starCoin: number; alloy: number; crystal: number; skinShard: number };
  }): void {
    if (this.titleLabel) this.titleLabel.string = task.title;
    if (this.progressLabel) {
      this.progressLabel.string = `${Math.min(task.progress, task.threshold)}/${task.threshold}`;
    }
    if (this.rewardLabel) {
      const parts: string[] = [];
      if (task.rewards.starCoin) parts.push(`币${task.rewards.starCoin}`);
      if (task.rewards.alloy) parts.push(`金${task.rewards.alloy}`);
      if (task.rewards.crystal) parts.push(`晶${task.rewards.crystal}`);
      if (task.rewards.skinShard) parts.push(`碎${task.rewards.skinShard}`);
      this.rewardLabel.string = parts.join(' ');
    }
    if (this.completedMark) this.completedMark.active = task.completed;
    if (this.claimButton) {
      // 未完成不可领；完成未领才显示领取按钮
      this.claimButton.active = task.completed && !task.claimed;
    }
  }
}

@ccclass('SignInView')
export class SignInView extends Component {
  /** 模式：signin = 签到，daily = 每日挑战 */
  @property
  mode: 'signin' | 'daily' = 'signin';

  // ── 签到 ──
  @property(Node) signinRoot: Node | null = null;
  @property(Node) cellContainer: Node | null = null;
  @property(Node) cellTemplate: Node | null = null;
  @property(Label) streakLabel: Label | null = null;
  @property(Label) todayLabel: Label | null = null;
  @property(Node) claimButton: Node | null = null;
  @property(Node) makeupButton: Node | null = null;

  // ── 每日挑战 ──
  @property(Node) dailyRoot: Node | null = null;
  @property(Node) taskContainer: Node | null = null;
  @property(Node) taskTemplate: Node | null = null;
  @property(Label) tierLabel: Label | null = null;
  @property(Label) dailyStreakLabel: Label | null = null;

  // ── 运行时 ──
  private cells: SignInCell[] = [];
  private tasks: DailyTaskItem[] = [];

  override onLoad(): void {
    this.cells = [];
    this.tasks = [];
  }

  /** 刷新签到界面 */
  renderSignIn(status: SignInStatus): void {
    if (this.signinRoot) this.signinRoot.active = this.mode === 'signin';

    if (this.streakLabel) {
      this.streakLabel.string = status.streakBroken ? '已断签' : `连续 ${status.streakDays} 天`;
    }
    if (this.todayLabel) {
      this.todayLabel.string = `今日第 ${status.todayDay} 天`;
    }
    if (this.claimButton) {
      this.claimButton.active = !status.claimedToday;
    }
    if (this.makeupButton) {
      this.makeupButton.active = status.canMakeup;
    }

    // 28 格
    if (this.cellContainer && this.cellTemplate) {
      while (this.cells.length < status.rewards.length) {
        const node = this.cellTemplate.clone();
        if (!node) break;
        node.active = true;
        this.cellContainer.addChild(node);
        const cell = node.getComponent(SignInCell);
        if (cell) this.cells.push(cell);
      }
      status.rewards.forEach((reward, i) => {
        const day = i + 1;
        const claimed = day < status.todayDay || (day === status.todayDay && status.claimedToday);
        this.cells[i]?.bind(day, reward, claimed, day === status.todayDay);
      });
    }
  }

  /** 刷新每日挑战界面 */
  renderDaily(state: DailyChallengeState): void {
    if (this.dailyRoot) this.dailyRoot.active = this.mode === 'daily';

    if (this.tierLabel) this.tierLabel.string = `难度 ${state.tier} 档`;
    if (this.dailyStreakLabel) {
      this.dailyStreakLabel.string = `连续全达成 ${state.perfectStreak} 天`;
    }

    if (this.taskContainer && this.taskTemplate) {
      while (this.tasks.length < state.tasks.length) {
        const node = this.taskTemplate.clone();
        if (!node) break;
        node.active = true;
        this.taskContainer.addChild(node);
        const item = node.getComponent(DailyTaskItem);
        if (item) this.tasks.push(item);
      }
      state.tasks.forEach((task, i) => this.tasks[i]?.bind(task));
    }
  }

  /** 取某个任务节点（供点击事件绑定） */
  getTaskNode(index: number): Node | null {
    return this.tasks[index]?.node ?? null;
  }
}
