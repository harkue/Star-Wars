import { describe, expect, it } from 'vitest';
import {
  TUTORIAL_STEPS,
  Tutorial,
  createTutorialState,
} from '../src/core/stage/tutorial.ts';

describe('新手引导步骤表（PRD §6.9）', () => {
  it('共 6 步', () => {
    expect(TUTORIAL_STEPS).toHaveLength(6);
  });

  it('每步都有文案与完成条件', () => {
    for (const s of TUTORIAL_STEPS) {
      expect(s.text.length).toBeGreaterThan(0);
      expect(s.complete).toBeTruthy();
      expect(s.skippable).toBe(true);
    }
  });

  it('步骤 ID 唯一', () => {
    const ids = TUTORIAL_STEPS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('覆盖 PRD 要求的 5 个引导环节', () => {
    const conditions = TUTORIAL_STEPS.map((s) => s.complete);
    expect(conditions).toContain('move');
    expect(conditions).toContain('kill');
    expect(conditions).toContain('graze');
    expect(conditions).toContain('skill');
    expect(conditions).toContain('boss_phase');
  });

  it('高亮区域为 0–1 的比例矩形', () => {
    for (const s of TUTORIAL_STEPS) {
      if (!s.highlight) continue;
      expect(s.highlight.x).toBeGreaterThanOrEqual(0);
      expect(s.highlight.y).toBeGreaterThanOrEqual(0);
      expect(s.highlight.x + s.highlight.w).toBeLessThanOrEqual(1.0001);
      expect(s.highlight.y + s.highlight.h).toBeLessThanOrEqual(1.0001);
    }
  });
});

describe('引导触发与推进', () => {
  it('关卡开始触发第一步', () => {
    const t = new Tutorial();
    const step = t.trigger('stage_start');
    expect(step?.id).toBe('move');
    expect(t.active).toBe(true);
  });

  it('引导中不切换到其他步骤', () => {
    const t = new Tutorial();
    t.trigger('stage_start');
    const second = t.trigger('after_enemy_spawn');
    expect(second).toBeNull();
    expect(t.currentStep?.id).toBe('move');
  });

  it('完成条件匹配才推进', () => {
    const t = new Tutorial();
    t.trigger('stage_start');
    expect(t.reportAction('kill')).toBe(false);
    expect(t.currentStep?.id).toBe('move');
    expect(t.reportAction('move')).toBe(true);
  });

  it('完成一步后进入下一步', () => {
    const t = new Tutorial();
    t.trigger('stage_start');
    t.reportAction('move');
    expect(t.currentStep?.id).toBe('auto_fire');
    // 第 2 步完成条件是击破敌人
    expect(t.reportAction('kill')).toBe(true);
    expect(t.currentStep?.id).not.toBe('auto_fire');
  });

  it('自动型步骤（仅提示）无需上报行为即可通过', () => {
    const t = new Tutorial();
    // elite 步骤的完成条件是 auto
    t.trigger('stage_start');
    t.reportAction('move');
    t.reportAction('kill');
    expect(t.currentStep?.id).toBe('graze');
    t.reportAction('graze');
    // 接下来是 elite（auto 型）
    expect(t.currentStep?.id).toBe('elite');
  });

  it('全部完成后标记 completed', () => {
    const t = new Tutorial();
    for (const s of TUTORIAL_STEPS) {
      t.trigger(s.trigger);
      t.reportAction(s.complete);
    }
    expect(t.snapshot.completed).toBe(true);
    expect(t.active).toBe(false);
    expect(t.currentStep).toBeNull();
  });

  it('未触发的步骤不影响完成状态', () => {
    const t = new Tutorial();
    t.trigger('stage_start');
    t.reportAction('move');
    expect(t.snapshot.completed).toBe(false);
  });
});

describe('跳过与重看（PRD §6.9）', () => {
  it('跳过后不再触发', () => {
    const t = new Tutorial();
    t.trigger('stage_start');
    t.skip();
    expect(t.active).toBe(false);
    expect(t.trigger('stage_start')).toBeNull();
  });

  it('跳过后上报行为无效', () => {
    const t = new Tutorial();
    t.trigger('stage_start');
    t.skip();
    expect(t.reportAction('move')).toBe(false);
  });

  it('可重看：restart 后恢复引导', () => {
    const t = new Tutorial();
    t.trigger('stage_start');
    t.skip();
    t.restart();
    expect(t.active).toBe(false);
    const step = t.trigger('stage_start');
    expect(step?.id).toBe('move');
  });

  it('重看不影响已完成的通关进度', () => {
    const state = createTutorialState();
    state.completed = true;
    const t = new Tutorial(state);
    t.restart();
    expect(t.snapshot.completed).toBe(false);
    // 引导状态与关卡进度相互独立（由调用方保证）
  });
});

describe('Boss 引导判定', () => {
  it('Boss 关触发 Boss 前引导', () => {
    const bossStage = {
      id: '1-5',
      name: '小行星带',
      region: 'solar' as const,
      objective: { type: 'exterminate' as const, params: {} },
      waves: [],
      timeLimit: null,
      difficultyKey: 'boss_1_5',
      backgroundLocation: 'asteroid',
      starConditions: [],
      hasBoss: true,
    };
    expect(Tutorial.shouldTriggerBeforeBoss(bossStage)).toBe(true);
  });

  it('普通关不触发', () => {
    const normalStage = {
      id: '1-1',
      name: '金星轨道',
      region: 'solar' as const,
      objective: { type: 'exterminate' as const, params: {} },
      waves: [],
      timeLimit: null,
      difficultyKey: 'solar_1_2',
      backgroundLocation: 'venus',
      starConditions: [],
      hasBoss: false,
    };
    expect(Tutorial.shouldTriggerBeforeBoss(normalStage)).toBe(false);
  });
});
