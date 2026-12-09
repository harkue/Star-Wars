/**
 * 舰船改装与升级
 * PRD §3.3 外观与自定义（改装槽）、§3.4 出战编队。
 *
 * 职责：把「基础舰船 + 升级等级 + 改装件」合成为**实际战斗属性**。
 * 战斗层只读取这里的产物，不关心加成是怎么来的。
 */
import type { ShipConfig } from '../types.ts';
import { modificationsData } from '../../config/data.ts';
import { breakthroughBonus } from './breakthrough.ts';
import { maxEscortSlots } from './escorts.ts';

/** 改装件效果 */
export interface ModuleEffect {
  missileCount?: number;
  missileDamage?: number;
  missileInterval?: number;
  shieldBonus?: number;
  shieldRegen?: number;
  speedRatio?: number;
  turnBonus?: number;
  aimAssistDegrees?: number;
  ramDamage?: number;
  ramInvincible?: number;
  mainGunDamageRatio?: number;
  mainGunIntervalRatio?: number;
  energyBonus?: number;
  energyRegenRatio?: number;
}

/** 改装件配置 */
export interface ModuleConfig {
  id: string;
  name: string;
  icon: string;
  description: string;
  rarity: 'common' | 'rare' | 'epic';
  price: number;
  effect: ModuleEffect;
}

/** 升级等级配置 */
export interface UpgradeLevel {
  level: number;
  alloyCost: number;
  starCoinCost: number;
  armorBonus: number;
  shieldBonus: number;
  damageRatio: number;
  skillCooldownRatio: number;
}

/** 改装配置表 */
export interface ModificationsConfig {
  slotsPerShip: number;
  modules: ModuleConfig[];
  upgradeTree: {
    maxLevel: number;
    levels: UpgradeLevel[];
  };
}

/** 读取改装配置 */
export function getModificationsConfig(): ModificationsConfig {
  return modificationsData as unknown as ModificationsConfig;
}

/** 实际战斗属性 */
export interface LoadoutStats {
  /** 装甲（生命上限） */
  armor: number;
  /** 护盾上限 */
  shield: number;
  /** 护盾回复速度 */
  shieldRegen: number;
  /** 移速 */
  speed: number;
  /** 转向速度 */
  turnSpeed: number;
  /** 主炮单发伤害 */
  gunDamage: number;
  /** 主炮射速（发/秒） */
  gunRate: number;
  /** 主炮弹数 */
  gunPellets: number;
  /** 技能冷却 */
  skillCooldown: number;
  /** 能量上限 */
  energyMax: number;
  /** 能量回复倍数 */
  energyRegenRatio: number;
  /** 瞄准辅助角度（度），0 = 无辅助 */
  aimAssistDegrees: number;
  /** 撞击伤害 */
  ramDamage: number;
  /** 撞击后无敌时间 */
  ramInvincible: number;
  /** 僚舰导弹数 */
  missileCount: number;
  /** 僚舰导弹伤害 */
  missileDamage: number;
  /** 僚舰导弹间隔 */
  missileInterval: number;
}

/** 出战配置 */
export interface Loadout {
  /** 主舰 ID */
  shipId: string;
  /** 舰船等级 1–10 */
  level: number;
  /** 装配的改装件 ID 列表（长度 ≤ 槽位数） */
  modules: string[];
  /** 僚舰 ID 列表（长度 ≤ 僚舰位上限） */
  escorts: string[];
  /** 僚舰角色（僚舰 ID → 角色 ID，V3.0 B1） */
  escortRoles?: Record<string, string>;
}

/** 默认出战配置 */
export function createDefaultLoadout(shipId = 'falcon'): Loadout {
  return { shipId, level: 1, modules: [], escorts: [] };
}

/** 改装配置查找 */
export function findModule(id: string): ModuleConfig | null {
  return getModificationsConfig().modules.find((m) => m.id === id) ?? null;
}

/** 升级等级查找 */
export function findUpgradeLevel(level: number): UpgradeLevel | null {
  return getModificationsConfig().upgradeTree.levels.find((l) => l.level === level) ?? null;
}

/** 升到下一级所需费用 */
export function getUpgradeCost(currentLevel: number): {
  alloy: number;
  starCoin: number;
  nextLevel: number;
} | null {
  const cfg = getModificationsConfig();
  if (currentLevel >= cfg.upgradeTree.maxLevel) return null;
  const next = findUpgradeLevel(currentLevel + 1);
  if (!next) return null;
  return { alloy: next.alloyCost, starCoin: next.starCoinCost, nextLevel: next.level };
}

/**
 * 合成实际战斗属性
 * @param ship 基础舰船配置
 * @param loadout 出战配置
 */
export function computeLoadoutStats(
  ship: ShipConfig,
  loadout: Loadout,
  /** 突破阶位（V3.0 A1，默认 0 = 无加成） */
  breakthroughTier = 0,
): LoadoutStats {
  // 基础值
  let armor = ship.armor;
  let shield = ship.shield;
  let shieldRegen = ship.shieldRegen;
  let speed = ship.speed;
  let turnSpeed = ship.turnSpeed;
  let gunDamage = ship.mainGun.damage;
  let gunInterval = ship.mainGun.interval;
  let gunPellets = ship.mainGun.pellets;
  let skillCooldown = ship.skill.cooldown;
  let energyMax = 100;
  let energyRegenRatio = 0;
  let aimAssistDegrees = 0;
  let ramDamage = 0;
  let ramInvincible = 0;
  let missileCount = 0;
  let missileDamage = 0;
  let missileInterval = 1.6;

  // ── 升级加成 ──
  const level = findUpgradeLevel(loadout.level);
  if (level) {
    armor += level.armorBonus;
    shield += level.shieldBonus;
    gunDamage *= 1 + level.damageRatio;
    skillCooldown *= 1 - level.skillCooldownRatio;
  }

  // ── 改装件加成 ──
  for (const moduleId of loadout.modules) {
    const mod = findModule(moduleId);
    if (!mod) continue;
    const e = mod.effect;

    if (e.shieldBonus) shield += e.shieldBonus;
    if (e.shieldRegen) shieldRegen += e.shieldRegen;
    if (e.speedRatio) speed *= 1 + e.speedRatio;
    if (e.turnBonus) turnSpeed += e.turnBonus;
    if (e.mainGunDamageRatio) gunDamage *= 1 + e.mainGunDamageRatio;
    if (e.mainGunIntervalRatio) gunInterval *= 1 + e.mainGunIntervalRatio;
    if (e.aimAssistDegrees) aimAssistDegrees = Math.max(aimAssistDegrees, e.aimAssistDegrees);
    if (e.ramDamage) ramDamage = Math.max(ramDamage, e.ramDamage);
    if (e.ramInvincible) ramInvincible = Math.max(ramInvincible, e.ramInvincible);
    if (e.energyBonus) energyMax += e.energyBonus;
    if (e.energyRegenRatio) energyRegenRatio += e.energyRegenRatio;
    if (e.missileCount) missileCount += e.missileCount;
    if (e.missileDamage) missileDamage = Math.max(missileDamage, e.missileDamage);
    if (e.missileInterval) missileInterval = Math.min(missileInterval, e.missileInterval);
  }

  // ── 突破加成（V3.0 A1）──
  // 在升级与改装之后叠加，作为独立的永久成长轴
  const bt = breakthroughBonus(breakthroughTier);
  armor *= 1 + bt.armorRatio;
  shield *= 1 + bt.shieldRatio;
  gunDamage *= 1 + bt.damageRatio;
  skillCooldown *= 1 - bt.skillCooldownRatio;

  // 射速下限保护：防止连续改装导致射速失控
  gunInterval = Math.max(0.05, gunInterval);

  return {
    armor: Math.round(armor),
    shield: Math.round(shield),
    shieldRegen: Math.round(shieldRegen * 10) / 10,
    speed: Math.round(speed),
    turnSpeed: Math.round(turnSpeed * 10) / 10,
    gunDamage: Math.round(gunDamage * 100) / 100,
    gunRate: Math.round((1 / gunInterval) * 100) / 100,
    gunPellets,
    skillCooldown: Math.round(skillCooldown * 100) / 100,
    energyMax,
    energyRegenRatio,
    aimAssistDegrees,
    ramDamage,
    ramInvincible,
    missileCount,
    missileDamage,
    missileInterval,
  };
}

/**
 * 校验出战配置是否合法
 * @param extraSlots 已购买的额外僚舰位（V3.0 B1）
 */
export function validateLoadout(
  loadout: Loadout,
  unlockedShips: Set<string>,
  extraSlots = 0,
): { ok: boolean; error?: string } {
  const cfg = getModificationsConfig();

  if (!unlockedShips.has(loadout.shipId)) {
    return { ok: false, error: '主舰未解锁' };
  }
  if (loadout.modules.length > cfg.slotsPerShip) {
    return { ok: false, error: `改装位最多 ${cfg.slotsPerShip} 个` };
  }
  for (const id of loadout.modules) {
    if (!findModule(id)) {
      return { ok: false, error: `改装件不存在: ${id}` };
    }
  }
  if (loadout.escorts.length > maxEscortSlots(extraSlots)) {
    return { ok: false, error: `僚舰最多 ${maxEscortSlots(extraSlots)} 艘` };
  }
  for (const id of loadout.escorts) {
    if (!unlockedShips.has(id)) {
      return { ok: false, error: `僚舰未解锁: ${id}` };
    }
    if (id === loadout.shipId) {
      return { ok: false, error: '僚舰不能与主舰相同' };
    }
  }
  const level = findUpgradeLevel(loadout.level);
  if (!level) {
    return { ok: false, error: `等级非法: ${loadout.level}` };
  }
  return { ok: true };
}

/** 改装件在战斗中的实际作用说明（供 UI 展示） */
export function describeModuleEffect(moduleId: string): string {
  const mod = findModule(moduleId);
  if (!mod) return '';
  const e = mod.effect;
  const parts: string[] = [];
  if (e.missileCount) parts.push(`僚舰导弹 +${e.missileCount} 发`);
  if (e.missileDamage) parts.push(`导弹伤害 ${e.missileDamage}`);
  if (e.shieldBonus) parts.push(`护盾 +${e.shieldBonus}`);
  if (e.shieldRegen) parts.push(`护盾回复 +${e.shieldRegen}/s`);
  if (e.speedRatio) parts.push(`移速 +${Math.round(e.speedRatio * 100)}%`);
  if (e.turnBonus) parts.push(`转向 +${e.turnBonus}`);
  if (e.aimAssistDegrees) parts.push(`瞄准辅助 ±${e.aimAssistDegrees}°`);
  if (e.ramDamage) parts.push(`撞击伤害 ${e.ramDamage}`);
  if (e.ramInvincible) parts.push(`撞击无敌 ${e.ramInvincible}s`);
  if (e.mainGunDamageRatio) parts.push(`主炮伤害 ${e.mainGunDamageRatio > 0 ? '+' : ''}${Math.round(e.mainGunDamageRatio * 100)}%`);
  if (e.mainGunIntervalRatio) parts.push(`射速 ${e.mainGunIntervalRatio < 0 ? '+' : '-'}${Math.abs(Math.round(e.mainGunIntervalRatio * 100))}%`);
  if (e.energyBonus) parts.push(`能量上限 +${e.energyBonus}`);
  if (e.energyRegenRatio) parts.push(`能量回复 +${Math.round(e.energyRegenRatio * 100)}%`);
  return parts.join('，');
}
