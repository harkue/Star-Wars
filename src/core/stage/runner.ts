/**
 * 关卡系统
 * PRD §5 关卡设计；PRD §5.4 目标判定细则。
 *
 * 职责：
 * - 把关卡配置与战斗世界组装起来
 * - 管理关卡级的状态流转（准备 → 战斗 → 结算）
 * - 依据目标类型判定胜负并给出星级
 */
import { loadConfig, getDifficulty, getTargetUnitConfig } from '../../config/index.ts';
import { BattleWorld } from '../battle/world.ts';
import type { BattleInput, BattleOutcome } from '../battle/world.ts';
import type { TargetUnit } from '../battle/entities.ts';
import { SCREEN } from '../types.ts';
import type { ShipId, StageConfig } from '../types.ts';
import { createDefaultLoadout } from '../ship/loadout.ts';
import type { Loadout } from '../ship/loadout.ts';
import { calculateStageScore, evaluateStars } from '../score/index.ts';
import type { ScoreBreakdown, StarResult } from '../score/index.ts';

/** 关卡状态 */
export type StagePhase =
  | 'briefing' // 出击过场
  | 'combat' // 战斗中
  | 'cleared' // 通关
  | 'failed'; // 失败

/** 关卡运行结果 */
export interface StageResult {
  stageId: string;
  victory: boolean;
  failReason?: 'player_dead' | 'target_dead' | 'timeout';
  outcome: BattleOutcome;
  stars: StarResult;
  score: ScoreBreakdown;
  /** 可领取的首通奖励（仅首次通关） */
  firstClearRewards?: {
    starCoin: number;
    alloy: number;
    crystal: number;
    skinShard: number;
  };
}

/** 出击过场时长（秒），PRD §5.2 */
const BRIEFING_DURATION = 10;

/**
 * 关卡运行器
 * 管理一局关卡的完整生命周期
 */
export class StageRunner {
  readonly stage: StageConfig;
  readonly shipId: ShipId;

  private world: BattleWorld | null = null;
  private phase: StagePhase = 'briefing';
  private briefingTimer = BRIEFING_DURATION;
  private result: StageResult | null = null;

  /** 出战编队（改装 / 升级 / 僚舰） */
  readonly loadout: Loadout;
  /** 突破阶位（V3.0 A1） */
  readonly breakthroughTier: number;
  /** 稀有掉落保底计数（V3.0 A2） */
  readonly dropPity: Record<string, number>;
  /** 关卡星区（V3.0 A2） */
  readonly region: string;
  /** 主炮模式（V3.0 B2） */
  readonly weaponMode: string;

  constructor(
    stageId: string,
    shipId: ShipId,
    rngSeed?: number,
    loadout?: Loadout,
    /** 舰船突破阶位（V3.0 A1，默认 0） */
    breakthroughTier = 0,
    /** 关卡星区（V3.0 A2：掉落概率分级） */
    region?: string,
    /** 稀有掉落保底计数（V3.0 A2，会被原地更新） */
    dropPity?: Record<string, number>,
    /** 主炮模式（V3.0 B2） */
    weaponMode?: string,
  ) {
    const config = loadConfig();
    const stage = config.stages.get(stageId);
    if (!stage) throw new Error(`关卡不存在: ${stageId}`);
    this.stage = stage;
    this.shipId = shipId;
    this.rngSeed = rngSeed;
    this.loadout = loadout ?? { ...createDefaultLoadout(shipId), shipId };
    this.breakthroughTier = breakthroughTier;
    this.region = region ?? stage.region ?? 'solar';
    this.dropPity = dropPity ?? {};
    this.weaponMode = weaponMode ?? 'standard';
  }

  private readonly rngSeed?: number;

  /** 拾取物回调（皮肤碎片等入账） */
  onPickup?: (item: string, amount: number) => void;

  /** 当前阶段 */
  get currentPhase(): StagePhase {
    return this.phase;
  }

  /** 战斗世界（过场结束后创建） */
  get battleWorld(): BattleWorld | null {
    return this.world;
  }

  /** 稀有掉落保底计数（V3.0 A2，供会话层写回存档） */
  get dropPityState(): Record<string, number> {
    return { ...this.dropPity };
  }

  /** 结算结果（结束后可用） */
  get stageResult(): StageResult | null {
    return this.result;
  }

  /** 剩余过场时间 */
  get briefingRemaining(): number {
    return Math.max(0, this.briefingTimer);
  }

  /**
   * 更新一帧
   * @param dt 秒
   * @param input 战斗输入
   */
  update(dt: number, input: BattleInput): void {
    if (this.phase === 'briefing') {
      this.briefingTimer -= dt;
      if (this.briefingTimer <= 0) {
        this.startCombat();
      }
      return;
    }

    if (this.phase === 'combat' && this.world) {
      this.world.update(dt, input);
      if (this.world.finished) {
        this.finish();
      }
    }
  }

  /** 跳过过场 */
  skipBriefing(): void {
    if (this.phase === 'briefing') {
      this.briefingTimer = 0;
      this.startCombat();
    }
  }

  /** 开始战斗 */
  private startCombat(): void {
    const config = loadConfig();
    const diff = getDifficulty(config, this.stage);
    const ship = config.ships.get(this.shipId);
    if (!ship) throw new Error(`舰船不存在: ${this.shipId}`);

    // 目标单位（护送 / 防守）
    const unitCfg = getTargetUnitConfig(config, this.stage);
    let targetUnit: TargetUnit | undefined;
    if (unitCfg) {
      targetUnit = {
        kind: 'targetUnit',
        alive: true,
        x: SCREEN.width / 2,
        y: this.stage.objective.type === 'escort' ? 1400 : 700,
        hp: unitCfg.hp,
        maxHp: unitCfg.hp,
        shield: unitCfg.shield,
        maxShield: unitCfg.shield,
        radius: unitCfg.radius,
        speed: unitCfg.speed,
        pathT: 0,
        unitType: this.stage.objective.type === 'escort' ? 'escort' : 'hold',
        noDamageTimer: 0,
      timeSinceDamage: 99,
        shieldRegen: unitCfg.shieldRegen,
        shieldRegenDelay: 2,
      };
    }

    this.world = new BattleWorld({
      ship,
      loadout: this.loadout,
      breakthroughTier: this.breakthroughTier,
      region: this.region,
      dropPity: this.dropPity,
      weaponMode: this.weaponMode,
      stage: this.stage,
      enemyConfigs: config.enemies,
      bossConfigs: config.bosses,
      enemyHpMultiplier: diff.hpMultiplier,
      enemyDamageMultiplier: diff.damageMultiplier,
      enemyBulletSpeedMultiplier: diff.bulletSpeedMultiplier,
      enemyCountMultiplier: diff.countMultiplier,
      targetUnit,
      targetUnitAttack: config.targetUnitAttack,
      energyMax: config.energy.max,
      energyRegen: config.energy.regenPerSecond,
      energyRegenDelay: config.energy.regenDelay,
      ammoInitial: config.ammo.initial,
      ammoMax: config.ammo.max,
      ammoPickup: config.ammo.pickupAmount,
      onPickup: this.onPickup,
      timeLimit: this.stage.timeLimit,
      windPush: Number(this.stage.objective.params.windPushSpeed ?? 0),
      eliteKillTimeBonus: Number(
        this.stage.objective.params.eliteKillTimeBonus ?? 0,
      ),
      rngSeed: this.rngSeed,
    });

    this.phase = 'combat';
  }

  /** 结束并结算 */
  private finish(): void {
    if (!this.world || !this.world.outcome) return;
    const outcome = this.world.outcome;
    const ship = loadConfig().ships.get(this.shipId)!;

    // 星级评定
    const stars = evaluateStars(this.stage, {
      victory: outcome.victory,
      score: 0,
      elapsed: outcome.elapsed,
      damageTaken: outcome.damageTaken,
      maxHp: ship.armor + ship.shield,
      graze: outcome.graze,
      targetHpRatio: outcome.targetHpRatio,
      timeRemaining: outcome.timeRemaining,
    });

    const score = calculateStageScore(outcome, stars.stars);

    // 首通奖励（仅首次通关，PRD §5.4）
    const config = loadConfig();
    const firstClear = config.firstClearRewards.get(this.stage.id);
    const firstClearRewards =
      outcome.victory && firstClear
        ? {
            starCoin: firstClear.starCoin,
            alloy: firstClear.alloy,
            crystal: firstClear.crystal,
            skinShard: firstClear.skinShard,
          }
        : undefined;

    this.phase = outcome.victory ? 'cleared' : 'failed';
    this.result = {
      stageId: this.stage.id,
      victory: outcome.victory,
      failReason: outcome.failReason,
      outcome,
      stars,
      score,
      firstClearRewards,
    };
  }

  /** 释放技能（战斗中） */
  activateSkill(): boolean {
    return this.world?.activateSkill() ?? false;
  }
}
