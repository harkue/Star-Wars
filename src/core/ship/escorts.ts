/**
 * 僚舰编队（V3.0 B1）
 *
 * 原实现中僚舰是「固定 40% 火力跟随 + 制导」的同质单位，且商店的
 * `extra_escort_slot` 永久僚舰位没有任何逻辑消费。本模块补齐：
 * - 僚舰**角色定位**：铁壁护卫（护盾）/ 火力哨戒（输出）/ 维修支援（维修）
 * - **额外僚舰位**：商店购买后真正提升编队上限
 */
import { escortsData } from '../../config/data.ts';

/** 僚舰角色 ID */
export type EscortRole = 'guardian' | 'gunner' | 'support';

/** 角色配置 */
export interface EscortRoleConfig {
  name: string;
  description: string;
  /** 伤害占主舰单发的比例 */
  damageRatio: number;
  /** 弹速占主舰主炮弹速的比例 */
  bulletSpeedRatio: number;
  /** 开火间隔（秒） */
  fireInterval: number;
  /** 提供的护盾加成（占主舰护盾上限的比例） */
  shieldBonusRatio: number;
  /** 每秒为主舰修复的装甲量 */
  repairPerSecond: number;
}

/** 僚舰配置 */
export interface EscortsConfig {
  baseSlots: number;
  maxExtraSlots: number;
  extraSlotItemId: string;
  roles: Record<EscortRole, EscortRoleConfig>;
}

/** 读取配置 */
export function getEscortsConfig(): EscortsConfig {
  return escortsData as unknown as EscortsConfig;
}

/** 角色配置（未知角色回退火力哨戒） */
export function getEscortRole(role: string): EscortRoleConfig {
  const cfg = getEscortsConfig();
  return cfg.roles[role as EscortRole] ?? cfg.roles.gunner;
}

/** 全部可选角色（UI 展示用，含数值统计） */
export function listEscortRoles(): {
  id: EscortRole;
  name: string;
  description: string;
  stats: {
    damageRatio: number;
    bulletSpeedRatio: number;
    fireInterval: number;
    shieldBonusRatio: number;
    repairPerSecond: number;
  };
}[] {
  const cfg = getEscortsConfig();
  return (Object.keys(cfg.roles) as EscortRole[]).map((id) => {
    const r = cfg.roles[id];
    return {
      id,
      name: r.name,
      description: r.description,
      stats: {
        damageRatio: r.damageRatio,
        bulletSpeedRatio: r.bulletSpeedRatio,
        fireInterval: r.fireInterval,
        shieldBonusRatio: r.shieldBonusRatio,
        repairPerSecond: r.repairPerSecond,
      },
    };
  });
}

/** 当前可用僚舰位总数（基础位 + 已购额外位） */
export function maxEscortSlots(extraSlots: number): number {
  const cfg = getEscortsConfig();
  return cfg.baseSlots + Math.min(Math.max(0, extraSlots), cfg.maxExtraSlots);
}
