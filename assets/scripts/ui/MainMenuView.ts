/**
 * 主菜单界面组件
 * PRD §8 主菜单；PRD §15 MVP 交付清单。
 *
 * 数据来源：src/ui/view-models.ts 的 MainMenuViewModel（由 GameSession 提供）
 */
import {
  _decorator,
  Color,
  Component,
  Graphics,
  Label,
  Layers,
  Node,
  Sprite,
  ProgressBar,
  UITransform,
} from 'cc';
import type { MainMenuViewModel } from '../../../src/ui/view-models.ts';

const { ccclass, property } = _decorator;

@ccclass('MainMenuView')
export class MainMenuView extends Component {
  // ── 玩家信息 ──
  @property(Label) playerNameLabel: Label | null = null;
  @property(Label) totalScoreLabel: Label | null = null;
  @property(Label) starCountLabel: Label | null = null;
  @property(Label) progressLabel: Label | null = null;

  // ── 货币 ──
  @property(Label) starCoinLabel: Label | null = null;
  @property(Label) alloyLabel: Label | null = null;
  @property(Label) crystalLabel: Label | null = null;
  @property(Label) skinShardLabel: Label | null = null;
  @property(Label) sweepTicketLabel: Label | null = null;
  /** 体力（V3.0 A3，可选绑定） */
  @property(Label) staminaLabel: Label | null = null;

  // ── 当前舰船 ──
  @property(Node) currentShipNode: Node | null = null;
  @property(Sprite) currentShipSprite: Sprite | null = null;
  @property(Label) currentShipNameLabel: Label | null = null;

  // ── 继续游戏 ──
  @property(Node) continueButton: Node | null = null;
  @property(Label) continueStageNameLabel: Label | null = null;

  // ── 红点提示 ──
  @property(Node) shipRedDot: Node | null = null;
  @property(Node) signInRedDot: Node | null = null;

  // ── V4.0 F3：无尽生存入口 ──
  @property(Node) endlessButton: Node | null = null;
  @property(Label) endlessLockedLabel: Label | null = null;
  /** V4.0 F3：最高无尽分（解锁且有纪录时显示；可选绑定） */
  @property(Label) endlessBestLabel: Label | null = null;

  override onLoad(): void {
    // 一键搭建的 Main.scene 只有空节点；未绑定真实 UI 时给预览加一层可见占位，
    // 便于在 Cocos Creator 浏览器预览里确认组件已挂载、GameApp 正常运行。
    if (this.playerNameLabel || this.node.getChildByName('PreviewTitle')) return;
    this.createPreviewPlaceholder();
  }

  private createPreviewPlaceholder(): void {
    const background = new Node('PreviewBackground');
    background.layer = Layers.Enum.UI_2D;
    background.addComponent(UITransform).setContentSize(1080, 1920);
    const graphics = background.addComponent(Graphics);
    graphics.fillColor = new Color(8, 14, 32, 255);
    graphics.rect(-540, -960, 1080, 1920);
    graphics.fill();
    this.node.addChild(background);

    this.addPreviewLabel('PreviewTitle', '星际大战', 0, 520, 80, new Color(255, 214, 102, 255));
    this.addPreviewLabel(
      'PreviewSubtitle',
      'Cocos 预览占位界面 · 组件已挂载',
      0,
      420,
      34,
      new Color(127, 232, 255, 255),
    );
    const entries = ['闯关', '舰船坞', '商店', '签到', '活动', '设置'];
    entries.forEach((text, index) => {
      this.addPreviewLabel(`PreviewEntry_${index}`, text, 0, 240 - index * 90, 40, Color.WHITE);
    });
    this.addPreviewLabel(
      'PreviewHint',
      '真实 UI 需在编辑器中绑定 Label / Button / Sprite',
      0,
      -420,
      28,
      new Color(127, 146, 173, 255),
    );
  }

  private addPreviewLabel(
    name: string,
    text: string,
    x: number,
    y: number,
    fontSize: number,
    color: Color,
  ): void {
    const node = new Node(name);
    node.layer = Layers.Enum.UI_2D;
    node.addComponent(UITransform).setContentSize(900, fontSize + 24);
    node.setPosition(x, y, 0);
    const label = node.addComponent(Label);
    label.string = text;
    label.fontSize = fontSize;
    label.lineHeight = fontSize + 8;
    label.color = color;
    this.node.addChild(node);
  }

  /** 更新主菜单 */
  render(vm: MainMenuViewModel): void {
    if (this.playerNameLabel) this.playerNameLabel.string = vm.playerName;
    if (this.totalScoreLabel) {
      this.totalScoreLabel.string = vm.totalScore.toLocaleString();
    }
    if (this.starCountLabel) this.starCountLabel.string = String(vm.totalStars);
    if (this.progressLabel) {
      this.progressLabel.string = `${vm.clearedStages}/${vm.totalStages}`;
    }

    // 货币
    if (this.starCoinLabel) {
      this.starCoinLabel.string = vm.currencies.starCoin.toLocaleString();
    }
    if (this.alloyLabel) this.alloyLabel.string = String(vm.currencies.alloy);
    if (this.crystalLabel) this.crystalLabel.string = String(vm.currencies.crystal);
    if (this.skinShardLabel) {
      this.skinShardLabel.string = String(vm.currencies.skinShard);
    }
    if (this.sweepTicketLabel) {
      this.sweepTicketLabel.string = String(vm.currencies.sweepTicket);
    }
    if (this.staminaLabel) {
      this.staminaLabel.string = `${vm.stamina.current}/${vm.stamina.max}`;
    }

    // 当前舰船
    if (this.currentShipNode) {
      this.currentShipNode.active = vm.currentShip !== null;
    }
    if (vm.currentShip) {
      if (this.currentShipNameLabel) {
        this.currentShipNameLabel.string = vm.currentShip.name;
      }
      // 贴图由 BattleView 之外的资源加载器设置，此处仅记录 ID
      this.setShipSpriteId(vm.currentShip.id);
    }

    // 继续游戏按钮
    if (this.continueButton) {
      this.continueButton.active = vm.nextStage !== null;
    }
    if (vm.nextStage && this.continueStageNameLabel) {
      this.continueStageNameLabel.string = vm.nextStage.name;
    }

    // V4.0 F3：无尽入口（未解锁隐藏按钮并显示解锁提示）
    if (this.endlessButton) {
      this.endlessButton.active = vm.endlessUnlocked;
    }
    if (this.endlessLockedLabel) {
      this.endlessLockedLabel.string = vm.endlessUnlocked ? '' : '通关深空终章后解锁无尽生存';
      this.endlessLockedLabel.node.active = !vm.endlessUnlocked;
    }
    // V4.0 F3：主菜单展示最高无尽分
    if (this.endlessBestLabel) {
      const best = vm.endlessBest;
      this.endlessBestLabel.node.active = vm.endlessUnlocked && best !== null;
      if (vm.endlessUnlocked && best) {
        this.endlessBestLabel.string =
          `最高无尽分 ${best.score}（第 ${best.waves} 波 · 存活 ${best.elapsed}s · 击杀 ${best.kills}）`;
      }
    }

    // 红点
    if (this.shipRedDot) {
      this.shipRedDot.active = vm.pendingShipUnlocks > 0;
    }
  }

  /** 设置舰船贴图 ID（由资源加载器消费） */
  private setShipSpriteId(shipId: string): void {
    const view = this as unknown as { _shipSpriteId?: string };
    view._shipSpriteId = shipId;
  }

  /** 当前舰船贴图 ID（供资源加载器读取） */
  get shipSpriteId(): string | undefined {
    const view = this as unknown as { _shipSpriteId?: string };
    return view._shipSpriteId;
  }
}
