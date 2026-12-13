/**
 * 战斗实体模型
 * PRD §16.3：逻辑与表现分离，core 层不引用引擎 API
 */

/** 实体类型 */
export type EntityKind = 'player' | 'enemy' | 'boss' | 'playerBullet' | 'enemyBullet' | 'pickup' | 'decoy';

/** 玩家子弹 */
export interface PlayerBullet {
  kind: 'playerBullet';
  alive: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  /** 可贯穿的目标数，1 = 不可贯穿 */
  pierce: number;
  /** 已贯穿的目标 id 集合 */
  hitIds: Set<number>;
  /** 溅射半径，0 表示无溅射 */
  splashRadius: number;
  splashFactor: number;
  /** 追踪目标 id，0 表示不追踪 */
  homingTarget: number;
  /** 追踪转向速度（度/秒），0 表示不追踪 */
  homingTurn: number;
  /** 存活时间（秒） */
  life: number;
}

/** 敌方子弹弹幕型（供表现层配色区分） */
export type EnemyBulletPattern =
  | 'direct'
  | 'spread'
  | 'fan'
  | 'ring'
  | 'spiral'
  | 'lava'
  | 'turret';

/** 敌方子弹 */
export interface EnemyBullet {
  kind: 'enemyBullet';
  alive: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  /** 抛物线弹的额外下坠加速度 */
  gravity: number;
  /** 弹幕型（表现层配色区分） */
  pattern: EnemyBulletPattern;
  /** 存活时间（秒） */
  life: number;
}

/** 敌舰 */
export interface Enemy {
  kind: 'enemy';
  alive: boolean;
  id: number;
  typeId: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  shield: number;
  radius: number;
  /** 移动速度 */
  speed: number;
  /** 路径进度 t ∈ [0,1] */
  pathT: number;
  /** 路径定义 */
  pathKind: string;
  pathStart: { x: number; y: number };
  pathEnd: { x: number; y: number };
  /** 移动方向（用于直冲等简单行为） */
  vx: number;
  vy: number;
  /** V5.0 A1：弱点部位（来自 config.enemies/bosses）；缺省/null = 无弱点 */
  weakPoint?: 'engine' | 'armor' | 'core' | 'hull' | null;
  /** 开火计时 */
  fireTimer: number;
  fireInterval: number;
  fireCount: number;
  firePattern: string;
  bulletSpeed: number;
  bulletDamage: number;
  contactDamage: number;
  /** 行为状态机 */
  behavior: string;
  /** 隐形（相位渗透者） */
  stealth: boolean;
  stealthTimer: number;
  /** 预警计时（自爆虫等高伤技能，PRD §4.3） */
  warnTimer: number;
  warnDuration: number;
  /** 击杀得分 */
  score: number;
  /** 是否精英（决定击杀分与掉落） */
  elite: boolean;
  /** Boss 阶段索引 */
  phase: number;
  /** Boss 阶段阈值 */
  phaseThresholds: number[];
  /** Boss 标识（非 Boss 为 null），用于分派专属机制 */
  bossId: string | null;
  /** 无敌剩余时间（Boss 阶段切换演出用） */
  invincibleTimer: number;
  /** 已召唤次数（母巢等） */
  summonTimer: number;
  /** 所属闸门段号（-1 = 不属于任何段），纵向推进类关卡用于闸门判定 */
  gateSegment: number;
  /** 行为专用计时器（自爆预警 / 召唤间隔 / 闪现冷却 / 吞噬力） */
  behaviorTimer: number;
  /** 行为阶段（Boss 与特殊敌机的多阶段行为） */
  behaviorPhase: number;
  /** 召唤产生的僚机数量统计 */
  summonsMade: number;
  /** 存活时长计时（秒），用于悬停类敌人的限时撤离 */
  lifetime: number;
  /** 最大存活时长（秒），超时后撤离，不计入击杀 */
  maxLifetime: number;
}

/** 玩家 */
export interface Player {
  kind: 'player';
  alive: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  armor: number;
  speed: number;
  radius: number;
  /** 开火计时 */
  fireTimer: number;
  fireInterval: number;
  /** 技能冷却剩余 */
  skillCooldown: number;
  skillDuration: number;
  skillActive: boolean;
  /** 无敌剩余时间 */
  invincibleTimer: number;
  /** 受击后的脱战计时（用于护盾回复） */
  noDamageTimer: number;
  /** 距上次受击的秒数（用于护盾/能量回复的脱战延迟判定） */
  timeSinceDamage: number;
  /** 能量 */
  energy: number;
  maxEnergy: number;
  /** 弹药 */
  ammo: number;
  /** 累计统计 */
  stats: PlayerStats;
}

/** 玩家统计（用于得分与结算，PRD §6.4） */
export interface PlayerStats {
  kills: number;
  eliteKills: number;
  bossKills: number;
  graze: number;
  maxCombo: number;
  combo: number;
  /** 累计承受伤害 */
  damageTaken: number;
  /** 技能释放次数 */
  skillUses: number;
}

/**
 * 僚舰
 * PRD §3.4：僚舰继承主舰 40% 火力、无装甲。
 * 跟随主舰并自动攻击，是纯粹的火力补充。
 */
export interface Escort {
  kind: 'escort';
  alive: boolean;
  /** 僚舰类型（舰型 ID） */
  shipId: string;
  /** 位置 */
  x: number;
  y: number;
  /** 跟随偏移（相对主舰） */
  offsetX: number;
  offsetY: number;
  /** 碰撞半径 */
  radius: number;
  /** 开火计时 */
  fireTimer: number;
  /** 开火间隔 */
  fireInterval: number;
  /** 单发伤害（主舰 40%） */
  damage: number;
  /** 弹速 */
  bulletSpeed: number;
  /** 是否为导弹（追踪） */
  homing: boolean;
  /** 僚舰角色（V3.0 B1：guardian/gunner/support） */
  role: string;
  /** 每秒为主舰修复的装甲量（V3.0 B1：维修支援角色） */
  repairPerSecond: number;
}

/** 拾取物 */
export interface Pickup {
  kind: 'pickup';
  alive: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  item: string;
  amount: number;
  /** 存活时间（秒），超时消散（避免战场堆积） */
  life: number;
}

/** 残影诱饵（V5.0 B3：蜂鸟 Swift 技能，吸引敌方火力） */
export interface Decoy {
  kind: 'decoy';
  alive: boolean;
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  radius: number;
  /** 剩余存活时间（秒） */
  life: number;
  /** 接触伤害冷却，避免敌机贴脸时每帧扣血 */
  contactCooldown: number;
}

/** 实体联合类型 */
export type Entity = Player | Enemy | PlayerBullet | EnemyBullet | Pickup | Decoy;

/** 目标单位（护送运输舰 / 据点，PRD §5.4） */
export interface TargetUnit {
  kind: 'targetUnit';
  alive: boolean;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  radius: number;
  speed: number;
  /** 路径进度 */
  pathT: number;
  /** 目标类型：escort 运输舰 / hold 据点 */
  unitType: 'escort' | 'hold';
  /** 脱战计时（护盾回复） */
  noDamageTimer: number;
  /** 距上次受击的秒数（脱战延迟判定） */
  timeSinceDamage: number;
  shieldRegen: number;
  shieldRegenDelay: number;
}

/** 创建空的玩家统计 */
export function createPlayerStats(): PlayerStats {
  return {
    kills: 0,
    eliteKills: 0,
    bossKills: 0,
    graze: 0,
    maxCombo: 0,
    combo: 0,
    damageTaken: 0,
    skillUses: 0,
  };
}

/** 弱点部位中文标签（双端渲染提示共用） */
export const WEAK_POINT_LABEL: Record<NonNullable<Enemy['weakPoint']>, string> = {
  engine: '引擎',
  armor: '前甲',
  core: '核心',
  hull: '侧腹',
};

/**
 * V5.0 A1：弱点在敌机上的相对位置（像素，相对敌人中心）。
 * 速度方向为「机首」朝向：engine 在机尾、armor 在机首、hull 在侧腹、core 在中心。
 * 悬停（vx/vy 均为 0）时机首默认朝下（俯冲敌机）。
 */
export function weakPointOffset(e: Pick<Enemy, 'weakPoint' | 'vx' | 'vy' | 'radius'>): { x: number; y: number } {
  const len = Math.hypot(e.vx, e.vy);
  const fx = len > 0 ? e.vx / len : 0;
  const fy = len > 0 ? e.vy / len : 1;
  const r = e.radius * 0.55;
  switch (e.weakPoint) {
    case 'engine': return { x: -fx * r, y: -fy * r };
    case 'armor': return { x: fx * r, y: fy * r };
    case 'hull': return { x: fy * r, y: -fx * r };
    case 'core': return { x: 0, y: 0 };
    default: return { x: 0, y: 0 };
  }
}
