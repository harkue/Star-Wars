/**
 * 配置表加载器
 *
 * PRD §16.3：全局数值集中在配置表（JSON），调参只改表不改码。
 * 本模块是唯一的配置读取入口，加载时做结构校验，配置错误在启动阶段暴露而非运行时。
 *
 * ## 平台无关性
 *
 * 配置数据由 `tools/sync-config.ts` 从 config/*.json 编译为 `src/config/data.ts`，
 * 因此本模块**零 IO、零平台依赖**：
 * - Node 工具链（模拟器、校验器、后端）
 * - 浏览器（试玩页，esbuild 打包）
 * - Cocos Creator 运行时
 * 三者行为完全一致，且 `loadConfig()` 保持同步 API。
 */
import type {
  BossConfig,
  DifficultyConfig,
  DropConfig,
  EnemyConfig,
  ObjectiveType,
  ShipConfig,
  StageConfig,
  TargetUnitConfig,
} from '../core/types.ts';
import {
  shipsData,
  enemiesData,
  stagesData,
  difficultyData,
  dropsData,
  economyData,
  modificationsData,
  shopData,
} from './data.ts';

interface ShipsFile {
  ships: ShipConfig[];
}
interface EnemiesFile {
  enemies: EnemyConfig[];
  bosses: BossConfig[];
}
interface StagesFile {
  stages: StageConfig[];
}
interface DifficultyFile {
  difficulty: DifficultyConfig[];
  playerDpsGrowth: { stageRange: string; multiplier: number; source: string }[];
}
interface DropsFile {
  drops: { normal: DropConfig[]; elite: DropConfig[]; boss: DropConfig[] };
  energyGain: { normal: number; elite: number; boss: number };
  energy: { max: number; regenPerSecond: number; regenDelay: number };
  ammo: { initial: number; max: number; pickupAmount: number };
  skill: { startReady: boolean };
  targetUnitAttack: { interval: number; damage: number };
  sweep: {
    freeFullRuns: number;
    decayFactor: number;
    minRatio: number;
    dailyLimitPerStage: number;
  };
}
interface EconomyFile {
  stageFirstClearRewards: {
    stageId: string;
    starCoin: number;
    alloy: number;
    crystal: number;
    skinShard: number;
  }[];
  repeatRewards: { stageId: string; starCoin: number; alloy: number; crystal: number }[];
  currencies: Record<string, string>;
}
interface ShopFile {
  skins: unknown[];
  bundles: unknown[];
  convenience: unknown[];
  redeemCodes: unknown[];
}
interface ModificationsFile {
  slotsPerShip: number;
  modules: unknown[];
  upgradeTree: { maxLevel: number; levels: unknown[] };
}

/** 配置加载结果 */
export interface GameConfig {
  ships: Map<string, ShipConfig>;
  enemies: Map<string, EnemyConfig>;
  bosses: Map<string, BossConfig>;
  stages: Map<string, StageConfig>;
  stageOrder: string[];
  difficulty: Map<string, DifficultyConfig>;
  playerDpsGrowth: { stageRange: string; multiplier: number; source: string }[];
  drops: DropsFile['drops'];
  energyGain: DropsFile['energyGain'];
  energy: DropsFile['energy'];
  ammo: DropsFile['ammo'];
  skill: DropsFile['skill'];
  targetUnitAttack: DropsFile['targetUnitAttack'];
  sweep: DropsFile['sweep'];
  firstClearRewards: Map<
    string,
    { starCoin: number; alloy: number; crystal: number; skinShard: number }
  >;
  repeatRewards: Map<string, { starCoin: number; alloy: number; crystal: number }>;
  currencies: Record<string, string>;
  /** 改装与升级配置 */
  modifications: ModificationsFile;
  /** 商店与兑换码配置 */
  shop: ShopFile;
}
interface ShopFile {
  skins: unknown[];
  bundles: unknown[];
  convenience: unknown[];
  redeemCodes: unknown[];
}
interface ModificationsFile {
  slotsPerShip: number;
  modules: unknown[];
  upgradeTree: { maxLevel: number; levels: unknown[] };
}

/** 配置校验错误 */
export class ConfigError extends Error {
  constructor(message: string) {
    super(`配置校验失败: ${message}`);
    this.name = 'ConfigError';
  }
}

const VALID_OBJECTIVE_TYPES: ObjectiveType[] = [
  'exterminate',
  'escort',
  'hold',
  'extract',
  'traverse',
  'endless', // V4.0 F3：无尽生存
];

function validate(config: GameConfig): void {
  // 舰船
  for (const ship of config.ships.values()) {
    if (ship.armor <= 0) throw new ConfigError(`舰船 ${ship.id} 装甲必须为正`);
    if (ship.mainGun.interval <= 0) {
      throw new ConfigError(`舰船 ${ship.id} 主炮间隔必须为正`);
    }
    const dps = (ship.mainGun.pellets * ship.mainGun.damage) / ship.mainGun.interval;
    if (dps <= 0) throw new ConfigError(`舰船 ${ship.id} DPS 计算为 0`);
  }

  // 敌舰
  for (const enemy of config.enemies.values()) {
    if (enemy.hp <= 0) throw new ConfigError(`敌舰 ${enemy.id} HP 必须为正`);
    if (enemy.firePattern !== 'none' && enemy.bulletSpeed === null) {
      throw new ConfigError(`敌舰 ${enemy.id} 有开火模式但未配置弹速`);
    }
  }

  // 关卡
  const bossStageIds = new Set<string>();
  for (const boss of config.bosses.values()) {
    bossStageIds.add(boss.stageId);
  }
  for (const stage of config.stages.values()) {
    if (!VALID_OBJECTIVE_TYPES.includes(stage.objective.type)) {
      throw new ConfigError(`关卡 ${stage.id} 目标类型非法: ${stage.objective.type}`);
    }
    if (!config.difficulty.has(stage.difficultyKey)) {
      throw new ConfigError(`关卡 ${stage.id} 引用了不存在的难度层级 ${stage.difficultyKey}`);
    }
    if (stage.waves.length === 0) {
      throw new ConfigError(`关卡 ${stage.id} 没有配置波次`);
    }
    const hasBossWave = stage.waves.some((w) => w.kind === 'boss');
    if (hasBossWave !== stage.hasBoss) {
      throw new ConfigError(`关卡 ${stage.id} 的 hasBoss 标记与波次表不一致`);
    }
    if (hasBossWave && !bossStageIds.has(stage.id)) {
      throw new ConfigError(`关卡 ${stage.id} 标记为 Boss 关但缺少 Boss 配置`);
    }
    if (stage.objective.type === 'extract' && stage.timeLimit === null) {
      throw new ConfigError(`关卡 ${stage.id} 为撤离关但未配置倒计时`);
    }
  }

  // 奖励
  for (const [stageId] of config.firstClearRewards) {
    if (!config.stages.has(stageId)) {
      throw new ConfigError(`奖励配置引用了不存在的关卡 ${stageId}`);
    }
  }
}

let cached: GameConfig | null = null;

/**
 * 加载全部配置（带缓存）
 * 数据来自编译后的 data.ts，无 IO 操作，可在任意环境同步调用。
 */
export function loadConfig(): GameConfig {
  if (cached) return cached;

  const shipsFile = shipsData as unknown as ShipsFile;
  const enemiesFile = enemiesData as unknown as EnemiesFile;
  const stagesFile = stagesData as unknown as StagesFile;
  const difficultyFile = difficultyData as unknown as DifficultyFile;
  const dropsFile = dropsData as unknown as DropsFile;
  const economyFile = economyData as unknown as EconomyFile;
  const modificationsFile = modificationsData as unknown as ModificationsFile;
  const shopFile = shopData as unknown as ShopFile;

  const config: GameConfig = {
    ships: new Map(shipsFile.ships.map((s) => [s.id, s])),
    enemies: new Map(enemiesFile.enemies.map((e) => [e.id, e])),
    bosses: new Map(enemiesFile.bosses.map((b) => [b.id, b])),
    stages: new Map(stagesFile.stages.map((s) => [s.id, s])),
    // V4.0 F3：无尽为独立模式（主菜单入口进入），不计入线性关卡顺序
    stageOrder: stagesFile.stages
      .filter((s) => s.id !== 'endless')
      .map((s) => s.id),
    difficulty: new Map(difficultyFile.difficulty.map((d) => [d.key, d])),
    playerDpsGrowth: difficultyFile.playerDpsGrowth,
    drops: dropsFile.drops,
    energyGain: dropsFile.energyGain,
    energy: dropsFile.energy,
    ammo: dropsFile.ammo,
    skill: dropsFile.skill,
    targetUnitAttack: dropsFile.targetUnitAttack,
    sweep: dropsFile.sweep,
    firstClearRewards: new Map(
      economyFile.stageFirstClearRewards.map((r) => [r.stageId, r]),
    ),
    repeatRewards: new Map(economyFile.repeatRewards.map((r) => [r.stageId, r])),
    currencies: economyFile.currencies,
    modifications: modificationsFile,
    shop: shopFile,
  };

  validate(config);
  cached = config;
  return config;
}

/** 清空配置缓存（测试用） */
export function resetConfigCache(): void {
  cached = null;
}

/** 获取某关卡的难度系数 */
export function getDifficulty(config: GameConfig, stage: StageConfig): DifficultyConfig {
  const d = config.difficulty.get(stage.difficultyKey);
  if (!d) throw new ConfigError(`缺少难度配置 ${stage.difficultyKey}`);
  return d;
}

/** 获取目标单位配置（护送/防守） */
export function getTargetUnitConfig(
  config: GameConfig,
  stage: StageConfig,
): TargetUnitConfig | null {
  const p = stage.objective.params;
  if (stage.objective.type === 'escort') {
    return {
      hp: Number(p.escortHp ?? 400),
      shield: Number(p.escortShield ?? 150),
      shieldRegen: 10,
      speed: Number(p.escortSpeed ?? 140),
      radius: 26,
    };
  }
  if (stage.objective.type === 'hold') {
    return {
      hp: Number(p.outpostHp ?? 500),
      shield: Number(p.outpostShield ?? 200),
      shieldRegen: 5,
      speed: 0,
      radius: 40,
    };
  }
  return null;
}
