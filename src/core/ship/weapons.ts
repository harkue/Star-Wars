/**
 * 主炮模式（V3.0 B2）
 *
 * 改装件此前只能调数值，无法改变主炮行为。本模块让玩家在关卡准备页
 * 为每艘舰选择主炮模式（标准齐射 / 散射弹幕 / 穿甲重炮 / 速射连发），
 * 模式直接改写弹丸数、散布角、伤害、射速与穿透。
 */
import { weaponsData } from '../../config/data.ts';

/** 主炮模式配置 */
export interface WeaponModeConfig {
  name: string;
  description: string;
  /** 弹丸数增量 */
  pelletsDelta: number;
  /** 散布角（度，半角） */
  spreadDegrees: number;
  /** 伤害倍率 */
  damageRatio: number;
  /** 射击间隔倍率 */
  intervalRatio: number;
  /** 穿透增量 */
  pierceDelta: number;
}

/** 武器配置 */
export interface WeaponsConfig {
  modes: Record<string, WeaponModeConfig>;
}

/** 读取配置 */
export function getWeaponsConfig(): WeaponsConfig {
  return weaponsData as unknown as WeaponsConfig;
}

/** 全部可选模式（UI 展示用） */
export function listWeaponModes(): {
  id: string;
  name: string;
  description: string;
}[] {
  const cfg = getWeaponsConfig();
  return Object.entries(cfg.modes).map(([id, m]) => ({
    id,
    name: m.name,
    description: m.description,
  }));
}

/** 主炮基础参数（与 ShipConfig.mainGun 对齐） */
export interface BaseGun {
  pellets: number;
  interval: number;
  damage: number;
  bulletSpeed: number;
  splashRadius: number;
  splashFactor: number;
  pierce: number;
}

/** 模式作用后的主炮参数 */
export interface ResolvedGun extends BaseGun {
  /** 散布角（度，半角） */
  spreadDegrees: number;
  /** 模式 ID */
  mode: string;
}

/**
 * 依据模式解析主炮实际参数
 * 未知模式回退「标准齐射」
 */
export function resolveGun(base: BaseGun, modeId?: string): ResolvedGun {
  const cfg = getWeaponsConfig();
  const resolvedId = modeId && cfg.modes[modeId] ? modeId : 'standard';
  const mode = cfg.modes[resolvedId]!;
  return {
    pellets: Math.max(1, base.pellets + mode.pelletsDelta),
    interval: Math.max(0.05, base.interval * mode.intervalRatio),
    damage: base.damage * mode.damageRatio,
    bulletSpeed: base.bulletSpeed,
    splashRadius: base.splashRadius,
    splashFactor: base.splashFactor,
    pierce: Math.max(1, base.pierce + mode.pierceDelta),
    spreadDegrees: mode.spreadDegrees,
    mode: resolvedId,
  };
}
