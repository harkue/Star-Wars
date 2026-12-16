/**
 * 设置界面组件（Cocos）
 * PRD §10 设置系统。
 *
 * 信息结构与试玩页（web/）保持一致：
 * - 画质（低/中/高，循环切换）
 * - 帧率上限（30/60）
 * - 震动反馈 / 左手模式 开关
 * - 音乐 / 音效 / 告警 音量滑条（ProgressBar）
 * - 辅助瞄准（0–3 档）
 * - 重看新手引导按钮
 *
 * 交互说明：控件事件由编辑器连线；视图侧提供 cycleQuality/setFps/
 * toggleVibration 等便捷方法更新视觉并回调 onChanged，
 * GameApp 层在 onChanged 中调用 appFlow.updateSettings。
 */
import { _decorator, Component, Node, Label, ProgressBar } from 'cc';
import type { SaveSettings } from '../../../src/core/save/index.ts';

const { ccclass, property } = _decorator;

/** 画质档位（循环顺序） */
const QUALITY_ORDER: SaveSettings['quality'][] = ['low', 'medium', 'high'];
const QUALITY_LABELS: Record<SaveSettings['quality'], string> = {
  low: '低',
  medium: '中',
  high: '高',
};

/** 辅助瞄准档位说明 */
const AIM_LABELS = ['关闭', '轻微', '标准', '强力'];

@ccclass('SettingsView')
export class SettingsView extends Component {
  // ── 画质 ──
  @property(Label) qualityLabel: Label | null = null;
  @property(Node) qualityPrevButton: Node | null = null;
  @property(Node) qualityNextButton: Node | null = null;

  // ── 帧率 ──
  @property(Label) fpsLabel: Label | null = null;
  @property(Node) fps30Button: Node | null = null;
  @property(Node) fps60Button: Node | null = null;

  // ── 开关 ──
  @property(Node) vibrationToggle: Node | null = null;
  @property(Label) vibrationLabel: Label | null = null;
  @property(Node) handedToggle: Node | null = null;
  @property(Label) handedLabel: Label | null = null;

  // ── 音量（ProgressBar 0–1） ──
  @property(ProgressBar) musicBar: ProgressBar | null = null;
  @property(Label) musicValueLabel: Label | null = null;
  @property(ProgressBar) sfxBar: ProgressBar | null = null;
  @property(Label) sfxValueLabel: Label | null = null;
  @property(ProgressBar) alarmBar: ProgressBar | null = null;
  @property(Label) alarmValueLabel: Label | null = null;

  // ── 辅助瞄准 ──
  @property(ProgressBar) aimBar: ProgressBar | null = null;
  @property(Label) aimValueLabel: Label | null = null;
  @property(Node) aimPrevButton: Node | null = null;
  @property(Node) aimNextButton: Node | null = null;

  // ── 其他 ──
  @property(Node) restartTutorialButton: Node | null = null;
  /** V5.0 A2：兑换码入口（对齐 Web V4.1.7，主菜单不再暴露入口） */
  @property(Node) redeemEntryButton: Node | null = null;
  @property(Label) messageLabel: Label | null = null;

  // ── 运行时 ──
  private current: SaveSettings | null = null;
  private messageTimer = 0;

  /** 数值变更回调（GameApp 层注入，签名对齐 appFlow.updateSettings） */
  onChanged: ((patch: Partial<SaveSettings>) => void) | null = null;
  /** 重看新手引导回调 */
  onRestartTutorial: (() => void) | null = null;
  /** V5.0 A2：兑换码入口回调（由 GameApp 注入，跳转 redeem 界面） */
  onOpenRedeem: (() => void) | null = null;

  override onLoad(): void {
    this.current = null;
  }

  override update(dt: number): void {
    if (this.messageTimer > 0) {
      this.messageTimer -= dt;
      if (this.messageTimer <= 0 && this.messageLabel) {
        this.messageLabel.string = '';
      }
    }
  }

  /** 刷新全部设置显示 */
  render(settings: SaveSettings): void {
    this.current = { ...settings };

    if (this.qualityLabel) {
      this.qualityLabel.string = QUALITY_LABELS[settings.quality];
    }
    if (this.fpsLabel) this.fpsLabel.string = `${settings.maxFps} FPS`;
    if (this.fps30Button) this.fps30Button.active = settings.maxFps !== 30;
    if (this.fps60Button) this.fps60Button.active = settings.maxFps !== 60;

    if (this.vibrationToggle) this.vibrationToggle.active = settings.vibration;
    if (this.vibrationLabel) {
      this.vibrationLabel.string = settings.vibration ? '开' : '关';
    }
    if (this.handedToggle) this.handedToggle.active = settings.leftHanded;
    if (this.handedLabel) {
      this.handedLabel.string = settings.leftHanded ? '左手' : '右手';
    }

    this.setBar(this.musicBar, this.musicValueLabel, settings.musicVolume);
    this.setBar(this.sfxBar, this.sfxValueLabel, settings.sfxVolume);
    this.setBar(this.alarmBar, this.alarmValueLabel, settings.alarmVolume);

    const aimLevel = Math.round(settings.aimAssist * 3);
    if (this.aimBar) this.aimBar.progress = settings.aimAssist;
    if (this.aimValueLabel) {
      this.aimValueLabel.string = AIM_LABELS[aimLevel] ?? String(settings.aimAssist);
    }
  }

  /** 画质循环切换（dir = +1 下一档 / -1 上一档） */
  cycleQuality(dir: 1 | -1): void {
    if (!this.current) return;
    const idx = QUALITY_ORDER.indexOf(this.current.quality);
    const next = QUALITY_ORDER[(idx + dir + QUALITY_ORDER.length) % QUALITY_ORDER.length]!;
    this.applyAndRefresh({ quality: next });
  }

  /** 设置帧率上限 */
  setFps(fps: 30 | 60): void {
    if (!this.current) return;
    this.applyAndRefresh({ maxFps: fps });
  }

  /** 切换震动反馈 */
  toggleVibration(): void {
    if (!this.current) return;
    this.applyAndRefresh({ vibration: !this.current.vibration });
  }

  /** 切换左手模式 */
  toggleLeftHanded(): void {
    if (!this.current) return;
    this.applyAndRefresh({ leftHanded: !this.current.leftHanded });
  }

  /** 设置音乐音量（0–1） */
  setMusicVolume(v: number): void {
    this.applyAndRefresh({ musicVolume: clamp01(v) });
  }

  /** 设置音效音量（0–1） */
  setSfxVolume(v: number): void {
    this.applyAndRefresh({ sfxVolume: clamp01(v) });
  }

  /** 设置告警音量（0–1） */
  setAlarmVolume(v: number): void {
    this.applyAndRefresh({ alarmVolume: clamp01(v) });
  }

  /** 辅助瞄准档位循环（dir = +1 / -1） */
  cycleAimAssist(dir: 1 | -1): void {
    if (!this.current) return;
    const level = clamp(Math.round(this.current.aimAssist * 3) + dir, 0, 3);
    this.applyAndRefresh({ aimAssist: level / 3 });
  }

  /** 触发重看新手引导 */
  restartTutorial(): void {
    this.onRestartTutorial?.();
  }

  /** V5.0 A2：从设置界面进入兑换码 */
  openRedeem(): void {
    this.onOpenRedeem?.();
  }

  /** 显示提示 */
  showMessage(text: string): void {
    if (this.messageLabel) this.messageLabel.string = text;
    this.messageTimer = 3;
  }

  // ── 编辑器连线便捷入口（clickEvents 无法携带方向参数） ──

  /** 画质上一档 */
  onQualityPrev(): void {
    this.cycleQuality(-1);
  }

  /** 画质下一档 */
  onQualityNext(): void {
    this.cycleQuality(1);
  }

  /** 帧率 30 FPS */
  onFps30(): void {
    this.setFps(30);
  }

  /** 帧率 60 FPS */
  onFps60(): void {
    this.setFps(60);
  }

  /** 辅助瞄准上一档 */
  onAimPrev(): void {
    this.cycleAimAssist(-1);
  }

  /** 辅助瞄准下一档 */
  onAimNext(): void {
    this.cycleAimAssist(1);
  }

  // ── 内部 ──

  private applyAndRefresh(patch: Partial<SaveSettings>): void {
    if (!this.current) return;
    this.current = { ...this.current, ...patch };
    this.render(this.current);
    this.onChanged?.(patch);
  }

  private setBar(bar: ProgressBar | null, label: Label | null, value: number): void {
    if (bar) bar.progress = value;
    if (label) label.string = `${Math.round(value * 100)}%`;
  }
}

function clamp01(v: number): number {
  return clamp(v, 0, 1);
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}
