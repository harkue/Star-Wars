/**
 * V3.0 D1：活动主题装饰（PRD §12.3：背景替换 + 专属敌人配色 + 主题 BGM）
 * - themeForBattle 解析活动关卡 / baseStage 的活动主题
 * - 普通关卡与非活动期返回 null
 */
import { describe, expect, it } from 'vitest';
import { themeForBattle } from '../src/core/event/index.ts';

/** 星际庆典活动进行中（2027-01-01 ~ 2027-02-10） */
const ACTIVE_TIME = new Date('2027-01-15T00:00:00+08:00');
/** 活动尚未开始 */
const INACTIVE_TIME = new Date('2026-12-31T00:00:00+08:00');

describe('活动主题 · 战斗解析', () => {
  it('活动关卡返回所属活动主题', () => {
    const theme = themeForBattle('event_new_year_1', ACTIVE_TIME);
    expect(theme).not.toBeNull();
    expect(theme!.backgroundLocation).toBe('neptune');
    expect(theme!.bgmId).toBe('bgm_solar_battle');
    expect(theme!.enemySkin).toBe('festival');
    expect(theme!.playerSkin).toBe('festival');
  });

  it('baseStage（活动复用的普通关卡）也返回活动主题', () => {
    const theme = themeForBattle('1-7', ACTIVE_TIME);
    expect(theme).not.toBeNull();
    expect(theme!.enemySkin).toBe('festival');
  });

  it('普通关卡返回 null', () => {
    expect(themeForBattle('1-1', ACTIVE_TIME)).toBeNull();
  });

  it('非活动期返回 null', () => {
    expect(themeForBattle('event_new_year_1', INACTIVE_TIME)).toBeNull();
    expect(themeForBattle('1-7', INACTIVE_TIME)).toBeNull();
  });

  it('不同活动主题互不干扰', () => {
    // 新春节庆（2027-02-17 开始）未开始
    expect(themeForBattle('event_spring_1', ACTIVE_TIME)).toBeNull();
  });
});
