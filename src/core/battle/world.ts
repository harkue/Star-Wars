/**
 * 战斗世界
 * PRD §6 战斗系统核心实现。
 *
 * 设计要点：
 * - 帧率无关：所有运动由 dt 驱动（PRD §16.3）
 * - 逻辑与表现分离：本模块不引用任何引擎 API
 * - 碰撞用圆检测，判定框比视觉尺寸小（宽容判定）
 */
import { computeLoadoutStats } from '../ship/loadout.ts';
import { rareDropChance, regionDropBonus } from '../stage/drop-progression.ts';
import { getEscortRole } from '../ship/escorts.ts';
import { resolveGun, type ResolvedGun } from '../ship/weapons.ts';
import type { Loadout, LoadoutStats } from '../ship/loadout.ts';
import {
  ENEMY_EXIT_Y,
  ENEMY_SPAWN_Y,
  GLOBAL,
  PLAYER_START_RATIO,
  SCREEN,
} from '../types.ts';
import type { BossConfig, EnemyConfig, ShipConfig, StageConfig, Wave, WaveEntry } from '../types.ts';
import {
  ActiveList,
} from './pool.ts';
import type {
  Decoy,
  Enemy,
  EnemyBullet,
  EnemyBulletPattern,
  Pickup,
  Player,
  PlayerBullet,
  TargetUnit,
} from './entities.ts';
import { createPlayerStats, weakPointOffset } from './entities.ts';
import type { Escort } from './entities.ts';
import {
  PLAYER_AREA,
  Rng,
  circlesOverlap,
  clamp,
  clampToRect,
  distanceSq,
  length,
  normalizeAngle,
  pathPosition,
} from './math.ts';

/** 战斗事件（供表现层订阅） */
export type BattleEvent =
  | { type: 'shoot'; x: number; y: number }
  | { type: 'enemyShoot'; x: number; y: number }
  | { type: 'enemyHit'; x: number; y: number; damage: number; weak: boolean; weakPoint?: Enemy['weakPoint'] }
  | { type: 'enemyKilled'; x: number; y: number; kind: 'enemy' | 'elite' | 'elite_boss' | 'boss' }
  | { type: 'playerHit'; x: number; y: number; damage: number }
  | { type: 'playerDead' }
  | { type: 'waveAnnounce'; wave: number } // V4.0 F3：无尽模式新一波播报
  | { type: 'bossEnter'; bossId: string; name: string } // Boss 出场播报（V4.1.4）
  | { type: 'graze'; x: number; y: number }
  | { type: 'skillActivated'; skillId: string }
  | { type: 'decoySpawned'; x: number; y: number; id: number }
  | { type: 'decoyHit'; x: number; y: number; hp: number }
  | { type: 'decoyDestroyed'; x: number; y: number }
  | { type: 'decoyExpired'; x: number; y: number }
  | { type: 'pickup'; item: string; amount: number }
  | { type: 'targetUnitHit'; x: number; y: number; hp: number }
  | { type: 'targetUnitDead' }
  | { type: 'phaseChanged'; phase: number }
  | { type: 'bossSkill'; bossId: string }
  | { type: 'hitStop'; duration: number };

/** 战斗结果 */
export interface BattleOutcome {
  /** 是否胜利 */
  victory: boolean;
  /** 失败原因 */
  failReason?: 'player_dead' | 'target_dead' | 'timeout';
  /** 用时（秒） */
  elapsed: number;
  /** 击杀数 */
  kills: number;
  /** 精英击杀数 */
  eliteKills: number;
  /** Boss 击杀数 */
  bossKills: number;
  /** 擦弹数 */
  graze: number;
  /** 最高连击 */
  maxCombo: number;
  /** 承受伤害 */
  damageTaken: number;
  /** 目标单位剩余血量比例（护送/防守关） */
  targetHpRatio?: number;
  /** 剩余时间（撤离关） */
  timeRemaining?: number;
}

/** 战斗世界配置 */
export interface BattleWorldOptions {
  ship: ShipConfig;
  /** 出战编队（改装与升级后的实际属性，PRD §3.3 / §3.4） */
  loadout?: Loadout;
  /** 舰船突破阶位（V3.0 A1，默认 0） */
  breakthroughTier?: number;
  /** 关卡所属星区（V3.0 A2：普通掉落概率分级） */
  region?: string;
  /** 主炮模式（V3.0 B2，缺省 standard） */
  weaponMode?: string;
  /** 稀有掉落保底计数（V3.0 A2，会被原地更新） */
  dropPity?: Record<string, number>;
  stage: StageConfig;
  enemyConfigs: Map<string, EnemyConfig>;
  /** Boss 配置表 */
  bossConfigs?: Map<string, BossConfig>;
  bossHp?: number;
  enemyHpMultiplier: number;
  enemyDamageMultiplier: number;
  enemyBulletSpeedMultiplier: number;
  enemyCountMultiplier: number;
  targetUnit?: TargetUnit;
  timeLimit: number | null;
  /** 撤离关的风压推力 */
  windPush?: number;
  /** 撤离关击破精英回补时间 */
  eliteKillTimeBonus?: number;
  /** 敌人攻击目标单位的参数 */
  targetUnitAttack?: { interval: number; damage: number };
  /** 拾取物结算回调（用于皮肤碎片等需要入账的道具） */
  onPickup?: (item: string, amount: number) => void;
  /** 能量上限 */
  energyMax?: number;
  /** 能量回复速度 */
  energyRegen?: number;
  /** 能量回复脱战延迟 */
  energyRegenDelay?: number;
  /** 弹药初始值 */
  ammoInitial?: number;
  /** 弹药上限 */
  ammoMax?: number;
  /** 弹药拾取量 */
  ammoPickup?: number;
  rngSeed?: number;
}

/** 内部 ID 分配器 */
let nextEntityId = 1;

export class BattleWorld {
  readonly player: Player;
  readonly enemies = new ActiveList<Enemy>();
  readonly playerBullets = new ActiveList<PlayerBullet>();
  readonly enemyBullets = new ActiveList<EnemyBullet>();
  readonly pickups = new ActiveList<Pickup>();
  /** 残影诱饵（V5.0 B3：蜂鸟 Swift 技能） */
  readonly decoys = new ActiveList<Decoy>();
  /** 僚舰（PRD §3.4） */
  readonly escorts: Escort[] = [];

  /** 目标单位（护送/防守） */
  targetUnit: TargetUnit | null;

  /** 关卡星区（V3.0 A2：掉落概率分级） */
  private readonly region: string;
  /** 稀有掉落保底计数（V3.0 A2，跨关持久化引用） */
  private readonly dropPity: Record<string, number>;
  /** 模式作用后的主炮参数（V3.0 B2） */
  private readonly gun: ResolvedGun;

  /** 稀有掉落保底计数（V3.0 A2，供会话层写回存档） */
  get dropPityState(): Record<string, number> {
    return { ...this.dropPity };
  }

  /** 当前 Boss（存活时返回；否则 null）— 供 HUD 血条展示（#90） */
  get boss(): Enemy | null {
    let found: Enemy | null = null;
    this.enemies.forEach((e) => {
      if (e.bossId) found = e;
    });
    return found;
  }

  /** 当前精英小 Boss（phaseThresholds 非空且非 Boss，存活时返回）— V3.0 B3 */
  get miniBoss(): Enemy | null {
    let found: Enemy | null = null;
    this.enemies.forEach((e) => {
      if (!e.bossId && e.phaseThresholds.length > 0) found = e;
    });
    return found;
  }

  /** 波次状态 */
  private waveIndex = 0;
  private waveTimer = 0;
  /** 无尽模式：本地可变波次副本（清空即追加下一波，V4.0 F3） */
  private endlessWaves: Wave[] | null = null;
  /** 无尽模式：已生成的波次数（难度递增口径） */
  private endlessWaveNumber = 0;
  private entryTimers: {
    time: number;
    spawned: number;
    total: number;
    config: EnemyConfig;
    path: string;
    interval: number;
    isBoss: boolean;
  }[] = [];

  /** 关卡计时 */
  elapsed = 0;
  timeRemaining: number | null;

  /** 穿越关纵向推进进度 0→1（PRD §5.4.5） */
  traverseProgress = 0;
  private traverseStartY = 0;
  /** 穿越关分段推进：需依次穿越的段数 */
  private traverseSegments = 1;
  private traverseSegment = 0;
  /** 穿越关走廊顶部 y */
  private corridorTopY = 0;
  /** 撤离关撤离区 y（玩家抵达此高度即通关，PRD §5.4.4） */
  private extractZoneY = EXTRACT_ZONE_Y;
  /** 当前段的计时器 */
  private segmentTimer = 0;
  /** 闸门判定半径：该范围内有存活敌人时闸门关闭（逻辑像素） */
  private gateCheckRadius = 220;
  /** 敌人布点的段轮转游标 */
  private enemyGateCursor = 0;

  /** 闸门锚点：各段终点附近的敌人布点 y */
  private gateAnchorY(): number {
    const segmentHeight =
      (this.traverseStartY - this.corridorTopY) /
      Math.max(1, this.traverseSegments);
    // 依次在各段终点布点：第 0 段的终点在最下方
    const segment = this.enemyGateCursor % Math.max(1, this.traverseSegments);
    this.enemyGateCursor += 1;
    return this.traverseStartY - segmentHeight * (segment + 1);
  }

  /** 弹幕走廊参数（推进类关卡） */
  private corridorTimer = 0;
  private corridorInterval = 0.55;
  private corridorLaneCount = 5;

  /** 改装与升级后的实际战斗属性 */
  readonly stats: LoadoutStats;
  /** 能量上限 */
  private energyMax = 100;
  /** 能量回复速度 */
  private energyRegen = 6;
  /** 能量回复脱战延迟 */
  private energyRegenDelay = 2;
  /** 弹药初始值 */
  private ammoInitial = 20;
  /** 弹药上限 */
  private ammoMax = 40;
  /** 弹药拾取量 */
  private ammoPickup = 3;
  /** 撤离关风压推力 */
  private windPush = 0;
  /** 撤离关：击破精英回补的时间（秒） */
  private eliteKillTimeBonus = 0;
  /** 敌人攻击目标单位的参数（间隔/伤害），来自配置表 */
  private targetUnitAttack = { interval: 0.5, damage: 20 };
  /** Boss 专属技能冷却（按敌人 id），V3.0 C4 */
  private readonly bossSkillCd = new Map<number, number>();

  /** 事件队列（表现层每帧消费） */
  readonly events: BattleEvent[] = [];

  /** 是否已结束 */
  finished = false;
  outcome: BattleOutcome | null = null;

  /**
   * 波次进度（供 HUD 实时显示）
   *
   * V4.0 F3 无尽模式：波次无限生成，`total` 无意义，
   * 因此返回 `total = 0` 标记「无尽」，表现层应只展示 `current`（已达波数）。
   */
  get waveProgress(): { current: number; total: number; remaining: number } {
    // 无尽模式：波数无限，total 记 0 表示无尽
    if (this.endlessWaves) {
      return {
        current: this.endlessWaves.length,
        total: 0,
        remaining: 0,
      };
    }
    const waves = this.stage.waves;
    const total = waves.length;
    return {
      current: total > 0 ? Math.min(this.waveIndex + 1, total) : 0,
      total,
      remaining: Math.max(0, total - this.waveIndex),
    };
  }

  /** 命中停顿剩余时间 */
  private hitStopTimer = 0;

  private readonly rng: Rng;
  private readonly opts: BattleWorldOptions;
  private readonly stage: StageConfig;

  constructor(opts: BattleWorldOptions) {
    // 实体 ID 参与弹幕角度计算（如幻影 `%7`），需逐场重置以保证
    // 数值模拟按关卡/按用例可复现（PRD §16.4）；ID 只需在单场内唯一。
    nextEntityId = 1;
    this.opts = opts;
    this.stage = opts.stage;
    // V4.0 F3：无尽模式波次本地副本（动态追加，难度递增）
    this.endlessWaves = opts.stage.objective.type === 'endless' ? [...opts.stage.waves] : null;
    // 已生成波数：锚点波（第 1 波）已在 endlessWaves 中，故从 1 起算；
    // spawnNextEndlessWave 的 ++n 从 2 开始，与 waveProgress.current（HUD 波数）一致
    this.endlessWaveNumber = 1;
    this.region = opts.region ?? opts.stage.region ?? 'solar';
    this.dropPity = opts.dropPity ?? {};
    this.rng = new Rng(opts.rngSeed ?? 12345);
    this.windPush = opts.windPush ?? 0;
    this.eliteKillTimeBonus = opts.eliteKillTimeBonus ?? 0;
    this.energyMax = opts.energyMax ?? 100;
    this.energyRegen = opts.energyRegen ?? 6;
    this.energyRegenDelay = opts.energyRegenDelay ?? 2;
    this.ammoInitial = opts.ammoInitial ?? 20;
    this.ammoMax = opts.ammoMax ?? 40;
    this.ammoPickup = opts.ammoPickup ?? 3;
    this.targetUnitAttack = opts.targetUnitAttack ?? { interval: 0.5, damage: 20 };
    this.timeRemaining = opts.timeLimit;

    const ship = opts.ship;
    // 改装与升级后的实际属性（PRD §3.3 / §3.4）
    this.stats = computeLoadoutStats(
      ship,
      opts.loadout ?? { shipId: ship.id, level: 1, modules: [], escorts: [] },
      opts.breakthroughTier ?? 0,
    );
    // 主炮模式（V3.0 B2）：在改装/突破加成之后再套用模式倍率
    this.gun = resolveGun(
      {
        pellets: this.stats.gunPellets,
        interval: 1 / this.stats.gunRate,
        damage: this.stats.gunDamage,
        bulletSpeed: ship.mainGun.bulletSpeed,
        splashRadius: ship.mainGun.splashRadius,
        splashFactor: ship.mainGun.splashFactor,
        pierce: ship.mainGun.pierce,
      },
      opts.weaponMode,
    );
    this.player = {
      kind: 'player',
      alive: true,
      x: SCREEN.width / 2,
      // 开局锚定屏幕下方 70% 高度，避免直接顶到上方敌机出生区
      y: Math.round(SCREEN.height * PLAYER_START_RATIO),
      vx: 0,
      vy: 0,
      hp: this.stats.armor,
      maxHp: this.stats.armor,
      shield: this.stats.shield,
      maxShield: this.stats.shield,
      armor: this.stats.armor,
      speed: this.stats.speed,
      radius: ship.radius,
      fireTimer: 0,
      fireInterval: this.gun.interval,
      skillCooldown: 0,
      skillDuration: 0,
      skillActive: false,
      invincibleTimer: 0,
      noDamageTimer: 0,
      timeSinceDamage: 99,
      energy: this.energyMax,
      maxEnergy: this.energyMax,
      ammo: this.ammoInitial,
      stats: createPlayerStats(),
    };

    this.targetUnit = opts.targetUnit ?? null;
    this.traverseStartY = this.player.y;
    this.setupEscorts(opts.loadout);

    // 弹幕走廊参数（推进类关卡，PRD §5.4.4 / §5.4.5）
    const corridorInterval = Number(
      this.stage.objective.params.corridorInterval ?? 0,
    );
    if (corridorInterval > 0) {
      this.corridorInterval = corridorInterval;
      this.corridorLaneCount = Number(
        this.stage.objective.params.corridorLanes ?? 5,
      );
      this.corridorTimer = 0;
    } else {
      this.corridorInterval = Infinity;
    }

    // 纵向推进类关卡的分段推进配置
    if (
      this.stage.objective.type === 'traverse' ||
      this.stage.objective.type === 'extract'
    ) {
      this.traverseSegments = Number(
        this.stage.objective.params.segments ?? 1,
      );
      this.corridorTopY = Number(this.stage.objective.params.corridorTopY ?? 60);
    }
    if (this.stage.objective.type === 'extract') {
      this.extractZoneY = Number(
        this.stage.objective.params.extractZoneY ?? EXTRACT_ZONE_Y,
      );
      // 撤离关同样采用分段推进 + 闸门（PRD §5.4.4「被包围 → 撕开缺口 → 冲出」）
      this.traverseSegments = Number(
        this.stage.objective.params.segments ?? 1,
      );
      this.gateCheckRadius = Number(
        this.stage.objective.params.gateRadius ?? 220,
      );
    }
  }

  /** 事件出队 */
  drainEvents(): BattleEvent[] {
    if (this.events.length === 0) return EMPTY_EVENTS;
    const out = this.events.slice();
    this.events.length = 0;
    return out;
  }

  /** 主更新 */
  update(dt: number, input: BattleInput): void {
    if (this.finished) return;

    // 命中停顿：冻结时间流逝但仍推进演出计时
    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= dt;
      return;
    }

    this.elapsed += dt;
    if (this.timeRemaining !== null) {
      this.timeRemaining -= dt;
      if (this.timeRemaining <= 0) {
        this.timeRemaining = 0;
        this.fail('timeout');
        return;
      }
    }

    this.updatePlayer(dt, input);
    this.updateDecoys(dt);
    this.updateWaves(dt);
    this.updateEnemies(dt);
    this.updatePlayerBullets(dt);
    this.updateEnemyBullets(dt);
    this.updatePickups(dt);
    this.updateEscorts(dt);
    if (this.targetUnit) this.updateTargetUnit(dt);

    this.checkCollisions(dt);
    this.checkOutcome();

    // 玩家生命归零时确保触发失败判定（PRD §6.6）
    if (!this.player.alive && !this.finished) {
      this.fail('player_dead');
    }

    this.enemies.compact();
    this.playerBullets.compact();
    this.enemyBullets.compact();
    this.pickups.compact();
    this.decoys.compact();
  }

  // ── 玩家 ──────────────────────────────────────────────

  private updatePlayer(dt: number, input: BattleInput): void {
    const p = this.player;

    // 移动：相对位移模式（PRD §6.1）
    if (input.moveX !== 0 || input.moveY !== 0) {
      const len = Math.hypot(input.moveX, input.moveY) || 1;
      const nx = input.moveX / len;
      const ny = input.moveY / len;
      const targetVx = nx * p.speed;
      const targetVy = ny * p.speed;
      // 平滑加速，避免手感生硬
      const accel = Math.min(1, dt * 12);
      p.vx += (targetVx - p.vx) * accel;
      p.vy += (targetVy - p.vy) * accel;
    } else {
      const decel = Math.min(1, dt * 10);
      p.vx -= p.vx * decel;
      p.vy -= p.vy * decel;
    }

    // 撤离关风压：持续向下推，阻碍玩家向撤离点推进（PRD §5.4.4）
    // 玩家必须顶着风压硬冲，撤离才不会是「一路按住上移」的无操作过程。
    if (this.windPush !== 0) {
      // vy 增大 = 向下（逻辑 y 向下为正），风压把玩家压回屏幕下方
      p.vy += this.windPush * dt;
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;

    // 纵向推进类关卡（穿越 / 撤离）：分段推进 + 闸门
    //
    // 分段：玩家向上推进到当前段的终点。
    // 闸门：段终点附近有存活敌人时闸门关闭，玩家被弹回本段起点，
    //       必须先清掉守卫才能继续推进。
    //
    // 这是「纵向推进类关卡」的统一时长机制（PRD §5.4.4 / §5.4.5）：
    // 单靠物理距离只有 3 秒，必须靠战斗拖时间。
    if (
      this.stage.objective.type === 'traverse' ||
      this.stage.objective.type === 'extract'
    ) {
      this.segmentTimer += dt;

      const segmentHeight =
        (this.traverseStartY - this.corridorTopY) / this.traverseSegments;
      // 本段终点 y：段号越大越靠上
      // 注意：终点必须严格高于本段起点，否则玩家在起点就满足 <= 终点而直接过关
      const segmentEndY =
        this.traverseStartY - segmentHeight * (this.traverseSegment + 1);

      if (p.y <= segmentEndY) {
        // 闸门判定：本段是否还有存活守卫
        // 按**段号**判定而非位置 —— 敌人会向下飘走，按位置判会失效
        let blocked = false;
        this.enemies.forEach((e) => {
          if (!e.alive) return;
          if (e.gateSegment === this.traverseSegment) blocked = true;
        });

        if (blocked) {
          // 闸门关闭：玩家顶在守卫面前，必须清掉它才能继续
          p.y = segmentEndY + 8;
          p.vy = 0;
        } else {
          // 该段通过：段号 +1，玩家位置不变（继续向上推进）
          this.traverseSegment += 1;
          if (this.traverseSegment >= this.traverseSegments) {
            // 全部段落完成：通关
            this.traverseProgress = 1;
          }
          this.segmentTimer = 0;
        }
      }

      this.traverseProgress = Math.min(
        1,
        this.traverseSegment / this.traverseSegments,
      );
    }

    // 边界：玩家不飞出活动区，触边即停
    // 穿越/撤离关例外：允许玩家进入上方区域完成推进（PRD §5.4.4 / §5.4.5）
    const isVerticalStage =
      this.stage.objective.type === 'traverse' ||
      this.stage.objective.type === 'extract';
    const bounds = isVerticalStage
      ? { x: 0, y: 0, w: SCREEN.width, h: SCREEN.height - 200 }
      : PLAYER_AREA;
    const clamped = clampToRect({ x: p.x, y: p.y }, bounds);
    if (clamped.x !== p.x) p.vx = 0;
    if (clamped.y !== p.y) p.vy = 0;
    p.x = clamped.x;
    p.y = clamped.y;

    // 计时器
    if (p.invincibleTimer > 0) p.invincibleTimer -= dt;
    if (p.skillCooldown > 0) p.skillCooldown -= dt;
    if (p.skillDuration > 0) {
      p.skillDuration -= dt;
      if (p.skillDuration <= 0) {
        p.skillDuration = 0;
        p.skillActive = false;
      }
    }
    if (p.noDamageTimer > 0) p.noDamageTimer -= dt;
    // 距上次受击的时间（用于护盾/能量的脱战延迟）
    p.timeSinceDamage += dt;

    // 护盾回复（脱战后开始，PRD 附录 A.2）
    const ship = this.opts.ship;
    if (
      p.shield < p.maxShield &&
      p.timeSinceDamage >= ship.shieldRegenDelay
    ) {
      p.shield = Math.min(p.maxShield, p.shield + this.stats.shieldRegen * dt);
    }

    // 能量回复（PRD 附录 A.6：脱战 2s 后 +6/s）
    if (p.timeSinceDamage >= this.energyRegenDelay) {
      p.energy = Math.min(p.maxEnergy, p.energy + this.energyRegen * dt);
    }

    // 自动开火（V5.0 B1：相位闪避期间不可开火，PRD A.3）
    p.fireTimer -= dt;
    const dashActive = p.skillActive && this.opts.ship.skill.id === 'phase_dash';
    if (p.fireTimer <= 0 && !dashActive) {
      this.firePlayerGun();
      p.fireTimer += p.fireInterval;
      if (p.fireTimer < 0) p.fireTimer = 0;
    }

    // 推进类关卡：弹幕走廊（PRD §5.4.4 / §5.4.5）
    // 玩家向上推进时必须穿越密集弹幕区，构成关卡的核心障碍
    this.updateBulletCorridor(dt);
  }

  /** 弹幕走廊：在玩家推进路径前方持续生成弹幕 */
  private updateBulletCorridor(dt: number): void {
    const type = this.stage.objective.type;
    if (type !== 'traverse' && type !== 'extract') return;

    this.corridorTimer -= dt;
    if (this.corridorTimer > 0) return;
    this.corridorTimer = this.corridorInterval;

    // 弹幕在玩家前方生成，玩家需要横向穿行
    const aheadY = Math.max(60, this.player.y - 420);
    const lanes = this.corridorLaneCount;
    for (let i = 0; i < lanes; i++) {
      // 留出一条安全通道，逼迫玩家横向移动
      const gapLane = Math.floor(this.rng.next() * lanes);
      if (i === gapLane) continue;
      const laneWidth = SCREEN.width / lanes;
      const x = laneWidth * (i + 0.5) + this.rng.range(-20, 20);
      const bullet: EnemyBullet = {
        kind: 'enemyBullet',
        alive: true,
        x,
        y: aheadY,
        vx: 0,
        vy: 220 * this.opts.enemyBulletSpeedMultiplier,
        radius: 12,
        damage: Math.round(10 * this.opts.enemyDamageMultiplier),
        gravity: 0,
        pattern: 'direct',
        life: 8,
      };
      this.enemyBullets.add(bullet);
    }
  }

  /** 玩家开火（V3.0 B2：按主炮模式散布与参数发射） */
  private firePlayerGun(): void {
    const p = this.player;
    const gun = this.gun;
    const muzzleY = p.y - p.radius;
    const pellets = gun.pellets;
    const damage = gun.damage;
    const spread = (gun.spreadDegrees * Math.PI) / 180;

    for (let i = 0; i < pellets; i++) {
      const offsetX = (i - (pellets - 1) / 2) * 14;
      // 散布角：多发弹丸沿扇形均匀分布
      const t = pellets > 1 ? i / (pellets - 1) - 0.5 : 0;
      const angle = spread > 0 ? t * 2 * spread : 0;
      const bullet: PlayerBullet = {
        kind: 'playerBullet',
        alive: true,
        x: p.x + offsetX,
        y: muzzleY,
        vx: Math.sin(angle) * gun.bulletSpeed,
        vy: -Math.cos(angle) * gun.bulletSpeed,
        radius: 6,
        damage,
        pierce: gun.pierce,
        hitIds: new Set(),
        splashRadius: gun.splashRadius,
        splashFactor: gun.splashFactor,
        homingTarget: 0,
        homingTurn: 0,
        life: 3,
      };
      this.playerBullets.add(bullet);
    }
    this.events.push({ type: 'shoot', x: p.x, y: muzzleY });
  }

  /** 释放技能 */
  activateSkill(): boolean {
    const p = this.player;
    if (p.skillCooldown > 0 || !p.alive) return false;
    const skill = this.opts.ship.skill;

    p.skillCooldown = this.stats.skillCooldown;
    p.skillDuration = skill.duration;
    p.skillActive = skill.duration > 0;
    p.stats.skillUses += 1;

    // 相位闪避：冲刺
    if (skill.id === 'phase_dash') {
      p.invincibleTimer = Math.max(p.invincibleTimer, skill.duration);
      p.vx = 0;
      p.vy = -(skill.params.dashSpeed ?? 600);
    }
    // 护盾展开 / 泰坦之壁：临时护盾
    else if (skill.id === 'shield_expand' || skill.id === 'titan_wall') {
      const absorb = skill.params.absorb ?? skill.params.absorbRatio
        ? (skill.params.absorb ?? Math.round(p.maxHp * (skill.params.absorbRatio ?? 0)))
        : 0;
      p.shield = Math.min(p.maxShield * 2, p.shield + absorb);
      p.invincibleTimer = Math.max(p.invincibleTimer, skill.duration * 0.2);
    }
    // 相位隐身
    else if (skill.id === 'phase_cloak') {
      p.invincibleTimer = Math.max(p.invincibleTimer, skill.duration);
    }
    // 残影诱饵（Swift）：在玩家两侧生成诱饵，持续 duration 秒（PRD A.3 / V5.0 B3）
    else if (skill.id === 'decoy') {
      const count = Math.max(1, skill.params.decoyCount ?? 2);
      const hp = skill.params.decoyHp ?? 20;
      for (let i = 0; i < count; i++) {
        const offset = (i - (count - 1) / 2) * 160;
        const x = clamp(p.x + offset, 36, SCREEN.width - 36);
        const y = clamp(p.y + 18, 40, SCREEN.height - 40);
        const decoy: Decoy = {
          kind: 'decoy',
          alive: true,
          id: nextEntityId++,
          x,
          y,
          hp,
          maxHp: hp,
          radius: 16,
          life: skill.duration,
          contactCooldown: 0,
        };
        this.decoys.add(decoy);
        this.events.push({ type: 'decoySpawned', x, y, id: decoy.id });
      }
    }
    // 导弹齐射（Thor）：一次释放 12 枚扇形追踪弹（V3.0 C3）
    else if (skill.id === 'missile_salvo') {
      const count = skill.params.missileCount ?? 12;
      const damage = skill.params.missileDamage ?? 25;
      const arc = ((skill.params.fireArcDegrees ?? 120) * Math.PI) / 180;
      for (let i = 0; i < count; i++) {
        const t = count > 1 ? i / (count - 1) - 0.5 : 0;
        const angle = -Math.PI / 2 + t * arc;
        // 优先锁定最近的存活敌机；无目标则直飞
        let targetId = 0;
        let bestDist = Infinity;
        this.enemies.forEach((en) => {
          if (!en.alive) return;
          const d = (en.x - p.x) ** 2 + (en.y - p.y) ** 2;
          if (d < bestDist) {
            bestDist = d;
            targetId = en.id;
          }
        });
        this.playerBullets.add({
          kind: 'playerBullet',
          alive: true,
          x: p.x + Math.cos(angle) * 30,
          y: p.y - p.radius + Math.sin(angle) * 30,
          vx: Math.cos(angle) * 620,
          vy: Math.sin(angle) * 620,
          radius: 7,
          damage,
          pierce: 1,
          hitIds: new Set(),
          splashRadius: 0,
          splashFactor: 0,
          homingTarget: targetId,
          homingTurn: 200,
          life: 3,
        });
      }
      this.events.push({ type: 'shoot', x: p.x, y: p.y - p.radius });
    }

    this.events.push({ type: 'skillActivated', skillId: skill.id });
    return true;
  }

  // ── 波次与生成 ────────────────────────────────────────

  private updateWaves(dt: number): void {
    const waves = this.endlessWaves ?? this.stage.waves;
    if (this.waveIndex >= waves.length) return;

    this.waveTimer += dt;
    const wave = waves[this.waveIndex]!;

    // 布置本波生成计划（首次进入本波时展开）
    if (this.entryTimers.length === 0) {
      for (const entry of wave.entries) {
        const typeId = entry.enemyType ?? this.resolveEnemyType(wave.kind);
        if (typeId === 'boss') {
          // Boss 使用独立配置
          this.entryTimers.push({
            time: entry.delay,
            spawned: 0,
            total: 1,
            config: null as unknown as EnemyConfig,
            path: entry.path ?? 'hover',
            interval: entry.interval,
            isBoss: true,
          });
          continue;
        }
        const cfg = this.opts.enemyConfigs.get(typeId);
        if (!cfg) continue;
        this.entryTimers.push({
          time: entry.delay,
          spawned: 0,
          total: Math.max(1, Math.round(entry.count * this.opts.enemyCountMultiplier)),
          config: cfg,
          path: entry.path ?? cfg.path,
          interval: entry.interval,
          isBoss: false,
        });
      }
      // 本波没有可生成的条目，直接推进
      if (this.entryTimers.length === 0) {
        this.advanceWave();
        return;
      }
    }

    // 推进生成
    let allDone = true;
    for (const et of this.entryTimers) {
      if (et.spawned >= et.total) continue;
      allDone = false;
      if (this.waveTimer >= et.time + et.spawned * et.interval) {
        if (et.isBoss) {
          // Boss 独占战场，不受普通敌人上限约束
          const bossId = this.bossIdForStage();
          if (bossId) this.spawnBoss(bossId);
        } else {
          // 同屏敌人上限保护（PRD §7.3）
          if (this.enemies.countAlive() >= GLOBAL.maxEnemies) {
            continue; // 已达上限，等下一帧再生成
          }
          this.spawnEnemy(et.config, et.path);
        }
        et.spawned += 1;
      }
    }

    if (allDone && this.enemies.countAlive() === 0) {
      this.advanceWave();
    }
  }

  /** 当前关卡对应的 Boss ID */
  private bossIdForStage(): string | null {
    for (const [id, boss] of this.opts.bossConfigs ?? []) {
      if (boss.stageId === this.stage.id) return id;
    }
    return null;
  }

  /** 本波结束，推进到下一波 */
  private advanceWave(): void {
    this.entryTimers = [];
    this.waveIndex += 1;
    this.waveTimer = 0;
  }

  /**
   * 无尽模式：追加下一波（V4.0 F3）
   * 难度递增：基础数量 +2/波；V6.0 B：敌人池按波数分层解锁（威胁爬坡），
   * 5 波数解锁一档，避免后期敌人构成固化。
   */
  private spawnNextEndlessWave(): void {
    if (!this.endlessWaves) return;
    const n = ++this.endlessWaveNumber;
    const base = this.endlessWaves[0];
    if (!base) return;
    const count = Math.min(40, 8 + (n - 1) * 2);
    const entries: WaveEntry[] = [{
      delay: 0.5,
      count,
      interval: Math.max(0.5, 1.2 - n * 0.02),
      path: 'straight_dive',
      enemyType: 'swarmling',
    }];
    if (n % 5 === 0) {
      // 每 5 波：striker 混合波（威胁递进）
      entries.push({
        delay: 2,
        count: Math.min(20, 4 + Math.floor(n / 5) * 2),
        interval: 1.1,
        path: 'hover' as const,
        enemyType: 'striker' as const,
      });
    }
    // V6.0 B：无尽专属敌人池按波数分层解锁（每 5 波一档）
    const endlessPool: Array<{ from: number; enemyType: WaveEntry['enemyType']; path: WaveEntry['path']; count: number; interval: number; delay: number }> = [
      { from: 10, enemyType: 'interceptor', path: 'arc', count: 6, interval: 1.4, delay: 3 },
      { from: 15, enemyType: 'bomber', path: 'straight_dive', count: 4, interval: 1.6, delay: 4 },
      { from: 20, enemyType: 'elite', path: 'hover', count: 2, interval: 2.2, delay: 5 },
      { from: 25, enemyType: 'phantom', path: 'flank', count: 3, interval: 1.8, delay: 6 },
    ];
    for (const tier of endlessPool) {
      if (n < tier.from || (n - tier.from) % 5 !== 0) continue;
      entries.push({
        delay: tier.delay,
        count: tier.count,
        interval: tier.interval,
        path: tier.path,
        enemyType: tier.enemyType,
      });
    }
    this.endlessWaves.push({ kind: 'trash', entries } as Wave);
    this.waveIndex = this.endlessWaves.length - 1;
    this.waveTimer = 0;
    this.entryTimers = [];
    this.events.push({ type: 'waveAnnounce', wave: n });
  }

  /**
   * 波次内敌类型映射
   * PRD：波次条目可显式指定 enemyType；未指定时按波次类型使用默认池。
   */
  private resolveEnemyType(waveKind: string): string {
    if (waveKind === 'elite') return 'elite';
    if (waveKind === 'boss') return 'boss';
    const pool = this.trashTypePool;
    const idx = this.trashTypeCursor % pool.length;
    this.trashTypeCursor += 1;
    return pool[idx]!;
  }

  /** 普通波次敌类型池（按 PRD §4.2 的威胁递进排列） */
  private trashTypePool: string[] = ['scout', 'interceptor', 'swarmling', 'striker', 'turret'];
  private trashTypeCursor = 0;

  private spawnEnemy(cfg: EnemyConfig, path: string): void {
    const hp = Math.round(cfg.hp * this.opts.enemyHpMultiplier);
    const shield = Math.round(cfg.shield * this.opts.enemyHpMultiplier);

    // 敌人从玩家所在列附近进入，保证主炮（垂直向上）有机会命中。
    // PRD §6.7：直线俯冲 / 弧线绕行 / 侧向切入 —— 均以玩家为参照。
    const playerX = this.player.x;
    const spread = path === 'straight_dive' ? 220 : 320;

    // 撤离关：敌群在玩家正上方分层拦截（PRD §5.4.4「被包围 → 撕开缺口 → 冲出」）
    // 横向散布会让直冲的玩家完全擦身而过 —— 主炮垂直向上，必须正面对上敌群。
    const ambushRadius = Number(
      this.stage.objective.params.ambushRadius ?? 0,
    );
    const isAmbush = ambushRadius > 0;

    const startX = isAmbush
      ? playerX + this.rng.range(-70, 70)
      : playerX + this.rng.range(-spread, spread);
    const endX = path === 'side_cut'
      ? this.rng.range(-200, SCREEN.width + 200)
      : startX;

    // 推进类关卡：敌人布在各段终点附近，形成闸门守卫。
    // 玩家必须清掉该段守卫才能推进到下一段（PRD §5.4.4 / §5.4.5）。
    const startY = isAmbush
      ? this.gateAnchorY() + this.rng.range(-160, 160)
      : ENEMY_SPAWN_Y;

    // 悬停类敌人（炮台）停在屏幕内的战斗区域，而不是一路飞到屏幕外
    // 推进类关卡的敌人驻守在段终点当守卫 —— 若继续向下飘，
    // 玩家到达时守卫已在下方，而主炮只能向上打，将永远打不掉。
    const endY = path === 'hover'
      ? this.rng.range(SCREEN.playerAreaTop - 200, SCREEN.playerAreaTop + 260)
      : isAmbush
        ? this.gateAnchorY()
        : ENEMY_EXIT_Y;

    // 推进类关卡的守卫原地驻守，不继续下飘
    const effectivePath = isAmbush ? 'hover' : path;

    const enemy: Enemy = {
      kind: 'enemy',
      alive: true,
      id: nextEntityId++,
      typeId: cfg.id,
      x: startX,
      y: startY,
      hp,
      maxHp: hp,
      shield,
      radius: cfg.radius,
      speed: cfg.speed,
      pathT: 0,
      pathKind: effectivePath,
      pathStart: { x: startX, y: startY },
      pathEnd: { x: endX, y: endY },
      vx: 0,
      vy: 0,
      weakPoint: cfg.weakPoint ?? null,
      fireTimer: cfg.fireInterval * 0.5,
      fireInterval: cfg.fireInterval,
      fireCount: cfg.fireCount,
      firePattern: cfg.firePattern,
      bulletSpeed: (cfg.bulletSpeed ?? 0) * this.opts.enemyBulletSpeedMultiplier,
      bulletDamage: Math.round(cfg.bulletDamage * this.opts.enemyDamageMultiplier),
      contactDamage: Math.round(cfg.contactDamage * this.opts.enemyDamageMultiplier),
      behavior: cfg.behavior,
      behaviorTimer: 0,
      behaviorPhase: 0,
      summonsMade: 0,
      stealth: false,
      stealthTimer: 0,
      warnTimer: 0,
      warnDuration: 0,
      score: cfg.score,
      elite: cfg.score >= 500,
      phase: 0,
      // V3.0 B3：精英小 Boss 复用 Boss 的阶段阈值字段（bossId 保持 null 区分真 Boss）
      phaseThresholds: cfg.phaseThresholds ? [...cfg.phaseThresholds] : [],
      bossId: null,
      invincibleTimer: 0,
      summonTimer: 0,
      gateSegment: isAmbush ? this.enemyGateCursor % Math.max(1, this.traverseSegments) : -1,
      lifetime: 0,
      // 精英小 Boss 悬停不退场，给足击杀窗口（与真 Boss 同为 300s）
      maxLifetime: cfg.phaseThresholds ? 300 : cfg.speed > 0 ? 30 : 18,
    };
    this.enemies.add(enemy);
  }

  /** 生成 Boss（多阶段、悬停不移动，PRD 附录 A.5） */
  private spawnBoss(bossId: string): void {
    const boss = this.opts.bossConfigs?.get(bossId);
    if (!boss) return;

    const hp = this.opts.bossHp ?? boss.hp;
    const centerX = SCREEN.width / 2;
    const enemy: Enemy = {
      kind: 'enemy',
      alive: true,
      id: nextEntityId++,
      typeId: boss.id,
      x: centerX,
      y: 400,
      hp,
      maxHp: hp,
      shield: 0,
      radius: 60,
      speed: 0,
      pathT: 1,
      pathKind: 'hover',
      pathStart: { x: centerX, y: 400 },
      pathEnd: { x: centerX, y: 400 },
      vx: 0,
      vy: 0,
      weakPoint: boss.weakPoint ?? null,
      fireTimer: 1.2,
      fireInterval: 1.2,
      fireCount: 8,
      firePattern: 'fan',
      bulletSpeed: 280 * this.opts.enemyBulletSpeedMultiplier,
      bulletDamage: Math.round(12 * this.opts.enemyDamageMultiplier),
      contactDamage: Math.round(30 * this.opts.enemyDamageMultiplier),
      behavior: 'boss',
      behaviorTimer: 0,
      behaviorPhase: 0,
      summonsMade: 0,
      stealth: false,
      stealthTimer: 0,
      warnTimer: 0,
      warnDuration: 0,
      score: 5000,
      elite: true,
      phase: 0,
      phaseThresholds: [...boss.phaseThresholds],
      bossId: boss.id,
      invincibleTimer: 0,
      summonTimer: 0,
      gateSegment: -1,
      lifetime: 0,
      maxLifetime: 300,
    };
    this.enemies.add(enemy);
    // V4.1.4：Boss 出场播报（居中大字 + 音效，Web/Cocos 消费）
    this.events.push({ type: 'bossEnter', bossId: boss.id, name: boss.name });
  }

  // ── 敌人 ──────────────────────────────────────────────

/**
   * 敌机特殊行为（PRD §4.2）
   *
   * 返回 true 表示本帧移动已由该行为接管（不再走基础路径移动）。
   * 未覆盖的行为返回 false，走基础路径移动 + 定时开火。
   */
  /**
   * Boss 专属机制（PRD 附录 A.5）
   *
   * 每个 Boss 有自己的弹幕模式与场地机制：
   * | Boss | 核心机制 |
   * | --- | --- |
   * | Seraph 母巢 | 每 6 s 产出 2 只蜂群机 |
   * | Magmion 熔岩巨人 | 落石（抛物线）+ 环形弹幕 |
   * | Archon 机械泰坦 | 环绕激光炮塔持续扫射 |
   * | Nyx 噬星者 | 螺旋黑洞弹幕 + 空间吞噬 |
   * | Omega 终焉造物 | 每阶段新增一种机制 |
   */
  private applyBossBehavior(e: Enemy, dt: number, p: Player): boolean {
    // Boss 跟随玩家横向移动 —— 不能钉死在固定点，
    // 否则需要近身的机制（如 Nyx 的空间吞噬）永远无法触发。
    const followSpeed = e.bossId === 'nyx' ? e.speed * 1.2 : e.speed * 0.8;
    const dxFollow = p.x - e.x;
    if (Math.abs(dxFollow) > 20) {
      const step = Math.sign(dxFollow) * Math.min(Math.abs(dxFollow), followSpeed * dt);
      e.x += step;
      e.vx = step / Math.max(dt, 0.0001);
    } else {
      e.vx = 0;
    }

    // V3.0 C4：Boss 专属技能 —— 阶段 2 起进入冷却循环，释放后全屏压迫技
    // 冷却按敌人 id 独立计时（不新增实体字段，Map 承载）
    const SKILL_COOLDOWN = 14;
    let cd = (this.bossSkillCd.get(e.id) ?? 0) - dt;
    if (e.phase >= 2 && cd <= 0) {
      this.fireBossSkill(e);
      cd = SKILL_COOLDOWN;
      this.events.push({ type: 'bossSkill', bossId: e.bossId! });
    }
    this.bossSkillCd.set(e.id, Math.max(0, cd));

    switch (e.bossId) {
      case 'seraph': {
        // 接管移动（位置由本方法管理，不受 hover 路径重置影响）
        // 每 6 s 产出 2 只蜂群机
        e.summonTimer += dt;
        if (e.summonTimer >= 6) {
          e.summonTimer = 0;
          this.summonMinions(e, 2);
        }
        return true;
      }

      case 'magmion': {
        // 落石（抛物线）+ 环形弹幕
        e.behaviorTimer += dt;
        const ringInterval = e.phase >= 2 ? 1.6 : 2.2;
        if (e.behaviorTimer >= ringInterval) {
          e.behaviorTimer = 0;
          this.fireBossRing(e, e.phase >= 2 ? 16 : 12, 320);
        }
        e.summonTimer += dt;
        if (e.summonTimer >= 2.6) {
          e.summonTimer = 0;
          this.fireBossLavaRocks(e, 3);
        }
        return true;
      }

      case 'archon': {
        // 4 座环绕激光炮塔持续扫射
        e.behaviorTimer += dt;
        const turretInterval = e.phase >= 2 ? 0.9 : 1.4;
        if (e.behaviorTimer >= turretInterval) {
          e.behaviorTimer = 0;
          this.fireBossTurrets(e, 4, e.phase >= 2 ? 3 : 2);
        }
        return true;
      }

      case 'nyx': {
        // 螺旋黑洞弹幕 + 空间吞噬
        e.behaviorTimer += dt;
        const spiralInterval = e.phase >= 2 ? 1.5 : 2.0;
        if (e.behaviorTimer >= spiralInterval) {
          e.behaviorTimer = 0;
          this.fireBossSpiral(e, e.phase >= 2 ? 16 : 12);
        }
        // 空间吞噬：把玩家拖向 Boss，靠近后持续掉血
        // 同时本体也压向玩家，确保能进入吞噬距离
        const dist = Math.hypot(p.x - e.x, p.y - e.y);
        if (dist > 260 && dist < 900 && dist > 0) {
          const approach = 70 * (1 - dist / 900);
          e.y += ((p.y - e.y) / dist) * approach * dt;
        }
        if (dist > 0 && dist < 520) {
          const pull = 130 * (1 - dist / 520);
          p.x -= ((p.x - e.x) / dist) * pull * dt;
          p.y -= ((p.y - e.y) / dist) * pull * dt;
          if (dist < 240) {
            this.damagePlayer(14);
          }
        }
        return true;
      }

      case 'omega': {
        // 每阶段新增一种机制
        e.behaviorTimer += dt;
        if (e.phase === 0) {
          if (e.behaviorTimer >= 1.6) {
            e.behaviorTimer = 0;
            this.fireBossFan(e, 10, 300);
          }
        } else if (e.phase === 1) {
          if (e.behaviorTimer >= 1.6) {
            e.behaviorTimer = 0;
            this.fireBossFan(e, 12, 300);
          }
          e.summonTimer += dt;
          if (e.summonTimer >= 5) {
            e.summonTimer = 0;
            this.summonMinions(e, 2);
          }
        } else {
          if (e.behaviorTimer >= 1.2) {
            e.behaviorTimer = 0;
            this.fireBossRing(e, 14, 300);
          }
          e.summonTimer += dt;
          if (e.summonTimer >= 6) {
            e.summonTimer = 0;
            this.summonMinions(e, 3);
          }
        }
        return true;
      }

      case 'abyss': {
        // V7.0 第 6 Boss：三阶段——阶段 1 螺旋环弹 → 阶段 2 裂缝齐射 + 召唤 → 阶段 3 螺旋 + 环弹高频
        e.behaviorTimer += dt;
        if (e.phase === 0) {
          if (e.behaviorTimer >= 1.8) {
            e.behaviorTimer = 0;
            this.fireBossSpiral(e, 10);
          }
        } else if (e.phase === 1) {
          if (e.behaviorTimer >= 1.5) {
            e.behaviorTimer = 0;
            this.fireBossFan(e, 12, 330);
          }
          e.summonTimer += dt;
          if (e.summonTimer >= 6) {
            e.summonTimer = 0;
            this.summonMinions(e, 2);
          }
        } else {
          if (e.behaviorTimer >= 1.0) {
            e.behaviorTimer = 0;
            this.fireBossRing(e, 16, 320);
            this.fireBossSpiral(e, 8);
          }
          e.summonTimer += dt;
          if (e.summonTimer >= 5) {
            e.summonTimer = 0;
            this.summonMinions(e, 2);
          }
        }
        return true;
      }

      default:
        return false;
    }
  }

  /**
   * Boss 阶段调优
   * 阶段越高：射速更快、弹速更快、伤害更高（PRD 附录 A.5）
   */
  private applyBossPhaseTuning(e: Enemy): void {
    const phase = e.phase;
    e.bulletSpeed = 280 * (1 + phase * 0.15) * this.opts.enemyBulletSpeedMultiplier;
    e.bulletDamage = Math.round(12 * (1 + phase * 0.2) * this.opts.enemyDamageMultiplier);
    e.fireInterval = 1.2 * (1 - phase * 0.15);
    e.fireCount = 8 + phase * 2;
  }

  /** Boss 环形弹幕 */
  private fireBossRing(e: Enemy, count: number, speed: number): void {
    const offset = e.behaviorTimer * 7;
    for (let i = 0; i < count; i++) {
      const angle = ((i / count) * 360 + offset) * (Math.PI / 180);
      this.spawnBossBullet(e, angle, speed, e.bulletDamage, 'ring');
    }
  }

  /** Boss 扇形弹幕（朝玩家；有诱饵时朝诱饵） */
  private fireBossFan(e: Enemy, count: number, speed: number): void {
    const p = this.nearestDecoy(e.x, e.y) ?? this.player;
    const base = Math.atan2(p.y - e.y, p.x - e.x);
    const spread = 0.9;
    for (let i = 0; i < count; i++) {
      const offset = count === 1 ? 0 : (i / (count - 1) - 0.5) * spread;
      this.spawnBossBullet(e, base + offset, speed, e.bulletDamage, 'fan');
    }
  }

  /** Boss 螺旋弹幕 */
  private fireBossSpiral(e: Enemy, count: number): void {
    const base = e.behaviorTimer * 11;
    for (let i = 0; i < count; i++) {
      const angle = ((i / count) * 360 + base) * (Math.PI / 180);
      this.spawnBossBullet(e, angle, 260, e.bulletDamage, 'spiral');
    }
  }

  /** Boss 落石（抛物线弹道；有诱饵时以诱饵为落点） */
  private fireBossLavaRocks(e: Enemy, count: number): void {
    const p = this.nearestDecoy(e.x, e.y) ?? this.player;
    for (let i = 0; i < count; i++) {
      const targetX = p.x + this.rng.range(-180, 180);
      const targetY = p.y + this.rng.range(-120, 120);
      const dx = targetX - e.x;
      const dy = targetY - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      // 飞行时间要短：过长的飞行时间会算出巨大的向上初速，
      // 子弹在到达目标前就飞出屏幕顶部被回收（表现为「没有落石」）。
      const flightTime = Math.max(0.9, Math.min(2.0, dist / 600));
      const vx = dx / flightTime;
      const vy = dy / flightTime - 0.5 * 900 * flightTime;
      const bullet = this.makeBossBullet(e, 0, 0, e.bulletDamage + 6, 'lava');
      bullet.x = e.x;
      bullet.y = e.y;
      bullet.vx = vx;
      bullet.vy = vy;
      bullet.gravity = 900;
      this.enemyBullets.add(bullet);
    }
  }

  /** Boss 环绕激光炮塔 */
  private fireBossTurrets(e: Enemy, turretCount: number, shotsPerTurret: number): void {
    const base = e.behaviorTimer * 5;
    for (let t = 0; t < turretCount; t++) {
      const turretAngle = base + (t / turretCount) * 360;
      for (let k = 0; k < shotsPerTurret; k++) {
        const angle = turretAngle * (Math.PI / 180) + (k / shotsPerTurret) * 0.5;
        this.spawnBossBullet(e, angle, 380, Math.max(6, e.bulletDamage - 3), 'turret');
      }
    }
  }

  /**
   * Boss 专属技能（V3.0 C4）
   * 阶段 2 起每 14s 释放一次全屏压迫技，与基础弹幕错峰形成战斗节奏：
   * | Boss | 技能 | 表现 |
   * | --- | --- | --- |
   * | Seraph 母巢 | 虫群风暴 | 召唤 4 蜂群机 + 8 发扇形弹幕 |
   * | Magmion 熔岩巨人 | 熔岩新星 | 20 发大环 + 5 颗落石 |
   * | Archon 机械泰坦 | 激光阵列 | 双段 12 发扇形 + 炮塔齐射 |
   * | Nyx 噬星者 | 引力坍缩 | 20 发螺旋 + 12 发环弹交叉 |
   * | Omega 终焉造物 | 终焉射线 | 24 发大环 + 16 发扇形全覆盖 |
   * | Abyss 界外之主 | 虚空坍缩 | 20 发大环 + 16 发螺旋 + 2 回声 |
   */
  private fireBossSkill(e: Enemy): void {
    switch (e.bossId) {
      case 'seraph':
        this.summonMinions(e, 4);
        this.fireBossFan(e, 8, 300);
        break;
      case 'magmion':
        this.fireBossRing(e, 20, 340);
        this.fireBossLavaRocks(e, 5);
        break;
      case 'archon':
        this.fireBossFan(e, 12, 320);
        this.fireBossTurrets(e, 4, 3);
        break;
      case 'nyx':
        this.fireBossSpiral(e, 20);
        this.fireBossRing(e, 12, 300);
        break;
      case 'omega':
        this.fireBossRing(e, 24, 360);
        this.fireBossFan(e, 16, 340);
        break;
      case 'abyss':
        this.fireBossRing(e, 20, 350);
        this.fireBossSpiral(e, 16);
        this.summonMinions(e, 2);
        break;
    }
  }

  /** 生成一颗 Boss 子弹 */
  private makeBossBullet(
    e: Enemy,
    angle: number,
    speed: number,
    damage: number,
    pattern: EnemyBulletPattern = 'direct',
  ): EnemyBullet {
    return {
      kind: 'enemyBullet',
      alive: true,
      x: e.x,
      y: e.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 12,
      damage,
      gravity: 0,
      pattern,
      life: 8,
    };
  }

  /** 发射一颗 Boss 子弹 */
  private spawnBossBullet(
    e: Enemy,
    angle: number,
    speed: number,
    damage: number,
    pattern?: EnemyBulletPattern,
  ): void {
    this.enemyBullets.add(this.makeBossBullet(e, angle, speed, damage, pattern));
  }

  /**
   * 创建僚舰（PRD §3.4）
   * 僚舰继承主舰火力、无装甲；V3.0 B1 起按角色差异化：
   * - guardian 铁壁护卫：低火力，给主舰提供护盾加成
   * - gunner 火力哨戒：高火力高速输出
   * - support 维修支援：中火力，持续修复主舰装甲
   */
  private setupEscorts(loadout: Loadout | undefined): void {
    this.escorts.length = 0;
    if (!loadout) return;
    const gun = this.opts.ship.mainGun;

    const offsets: [number, number][] = [
      [-120, 40],
      [120, 40],
      [-190, 120],
      [190, 120],
    ];

    const roles = loadout.escortRoles ?? {};
    loadout.escorts.slice(0, offsets.length).forEach((shipId, i) => {
      const off = offsets[i] ?? offsets[0]!;
      const roleCfg = getEscortRole(roles[shipId] ?? 'gunner');
      // 护盾加成：叠加到主舰护盾上限（仅 guardian / support 生效）
      if (roleCfg.shieldBonusRatio > 0) {
        const bonus = Math.round(this.player.maxShield * roleCfg.shieldBonusRatio);
        this.player.maxShield += bonus;
        this.player.shield += bonus;
      }
      this.escorts.push({
        kind: 'escort',
        alive: true,
        shipId,
        x: this.player.x + off[0],
        y: this.player.y + off[1],
        offsetX: off[0],
        offsetY: off[1],
        radius: 12,
        fireTimer: 0.8,
        fireInterval: roleCfg.fireInterval,
        damage: this.stats.gunDamage * roleCfg.damageRatio,
        bulletSpeed: gun.bulletSpeed * roleCfg.bulletSpeedRatio,
        homing: true,
        role: roles[shipId] ?? 'gunner',
        repairPerSecond: roleCfg.repairPerSecond,
      });
    });
  }

  /**
   * 更新僚舰：跟随主舰 + 自动攻击 + 维修支援修复主舰
   * 僚舰无装甲，不会被击毁（PRD §3.4）
   */
  private updateEscorts(dt: number): void {
    const p = this.player;
    for (const esc of this.escorts) {
      if (!esc.alive) continue;

      // 维修支援：为主舰持续修复装甲（V3.0 B1）
      if (esc.repairPerSecond > 0 && p.alive && p.hp < p.maxHp) {
        p.hp = Math.min(p.maxHp, p.hp + esc.repairPerSecond * dt);
      }

      // 跟随：平滑移动到目标偏移位
      const targetX = p.x + esc.offsetX;
      const targetY = p.y + esc.offsetY;
      const dx = targetX - esc.x;
      const dy = targetY - esc.y;
      const moveSpeed = 520;
      const dist = Math.hypot(dx, dy);
      if (dist > 1) {
        const step = Math.min(dist, moveSpeed * dt);
        esc.x += (dx / dist) * step;
        esc.y += (dy / dist) * step;
      }

      // 自动攻击：锁定最近的敌人发射追踪弹
      esc.fireTimer -= dt;
      if (esc.fireTimer <= 0) {
        let target: Enemy | null = null;
        let best = Infinity;
        this.enemies.forEach((e) => {
          if (!e.alive) return;
          const d = Math.hypot(e.x - esc.x, e.y - esc.y);
          if (d < best) {
            best = d;
            target = e;
          }
        });
        if (target) {
          this.fireEscortMissile(esc, target);
          esc.fireTimer = esc.fireInterval;
        } else {
          esc.fireTimer = 0.3;
        }
      }
    }
  }

  /** 僚舰发射追踪弹 */
  private fireEscortMissile(esc: Escort, target: Enemy): void {
    const speed = esc.bulletSpeed;
    const angle = Math.atan2(target.y - esc.y, target.x - esc.x);
    const bullet: PlayerBullet = {
      kind: 'playerBullet',
      alive: true,
      x: esc.x,
      y: esc.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 7,
      damage: esc.damage,
      pierce: 1,
      hitIds: new Set(),
      splashRadius: 0,
      splashFactor: 0,
      homingTarget: target.id,
      homingTurn: 240,
      life: 3,
    };
    this.playerBullets.add(bullet);
    this.events.push({ type: 'shoot', x: esc.x, y: esc.y });
  }

  private applySpecialBehavior(
    e: Enemy,
    dt: number,
    p: Player,
  ): boolean {
    // V5.0 B3：诱饵存在时敌人改瞄诱饵（追击/冲撞/蜂群同样生效）
    const focus = this.nearestDecoy(e.x, e.y) ?? p;
    const dx = focus.x - e.x;
    const dy = focus.y - e.y;
    const dist = Math.hypot(dx, dy);

    // Boss 走专属机制（PRD 附录 A.5）
    if (e.bossId) {
      return this.applyBossBehavior(e, dt, p);
    }

    switch (e.behavior) {
      // ── 突击者：锁定 → 预警 → 冲撞 → 滑行 ──
      // 关键：**冲撞时锁定方向而非持续追踪**，
      // 否则玩家无法躲避（一堆追踪冲撞 = 必死）。
      // V7.0：界外寂灭者——无弹幕冲撞，复用锁定→预警→冲撞→滑行节奏
      // 差异由配置承载（firePattern=none / 高速 / 高接触伤害）
      case 'silent_charge':
      case 'charge_and_shoot': {
        e.behaviorTimer += dt;
        if (e.behaviorPhase === 0) {
          // 锁定阶段：缓慢转向玩家，同时蓄力
          if (dist > 0) {
            const speed = e.speed * 0.5;
            e.x += (dx / dist) * speed * dt;
            e.y += (dy / dist) * speed * dt;
            e.vx = (dx / dist) * speed;
            e.vy = (dy / dist) * speed;
          }
          // 蓄力期发出预警（PRD §4.3：玩家需要看到才能躲避）
          e.warnTimer = e.behaviorTimer;
          e.warnDuration = 0.7;
          if (e.behaviorTimer >= 0.7) {
            // 蓄力完成：记录冲撞方向并进入冲撞阶段
            e.behaviorPhase = 1;
            e.behaviorTimer = 0;
            e.warnTimer = 0;
            const d = dist || 1;
            e.pathEnd = { x: e.x + (dx / d) * 900, y: e.y + (dy / d) * 900 };
            e.pathStart = { x: e.x, y: e.y };
            e.pathT = 0;
          }
        } else if (e.behaviorPhase === 1) {
          // 冲撞阶段：沿锁定方向高速直冲，不修正方向
          const cd = Math.hypot(e.pathEnd.x - e.pathStart.x, e.pathEnd.y - e.pathStart.y) || 1;
          e.pathT = Math.min(1, e.pathT + (e.speed * 2.2 * dt) / cd);
          const px = e.x;
          const py = e.y;
          e.x = e.pathStart.x + (e.pathEnd.x - e.pathStart.x) * e.pathT;
          e.y = e.pathStart.y + (e.pathEnd.y - e.pathStart.y) * e.pathT;
          e.vx = (e.x - px) / Math.max(dt, 0.0001);
          e.vy = (e.y - py) / Math.max(dt, 0.0001);
          if (e.pathT >= 1) {
            // 冲撞结束：滑行减速
            e.behaviorPhase = 2;
            e.behaviorTimer = 0;
            e.warnTimer = 0;
          }
        } else {
          // 滑行阶段：减速后**离场**，不再重复冲撞
          // 若允许再次锁定，22+ 个 striker 会无限循环冲撞，玩家必死。
          e.vx *= 0.9;
          e.vy *= 0.9;
          e.x += e.vx * dt;
          e.y += e.vy * dt;
          if (e.behaviorTimer >= 1.2) {
            // 冲撞次数用尽：转为普通俯冲，离场
            e.behaviorPhase = 3;
            e.behaviorTimer = 0;
            e.warnTimer = 0;
            e.pathKind = 'straight_dive';
            e.pathT = 0;
            e.pathStart = { x: e.x, y: e.y };
            e.pathEnd = { x: e.x, y: ENEMY_EXIT_Y };
          }
        }
        if (e.behaviorPhase === 3) {
          // 离场中：普通俯冲
          e.y += e.speed * dt;
          e.vx = 0;
          e.vy = e.speed;
        }
        return true;
      }

      // ── 回声分裂体（V7.0）：绕玩家游走，死亡时分裂为 2 个碎片 ──
      // 分裂在 damageEnemy 的死亡分支触发；此处只负责机动（避免与 swarm 完全同质，速度更慢、半径更大）
      case 'echo_split': {
        e.behaviorTimer += dt;
        const angle = e.behaviorTimer * 1.6 + (e.id % 5) * 1.2;
        const radius = 240 + (e.id % 3) * 60;
        const targetX = focus.x + Math.cos(angle) * radius;
        const targetY = focus.y + Math.sin(angle) * radius * 0.6;
        const tdx = targetX - e.x;
        const tdy = targetY - e.y;
        const td = Math.hypot(tdx, tdy) || 1;
        const step = Math.min(e.speed * dt, td);
        e.x += (tdx / td) * step;
        e.y += (tdy / td) * step;
        e.vx = (tdx / td) * e.speed;
        e.vy = (tdy / td) * e.speed;
        return true;
      }

      // ── 蜂群机：绕着玩家做螺旋聚集 ──
      case 'swarm': {
        // 以玩家为中心的螺旋轨道：贴近但不贴脸（保持 150px 以上），
        // 形成包抄压迫感而非直接撞脸
        e.behaviorTimer += dt;
        const angle = e.behaviorTimer * 2.6 + (e.id % 7) * 0.9;
        const radius = 150 + (e.id % 5) * 45;
        const targetX = p.x + Math.cos(angle) * radius;
        const targetY = p.y + Math.sin(angle) * radius * 0.55;
        const tdx = targetX - e.x;
        const tdy = targetY - e.y;
        const td = Math.hypot(tdx, tdy) || 1;
        // 距离目标点越近越慢，避免抖动
        const step = Math.min(e.speed * dt, td);
        e.x += (tdx / td) * step;
        e.y += (tdy / td) * step;
        e.vx = (tdx / td) * e.speed;
        e.vy = (tdy / td) * e.speed;
        return true;
      }

      // ── 自爆虫：接近后预警 → 爆炸 ──
      case 'kamikaze': {
        if (e.behaviorPhase === 0) {
          // 冲向玩家
          if (dist > 0) {
            e.x += (dx / dist) * e.speed * dt;
            e.y += (dy / dist) * e.speed * dt;
            e.vx = (dx / dist) * e.speed;
            e.vy = (dy / dist) * e.speed;
          }
          // 进入范围后开始预警
          if (dist < 320) {
            e.behaviorPhase = 1;
            e.warnTimer = 0;
            e.warnDuration = 0.8;
          }
        } else {
          // 预警中：原地蓄力，倒计时结束后爆炸
          e.warnTimer += dt;
          e.vx = 0;
          e.vy = 0;
          if (e.warnTimer >= e.warnDuration) {
            this.explodeEnemy(e, 150, e.contactDamage);
            e.alive = false;
          }
        }
        return true;
      }

      // ── 隐形渗透者：远距离隐形，接近显形 ──
      case 'stealth': {
        e.stealthTimer += dt;
        e.stealth = dist >= 260;
        // 显形后快速突进
        if (!e.stealth && dist > 0) {
          const speed = e.speed * 1.4;
          e.x += (dx / dist) * speed * dt;
          e.y += (dy / dist) * speed * dt;
          e.vx = (dx / dist) * speed;
          e.vy = (dy / dist) * speed;
        } else if (dist > 0) {
          e.x += (dx / dist) * e.speed * 0.5 * dt;
          e.y += (dy / dist) * e.speed * 0.5 * dt;
          e.vx = (dx / dist) * e.speed * 0.5;
          e.vy = (dy / dist) * e.speed * 0.5;
        }
        return true;
      }

      // ── 无人机母舰：召唤僚机 ──
      case 'summon': {
        // 缓慢移动，同时定期召唤蜂群机
        e.summonTimer += dt;
        if (e.summonTimer >= 4 && e.summonsMade < 8) {
          e.summonTimer = 0;
          e.summonsMade += 1;
          this.summonMinions(e, 2);
        }
        // 母舰本身缓慢向玩家逼近
        if (dist > 0) {
          const speed = e.speed * 0.6;
          e.x += (dx / dist) * speed * dt;
          e.y += (dy / dist) * speed * dt;
          e.vx = (dx / dist) * speed;
          e.vy = (dy / dist) * speed;
        }
        return true;
      }

      // ── 虚空吞噬者：吸引玩家 ──
      case 'devour': {
        // 施加吸引力，把玩家拖向自己（直接位移，越近越强）
        const pull = 110;
        if (dist > 0 && dist < 600) {
          const force = pull * (1 - dist / 600);
          p.x -= (dx / dist) * force * dt;
          p.y -= (dy / dist) * force * dt;
        }
        // 自身缓慢靠近
        if (dist > 0) {
          const speed = e.speed * 0.8;
          e.x += (dx / dist) * speed * dt;
          e.y += (dy / dist) * speed * dt;
          e.vx = (dx / dist) * speed;
          e.vy = (dy / dist) * speed;
        }
        return true;
      }

      // ── 跃迁者：闪现瞬移 ──
      case 'warp': {
        e.behaviorTimer += dt;
        // 瞬移后短暂无敌与显形
        if (e.behaviorPhase === 0) {
          e.behaviorPhase = 1;
          e.x = p.x + this.rng.range(-320, 320);
          e.y = p.y - this.rng.range(160, 340);
          e.stealth = false;
        }
        if (e.behaviorTimer >= 3.0) {
          e.behaviorTimer = 0;
          e.behaviorPhase = 0;
          e.stealth = true;
        }
        return true;
      }

      // ── 精英护卫：保持距离 + 扇形弹幕 ──
      case 'elite_fan': {
        // 与玩家保持中距离，太近则后退
        const desired = 420;
        if (dist > 0) {
          const err = dist - desired;
          const dir = err > 0 ? 1 : -1;
          const speed = e.speed * dir;
          e.x += (dx / dist) * speed * dt;
          e.y += (dy / dist) * speed * dt;
          e.vx = (dx / dist) * speed;
          e.vy = (dy / dist) * speed;
        }
        return true;
      }

      // ── 精英小 Boss（V3.0 B3）：悬停中场 + 横向摆动 + 缓慢逼近 ──
      // 阶段切换由 damageEnemy 的通用阈值逻辑处理（顿帧 + 无敌 + applyBossPhaseTuning）
      case 'elite_boss_sway': {
        e.behaviorTimer += dt;
        const anchorY = SCREEN.height * 0.32;
        // 入场：从生成点降到锚定高度
        if (e.y < anchorY - 4) {
          e.y = Math.min(anchorY, e.y + 160 * dt);
        }
        // 横向正弦摆动，锚点缓慢追随玩家/诱饵（不完全锁定，留躲避窗口）
        const sway = Math.sin(e.behaviorTimer * 0.9) * 130;
        const focus = this.nearestDecoy(e.x, e.y) ?? this.player;
        const anchorX = clamp(
          focus.x + Math.sin(e.behaviorTimer * 0.25) * 120,
          140,
          SCREEN.width - 140,
        );
        e.x += ((anchorX + sway) - e.x) * Math.min(1, dt * 2.2);
        e.y += (anchorY - e.y) * Math.min(1, dt * 2.2);
        e.vx = 0;
        e.vy = 0;
        return true;
      }

      default:
        return false;
    }
  }

  /** 敌人爆炸：造成范围伤害 */
  private explodeEnemy(
    e: Enemy,
    radius: number,
    damage: number,
  ): void {
    const p = this.player;
    const d = Math.hypot(p.x - e.x, p.y - e.y);
    if (d <= radius) {
      // 距离越近伤害越高
      const falloff = 1 - (d / radius) * 0.5;
      this.damagePlayer(Math.round(damage * falloff));
    }
    this.events.push({ type: 'enemyKilled', x: e.x, y: e.y, kind: 'enemy' });
  }

  /** V7.0：回声分裂——死亡时生成 2 个回声碎片（碎片 behavior=swarm，不再触发分裂） */
  private splitEcho(parent: Enemy): void {
    const shard = this.opts.enemyConfigs.get('echo_shard');
    if (!shard) return;
    for (let i = 0; i < 2; i++) {
      const hp = Math.max(1, Math.round(shard.hp * this.opts.enemyHpMultiplier));
      const offset = i === 0 ? -46 : 46;
      const y = Math.min(parent.y, SCREEN.height - 80);
      this.enemies.add({
        kind: 'enemy',
        alive: true,
        id: nextEntityId++,
        typeId: shard.id,
        x: clamp(parent.x + offset, 40, SCREEN.width - 40),
        y,
        hp,
        maxHp: hp,
        shield: 0,
        radius: shard.radius,
        speed: shard.speed,
        pathT: 0,
        pathKind: 'flank',
        pathStart: { x: parent.x + offset, y },
        pathEnd: { x: parent.x + offset, y: ENEMY_EXIT_Y },
        vx: 0,
        vy: 0,
        fireTimer: 0,
        fireInterval: 0,
        fireCount: 0,
        firePattern: 'none',
        bulletSpeed: 0,
        bulletDamage: 0,
        contactDamage: Math.round(shard.contactDamage * this.opts.enemyDamageMultiplier),
        behavior: shard.behavior,
        behaviorTimer: 0,
        behaviorPhase: 0,
        summonsMade: 0,
        stealth: false,
        stealthTimer: 0,
        warnTimer: 0,
        warnDuration: 0,
        score: shard.score,
        elite: false,
        phase: 0,
        phaseThresholds: [],
        bossId: null,
        invincibleTimer: 0,
        summonTimer: 0,
        gateSegment: -1,
        lifetime: 0,
        maxLifetime: 12,
      });
    }
  }

  /** 母舰召唤僚机 */
  private summonMinions(boss: Enemy, count: number): void {
    const swarm = this.opts.enemyConfigs.get('swarmling');
    if (!swarm) return;

    for (let i = 0; i < count; i++) {
      const hp = Math.round(swarm.hp * this.opts.enemyHpMultiplier);
      const offset = (i - (count - 1) / 2) * 90;
      const minion: Enemy = {
        kind: 'enemy',
        alive: true,
        id: nextEntityId++,
        typeId: swarm.id,
        x: boss.x + offset,
        y: boss.y + 40,
        hp,
        maxHp: hp,
        shield: 0,
        radius: swarm.radius,
        speed: swarm.speed,
        pathT: 0,
        pathKind: 'straight_dive',
        pathStart: { x: boss.x + offset, y: boss.y + 40 },
        pathEnd: { x: boss.x + offset, y: ENEMY_EXIT_Y },
        vx: 0,
        vy: 0,
        fireTimer: 1,
        fireInterval: swarm.fireInterval,
        fireCount: swarm.fireCount,
        firePattern: swarm.firePattern,
        bulletSpeed: 0,
        bulletDamage: 0,
        contactDamage: Math.round(swarm.contactDamage * this.opts.enemyDamageMultiplier),
        behavior: swarm.behavior,
        behaviorTimer: 0,
        behaviorPhase: 0,
        summonsMade: 0,
        stealth: false,
        stealthTimer: 0,
        warnTimer: 0,
        warnDuration: 0,
        score: swarm.score,
        elite: false,
        phase: 0,
        phaseThresholds: [],
        bossId: null,
        invincibleTimer: 0,
        summonTimer: 0,
        gateSegment: -1,
        lifetime: 0,
        maxLifetime: 30,
      };
      this.enemies.add(minion);
    }
  }

  private updateEnemies(dt: number): void {
    const p = this.player;
    this.enemies.forEach((e) => {
      // 特殊行为分派（PRD §4.2 敌舰行为）
      // 每种敌机有独立行为；未实现的走基础路径移动 + 定时开火
      // 特殊行为接管本帧移动时，跳过基础路径移动
      const handled = this.applySpecialBehavior(e, dt, p);
      if (handled) {
        if (!e.alive) return;
      } else {
        // 移动：沿路径推进
        const dist = Math.hypot(e.pathEnd.x - e.pathStart.x, e.pathEnd.y - e.pathStart.y);
        const step = (e.speed * dt) / Math.max(1, dist);
        e.pathT = Math.min(1, e.pathT + step);

        const prev = { x: e.x, y: e.y };
        if (e.pathT >= 1 && e.pathKind !== 'hover') {
          // 路径已走完（俯冲类）：脱离路径控制，继续向下飞行直至飞出边界
          e.y += e.speed * dt;
          e.vx = 0;
          e.vy = e.speed;
        } else {
          const pos = pathPosition(
            e.pathKind,
            e.pathT,
            e.pathStart.x,
            e.pathStart.y,
            e.pathEnd.x,
            e.pathEnd.y,
          );
          e.x = pos.x;
          e.y = pos.y;
          e.vx = (e.x - prev.x) / Math.max(dt, 0.0001);
          e.vy = (e.y - prev.y) / Math.max(dt, 0.0001);
        }

        // 悬停行为：到达悬停点后停止前进
        if (e.pathKind === 'hover' && e.pathT >= 1) {
          e.x = e.pathEnd.x;
          e.y = e.pathEnd.y;
          e.vx = 0;
          e.vy = 0;
        }
      }

      // 飞出边界后移除（PRD §6.7），不计入击杀数
      if (
        e.y > SCREEN.height + 150 ||
        e.x < -250 ||
        e.x > SCREEN.width + 250
      ) {
        e.alive = false;
        return;
      }

      // 存活超时：悬停类敌人限时撤离，避免波次永不结束
      e.lifetime += dt;
      if (e.lifetime >= e.maxLifetime) {
        e.alive = false;
        return;
      }

      // 开火
      if (e.firePattern !== 'none' && e.bulletSpeed > 0) {
        e.fireTimer -= dt;
        if (e.fireTimer <= 0) {
          this.enemyFire(e);
          e.fireTimer += e.fireInterval;
          if (e.fireTimer < 0) e.fireTimer = 0;
        }
      }
    });
  }

  /** 敌人开火（诱饵存在时优先锁定诱饵，PRD A.3） */
  private enemyFire(e: Enemy): void {
    const p = this.nearestDecoy(e.x, e.y) ?? this.player;
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const baseAngle = (Math.atan2(dy, dx) * 180) / Math.PI;

    const count = Math.max(1, e.fireCount);
    // 弹幕上限保护（PRD §7.3）：超限时敌人暂停开火，
    // 保证屏幕上永远留有可躲避的空隙，而不是被弹幕淹没。
    if (this.enemyBullets.countAlive() + count > GLOBAL.maxEnemyBullets) {
      return;
    }

    for (let i = 0; i < count; i++) {
      let angle = baseAngle;
      let pattern: EnemyBulletPattern = 'direct';
      if (e.firePattern === 'spread') {
        angle += (i - (count - 1) / 2) * 14;
        pattern = 'spread';
      } else if (e.firePattern === 'fan') {
        angle += (i - (count - 1) / 2) * 22;
        pattern = 'fan';
      } else if (e.firePattern === 'ring') {
        angle = (i / count) * 360;
        pattern = 'ring';
      }
      const rad = (angle * Math.PI) / 180;
      const bullet: EnemyBullet = {
        kind: 'enemyBullet',
        alive: true,
        x: e.x,
        y: e.y,
        vx: Math.cos(rad) * e.bulletSpeed,
        vy: Math.sin(rad) * e.bulletSpeed,
        radius: 10,
        damage: e.bulletDamage,
        gravity: 0,
        pattern,
        life: 6,
      };
      this.enemyBullets.add(bullet);
    }
    this.events.push({ type: 'enemyShoot', x: e.x, y: e.y });
  }

  // ── 子弹 ──────────────────────────────────────────────

  private updatePlayerBullets(dt: number): void {
    this.playerBullets.forEach((b) => {
      // 追踪弹（僚舰导弹）：按 homingTurn 转向目标
      if (b.homingTarget > 0) {
        const holder: { e: Enemy | null } = { e: null };
        this.enemies.forEach((e) => {
          if (e.alive && e.id === b.homingTarget) holder.e = e;
        });
        const target = holder.e;
        if (target && target.alive) {
          const desired = Math.atan2(target.y - b.y, target.x - b.x);
          const current = Math.atan2(b.vy, b.vx);
          let diff = desired - current;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const maxTurn = (b.homingTurn * Math.PI) / 180;
          const turn = Math.max(-maxTurn, Math.min(maxTurn, diff));
          const speed = Math.hypot(b.vx, b.vy);
          const next = current + turn;
          b.vx = Math.cos(next) * speed;
          b.vy = Math.sin(next) * speed;
        } else {
          // 目标已亡：直飞，不再追踪
          b.homingTarget = 0;
        }
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0 || b.y < -40 || b.x < -60 || b.x > SCREEN.width + 60) {
        b.alive = false;
      }
    });
  }

  private updateEnemyBullets(dt: number): void {
    this.enemyBullets.forEach((b) => {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.gravity !== 0) b.vy += b.gravity * dt;
      b.life -= dt;
      if (b.life <= 0 || b.y < -60 || b.y > SCREEN.height + 60 || b.x < -80 || b.x > SCREEN.width + 80) {
        b.alive = false;
      }
    });
  }

  private updatePickups(dt: number): void {
    const p = this.player;
    this.pickups.forEach((pu) => {
      pu.life -= dt;
      if (pu.life <= 0) {
        pu.alive = false;
        return;
      }
      // 靠拢 + 磁吸：掉落物缓慢向战机漂移（V5.0），近距加速吸向玩家（V3.0 C3 手感细化）
      const dx = p.x - pu.x;
      const dy = p.y - pu.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0) {
        if (dist < 170) {
          const pull = 560 * (1 - dist / 170);
          pu.vx += (dx / dist) * pull * dt;
          pu.vy += (dy / dist) * pull * dt;
        } else if (dist < 360) {
          // 远距缓吸：朝战机缓慢漂移并限速 150px/s（「缓慢靠拢」体感）
          const tvx = (dx / dist) * 150;
          const tvy = (dy / dist) * 150;
          const blend = Math.min(1, dt * 3);
          pu.vx += (tvx - pu.vx) * blend;
          pu.vy += (tvy - pu.vy) * blend;
        }
      }
      // 缓慢下沉，避免战场堆积
      pu.vy += 26 * dt;
      pu.x += pu.vx * dt;
      pu.y += pu.vy * dt;
      pu.vx *= 1 - Math.min(1, dt * 2);
      pu.vy *= 1 - Math.min(1, dt * 2);
      if (pu.y > SCREEN.height + 40) pu.alive = false;
    });
  }

  /** 诱饵寿命与接触伤害冷却（V5.0 B3） */
  private updateDecoys(dt: number): void {
    this.decoys.forEach((d) => {
      if (d.contactCooldown > 0) d.contactCooldown -= dt;
      d.life -= dt;
      if (d.life > 0) return;
      d.alive = false;
      this.events.push({ type: 'decoyExpired', x: d.x, y: d.y });
    });
  }

  /** 最近的存活诱饵：有诱饵时敌人优先攻击它，无则返回 null */
  private nearestDecoy(x: number, y: number): Decoy | null {
    let found: Decoy | null = null;
    let best = Infinity;
    this.decoys.forEach((d) => {
      const dist = distanceSq({ x, y }, { x: d.x, y: d.y });
      if (dist < best) {
        best = dist;
        found = d;
      }
    });
    return found;
  }

  /** 诱饵承伤：HP 归零即消散（V5.0 B3） */
  private damageDecoy(d: Decoy, damage: number): void {
    if (!d.alive || damage <= 0) return;
    d.hp = Math.max(0, d.hp - damage);
    this.events.push({ type: 'decoyHit', x: d.x, y: d.y, hp: d.hp });
    if (d.hp === 0) {
      d.alive = false;
      this.events.push({ type: 'decoyDestroyed', x: d.x, y: d.y });
    }
  }

  // ── 目标单位 ──────────────────────────────────────────

  private updateTargetUnit(dt: number): void {
    const t = this.targetUnit;
    if (!t || !t.alive) return;

    if (t.unitType === 'escort') {
      // 匀速沿路径前进
      t.pathT = Math.min(1, t.pathT + (t.speed * dt) / 1920);
      const pos = pathPosition('straight_dive', t.pathT, SCREEN.width / 2, 1400, SCREEN.width / 2, 200);
      t.x = pos.x;
      t.y = pos.y;
    }

    if (t.noDamageTimer > 0) t.noDamageTimer -= dt;
    t.timeSinceDamage += dt;
    if (t.shield < t.maxShield && t.noDamageTimer <= 0) {
      t.shield = Math.min(t.maxShield, t.shield + t.shieldRegen * dt);
    }
  }

  // ── 碰撞与伤害 ────────────────────────────────────────

  private checkCollisions(dt: number): void {
    const p = this.player;

    // 玩家子弹 → 敌人
    this.playerBullets.forEach((b) => {
      this.enemies.forEach((e) => {
        if (!b.alive || !e.alive) return;
        if (b.hitIds.has(e.id)) return;
        if (!circlesOverlap(b.x, b.y, b.radius, e.x, e.y, e.radius)) return;

        const weak = this.isWeakPoint(b, e);
        const damage = b.damage * (weak ? GLOBAL.weakPointDamageMultiplier : 1);
        this.damageEnemy(e, damage, weak);

        b.hitIds.add(e.id);
        if (b.pierce > 1) {
          b.pierce -= 1;
        } else {
          b.alive = false;
        }

        // 溅射
        if (b.splashRadius > 0) {
          this.enemies.forEach((other) => {
            if (other.id === e.id || !other.alive) return;
            if (distanceSq({ x: b.x, y: b.y }, { x: other.x, y: other.y }) <= b.splashRadius ** 2) {
              this.damageEnemy(other, b.damage * b.splashFactor, false);
            }
          });
        }
      });
    });

    // V5.0 B3：敌弹 → 诱饵（替玩家吸收火力，PRD A.3）
    this.enemyBullets.forEach((b) => {
      if (!b.alive) return;
      this.decoys.forEach((d) => {
        if (!b.alive || !d.alive) return;
        if (!circlesOverlap(b.x, b.y, b.radius, d.x, d.y, d.radius)) return;
        b.alive = false;
        this.damageDecoy(d, b.damage);
      });
    });

    // V5.0 B3：敌机接触诱饵也造成伤害（带冷却，避免贴脸每帧扣血）
    this.enemies.forEach((e) => {
      if (!e.alive || e.stealth) return;
      this.decoys.forEach((d) => {
        if (!d.alive || d.contactCooldown > 0) return;
        if (!circlesOverlap(e.x, e.y, e.radius, d.x, d.y, d.radius)) return;
        d.contactCooldown = 0.5;
        this.damageDecoy(d, e.contactDamage);
      });
    });

    // V5.0 B1：技能附加效果（PRD A.3）
    const skill = this.opts.ship.skill;
    const dashClash = p.skillActive && skill.id === 'phase_dash' ? (skill.params.collisionDamage ?? 0) : 0;
    const cloakTouch = p.skillActive && skill.id === 'phase_cloak' ? (skill.params.contactDamage ?? 0) : 0;
    const reflectDamage = p.skillActive && skill.id === 'shield_expand' ? (skill.params.reflectDamage ?? 0) : 0;

    // 敌方子弹 → 玩家（护盾展开期间反弹敌弹）
    if (p.alive && (p.invincibleTimer <= 0 || reflectDamage > 0)) {
      this.enemyBullets.forEach((b) => {
        if (!b.alive || !p.alive) return;
        if (!circlesOverlap(b.x, b.y, b.radius, p.x, p.y, p.radius)) return;
        if (reflectDamage > 0) {
          // 反弹：敌弹转为玩家弹，追最近的敌人
          let targetId = 0;
          let best = Infinity;
          this.enemies.forEach((en) => {
            if (!en.alive) return;
            const d = (en.x - p.x) ** 2 + (en.y - p.y) ** 2;
            if (d < best) { best = d; targetId = en.id; }
          });
          this.playerBullets.add({
            kind: 'playerBullet', alive: true,
            x: b.x, y: b.y,
            vx: -b.vx, vy: -b.vy,
            radius: 7, damage: reflectDamage, pierce: 1,
            hitIds: new Set(), splashRadius: 0, splashFactor: 0,
            homingTarget: targetId, homingTurn: 240, life: 2,
          });
          this.events.push({ type: 'shoot', x: b.x, y: b.y });
          b.alive = false;
          return;
        }
        if (p.invincibleTimer <= 0) this.damagePlayer(b.damage);
        b.alive = false;
      });
    }

    // 敌人接触伤害（独立判断：相位闪避/隐身的无敌帧不应屏蔽撞击伤害）
    if (p.alive) {
      this.enemies.forEach((e) => {
        if (!e.alive || !p.alive) return;
        if (e.stealth) return;
        if (!circlesOverlap(e.x, e.y, e.radius, p.x, p.y, p.radius)) return;
        if (dashClash > 0 || cloakTouch > 0) {
          // 小型敌人（非精英/非 Boss）被闪避撞碎；隐身对任何敌人造成致命伤害
          const damage = Math.max(dashClash, cloakTouch);
          const canCrush = cloakTouch > 0 || !e.elite;
          if (canCrush) {
            this.damageEnemy(e, cloakTouch > 0 ? e.hp + e.shield : damage, false);
            this.damagePlayer(e.contactDamage); // 无敌帧会吸收；保留语义
            return;
          }
        }
        if (p.invincibleTimer <= 0) this.damagePlayer(e.contactDamage);
        // 自爆虫撞击后自毁
        if (e.typeId === 'bomber') {
          this.damageEnemy(e, e.hp + e.shield, false);
        }
      });
    }

    // 擦弹判定（PRD §6.2）
    if (p.alive) {
      this.enemyBullets.forEach((b) => {
        if (!b.alive) return;
        const grazeDist = p.radius + b.radius + GLOBAL.grazeExtraDistance;
        const d2 = distanceSq({ x: b.x, y: b.y }, { x: p.x, y: p.y });
        if (d2 <= grazeDist * grazeDist && d2 > (p.radius + b.radius) ** 2) {
          p.stats.graze += 1;
          p.stats.combo += 1;
          if (p.stats.combo > p.stats.maxCombo) p.stats.maxCombo = p.stats.combo;
          this.events.push({ type: 'graze', x: b.x, y: b.y });
        }
      });
    }

    // 拾取物
    if (p.alive) {
      this.pickups.forEach((pu) => {
        if (!pu.alive) return;
        if (circlesOverlap(pu.x, pu.y, pu.radius, p.x, p.y, p.radius + 12)) {
          this.applyPickup(pu);
          pu.alive = false;
        }
      });
    }

    // 敌人攻击目标单位（护送/防守）
    // PRD §5.4.2 / §5.4.3：敌人进入攻击范围后，以 targetAttackProb 的概率
    // 攻击目标单位，否则攻击玩家。这使目标单位的承伤与玩家操作水平挂钩
    // （玩家清理得越快，能抵达目标的敌人越少）。
    if (this.targetUnit && this.targetUnit.alive) {
      const t = this.targetUnit;
      const targetProb = Number(
        this.stage.objective.params.targetAttackProb ?? 0.5,
      );
      const { interval, damage } = this.targetUnitAttack;
      this.enemies.forEach((e) => {
        if (!e.alive) return;
        const d = Math.hypot(e.x - t.x, e.y - t.y);
        if (d > e.radius + t.radius + 20) return;
        // 按概率决定该敌人攻击目标还是攻击玩家
        if (this.rng.next() > targetProb) return;
        e.behaviorTimer += dt;
        if (e.behaviorTimer >= interval) {
          e.behaviorTimer = 0;
          this.damageTargetUnit(damage);
        }
      });
    }
  }

  /** 弱点判定：命中敌人的弱点部位（V5.0 A1：按配置部位计算位置） */
  private isWeakPoint(bullet: PlayerBullet, enemy: Enemy): boolean {
    if (!enemy.weakPoint) return false;
    const off = weakPointOffset(enemy);
    const d = Math.hypot(bullet.x - (enemy.x + off.x), bullet.y - (enemy.y + off.y));
    return d <= enemy.radius * 0.55;
  }

  private damageEnemy(e: Enemy, damage: number, weak: boolean): void {
    // 护盾优先吸收
    if (e.shield > 0) {
      const absorbed = Math.min(e.shield, damage);
      e.shield -= absorbed;
      damage -= absorbed;
    }
    if (damage > 0) {
      e.hp -= damage;
    }

    this.events.push({ type: 'enemyHit', x: e.x, y: e.y, damage, weak, weakPoint: weak ? e.weakPoint : undefined });

    // Boss 阶段切换（PRD §4.3：HP 降至 70% / 40% 触发新弹幕模式）
    if (e.phaseThresholds.length > 0) {
      const ratio = e.hp / e.maxHp;
      const nextPhase = e.phaseThresholds.findIndex((t) => ratio <= t);
      if (nextPhase >= 0 && nextPhase + 1 > e.phase) {
        e.phase = nextPhase + 1;
        this.events.push({ type: 'phaseChanged', phase: e.phase });
        // 阶段演出：顿帧 + Boss 1 秒无敌（PRD 附录 A.5）
        this.hitStopTimer = GLOBAL.hitStopDuration;
        e.invincibleTimer = 1.0;
        // 阶段切换时提高弹幕密度（阶段越高越凶）
        this.applyBossPhaseTuning(e);
      }
    }

    if (e.hp <= 0) {
      e.alive = false;
      const isBoss = e.bossId !== null;
      const isMiniBoss = !isBoss && e.phaseThresholds.length > 0;
      this.player.stats.kills += 1;
      if (isBoss) {
        this.player.stats.bossKills += 1;
      } else if (isMiniBoss || e.elite) {
        this.player.stats.eliteKills += 1;
      }
      this.player.stats.combo += 1;
      if (this.player.stats.combo > this.player.stats.maxCombo) {
        this.player.stats.maxCombo = this.player.stats.combo;
      }
      this.events.push({
        type: 'enemyKilled',
        x: e.x,
        y: e.y,
        kind: isBoss
          ? 'boss'
          : isMiniBoss
            ? 'elite_boss'
            : e.elite
              ? 'elite'
              : 'enemy',
      });
      // V7.0：回声分裂体死亡后分裂为 2 个碎片（碎片不再分裂，避免指数膨胀）
      if (e.typeId === 'echo') this.splitEcho(e);
      // 击杀回能（PRD 附录 A.6：普通 +4 / 精英 +15 / 精英小 Boss +30 / Boss +60）
      const gain = isBoss ? 60 : isMiniBoss ? 30 : e.elite ? 15 : 4;
      this.player.energy = Math.min(this.player.maxEnergy, this.player.energy + gain);
      this.spawnDrops(e);
      if (this.eliteKillTimeBonus && e.elite) {
        if (this.timeRemaining !== null) {
          this.timeRemaining = Math.min(
            this.opts.timeLimit ?? this.timeRemaining,
            this.timeRemaining + this.eliteKillTimeBonus,
          );
        }
      }
    }
  }

  private damagePlayer(damage: number): void {
    const p = this.player;
    if (!p.alive || p.invincibleTimer > 0) return;

    let dmg = damage;
    // 护盾展开技能减伤
    const skill = this.opts.ship.skill;
    if (p.skillActive && (skill.id === 'shield_expand' || skill.id === 'titan_wall')) {
      dmg *= 1 - (skill.params.damageReduction ?? 0);
    }

    if (p.shield > 0) {
      const absorbed = Math.min(p.shield, dmg);
      p.shield -= absorbed;
      dmg -= absorbed;
    }
    if (dmg > 0) {
      p.hp -= dmg;
      p.stats.damageTaken += dmg;
    }

    p.noDamageTimer = 0.001;
    // 护盾吸收不算“脱战中断”，只有装甲受损才重置回复延迟
    if (dmg > 0) p.timeSinceDamage = 0;
    p.invincibleTimer = GLOBAL.hitInvincibleDuration;
    p.stats.combo = 0;
    this.events.push({ type: 'playerHit', x: p.x, y: p.y, damage });

    if (p.hp <= 0) {
      p.hp = 0;
      p.alive = false;
      this.events.push({ type: 'playerDead' });
      this.fail('player_dead');
    }
  }

  private damageTargetUnit(damage: number): void {
    const t = this.targetUnit;
    if (!t || !t.alive) return;
    if (t.shield > 0) {
      const absorbed = Math.min(t.shield, damage);
      t.shield -= absorbed;
      damage -= absorbed;
    }
    if (damage > 0) t.hp -= damage;
    t.noDamageTimer = 0.001;
    t.timeSinceDamage = 0;
    this.events.push({ type: 'targetUnitHit', x: t.x, y: t.y, hp: t.hp });
    if (t.hp <= 0) {
      t.hp = 0;
      t.alive = false;
      this.events.push({ type: 'targetUnitDead' });
      this.fail('target_dead');
    }
  }

  private applyPickup(pu: Pickup): void {
    const p = this.player;
    switch (pu.item) {
      case 'energy':
        p.energy = Math.min(p.maxEnergy, p.energy + pu.amount);
        break;
      case 'ammo':
        p.ammo = Math.min(this.ammoMax, p.ammo + pu.amount);
        break;
      case 'shield_module':
        p.shield = Math.min(p.maxShield, p.shield + 20);
        break;
      case 'skin_shard':
        // 皮肤碎片计入通关产出，由会话层统一入账
        this.opts.onPickup?.('skin_shard', pu.amount);
        break;
      case 'star_coin':
      case 'material':
      case 'crystal':
      case 'blueprint':
        this.opts.onPickup?.(pu.item, pu.amount);
        break;
      default:
        break;
    }
    this.events.push({ type: 'pickup', item: pu.item, amount: pu.amount });
  }

  /**
   * 敌人掉落（PRD 附录 A.6）
   *
   * | 类型 | 掉落 |
   * | --- | --- |
   * | 普通敌舰 | 能量 8% / 弹药 12% / 星币 30%（单次掉落概率） |
   * | 精英 | 护盾模块 100%、星币 200–400、材料 1（每只必掉模块） |
   * | Boss | 星币 3000–5000、稀有晶体 2–5、模块 3–5、图纸 1 |
   *
   * 三个概率独立判定，因此普通敌舰可能同时掉多种。
   */
  private spawnDrops(e: Enemy): void {
    const pick = (item: string, amount: number): void => {
      const pu: Pickup = {
        kind: 'pickup',
        alive: true,
        x: e.x,
        y: e.y,
        vx: this.rng.range(-40, 40),
        vy: this.rng.range(-40, 40),
        radius: 12,
        item,
        amount,
        // V3.0 C3：12s 过期 + 磁吸，避免战场堆积
        life: 12,
      };
      this.pickups.add(pu);
    };

    const isBoss = e.bossId !== null;
    const isMiniBoss = !isBoss && e.phaseThresholds.length > 0;

    if (isBoss) {
      // Boss 掉落
      pick('star_coin', this.rng.int(3000, 5000));
      pick('crystal', this.rng.int(2, 5));
      pick('shield_module', this.rng.int(3, 5));
      pick('blueprint', 1);
      pick('skin_shard', this.rng.int(3, 5));
      return;
    }

    if (isMiniBoss) {
      // 精英小 Boss（V3.0 B3）：介于精英与 Boss 之间的中间档
      pick('star_coin', this.rng.int(800, 1500));
      pick('crystal', 1);
      pick('shield_module', this.rng.int(2, 3));
      pick('material', 2);
      pick('skin_shard', 2);
      return;
    }

    if (e.elite) {
      // 精英：护盾模块必掉
      pick('shield_module', 1);
      pick('star_coin', this.rng.int(200, 400));
      pick('material', 1);
      pick('skin_shard', 1);
      return;
    }

    // 普通敌舰：三个概率独立判定（PRD 附录 A.6）
    // V3.0 A2：按星区叠加概率加成，越后期星区掉落越慷慨
    const bonus = regionDropBonus(this.region);
    if (this.rng.next() < 0.08 + bonus) pick('energy', 1);
    if (this.rng.next() < 0.12 + bonus) pick('ammo', 3);
    if (this.rng.next() < 0.3 + bonus) pick('star_coin', this.rng.int(8, 20));

    // 皮肤碎片：免费获取路径（PRD §12.4）+ 保底（V3.0 A2）
    // 连续未掉时逐次提高概率，掉出后清零；计数随存档跨关持久化
    const pity = this.dropPity['skin_shard'] ?? 0;
    if (this.rng.next() < rareDropChance('skin_shard', pity)) {
      pick('skin_shard', 1);
      this.dropPity['skin_shard'] = 0;
    } else {
      this.dropPity['skin_shard'] = pity + 1;
    }
  }

  // ── 结束判定 ──────────────────────────────────────────

  private checkOutcome(): void {
    if (this.finished) return;
    const waves = this.endlessWaves ?? this.stage.waves;
    const allWavesDone = this.waveIndex >= waves.length;
    const noEnemies = this.enemies.countAlive() === 0;
    const type = this.stage.objective.type;

    // V4.0 F3：无尽模式——波次清空即追加下一波（难度递增），无通关概念
    if (type === 'endless') {
      if (allWavesDone && noEnemies && this.entryTimers.length === 0) {
        this.spawnNextEndlessWave();
      }
      return;
    }

    // 穿越关与撤离关为纵向推进类：达成推进目标即通关，不要求清空波次
    if (type === 'traverse') {
      if (this.traverseProgress >= 1) this.succeed();
      return;
    }
    if (type === 'extract') {
      // 撤离点为屏幕顶部的出口区域（PRD §5.4.4）
      if (this.player.y <= this.extractZoneY) this.succeed();
      return;
    }

    if (allWavesDone && noEnemies) {
      // 歼灭/Boss 关：清空即胜
      if (type === 'exterminate') {
        this.succeed();
      }
      // 护送：目标抵达终点
      else if (type === 'escort') {
        if (this.targetUnit && this.targetUnit.pathT >= 1) this.succeed();
      }
      // 防守：撑过全部波次
      else if (type === 'hold') {
        if (this.targetUnit && this.targetUnit.alive) this.succeed();
      }
    }
  }

  private succeed(): void {
    this.finished = true;
    this.outcome = this.buildOutcome(true);
  }

  private fail(reason: 'player_dead' | 'target_dead' | 'timeout'): void {
    if (this.finished) return;
    this.finished = true;
    this.outcome = this.buildOutcome(false, reason);
  }

  private buildOutcome(
    victory: boolean,
    failReason?: 'player_dead' | 'target_dead' | 'timeout',
  ): BattleOutcome {
    const p = this.player;
    return {
      victory,
      failReason,
      elapsed: this.elapsed,
      kills: p.stats.kills,
      eliteKills: p.stats.eliteKills,
      bossKills: p.stats.bossKills,
      graze: p.stats.graze,
      maxCombo: p.stats.maxCombo,
      damageTaken: p.stats.damageTaken,
      targetHpRatio:
        this.targetUnit && this.targetUnit.maxHp > 0
          ? Math.max(0, this.targetUnit.hp / this.targetUnit.maxHp)
          : undefined,
      timeRemaining: this.timeRemaining ?? undefined,
    };
  }
}

/** 战斗输入 */
export interface BattleInput {
  /** 移动输入向量，范围约 [-1, 1] */
  moveX: number;
  moveY: number;
  /** 是否按下技能键 */
  skillPressed: boolean;
}

const EMPTY_EVENTS: BattleEvent[] = [];

/** 撤离点所在高度（屏幕顶部出口区域，PRD §5.4.4） */
export const EXTRACT_ZONE_Y = 260;
