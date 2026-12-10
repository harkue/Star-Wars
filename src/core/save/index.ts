/**
 * 存档系统
 * PRD §14 存档与设置；PRD §16.3 存档版本与迁移。
 *
 * 设计：
 * - 存档带 schema_version，升级时走迁移函数，保证老存档不丢
 * - 与平台解耦：存储由 platform/storage 适配层提供（localStorage / 文件 / 小游戏）
 */
import { createSignInState } from '../stage/signin.ts';
import { createDailyChallengeState } from '../stage/daily-challenge.ts';
import { createEventState } from '../event/index.ts';
import type { SignInState } from '../stage/signin.ts';
import type { DailyChallengeState } from '../stage/daily-challenge.ts';
import type { EventState } from '../event/index.ts';
import type { GhostReplay } from '../ghost/index.ts';
import { createStaminaState, type StaminaState } from '../stage/stamina.ts';

/** 当前存档结构版本 */
export const SAVE_SCHEMA_VERSION = 12;

/** 关卡进度记录 */
export interface StageProgress {
  /** 最高星级 0–3 */
  stars: number;
  /** 最高得分 */
  bestScore: number;
  /** 最短通关用时（秒），0 表示未通关 */
  bestTime: number;
  /** 是否已通关（首次通关奖励只发一次） */
  cleared: boolean;
  /** 扫荡次数（用于掉落衰减，PRD §5.9） */
  sweepCount: number;
}

/** 舰船记录 */
export interface ShipRecord {
  /** 是否已解锁 */
  unlocked: boolean;
  /** 当前装备的涂装 ID */
  equippedSkin: string;
  /** 已装备的改装件（最多 4 个槽位） */
  modules: string[];
  /** 升级等级 */
  level: number;
  /** 突破阶位（V3.0 A1，0 = 未突破） */
  breakthrough: number;
  /** 主炮模式（V3.0 B2，缺省 standard） */
  weaponMode: string;
}

/** 存档主体 */
export interface SaveData {
  schema_version: number;
  /** 关卡进度 */
  stages: Record<string, StageProgress>;
  /** 舰船状态 */
  ships: Record<string, ShipRecord>;
  /** 当前选择的出战舰型 */
  selectedShip: string;
  /** 僚舰编队 */
  escorts: string[];
  /** 货币 */
  currencies: {
    starCoin: number;
    alloy: number;
    crystal: number;
    skinShard: number;
    sweepTicket: number;
  };
  /** 图鉴收集进度 */
  collection: {
    enemies: string[];
    bosses: string[];
    skins: string[];
  };
  /** 设置项 */
  settings: SaveSettings;
  /** 兑换历史（码、奖励、时间戳） */
  redeemHistory: { code: string; rewards: string; timestamp: number }[];
  /** 每日签到状态（PRD §18.1，v2 新增） */
  signin: SignInState;
  /** 每日挑战状态（PRD §18.2，v2 新增） */
  daily: DailyChallengeState;
  /** 节日活动状态（PRD §12.3，v3 新增） */
  events: EventState;
  /** 稀有掉落保底计数（V3.0 A2，跨关持久化） */
  dropPity: Record<string, number>;
  /** 体力状态（V3.0 A3） */
  stamina: StaminaState;
  /** 僚舰角色（僚舰 ID → 角色 ID，V3.0 B1） */
  escortRoles: Record<string, string>;
  /** 已购买的额外僚舰位数量（V3.0 B1） */
  extraEscortSlots: number;
  /** 累计统计（V4.0 F1 成就进度来源） */
  stats: {
    /** 累计擦弹数 */
    totalGraze: number;
    /** 累计击杀数 */
    totalKills: number;
    /** 无伤通关过的关卡 */
    noDamageStages: string[];
    /** 使用过的舰船（通关记录） */
    shipsUsed: string[];
    /** 无尽模式最高纪录（V4.0 F3） */
    endlessBest: { score: number; elapsed: number; kills: number; waves: number } | null;
    /** 幽灵回放存档（stageId → 最佳成绩轨迹，V4.0 F4） */
    ghostReplays: Record<string, GhostReplay>;
  };
  /** 成就领取记录（V4.0 F1） */
  achievements: {
    /** 已领取奖励的成就 ID */
    claimed: string[];
  };
  /** 赛季通行证状态（V4.0 F2） */
  battlePass: {
    /** 当前赛季 ID（赛季起始日期 YYYY-MM-DD） */
    seasonId: string;
    /** 当前等级 */
    level: number;
    /** 当前等级内累计经验 */
    exp: number;
    /** 是否购买付费轨 */
    paid: boolean;
    /** 免费轨已领取的配置条目索引（按顺序连续） */
    claimedFree: number;
    /** 付费轨已领取的配置条目索引（按顺序连续） */
    claimedPaid: number;
  };
  /** 分享奖励状态（V4.0 收尾：PRD §11.5 每日首次分享奖励） */
  share: {
    /** 上次发放分享奖励的日期（YYYY-MM-DD；当日已领则不再发） */
    lastRewardDate: string;
  };
  /** 最后更新时间戳 */
  updatedAt: number;
}

/** 设置项 */
export interface SaveSettings {
  quality: 'high' | 'medium' | 'low';
  maxFps: 30 | 60;
  vibration: boolean;
  musicVolume: number;
  sfxVolume: number;
  alarmVolume: number;
  leftHanded: boolean;
  aimAssist: number;
}

/** 存储适配接口 */
export interface StorageAdapter {
  read(key: string): string | null;
  write(key: string, value: string): void;
  remove(key: string): void;
}

/** 默认存档 */
export function createDefaultSave(): SaveData {
  return {
    schema_version: SAVE_SCHEMA_VERSION,
    stages: {},
    ships: {},
    selectedShip: 'falcon',
    escorts: [],
    currencies: {
      starCoin: 0,
      alloy: 0,
      crystal: 0,
      skinShard: 0,
      sweepTicket: 0,
    },
    collection: {
      enemies: [],
      bosses: [],
      skins: [],
    },
    settings: {
      quality: 'high',
      maxFps: 60,
      vibration: true,
      musicVolume: 0.7,
      sfxVolume: 0.9,
      alarmVolume: 0.8,
      leftHanded: false,
      aimAssist: 0,
    },
    redeemHistory: [],
    signin: createSignInState(),
    daily: createDailyChallengeState(),
    events: createEventState(),
    dropPity: {},
    stamina: createStaminaState(),
    escortRoles: {},
    extraEscortSlots: 0,
    stats: {
      totalGraze: 0,
      totalKills: 0,
      noDamageStages: [],
      shipsUsed: [],
      endlessBest: null,
      ghostReplays: {},
    },
    achievements: { claimed: [] },
    battlePass: { seasonId: '', level: 1, exp: 0, paid: false, claimedFree: -1, claimedPaid: -1 },
    share: { lastRewardDate: '' },
    updatedAt: Date.now(),
  };
}

/**
 * 存档迁移
 * PRD §16.3：存档带 schema_version，升级时走迁移函数
 */
const MIGRATIONS: Record<number, (data: SaveData) => SaveData> = {
  // 示例：v0 → v1 补全新增字段
  0: (data) => ({
    ...createDefaultSave(),
    ...data,
    schema_version: 1,
    currencies: {
      ...createDefaultSave().currencies,
      ...(data.currencies ?? {}),
    },
    settings: {
      ...createDefaultSave().settings,
      ...(data.settings ?? {}),
    },
  }),
  // v1 → v2 新增签到与每日挑战状态（PRD §18）
  1: (data) => ({
    ...data,
    schema_version: 2,
    signin: data.signin ?? createSignInState(),
    daily: data.daily ?? createDailyChallengeState(),
  }),
  // v2 → v3 新增节日活动状态（PRD §12.3）
  2: (data) => ({
    ...data,
    schema_version: 3,
    events: data.events ?? createEventState(),
  }),
  // v3 → v4 新增舰船突破阶位（V3.0 A1）
  3: (data) => ({
    ...data,
    schema_version: 4,
    ships: Object.fromEntries(
      Object.entries(data.ships ?? {}).map(([id, rec]) => [
        id,
        { ...rec, breakthrough: rec.breakthrough ?? 0 },
      ]),
    ),
  }),
  // v4 → v5 新增稀有掉落保底计数（V3.0 A2）
  4: (data) => ({
    ...data,
    schema_version: 5,
    dropPity: data.dropPity ?? {},
  }),
  // v5 → v6 新增体力状态（V3.0 A3）
  5: (data) => ({
    ...data,
    schema_version: 6,
    stamina: data.stamina ?? createStaminaState(),
  }),
  // v6 → v7 新增僚舰角色与额外僚舰位（V3.0 B1）
  6: (data) => ({
    ...data,
    schema_version: 7,
    escortRoles: data.escortRoles ?? {},
    extraEscortSlots: data.extraEscortSlots ?? 0,
  }),
  // v7 → v8 新增主炮模式（V3.0 B2）
  7: (data) => ({
    ...data,
    schema_version: 8,
    ships: Object.fromEntries(
      Object.entries(data.ships ?? {}).map(([id, rec]) => [
        id,
        { ...rec, weaponMode: rec.weaponMode ?? 'standard' },
      ]),
    ),
  }),
  // v8 → v9 新增累计统计与成就领取记录（V4.0 F1）
  8: (data) => ({
    ...data,
    schema_version: 9,
    stats: data.stats ?? {
      totalGraze: 0,
      totalKills: 0,
      noDamageStages: [],
      shipsUsed: [],
      endlessBest: null,
      ghostReplays: {},
    },
    achievements: data.achievements ?? { claimed: [] },
  }),
  // v9 → v10 新增赛季通行证状态（V4.0 F2）
  9: (data) => ({
    ...data,
    schema_version: 10,
    battlePass: data.battlePass ?? {
      seasonId: '',
      level: 1,
      exp: 0,
      paid: false,
      claimedFree: -1,
      claimedPaid: -1,
    },
  }),
  // v10 → v11 新增幽灵回放存档（V4.0 F4）
  10: (data) => ({
    ...data,
    schema_version: 11,
    stats: {
      ...(data.stats ?? {}),
      ghostReplays: data.stats?.ghostReplays ?? {},
    },
  }),
  // v11 → v12 新增分享奖励状态（V4.0 收尾：PRD §11.5 每日首次分享奖励）
  11: (data) => ({
    ...data,
    schema_version: 12,
    share: data.share ?? { lastRewardDate: '' },
  }),
};

/** 执行迁移链 */
export function migrate(data: SaveData): SaveData {
  let current = data;
  let guard = 0;
  while (current.schema_version < SAVE_SCHEMA_VERSION && guard < 100) {
    const migration = MIGRATIONS[current.schema_version];
    if (!migration) break;
    current = migration(current);
    guard += 1;
  }
  current.schema_version = SAVE_SCHEMA_VERSION;
  return current;
}

/** 存档管理器 */
export class SaveManager {
  private readonly key: string;
  private readonly storage: StorageAdapter;
  private data: SaveData;

  constructor(storage: StorageAdapter, key = 'starwars.save.v1') {
    this.storage = storage;
    this.key = key;
    this.data = this.load();
  }

  /** 从存储读取并迁移 */
  private load(): SaveData {
    const raw = this.storage.read(this.key);
    if (!raw) return createDefaultSave();
    try {
      const parsed = JSON.parse(raw) as SaveData;
      return migrate(parsed);
    } catch {
      // 存档损坏时回退到默认存档，不阻塞游戏启动
      return createDefaultSave();
    }
  }

  /** 立即写盘 */
  flush(): void {
    this.data.updatedAt = Date.now();
    this.storage.write(this.key, JSON.stringify(this.data));
  }

  /** 只读访问 */
  get snapshot(): SaveData {
    return this.data;
  }

  /** 修改并写盘 */
  mutate(fn: (data: SaveData) => void): void {
    fn(this.data);
    this.flush();
  }

  /** 获取关卡进度（未通关时返回默认值） */
  getStage(stageId: string): StageProgress {
    return (
      this.data.stages[stageId] ?? {
        stars: 0,
        bestScore: 0,
        bestTime: 0,
        cleared: false,
        sweepCount: 0,
      }
    );
  }

  /**
   * 记录一次通关结果
   * PRD §6.4 / §11.4：只保留历史最优，防止刷分
   */
  recordClear(
    stageId: string,
    result: {
      stars: number;
      score: number;
      time: number;
    },
  ): { isFirstClear: boolean; newBestScore: boolean; newBestTime: boolean } {
    const prev = this.getStage(stageId);
    const isFirstClear = !prev.cleared;
    const newBestScore = result.score > prev.bestScore;
    const newBestTime = prev.bestTime === 0 || result.time < prev.bestTime;

    this.mutate((data) => {
      const cur = data.stages[stageId] ?? {
        stars: 0,
        bestScore: 0,
        bestTime: 0,
        cleared: false,
        sweepCount: 0,
      };
      data.stages[stageId] = {
        stars: Math.max(cur.stars, result.stars),
        bestScore: Math.max(cur.bestScore, result.score),
        bestTime: newBestTime ? result.time : cur.bestTime,
        cleared: true,
        sweepCount: cur.sweepCount,
      };
    });

    return { isFirstClear, newBestScore, newBestTime };
  }

  /** 增加货币 */
  addCurrency(rewards: Partial<SaveData['currencies']>): void {
    this.mutate((data) => {
      for (const [key, amount] of Object.entries(rewards)) {
        if (amount === undefined) continue;
        const k = key as keyof SaveData['currencies'];
        data.currencies[k] += amount;
      }
    });
  }

  /** 解锁舰船 */
  unlockShip(shipId: string): void {
    this.mutate((data) => {
      if (!data.ships[shipId]) {
        data.ships[shipId] = {
          unlocked: true,
          equippedSkin: 'default',
          modules: [],
          level: 1,
          breakthrough: 0,
          weaponMode: 'standard',
        };
      }
    });
  }

  /** 是否已解锁 */
  isShipUnlocked(shipId: string): boolean {
    return data_get(this.data, shipId);
  }

  /** 记录兑换历史 */
  addRedeemHistory(code: string, rewards: string): void {
    this.mutate((data) => {
      data.redeemHistory.unshift({
        code,
        rewards,
        timestamp: Date.now(),
      });
      // 仅保留最近 50 条
      if (data.redeemHistory.length > 50) {
        data.redeemHistory.length = 50;
      }
    });
  }

  /** 收集图鉴 */
  collect(type: 'enemies' | 'bosses' | 'skins', id: string): void {
    this.mutate((data) => {
      const list = data.collection[type];
      if (!list.includes(id)) list.push(id);
    });
  }
}

/** 内部：判断舰船是否解锁 */
function data_get(data: SaveData, shipId: string): boolean {
  return data.ships[shipId]?.unlocked ?? false;
}

/** 内存存储适配器（测试与小游戏临时使用） */
export class MemoryStorage implements StorageAdapter {
  private readonly map = new Map<string, string>();

  read(key: string): string | null {
    return this.map.get(key) ?? null;
  }

  write(key: string, value: string): void {
    this.map.set(key, value);
  }

  remove(key: string): void {
    this.map.delete(key);
  }
}
