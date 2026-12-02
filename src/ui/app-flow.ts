/**
 * 游戏会话流程编排
 * PRD §8 界面流程；PRD §15 MVP 交付清单（启动 → 主菜单 → 舰船坞 → 关卡准备 → 战斗 → 结算）。
 *
 * 本模块是「逻辑层 + 界面流程」的总控：
 * - 持有存档、界面状态机、当前关卡运行器
 * - 提供各界面的数据入口（委托给 view-models）
 * - 负责结算入账、图鉴收集、解锁判定
 *
 * 表现层只需：订阅界面变化 → 取对应 view model → 渲染。
 */
import { loadConfig } from '../config/index.ts';
import { StageRunner } from '../core/stage/runner.ts';
import type { BattleInput, BattleOutcome } from '../core/battle/world.ts';
import { SaveManager } from '../core/save/index.ts';
import type { SaveData } from '../core/save/index.ts';
import type { ShipId } from '../core/types.ts';
import {
  ScreenManager,
  computeUnlockedShips as unlockedShipSet,
  computeUnlockedStages as unlockedStageSet,
} from './screens.ts';
import type { ScreenContext, ScreenId } from './screens.ts';
import { Tutorial, createTutorialState } from '../core/stage/tutorial.ts';
import type { TutorialState } from '../core/stage/tutorial.ts';
import {
  buildCollection,
  buildMainMenu,
  buildResult,
  buildShipyard,
  buildStageBriefing,
} from './view-models.ts';
import type {
  CollectionViewModel,
  MainMenuViewModel,
  ResultViewModel,
} from './view-models.ts';

/** 会话事件（供表现层订阅） */
export type SessionEvent =
  | { type: 'screenChanged'; screen: ScreenId; context: ScreenContext }
  | { type: 'stageFinished'; result: ResultViewModel }
  | { type: 'shipSelected'; shipId: ShipId }
  | { type: 'rewardGranted'; rewards: Record<string, number> }
  | { type: 'unlocked'; kind: 'ship' | 'stage'; id: string };

export class GameSession {
  readonly screens = new ScreenManager();
  readonly save: SaveManager;
  /** 新手引导（PRD §6.9） */
  readonly tutorial: Tutorial;

  private runner: StageRunner | null = null;
  private pendingResult: ResultViewModel | null = null;
  private readonly listeners = new Set<(e: SessionEvent) => void>();

  constructor(save: SaveManager, tutorialState?: TutorialState) {
    this.save = save;
    this.tutorial = new Tutorial(tutorialState ?? createTutorialState());

    // 界面切换 → 派发事件
    this.screens.subscribe((screen, context) => {
      this.emit({ type: 'screenChanged', screen, context });
    });
  }

  /** 订阅会话事件 */
  on(fn: (e: SessionEvent) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit(e: SessionEvent): void {
    for (const fn of this.listeners) fn(e);
  }

  /** 当前存档快照 */
  get snapshot(): SaveData {
    return this.save.snapshot;
  }

  /** 当前关卡运行器 */
  get currentRunner(): StageRunner | null {
    return this.runner;
  }

  // ── 启动流程 ──────────────────────────────────────────

  /**
   * 启动初始化
   * 恢复会话 → 跳到主菜单
   */
  async initialize(restoreSession?: () => Promise<boolean>): Promise<void> {
    this.screens.replace('loading');
    if (restoreSession) {
      try {
        await restoreSession();
      } catch {
        // 登录失败不影响进入游戏（游客降级）
      }
    }
    this.screens.navigate('main_menu');
  }

  // ── 各界面数据入口 ────────────────────────────────────

  /** 主菜单数据 */
  mainMenu(): MainMenuViewModel {
    return buildMainMenu(this.save.snapshot);
  }

  /** 舰船坞数据 */
  shipyard() {
    return buildShipyard(this.save.snapshot);
  }

  /** 关卡准备数据 */
  briefing(stageId: string) {
    return buildStageBriefing(stageId, this.save.snapshot);
  }

  /** 图鉴数据 */
  collection(): CollectionViewModel {
    return buildCollection(this.save.snapshot);
  }

  // ── 导航 ──────────────────────────────────────────────

  /** 进入舰船坞 */
  openShipyard(): void {
    this.screens.navigate('shipyard');
  }

  /** 选择舰船并返回 */
  selectShip(shipId: ShipId): boolean {
    const vm = this.shipyard();
    const ship = vm.ships.find((s) => s.id === shipId);
    if (!ship || !ship.unlocked) return false;

    this.save.mutate((data) => {
      data.selectedShip = shipId;
      if (!data.ships[shipId]) {
        data.ships[shipId] = {
          unlocked: true,
          equippedSkin: 'default',
          modules: [],
          level: 1,
        };
      }
    });
    this.emit({ type: 'shipSelected', shipId });
    return true;
  }

  /** 进入关卡准备页 */
  openBriefing(stageId: string): boolean {
    const vm = this.briefing(stageId);
    if (!vm.unlocked) return false;
    this.screens.navigate('stage_briefing', {
      stageId,
      shipId: this.save.snapshot.selectedShip as ShipId,
    });
    return true;
  }

  /** 进入星系地图 */
  openStageMap(): void {
    this.screens.navigate('stage_map');
  }

  // ── 战斗 ──────────────────────────────────────────────

  /**
   * 开始战斗
   * 进入 battle 界面并创建关卡运行器
   */
  startBattle(stageId: string, shipId?: ShipId): boolean {
    const config = loadConfig();
    if (!config.stages.has(stageId)) return false;
    // 关卡开始 → 引导第一步（PRD §6.9）
    this.tutorial.trigger('stage_start');

    const ship = (shipId ?? this.save.snapshot.selectedShip) as ShipId;
    if (!config.ships.has(ship)) return false;

    this.runner = new StageRunner(stageId, ship);
    this.screens.navigate('battle', { stageId, shipId: ship });
    return true;
  }

  /**
   * 跳过出击过场
   * 表现层播放完过场动画后调用；也可由玩家主动跳过
   */
  skipBriefing(): void {
    this.runner?.skipBriefing();
  }

  /**
   * 推进一帧
   * @param dt 秒
   * @param input 战斗输入
   */
  update(dt: number, input: BattleInput): void {
    const runner = this.runner;
    if (!runner) return;

    runner.update(dt, input);
    if (input.skillPressed && runner.currentPhase === 'combat') {
      runner.activateSkill();
    }
    this.updateTutorial(runner, input);

    // 战斗结束 → 结算
    if (
      (runner.currentPhase === 'cleared' || runner.currentPhase === 'failed') &&
      runner.stageResult
    ) {
      this.finishBattle();
    }
  }

  /** 结束战斗并结算入账 */
  /**
   * 驱动新手引导（PRD §6.9）
   *
   * 触发时机与完成条件：
   * - stage_start       关卡开始 → 引导移动
   * - after_enemy_spawn 首个敌人生成 → 引导擦弹 / 精英预警
   * - after_first_kill 首次击破 → 说明自动开火
   * - before_stage_2   接近第 2 关 → 引导技能
   * - before_boss      Boss 战前 → 引导 Boss 机制
   */
  private updateTutorial(
    runner: StageRunner,
    input: BattleInput,
  ): void {
    if (this.tutorial.snapshot.skipped) return;
    const world = runner.battleWorld;
    if (!world) return;

    // 完成条件：玩家实际行为
    const step = this.tutorial.currentStep;
    if (step) {
      switch (step.complete) {
        case 'move':
          if (Math.abs(input.moveX) > 0.1 || Math.abs(input.moveY) > 0.1) {
            this.tutorial.reportAction('move');
          }
          break;
        case 'skill':
          if (input.skillPressed) this.tutorial.reportAction('skill');
          break;
        case 'graze':
          if (world.player.stats.graze > 0) this.tutorial.reportAction('graze');
          break;
        case 'kill':
          if (world.player.stats.kills > 0) this.tutorial.reportAction('kill');
          break;
        case 'boss_phase':
          if (world.player.stats.bossKills > 0) this.tutorial.reportAction('boss_phase');
          break;
        default:
          break;
      }
    }

    // 触发时机
    const stage = runner.stage;
    if (world.enemies.countAlive() > 0) {
      this.tutorial.trigger('after_enemy_spawn');
    }
    if (world.player.stats.kills > 0) {
      this.tutorial.trigger('after_first_kill');
    }
    if (stage.id === '1-2' || stage.id === '1-5') {
      this.tutorial.trigger('before_stage_2');
    }
    if (stage.hasBoss && world.enemies.countAlive() > 0) {
      this.tutorial.trigger('before_boss');
    }
  }

  private finishBattle(): void {
    const runner = this.runner;
    const result = runner?.stageResult;
    if (!runner || !result) return;

    const outcome: BattleOutcome = result.outcome;

    // 记录通关（只保留历史最优）
    const record = this.save.recordClear(result.stageId, {
      stars: result.stars.stars,
      score: result.score.total,
      time: Math.round(outcome.elapsed),
    });

    // 首通奖励入账
    let granted: Record<string, number> | null = null;
    if (result.victory && record.isFirstClear && result.firstClearRewards) {
      this.save.addCurrency(result.firstClearRewards);
      granted = { ...result.firstClearRewards };
    }

    // 图鉴收集
    const config = loadConfig();
    const collectedEnemies = new Set(this.save.snapshot.collection.enemies);
    const collectedBosses = new Set(this.save.snapshot.collection.bosses);

    // 记录被击败的敌人类型（依据关卡波次配置 + 击杀统计近似）
    const stage = config.stages.get(result.stageId);
    if (stage) {
      for (const wave of stage.waves) {
        for (const entry of wave.entries) {
          const typeId = entry.enemyType;
          if (!typeId || typeId === 'boss') continue;
          if (outcome.kills > 0) collectedEnemies.add(typeId);
        }
      }
      if (outcome.bossKills > 0) {
        for (const boss of config.bosses.values()) {
          if (boss.stageId === result.stageId) collectedBosses.add(boss.id);
        }
      }
    }
    this.save.mutate((data) => {
      data.collection.enemies = [...collectedEnemies];
      data.collection.bosses = [...collectedBosses];
    });

    // 解锁判定（关卡）
    const unlockedStages = this.computeUnlockedStages();
    for (const id of unlockedStages) {
      if (!this.save.snapshot.stages[id]) {
        this.save.mutate((data) => {
          data.stages[id] = {
            stars: 0,
            bestScore: 0,
            bestTime: 0,
            cleared: false,
            sweepCount: 0,
          };
        });
        this.emit({ type: 'unlocked', kind: 'stage', id });
      }
    }

    // 解锁判定（舰船）
    const unlockedShips = this.computeUnlockedShips();
    for (const id of unlockedShips) {
      if (!this.save.snapshot.ships[id]) {
        this.save.unlockShip(id);
        this.emit({ type: 'unlocked', kind: 'ship', id });
      }
    }

    const viewModel = buildResult(
      result.stageId,
      outcome,
      result.stars,
      result.score,
      this.save.snapshot,
      record,
      result.firstClearRewards,
    );
    this.pendingResult = viewModel;

    if (granted) {
      this.emit({ type: 'rewardGranted', rewards: granted });
    }
    this.emit({ type: 'stageFinished', result: viewModel });

    this.screens.navigate('result', { stageId: result.stageId });
    this.runner = null;
  }

  /** 上一次结算的结果 */
  get lastResult(): ResultViewModel | null {
    return this.pendingResult;
  }

  // ── 结算页操作 ────────────────────────────────────────

  /** 再来一局 */
  retry(): void {
    const stageId = this.screens.context.stageId;
    if (!stageId) return;
    this.pendingResult = null;
    this.startBattle(stageId);
  }

  /** 返回主菜单 */
  backToMenu(): void {
    this.pendingResult = null;
    this.runner = null;
    this.screens.reset();
  }

  // ── 解锁计算 ──────────────────────────────────────────

  /** 当前已解锁的关卡 */
  computeUnlockedStages(): Set<string> {
    const config = loadConfig();
    const cleared = Object.entries(this.save.snapshot.stages)
      .filter(([, p]) => p.cleared)
      .map(([id]) => id);
    return unlockedStageSet(cleared, config.stageOrder);
  }

  /** 当前已解锁的舰船 */
  computeUnlockedShips(): Set<ShipId> {
    const cleared = Object.entries(this.save.snapshot.stages)
      .filter(([, p]) => p.cleared)
      .map(([id]) => id);
    return unlockedShipSet(cleared);
  }
}
