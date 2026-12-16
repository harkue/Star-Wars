/**
 * 签到与每日挑战界面组件（Cocos）
 * PRD §18 签到与每日挑战。
 *
 * 与试玩页（web/）保持一致的信息结构：
 * - 签到：28 格奖励表、今日状态、连续天数、补签入口
 * - 每日挑战：3 个任务、难度档位、连续达成天数
 */
import { _decorator, Component, Node, Label, instantiate } from 'cc';
import type { SignInStatus } from '../../../src/core/stage/signin.ts';
import type { DailyChallengeState, WeeklyChallengeState } from '../../../src/core/stage/daily-challenge.ts';
import { SignInCell } from './SignInCell.ts';
import { DailyTaskItem } from './DailyTaskItem.ts';

const { ccclass, property } = _decorator;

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

  // ── 周挑战（V3.0 E2） ──
  @property(Node) weeklyRoot: Node | null = null;
  @property(Label) weeklyTitleLabel: Label | null = null;
  @property(Label) weeklyDescLabel: Label | null = null;
  @property(Node) weeklyClaimButton: Node | null = null;

  /** 领取每日任务奖励回调（由宿主注入；参数为任务序号） */
  onClaimTask: ((index: number) => void) | null = null;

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
        const node = instantiate(this.cellTemplate);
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

  /**
   * 刷新每日挑战界面
   * @param weekly 周挑战状态（V3.0 E2），null 时隐藏周挑战区块
   */
  renderDaily(state: DailyChallengeState, weekly?: WeeklyChallengeState | null): void {
    if (this.dailyRoot) this.dailyRoot.active = this.mode === 'daily';

    if (this.tierLabel) this.tierLabel.string = `难度 ${state.tier} 档`;
    if (this.dailyStreakLabel) {
      this.dailyStreakLabel.string = `连续全达成 ${state.perfectStreak} 天`;
    }

    if (this.taskContainer && this.taskTemplate) {
      while (this.tasks.length < state.tasks.length) {
        const node = instantiate(this.taskTemplate);
        if (!node) break;
        node.active = true;
        this.taskContainer.addChild(node);
        const item = node.getComponent(DailyTaskItem);
        if (item) this.tasks.push(item);
      }
      state.tasks.forEach((task, i) => this.tasks[i]?.bind(task));
      // 任务领取按钮接线（克隆后补线；序号对应任务下标）
      this.tasks.forEach((item, i) => {
        if (item.claimButton) {
          item.claimButton.off('click');
          item.claimButton.on('click', () => this.onClaimTask?.(i));
        }
      });
    }

    // 周挑战区块（V3.0 E2）
    if (this.weeklyRoot) this.weeklyRoot.active = this.mode === 'daily' && !!weekly?.task;
    if (this.weeklyTitleLabel && weekly) {
      this.weeklyTitleLabel.string = `周挑战 · 连续 ${weekly.streak} 周`;
    }
    if (this.weeklyDescLabel && weekly?.task) {
      const wt = weekly.task;
      this.weeklyDescLabel.string = wt.completed
        ? `已完成：${wt.title}`
        : `进行中：${wt.title}（进度 ${wt.progress}/${wt.threshold}）`;
    }
    if (this.weeklyClaimButton) {
      // 未完成不可领；完成未领才显示领取按钮（点击由编辑器连线到 GameApp.claimWeekly）
      this.weeklyClaimButton.active = !!weekly?.task && weekly.task.completed && !weekly.claimed;
    }
  }

  /** 取某个任务节点（供点击事件绑定） */
  getTaskNode(index: number): Node | null {
    return this.tasks[index]?.node ?? null;
  }
}
