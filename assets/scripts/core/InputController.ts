/**
 * 输入控制器
 * PRD §6.1：拖拽屏幕任意位置（相对位移模式）+ 虚拟摇杆（可切换）。
 *
 * 本组件把触摸/鼠标事件转换为 BattleInput，由 GameApp 每帧采样。
 */
import { _decorator, Component, EventTouch, Node, input, Input, view, getView } from 'cc';
import type { Vec2 } from '../../../src/core/battle/math.ts';
import type { BattleInput } from '../../../src/core/battle/world.ts';

const { ccclass, property } = _decorator;

/** 输入模式 */
export type InputMode = 'drag' | 'joystick';

@ccclass('InputController')
export class InputController extends Component {
  /** 输入模式（可在设置中切换） */
  @property
  mode: InputMode = 'drag';

  /** 虚拟摇杆根节点（joystick 模式必需） */
  @property(Node) joystickRoot: Node | null = null;

  /** 技能按钮节点 */
  @property(Node) skillButton: Node | null = null;

  /** 触摸开始时的锚点（相对位移模式） */
  private dragAnchor: Vec2 = { x: 0, y: 0 };
  private dragCurrent: Vec2 = { x: 0, y: 0 };
  private dragging = false;

  /** 摇杆向量 */
  private joystickVec: Vec2 = { x: 0, y: 0 };

  /** 技能按下标记 */
  private skillQueued = false;

  /** 屏幕尺寸（用于把像素位移归一化到逻辑坐标） */
  private screenScale = 1;

  override onLoad(): void {
    if (this.joystickRoot) this.joystickRoot.active = false;
    input.on(Input.EventType.TOUCH_START, this.onTouchStart, this);
    input.on(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
    input.on(Input.EventType.TOUCH_END, this.onTouchEnd, this);
    input.on(Input.EventType.TOUCH_CANCEL, this.onTouchEnd, this);
  }

  override onDestroy(): void {
    input.off(Input.EventType.TOUCH_START, this.onTouchStart, this);
    input.off(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
    input.off(Input.EventType.TOUCH_END, this.onTouchEnd, this);
    input.off(Input.EventType.TOUCH_CANCEL, this.onTouchEnd, this);
  }

  /**
   * 设置拖拽灵敏度系数
   * 把物理像素位移换算到逻辑像素（逻辑分辨率宽度固定 1080）
   * @param logicalWidth 逻辑分辨率宽度（1080）
   */
  setScreenScale(logicalWidth: number): void {
    this.screenScale = logicalWidth / Math.max(1, this.getPhysicalWidth());
  }

  private getPhysicalWidth(): number {
    // 用视图的物理像素宽度换算
    const view = getView();
    return view?.getFrameSizeInPixels().width ?? 1080;
  }

  /**
   * 拖拽距离 → 移动向量换算的满速距离（逻辑像素，逻辑宽度固定 1080）。
   * 与 Web 端 web/main.ts 的 MAX_DRAG 保持一致（双端输入手感统一）。
   * 历史上 maxDrag=220 距离钳制过严，玩家难以飞越屏幕上半部；
   * 现放宽到 540（= 屏幕半宽，约 1.5s 全速位移）。
   */
  static readonly MAX_DRAG = 540;

  /** 采样当前输入 */
  sample(): BattleInput {
    let moveX = 0;
    let moveY = 0;

    if (this.mode === 'joystick' && this.joystickVec) {
      moveX = this.joystickVec.x;
      moveY = this.joystickVec.y;
    } else if (this.dragging) {
      // 相对位移：手指移动多少，舰船就移动多少（缩放到逻辑像素）
      const dx = (this.dragCurrent.x - this.dragAnchor.x) * this.screenScale;
      const dy = (this.dragCurrent.y - this.dragAnchor.y) * this.screenScale;
      const len = Math.hypot(dx, dy);
      const maxDrag = InputController.MAX_DRAG;
      if (len > 0) {
        const clamped = Math.min(len, maxDrag);
        moveX = (dx / len) * (clamped / maxDrag);
        moveY = (dy / len) * (clamped / maxDrag);
      }
    }

    const skillPressed = this.skillQueued;
    this.skillQueued = false;
    return { moveX, moveY, skillPressed };
  }

  // ── 触摸事件 ──

  private onTouchStart(event: EventTouch): void {
    if (this.mode === 'drag') {
      const p = event.getUILocation();
      this.dragAnchor = { x: p.x, y: p.y };
      this.dragCurrent = { x: p.x, y: p.y };
      this.dragging = true;
    }
  }

  private onTouchMove(event: EventTouch): void {
    if (this.mode === 'drag' && this.dragging) {
      const p = event.getUILocation();
      this.dragCurrent = { x: p.x, y: p.y };
    }
  }

  private onTouchEnd(): void {
    this.dragging = false;
  }

  /** 由技能按钮的 click 事件调用 */
  queueSkill(): void {
    this.skillQueued = true;
  }

  /** 摇杆模式：由 Joystick 组件写入 */
  setJoystick(x: number, y: number): void {
    this.joystickVec = { x, y };
  }

  /** 切换输入模式 */
  setMode(mode: InputMode): void {
    this.mode = mode;
    if (this.joystickRoot) this.joystickRoot.active = mode === 'joystick';
    if (mode === 'joystick') {
      this.joystickVec = { x: 0, y: 0 };
    }
    this.dragging = false;
  }
}
