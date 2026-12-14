/**
 * 核心类型定义
 * 对应 PRD 附录 A 数值基线表
 *
 * 约定（PRD §16.3）：
 * - 距离单位：逻辑像素（1080×1920 设计分辨率，PRD §6.5）
 * - 时间单位：秒
 * - 帧率无关：所有运动由 dt 驱动
 */

/**
 * 屏幕与活动区规格（PRD §6.5）
 *
 * ## 方向约定（全局统一，切勿在各模块另行定义）
 *
 * ```
 *        y = 0     屏幕顶部 ─────────────
 *                 · 敌机出生区（上方）
 *                 · 敌方弹幕主要活动区
 *        y = 768   玩家活动区上界
 *                 · 玩家活动区（屏幕下方 60%）
 *        y = 1856  玩家活动区下界
 *        y = 1920  屏幕底部 ─────────────
 * ```
 *
 * - **玩家舰位于屏幕下方**，在活动区内活动（y ∈ [768, 1856]）
 * - **敌机从屏幕上方进入**（出生 y 为负值），沿路径向下俯冲
 * - **玩家主炮垂直向上**（vy 为负），需要横向对位命中
 * - **逻辑 y 轴原点在底部**；渲染层负责翻转为 Canvas 的顶部原点
 */
export const SCREEN = {
  width: 1080,
  height: 1920,
  /** 玩家活动区上边界（其上方为敌机活动区） */
  playerAreaTop: 768,
  /** 玩家活动区下边界 */
  playerAreaBottom: 1856,
} as const;

/** 玩家在活动区内的初始纵向位置（占活动区高度的比例） */
export const PLAYER_START_RATIO = 0.7;

/** 敌机出生时的 y 坐标（屏幕上方之外） */
export const ENEMY_SPAWN_Y = -80;

/** 敌机路径终点 y 坐标（屏幕下方之外） */
export const ENEMY_EXIT_Y = 2040;

/** 全局战斗常量（PRD 附录 A.1） */
export const GLOBAL = {
  playerRadius: 14,
  enemyBulletMinSpawnDistance: 120,
  hitInvincibleDuration: 1.0,
  grazeExtraDistance: 18,
  weakPointDamageMultiplier: 2.0,
  hitStopDuration: 0.06,
  /** 走位损耗系数：Boss 战实际有效输出占比（由模拟实测反推，PRD 附录 A.5） */
  bossEffectiveOutputRatio: 0.5,
  /**
   * 同屏敌方弹幕上限（PRD §7.3 预算 300 发）
   * 超过上限时敌人暂停开火，避免弹幕无限累积淹没屏幕。
   * 这是弹幕类游戏的核心手感约束：屏幕上永远要留有可躲避的空隙。
   */
  maxEnemyBullets: 300,
  /** 同屏敌人上限（PRD §7.3 预算 120 个） */
  maxEnemies: 120,
} as const;

/** 目标单位类型 */
export type ObjectiveType =
  | 'exterminate'
  | 'escort'
  | 'hold'
  | 'extract'
  | 'traverse'
  | 'endless'; // V4.0 F3：无尽生存（波次无限生成，死亡结算）

/** 敌舰职能类型（PRD §4.2） */
export type EnemyKind =
  | 'scout'
  | 'interceptor'
  | 'striker'
  | 'turret'
  | 'swarmling'
  | 'bomber'
  | 'elite'
  | 'elite_boss'
  | 'carrier'
  | 'phantom'
  | 'devourer'
  | 'warper'
  | 'ripper' // V6.0：深空高速猎手
  | 'echo' // V7.0：界外回声分裂体
  | 'echo_shard' // V7.0：回声分裂碎片（echo 死亡后生成，不再分裂）
  | 'warpless'; // V7.0：界外无弹幕高速冲撞体

/** 敌人生成路径类型（PRD §6.7） */
export type SpawnPathKind =
  | 'straight_dive'
  | 'arc'
  | 'side_cut'
  | 'hover'
  | 'flank';

/** 舰船 ID（PRD §3.2） */
export type ShipId = 'falcon' | 'anvil' | 'swift' | 'thor' | 'shade' | 'titan';

/** 舰船配置 */
export interface ShipConfig {
  id: ShipId;
  name: string;
  /** 定位描述 */
  role: string;
  armor: number;
  shield: number;
  shieldRegen: number;
  /** 护盾回复的脱战延迟（秒） */
  shieldRegenDelay: number;
  /** 逻辑像素/秒 */
  speed: number;
  /** 转向速度（度/秒） */
  turnSpeed: number;
  radius: number;
  /** 主炮 */
  mainGun: {
    /** 每次射击发射的弹数 */
    pellets: number;
    /** 射击间隔（秒） */
    interval: number;
    /** 单发伤害 */
    damage: number;
    /** 弹速（逻辑像素/秒） */
    bulletSpeed: number;
    /** 溅射半径，0 表示无溅射 */
    splashRadius: number;
    /** 溅射范围内的伤害系数 */
    splashFactor: number;
    /** 可贯穿的目标数，1 表示不可贯穿 */
    pierce: number;
  };
  /** 主动技能 */
  skill: SkillConfig;
  /** 解锁条件描述 */
  unlockText: string;
}

/** 技能配置 */
export interface SkillConfig {
  id: string;
  name: string;
  /** 冷却（秒） */
  cooldown: number;
  /** 持续时间（秒），0 表示瞬发 */
  duration: number;
  description: string;
  /** 技能参数，按技能类型解释 */
  params: Record<string, number>;
}

/** 敌舰配置 */
export interface EnemyConfig {
  id: EnemyKind;
  name: string;
  faction: 'common' | 'hive' | 'core' | 'void';
  hp: number;
  shield: number;
  /** 逻辑像素/秒 */
  speed: number;
  radius: number;
  /** 接触伤害 */
  contactDamage: number;
  /** 开火弹速，null 表示不开火 */
  bulletSpeed: number | null;
  /** 弹幕单发伤害 */
  bulletDamage: number;
  /** 击杀分 */
  score: number;
  /** 行为模式标识 */
  behavior: string;
  /** 生成路径 */
  path: SpawnPathKind;
  /** 弹型：散射/扇形/环射/直射 */
  firePattern: 'none' | 'direct' | 'spread' | 'fan' | 'ring';
  /** 每次开火发射数 */
  fireCount: number;
  /** 开火间隔（秒） */
  fireInterval: number;
  /** 弱点部位 */
  weakPoint: 'engine' | 'armor' | 'core' | 'hull' | null;
  /** 首次出现的关卡 */
  firstAppear: string;
  /** 精英小 Boss 阶段阈值（HP 百分比，递减）；仅精英小 Boss 填写，真 Boss 走 bosses 表 */
  phaseThresholds?: number[];
}

/** Boss 配置 */
export interface BossConfig {
  id: string;
  name: string;
  faction: 'hive' | 'core' | 'void';
  hp: number;
  /** 阶段触发阈值（HP 百分比，递减） */
  phaseThresholds: number[];
  /** 每阶段核心弹幕描述 */
  pattern: string;
  /** 机制要点 */
  mechanics: string;
  /** 竞技场关卡 */
  stageId: string;
  /** 弱点 */
  weakPoint: 'engine' | 'armor' | 'core' | 'hull' | null;
}

/** 波次条目 */
export interface WaveEntry {
  /** 敌类型，未指定时按波次类型轮换默认池 */
  enemyType?: EnemyKind | 'boss';
  /** 生成路径覆盖（不填则用敌舰默认） */
  path?: SpawnPathKind;
  /** 波次开始后延迟多少秒生成 */
  delay: number;
  /** 生成数量 */
  count: number;
  /** 生成间隔（秒） */
  interval: number;
}

/** 波次定义 */
export interface Wave {
  /** 波次类型 */
  kind: 'trash' | 'elite' | 'boss';
  entries: WaveEntry[];
}

/** 关卡目标配置 */
export interface ObjectiveConfig {
  type: ObjectiveType;
  params: Record<string, number | string | boolean>;
}

/** 星级条件 */
export interface StarCondition {
  type:
    | 'clear'
    | 'time_under'
    | 'low_damage'
    | 'no_damage'
    | 'graze_over'
    | 'escort_hp_above'
    | 'outpost_hp_above'
    | 'time_remaining_over';
  value: number;
}

/** 关卡配置 */
export interface StageConfig {
  id: string;
  name: string;
  /** 所属星域 */
  region: 'solar' | 'near' | 'galaxy' | 'void';
  objective: ObjectiveConfig;
  waves: Wave[];
  /** 倒计时（秒），null 表示无限制 */
  timeLimit: number | null;
  /** 难度层级键，对应 difficulty.json */
  difficultyKey: string;
  /** 背景地点标识 */
  backgroundLocation: string;
  starConditions: StarCondition[];
  /** 是否为 Boss 关 */
  hasBoss: boolean;
}

/** 难度系数 */
export interface DifficultyConfig {
  key: string;
  hpMultiplier: number;
  damageMultiplier: number;
  bulletSpeedMultiplier: number;
  countMultiplier: number;
  /** 预期通关时长（秒） */
  expectedDuration: number;
}

/** 掉落表 */
export interface DropConfig {
  /** 掉落概率 */
  chance: number;
  item: 'energy' | 'ammo' | 'shield_module' | 'star_coin' | 'material' | 'skin_shard';
  /** 数量范围 */
  amount: [number, number];
}

/** 目标单位配置 */
export interface TargetUnitConfig {
  hp: number;
  shield: number;
  shieldRegen: number;
  speed: number;
  radius: number;
}

/** 奖励配置 */
export interface RewardConfig {
  starCoin: number;
  alloy: number;
  crystal: number;
  skinShard: number;
  sweepTicket: number;
  blueprint: number;
}
