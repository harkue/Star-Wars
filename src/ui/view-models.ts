/**
 * 界面数据组装层
 * PRD §8 UI 界面清单；PRD §15 MVP 交付清单。
 *
 * 职责：把「存档 + 配置表」转换为各界面可直接渲染的数据（view model）。
 * 全部为纯函数，无引擎依赖，可单元测试。
 *
 * 好处：表现层只需渲染，不需要任何业务判断；
 *      同一套数据同时供 Cocos UI 与后续可能的 Web/小程序 UI 复用。
 */
import { loadConfig } from '../config/index.ts';
import type { ObjectiveType, ShipId } from '../core/types.ts';
import type { SaveData, StageProgress } from '../core/save/index.ts';
import { calculateTotalScore } from '../core/score/index.ts';
import {
  breakthroughBonus,
  findBreakthroughTier,
  getBreakthroughConfig,
  getBreakthroughCost,
} from '../core/ship/breakthrough.ts';
import type { BreakthroughBonus } from '../core/ship/breakthrough.ts';
import { staminaDisplay } from '../core/stage/stamina.ts';
import { previewSweep } from '../core/stage/sweep.ts';
import { getActiveEventStage, listEventExchanges } from '../core/event/index.ts';
import type { EventState } from '../core/event/index.ts';
import type { ScoreBreakdown, StarResult } from '../core/score/index.ts';
import { computeUnlockedShips, computeUnlockedStages, listShips } from './screens.ts';
import { isEndlessUnlocked } from '../core/endless/index.ts';
import type { EndlessRecord } from '../core/endless/index.ts';

// ── 通用 ──────────────────────────────────────────────────

/** 目标类型的中文标签与说明（PRD §5.3 / §5.4） */
export const OBJECTIVE_LABELS: Record<
  ObjectiveType,
  { label: string; description: string; icon: string }
> = {
  exterminate: {
    label: '歼灭',
    description: '清空全部波次。战斗密度最高，无额外目标。',
    icon: 'icon_objective_common_01',
  },
  escort: {
    label: '护送',
    description: '保护运输舰抵达终点。需同时防守与推进。',
    icon: 'icon_objective_common_01',
  },
  hold: {
    label: '据点防守',
    description: '守住坐标点不被摧毁。需回防，考验清场效率。',
    icon: 'icon_objective_common_01',
  },
  extract: {
    label: '限时撤离',
    description: '在倒计时内脱离包围。强制位移，节奏紧凑。',
    icon: 'icon_objective_common_01',
  },
  traverse: {
    label: '穿越',
    description: '穿越高密度弹幕走廊。偏闪避，评星看擦弹。',
    icon: 'icon_objective_common_01',
  },
  endless: {
    label: '无尽生存',
    description: '波次无限生成、难度递增，无通关概念，死亡即结算。',
    icon: 'icon_objective_common_01',
  },
};

/** 星域标签 */
export const REGION_LABELS: Record<string, string> = {
  solar: '太阳系',
  near: '近域星区',
  galaxy: '银河系',
  void: '深空',
  beyond: '界外',
};

// ── 舰船摘要 ──────────────────────────────────────────────

/** 舰船属性摘要（用于舰船坞对比） */
export interface ShipSummary {
  id: ShipId;
  name: string;
  role: string;
  /** 是否已解锁 */
  unlocked: boolean;
  /** 未解锁原因（解锁条件描述） */
  lockHint?: string;
  /** 是否为当前选择 */
  selected: boolean;
  /** 皮肤 ID */
  equippedSkin: string;
  stats: {
    /** 装甲 + 护盾（总承伤） */
    durability: number;
    armor: number;
    shield: number;
    /** 移速 */
    speed: number;
    /** 主炮 DPS */
    dps: number;
    /** 技能冷却 */
    skillCooldown: number;
  };
  skill: {
    id: string;
    name: string;
    description: string;
    cooldown: number;
  };
  /** 突破状态（V3.0 A1） */
  breakthrough: {
    /** 当前阶位 */
    tier: number;
    /** 最高阶位 */
    maxTier: number;
    /** 当前阶位名称 */
    name: string;
    /** 当前阶位加成（E3：界面展示用） */
    bonus: BreakthroughBonus;
    /** 下一阶加成（已满阶为 null，E3：界面展示用） */
    nextBonus: BreakthroughBonus | null;
    /** 下一阶消耗（已满阶为 null） */
    cost: { crystal: number; alloy: number } | null;
  };
}

/** 组装舰船坞数据 */
export function buildShipyard(save: SaveData): {
  ships: ShipSummary[];
  selectedShipId: ShipId;
  unlockedCount: number;
} {
  const config = loadConfig();
  const cleared = new Set(
    Object.entries(save.stages)
      .filter(([, p]) => p.cleared)
      .map(([id]) => id),
  );
  const unlocked = computeUnlockedShips(cleared);
  const selected = (save.selectedShip as ShipId) ?? 'falcon';

  const ships: ShipSummary[] = listShips().map((id) => {
    const cfg = config.ships.get(id);
    if (!cfg) throw new Error(`缺少舰船配置: ${id}`);
    const dps = (cfg.mainGun.pellets * cfg.mainGun.damage) / cfg.mainGun.interval;
    const isUnlocked = unlocked.has(id);
    return {
      id,
      name: cfg.name,
      role: cfg.role,
      unlocked: isUnlocked,
      lockHint: isUnlocked ? undefined : cfg.unlockText,
      selected: id === selected,
      equippedSkin: save.ships[id]?.equippedSkin ?? 'default',
      stats: {
        durability: cfg.armor + cfg.shield,
        armor: cfg.armor,
        shield: cfg.shield,
        speed: cfg.speed,
        dps: Math.round(dps * 10) / 10,
        skillCooldown: cfg.skill.cooldown,
      },
      skill: {
        id: cfg.skill.id,
        name: cfg.skill.name,
        description: cfg.skill.description,
        cooldown: cfg.skill.cooldown,
      },
      breakthrough: (() => {
        const tier = save.ships[id]?.breakthrough ?? 0;
        const bc = getBreakthroughCost(tier);
        return {
          tier,
          maxTier: getBreakthroughConfig().maxTier,
          name: findBreakthroughTier(tier)?.name ?? '初始',
          bonus: breakthroughBonus(tier),
          nextBonus: bc ? breakthroughBonus(tier + 1) : null,
          cost: bc ? { crystal: bc.crystal, alloy: bc.alloy } : null,
        };
      })(),
    };
  });

  return {
    ships,
    selectedShipId: selected,
    unlockedCount: unlocked.size,
  };
}

// ── 关卡摘要 ──────────────────────────────────────────────

/** 关卡摘要 */
export interface StageSummary {
  id: string;
  name: string;
  region: string;
  regionLabel: string;
  /** 是否已解锁 */
  unlocked: boolean;
  /** 是否已通关 */
  cleared: boolean;
  /** 最高星级 0–3 */
  stars: number;
  bestScore: number;
  bestTime: number;
  /** 目标类型与说明 */
  objective: { type: ObjectiveType; label: string; description: string };
  /** 波次数 */
  waveCount: number;
  /** 敌人构成（中文名列表） */
  enemyNames: string[];
  /** 是否 Boss 关 */
  hasBoss: boolean;
  /** 倒计时（秒） */
  timeLimit: number | null;
  /** 星级条件文案 */
  starConditions: { label: string; description: string }[];
  /**
   * V3.0 C1：活动专属关卡信息（普通关卡为 undefined）
   * 活动关卡复用 baseStage 的波次/难度/目标，活动期才可进入，通关发 limitMaterial
   */
  event?: {
    /** 活动 ID */
    eventId: string;
    /** 活动名 */
    eventName: string;
    /** 通关发放的活动材料 */
    limitMaterial: string;
    /** 材料数量 */
    limitMaterialAmount: number;
  };
}

/** 星级条件的文案 */
function describeStarCondition(
  condition: { type: string; value: number },
): { label: string; description: string } {
  switch (condition.type) {
    case 'clear':
      return { label: '★', description: '完成关卡' };
    case 'time_under':
      return { label: '★★', description: `用时 ≤ ${condition.value} 秒` };
    case 'low_damage':
      return {
        label: '★★',
        description: `承受伤害 ≤ ${Math.round(condition.value * 100)}% 最大生命`,
      };
    case 'no_damage':
      return { label: '★★', description: '无伤通关' };
    case 'graze_over':
      return { label: '★★★', description: `擦弹 ≥ ${condition.value} 次` };
    case 'escort_hp_above':
      return {
        label: '★★',
        description: `运输舰剩余 HP ≥ ${Math.round(condition.value * 100)}%`,
      };
    case 'outpost_hp_above':
      return {
        label: '★★',
        description: `据点剩余 HP ≥ ${Math.round(condition.value * 100)}%`,
      };
    case 'time_remaining_over':
      return {
        label: '★★',
        description: `剩余时间 ≥ ${condition.value} 秒`,
      };
    default:
      return { label: '', description: condition.type };
  }
}

/** 组装单个关卡摘要 */
export function buildStageSummary(
  stageId: string,
  save: SaveData,
  now: Date = new Date(),
): StageSummary | null {
  const config = loadConfig();
  const eventStage = getActiveEventStage(stageId, now);
  const baseStage = eventStage
    ? config.stages.get(eventStage.stage.baseStage)
    : undefined;
  const stage = config.stages.get(stageId) ?? baseStage;
  if (!stage) return null;

  // 活动关卡的进度跟随 baseStage（避免污染线性解锁链与总分统计）
  const progressStageId = eventStage ? eventStage.stage.baseStage : stageId;
  const progress: StageProgress = save.stages[progressStageId] ?? {
    stars: 0,
    bestScore: 0,
    bestTime: 0,
    cleared: false,
    sweepCount: 0,
  };

  const clearedStages = Object.entries(save.stages)
    .filter(([, p]) => p.cleared)
    .map(([id]) => id);
  const unlocked = computeUnlockedStages(clearedStages, config.stageOrder);

  // 敌人构成（去重，保持波次顺序）
  const enemyNames: string[] = [];
  const seen = new Set<string>();
  for (const wave of stage.waves) {
    for (const entry of wave.entries) {
      const id = entry.enemyType ?? 'scout';
      if (seen.has(id)) continue;
      seen.add(id);
      const cfg = config.enemies.get(id);
      enemyNames.push(cfg?.name ?? id);
    }
  }

  const objMeta = OBJECTIVE_LABELS[stage.objective.type];

  return {
    id: stage.id,
    // V3.0 C1：活动关卡显示活动专有关卡名
    name: eventStage ? eventStage.stage.name : stage.name,
    region: stage.region,
    regionLabel: REGION_LABELS[stage.region] ?? stage.region,
    // 活动关卡活动期即可进入，不参与线性解锁链
    unlocked: eventStage ? true : unlocked.has(stage.id),
    cleared: progress.cleared,
    stars: progress.stars,
    bestScore: progress.bestScore,
    bestTime: progress.bestTime,
    objective: {
      type: stage.objective.type,
      label: objMeta.label,
      description: objMeta.description,
    },
    waveCount: stage.waves.length,
    enemyNames,
    hasBoss: stage.hasBoss,
    timeLimit: stage.timeLimit,
    starConditions: stage.starConditions.map(describeStarCondition),
    ...(eventStage
      ? {
          event: {
            eventId: eventStage.event.id,
            eventName: eventStage.event.name,
            limitMaterial: eventStage.stage.limitMaterial,
            limitMaterialAmount: eventStage.stage.limitMaterialAmount,
          },
        }
      : {}),
  };
}

/** 组装关卡准备页数据 */
export function buildStageBriefing(
  stageId: string,
  save: SaveData,
  now: Date = new Date(),
) {
  const config = loadConfig();
  const summary = buildStageSummary(stageId, save, now);
  if (!summary) throw new Error(`关卡不存在: ${stageId}`);

  // 推荐舰型：按解锁状态与定位给出
  const cleared = Object.entries(save.stages)
    .filter(([, p]) => p.cleared)
    .map(([id]) => id);
  const unlockedShips = computeUnlockedShips(cleared);

  // 目标类型对应的建议
  const recommendation: Record<ObjectiveType, ShipId[]> = {
    exterminate: ['falcon', 'anvil'],
    traverse: ['swift', 'falcon'],
    escort: ['anvil', 'falcon'],
    hold: ['anvil', 'falcon'],
    extract: ['swift', 'falcon'],
    endless: ['anvil', 'falcon'], // V4.0 F3：无尽生存推荐高耐久舰船
  };
  const recommended = (recommendation[summary.objective.type] ?? ['falcon']).filter(
    (id) => unlockedShips.has(id),
  );

  // V3.0 C1：活动关卡取 baseStage 配置（难度/敌人总数口径一致）
  const eventStage = getActiveEventStage(stageId);
  const stage = config.stages.get(eventStage ? eventStage.stage.baseStage : stageId)!;
  return {
    ...summary,
    recommendedShipIds: recommended.length ? recommended : ['falcon'],
    difficultyKey: stage.difficultyKey,
    /** 敌人总数（含难度系数） */
    totalEnemies: stage.waves.reduce(
      (sum, w) =>
        sum +
        w.entries.reduce(
          (s, e) => s + Math.round(e.count * (config.difficulty.get(stage.difficultyKey)?.countMultiplier ?? 1)),
          0,
        ),
      0,
    ),
    /** V3.0 E1：扫荡预览（已通关时可用） */
    sweep: summary.cleared
      ? (() => {
          const p = previewSweep(stageId, save);
          return {
            ok: p.ok,
            reason: p.reason,
            rewards: p.rewards,
            ratio: p.ratio,
            nextIndex: p.nextIndex,
            sweepCount: save.stages[stageId]?.sweepCount ?? 0,
          };
        })()
      : null,
  };
}

// ── 活动材料兑换（V3.0 C2） ────────────────────────────────

/** 活动材料兑换条目（界面可直接渲染） */
export interface EventExchangeItem {
  /** 兑换项 ID */
  id: string;
  /** 展示名 */
  label: string;
  /** 消耗的活动材料 */
  material: string;
  /** 玩家当前持有量 */
  have: number;
  /** 消耗数量 */
  cost: number;
  /** 是否可兑换（材料充足） */
  affordable: boolean;
  /** 奖励文案（如「星币 ×3000」） */
  rewardText: string;
}

/**
 * 组装活动材料兑换列表（PRD §12.3：限定材料兑换永久内容）
 * 活动结束后材料保留，仍可兑换
 */
export function buildEventExchangeView(
  eventId: string,
  state: EventState,
): EventExchangeItem[] {
  return listEventExchanges(eventId).map((ex) => {
    const have = state.materials[ex.material] ?? 0;
    const rewardParts = Object.entries(ex.reward).map(([k, v]) => `${k} ×${v}`);
    return {
      id: ex.id,
      label: ex.label ?? ex.material,
      material: ex.material,
      have,
      cost: ex.cost,
      affordable: have >= ex.cost,
      rewardText: rewardParts.join(' + '),
    };
  });
}

// ── 主菜单 ────────────────────────────────────────────────

/** 主菜单数据 */
export interface MainMenuViewModel {
  /** 玩家名（游客显示为随机昵称） */
  playerName: string;
  /** 累计得分 */
  totalScore: number;
  /** 已获星数 */
  totalStars: number;
  /** 已通关关卡数 */
  clearedStages: number;
  /** 总关卡数 */
  totalStages: number;
  currencies: SaveData['currencies'];
  /** 体力（V3.0 A3） */
  stamina: { current: number; max: number; secondsToNext: number };
  /** 当前舰船 */
  currentShip: ShipSummary | null;
  /** 继续游戏的目标关卡（下一个未通关的已解锁关卡） */
  nextStage: StageSummary | null;
  /** 未解锁舰船数（用于红点提示） */
  pendingShipUnlocks: number;
  /** V4.0 F3：无尽生存是否已解锁（深空终章通关） */
  endlessUnlocked: boolean;
  /** V4.0 F3：最高无尽分纪录（null = 尚无纪录） */
  endlessBest: EndlessRecord | null;
}

/** 组装主菜单数据 */
export function buildMainMenu(save: SaveData): MainMenuViewModel {
  const config = loadConfig();
  const clearedStages = Object.entries(save.stages)
    .filter(([, p]) => p.cleared)
    .map(([id]) => id);

  const unlocked = computeUnlockedStages(clearedStages, config.stageOrder);
  const unlockedShips = computeUnlockedShips(clearedStages);

  // 下一个待挑战关卡：第一个已解锁但未通关的
  let nextStage: StageSummary | null = null;
  for (const id of config.stageOrder) {
    if (!unlocked.has(id)) break;
    if (!save.stages[id]?.cleared) {
      nextStage = buildStageSummary(id, save);
      break;
    }
  }

  const shipyard = buildShipyard(save);
  const currentShip =
    shipyard.ships.find((s) => s.id === save.selectedShip) ?? shipyard.ships[0] ?? null;

  return {
    playerName: '指挥官',
    totalScore: calculateTotalScore(
      Object.fromEntries(
        Object.entries(save.stages).map(([id, p]) => [id, p.bestScore]),
      ),
    ),
    totalStars: Object.values(save.stages).reduce((s, p) => s + p.stars, 0),
    clearedStages: clearedStages.length,
    totalStages: config.stageOrder.length,
    currencies: { ...save.currencies },
    stamina: staminaDisplay(save.stamina),
    currentShip,
    nextStage,
    pendingShipUnlocks: listShips().length - unlockedShips.size,
    endlessUnlocked: isEndlessUnlocked(save),
    endlessBest: save.stats.endlessBest ?? null,
  };
}

// ── 结算页 ────────────────────────────────────────────────

/** 结算页数据 */
export interface ResultViewModel {
  victory: boolean;
  /** 失败原因文案 */
  failMessage?: string;
  stageId: string;
  stageName: string;
  /** V4.0 收尾：出战舰型名（分享卡展示） */
  shipName: string;
  stars: {
    value: number;
    max: number;
    details: {
      label: string;
      description: string;
      met: boolean;
      actual: string;
      required: string;
    }[];
  };
  score: ScoreBreakdown;
  /** 战斗统计 */
  stats: {
    kills: number;
    eliteKills: number;
    bossKills: number;
    graze: number;
    maxCombo: number;
    damageTaken: number;
    elapsed: number;
  };
  /** 本次获得的奖励 */
  rewards: {
    starCoin: number;
    alloy: number;
    crystal: number;
    skinShard: number;
  } | null;
  /** 是否首通 */
  isFirstClear: boolean;
  /** 破纪录提示 */
  newRecords: {
    score: boolean;
    time: boolean;
  };
  /**
   * V4.0 F3：无尽模式专用结算（无星级/首通/奖励，仅无尽分与波数）
   * 存在时表现层应隐藏星级/得分明细/奖励，改渲染无尽数据
   */
  endless?: {
    /** 本次无尽分（存活×10 + 击杀×5） */
    score: number;
    /** 本次达成波数 */
    waves: number;
    /** 本次存活秒数 */
    elapsed: number;
    /** 本次击杀数 */
    kills: number;
    /** 更新后的最高纪录 */
    best: EndlessRecord;
    /** 是否刷新纪录 */
    isRecord: boolean;
  };
}

/** 组装结算页数据 */
export function buildResult(
  stageId: string,
  outcome: {
    victory: boolean;
    failReason?: 'player_dead' | 'target_dead' | 'timeout';
    elapsed: number;
    kills: number;
    eliteKills: number;
    bossKills: number;
    graze: number;
    maxCombo: number;
    damageTaken: number;
  },
  stars: StarResult,
  score: ScoreBreakdown,
  save: SaveData,
  record: { isFirstClear: boolean; newBestScore: boolean; newBestTime: boolean },
  firstClearRewards?: {
    starCoin: number;
    alloy: number;
    crystal: number;
    skinShard: number;
  },
): ResultViewModel {
  const config = loadConfig();
  const stage = config.stages.get(stageId);
  const progress = save.stages[stageId];

  const failMessages: Record<string, string> = {
    player_dead: '主舰损毁，任务失败',
    target_dead: '目标单位被摧毁，任务失败',
    timeout: '未能及时撤离，任务失败',
  };

  return {
    victory: outcome.victory,
    failMessage: outcome.victory
      ? undefined
      : failMessages[outcome.failReason ?? 'player_dead'],
    stageId,
    stageName: stage?.name ?? stageId,
    shipName: config.ships.get(save.selectedShip)?.name ?? save.selectedShip,
    stars: {
      value: stars.stars,
      max: 3,
      details: stars.conditions.map((c) => {
        const desc = describeStarCondition(c.condition);
        return {
          label: desc.label,
          description: desc.description,
          met: c.met,
          actual: formatConditionValue(c.condition.type, c.actual),
          required: formatConditionValue(c.condition.type, c.required),
        };
      }),
    },
    score,
    stats: {
      kills: outcome.kills,
      eliteKills: outcome.eliteKills,
      bossKills: outcome.bossKills,
      graze: outcome.graze,
      maxCombo: outcome.maxCombo,
      damageTaken: Math.round(outcome.damageTaken),
      elapsed: Math.round(outcome.elapsed),
    },
    rewards: outcome.victory ? (firstClearRewards ?? null) : null,
    isFirstClear: record.isFirstClear,
    newRecords: {
      score: record.newBestScore,
      time: record.newBestTime,
    },
    ...(progress ? {} : {}),
  };
}

/** 格式化星级条件的实际值 */
function formatConditionValue(type: string, value: number): string {
  switch (type) {
    case 'low_damage':
    case 'escort_hp_above':
    case 'outpost_hp_above':
      return `${Math.round(value * 100)}%`;
    case 'time_under':
    case 'time_remaining_over':
      return `${Math.round(value)} 秒`;
    default:
      return String(Math.round(value));
  }
}

// ── 图鉴 ──────────────────────────────────────────────────

/** 图鉴数据 */
export interface CollectionViewModel {
  enemies: {
    id: string;
    name: string;
    collected: boolean;
    hp: number;
    behavior: string;
  }[];
  bosses: {
    id: string;
    name: string;
    collected: boolean;
    hp: number;
    mechanics: string;
  }[];
  counts: {
    enemies: { collected: number; total: number };
    bosses: { collected: number; total: number };
    skins: { collected: number; total: number };
  };
}

/** 组装图鉴数据 */
export function buildCollection(save: SaveData): CollectionViewModel {
  const config = loadConfig();
  const collectedEnemies = new Set(save.collection.enemies);
  const collectedBosses = new Set(save.collection.bosses);

  const enemies = [...config.enemies.values()].map((e) => ({
    id: e.id,
    name: e.name,
    collected: collectedEnemies.has(e.id),
    hp: e.hp,
    behavior: e.behavior,
  }));
  const bosses = [...config.bosses.values()].map((b) => ({
    id: b.id,
    name: b.name,
    collected: collectedBosses.has(b.id),
    hp: b.hp,
    mechanics: b.mechanics,
  }));

  return {
    enemies,
    bosses,
    counts: {
      enemies: {
        collected: collectedEnemies.size,
        total: enemies.length,
      },
      bosses: {
        collected: collectedBosses.size,
        total: bosses.length,
      },
      skins: {
        collected: save.collection.skins.length,
        total: 0,
      },
    },
  };
}
