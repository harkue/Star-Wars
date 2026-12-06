/**
 * 兑换码界面组件（Cocos）
 * PRD §12.3 兑换码系统。
 *
 * 信息结构与试玩页（web/）保持一致：
 * - 兑换码输入区 + 兑换按钮
 * - 结果提示
 * - 兑换记录列表
 *
 * 交互说明：Cocos 输入框组件（编辑器内添加）通过 setCode 同步文本，
 * 兑换按钮点击事件由编辑器连线到 GameApp 层；GameApp 调用 appFlow.redeem
 * 后把 PurchaseResult 回传给 showMessage。
 */
import { _decorator, Component, Node, Label } from 'cc';
import type { PurchaseResult } from '../../../src/core/shop/index.ts';

const { ccclass, property } = _decorator;

/** 单条兑换记录 */
@ccclass('RedeemHistoryItem')
export class RedeemHistoryItem extends Component {
  @property(Label) codeLabel: Label | null = null;
  @property(Label) rewardLabel: Label | null = null;
  @property(Label) timeLabel: Label | null = null;

  /** 绑定 */
  bind(entry: { code: string; rewardText: string; timeText: string }): void {
    if (this.codeLabel) this.codeLabel.string = entry.code;
    if (this.rewardLabel) this.rewardLabel.string = entry.rewardText;
    if (this.timeLabel) this.timeLabel.string = entry.timeText;
  }
}

@ccclass('RedeemView')
export class RedeemView extends Component {
  // ── 输入区 ──
  @property(Label) codeLabel: Label | null = null;
  @property(Node) redeemButton: Node | null = null;

  // ── 结果提示 ──
  @property(Label) messageLabel: Label | null = null;

  // ── 兑换记录 ──
  @property(Node) historyRoot: Node | null = null;
  @property(Node) historyTemplate: Node | null = null;
  @property(Node) emptyNode: Node | null = null;

  // ── 运行时 ──
  private items: RedeemHistoryItem[] = [];
  private code = '';
  private messageTimer = 0;

  override onLoad(): void {
    this.items = [];
  }

  override update(dt: number): void {
    if (this.messageTimer > 0) {
      this.messageTimer -= dt;
      if (this.messageTimer <= 0 && this.messageLabel) {
        this.messageLabel.string = '';
      }
    }
  }

  /** 同步输入框文本（编辑器内由输入组件的回调调用） */
  setCode(code: string): void {
    this.code = code.trim();
    if (this.codeLabel) this.codeLabel.string = this.code;
  }

  /** 当前输入的兑换码（供 GameApp 层读取） */
  get inputCode(): string {
    return this.code;
  }

  /** 刷新兑换记录 */
  render(
    history: { code: string; rewardText: string; timeText: string }[],
    currencies?: { starCoin: number; alloy: number; crystal: number; skinShard: number },
  ): void {
    // 空态
    if (this.emptyNode) this.emptyNode.active = history.length === 0;

    // 按需克隆记录节点
    if (this.historyRoot && this.historyTemplate) {
      while (this.items.length < history.length) {
        const node = this.historyTemplate.clone();
        if (!node) break;
        node.active = true;
        this.historyRoot.addChild(node);
        const item = node.getComponent(RedeemHistoryItem);
        if (item) this.items.push(item);
      }
      for (let i = history.length; i < this.items.length; i++) {
        this.items[i]!.node.active = false;
      }
    }

    history.forEach((entry, i) => {
      this.items[i]?.bind(entry);
    });

    // 兑换成功后刷新货币显示（可选）
    void currencies;
  }

  /** 显示兑换结果（GameApp 层在回调后调用） */
  showMessage(result: PurchaseResult): void {
    const text = result.success ? '兑换成功，奖励已入账' : (result.error ?? '兑换失败');
    if (this.messageLabel) this.messageLabel.string = text;
    this.messageTimer = 3;
  }

  /** 取某条记录节点（供编辑器连线） */
  getHistoryNode(index: number): Node | null {
    return this.items[index]?.node ?? null;
  }
}
