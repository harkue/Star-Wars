/**
 * 新手引导
 * PRD §6.9 新手引导（MVP 必做 / V1.0 上线质量门槛）。
 *
 * 设计：
 * - 分步引导：每一步有触发时机与完成条件，完成才推进
 * - 可随时跳过；跳过后在设置中可重看（重看为独立教学关，不影响进度）
 * - 文案与高亮区域配置化（JSON），不硬编码
 */
import type { StageConfig } from '../types.ts';

/** 引导步骤定义 */
export interface TutorialStep {
  id: string;
  /** 触发时机 */
  trigger:
    | 'stage_start' // 关卡开始
    | 'after_enemy_spawn' // 首个敌人生成后
    | 'after_first_kill' // 首次击破后
    | 'before_stage_2' // 接近第 2 关
    | 'before_boss'; // Boss 战前
  /** 引导文案 */
  text: string;
  /** 完成条件 */
  complete:
    | 'move' // 完成一次拖动位移
    | 'kill' // 击破 1 个敌人
    | 'graze' // 完成 1 次擦弹
    | 'skill' // 释放 1 次技能
    | 'boss_phase' // Boss 进入二阶段
    | 'auto'; // 自动推进（仅提示）
  /** 高亮区域（相对屏幕的比例矩形），空表示不高亮 */
  highlight?: { x: number; y: number; w: number; h: number };
  /** 是否允许跳过 */
  skippable: boolean;
}

/** 引导步骤表（PRD §6.9） */
export const TUTORIAL_STEPS: readonly TutorialStep[] = [
  {
    id: 'move',
    trigger: 'stage_start',
    text: '按住并拖动屏幕移动你的星舰',
    complete: 'move',
    highlight: { x: 0.2, y: 0.6, w: 0.6, h: 0.3 },
    skippable: true,
  },
  {
    id: 'auto_fire',
    trigger: 'after_first_kill',
    text: '武器会自动开火，专心躲避弹幕',
    complete: 'kill',
    skippable: true,
  },
  {
    id: 'graze',
    trigger: 'after_enemy_spawn',
    text: '贴近子弹可以擦弹得分',
    complete: 'graze',
    skippable: true,
  },
  {
    id: 'elite',
    trigger: 'after_enemy_spawn',
    text: '红色敌人伤害更高，注意预警闪光',
    complete: 'auto',
    skippable: true,
  },
  {
    id: 'skill',
    trigger: 'before_stage_2',
    text: '点击右下角释放你的舰船技能',
    complete: 'skill',
    highlight: { x: 0.75, y: 0.75, w: 0.2, h: 0.2 },
    skippable: true,
  },
  {
    id: 'boss',
    trigger: 'before_boss',
    text: '击败 Boss 即可通关，注意它的弹幕阶段',
    complete: 'boss_phase',
    skippable: true,
  },
];

/** 引导状态 */
export interface TutorialState {
  /** 是否已跳过（跳过后不再自动触发） */
  skipped: boolean;
  /** 是否已完整看过一遍 */
  completed: boolean;
  /** 当前步骤索引，-1 表示未开始 */
  currentIndex: number;
}

/** 创建初始状态 */
export function createTutorialState(): TutorialState {
  return { skipped: false, completed: false, currentIndex: -1 };
}

/** 引导运行时 */
export class Tutorial {
  private state: TutorialState;
  private readonly steps: readonly TutorialStep[];

  constructor(state: TutorialState = createTutorialState(), steps: readonly TutorialStep[] = TUTORIAL_STEPS) {
    this.state = state;
    this.steps = steps;
  }

  /** 当前状态 */
  get snapshot(): TutorialState {
    return this.state;
  }

  /** 当前步骤 */
  get currentStep(): TutorialStep | null {
    if (this.state.currentIndex < 0) return null;
    return this.steps[this.state.currentIndex] ?? null;
  }

  /** 是否正在引导中 */
  get active(): boolean {
    return !this.state.skipped && !this.state.completed && this.currentStep !== null;
  }

  /**
   * 触发引导
   *
   * 语义：按**顺序**激活下一个步骤 —— 只有「当前步骤之后的第一个未完成步骤」
   * 且其触发时机匹配时才会被激活。已激活的步骤不会被打断。
   *
   * @param trigger 触发时机
   * @returns 若有新步骤被激活返回该步骤，否则 null
   */
  trigger(trigger: TutorialStep['trigger']): TutorialStep | null {
    if (this.state.skipped || this.state.completed) return null;
    // 已在引导中，不切换
    if (this.active) return null;

    // 从当前位置往后找第一个未完成步骤
    const start = this.state.currentIndex < 0 ? 0 : this.state.currentIndex + 1;
    for (let i = start; i < this.steps.length; i++) {
      const step = this.steps[i]!;
      if (step.trigger === trigger) {
        this.state.currentIndex = i;
        return step;
      }
    }
    return null;
  }

  /**
   * 上报玩家行为，推进步骤
   * @param action 完成条件类型
   * @returns 若步骤被完成返回 true
   */
  reportAction(action: TutorialStep['complete']): boolean {
    const step = this.currentStep;
    if (!step) return false;
    if (step.complete !== action) return false;

    // 完成当前步骤，推进到下一步
    this.state.currentIndex += 1;
    if (this.state.currentIndex >= this.steps.length) {
      this.state.currentIndex = -1;
      this.state.completed = true;
    }
    return true;
  }

  /** 跳过引导 */
  skip(): void {
    this.state.skipped = true;
    this.state.currentIndex = -1;
  }

  /** 重看引导（设置中触发，不影响进度） */
  restart(): void {
    this.state.skipped = false;
    this.state.completed = false;
    this.state.currentIndex = -1;
  }

  /**
   * 根据关卡判断是否应触发 Boss 前引导
   * @param stage 当前关卡
   */
  static shouldTriggerBeforeBoss(stage: StageConfig): boolean {
    return stage.hasBoss;
  }
}
