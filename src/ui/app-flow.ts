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
import type { SaveData, SaveSettings } from '../core/save/index.ts';
import {
  equipSkin,
  listShop,
  purchase,
  redeemCode,
} from '../core/shop/index.ts';
import type { PurchaseResult, ShopEntry } from '../core/shop/index.ts';
import {
  applyBreakthrough,
  getBreakthroughConfig,
} from '../core/ship/breakthrough.ts';
import type { BreakthroughResult } from '../core/ship/breakthrough.ts';
import type { ShipId } from '../core/types.ts';
import {
  getStaminaConfig,
  spendStamina,
  staminaDisplay,
} from '../core/stage/stamina.ts';
import { performSweep } from '../core/stage/sweep.ts';
import {
  getEscortsConfig,
  listEscortRoles,
  maxEscortSlots,
} from '../core/ship/escorts.ts';
import { getWeaponsConfig, listWeaponModes } from '../core/ship/weapons.ts';
import { createDefaultLoadout, validateLoadout } from '../core/ship/loadout.ts';
import { calculateTotalScore } from '../core/score/index.ts';
import { EVENTS, track, trackBattleEnd, trackBattleStart } from '../core/analytics/index.ts';
import {
  applyBattleToChallenges,
  applyBattleToWeekly,
  claimTask,
  claimWeeklyChallenge,
  ensureDailyTasks,
  ensureWeeklyChallenge,
} from '../core/stage/daily-challenge.ts';
import type { DailyChallengeState, WeeklyChallengeState } from '../core/stage/daily-challenge.ts';
import {
  buildAchievementViews,
  claimAchievement,
  recordBattleResult,
  unclaimedAchievementCount,
} from '../core/achievement/index.ts';
import {
  endlessScore,
  endlessState,
  isEndlessUnlocked,
  settleEndless,
} from '../core/endless/index.ts';
import type { EndlessRecord } from '../core/endless/index.ts';
import { GhostRecorder } from '../core/ghost/index.ts';
import type { GhostReplay } from '../core/ghost/index.ts';
import {
  addBattleExp,
  addDailyPerfectExp,
  buildBattlePassView,
  claimPassLevel,
  ensureBattlePassSeason,
  purchasePass,
} from '../core/battlepass/index.ts';
import type { BattlePassView } from '../core/battlepass/index.ts';
import { claimSignIn, querySignIn } from '../core/stage/signin.ts';
import type { SignInClaimResult, SignInStatus } from '../core/stage/signin.ts';
import {
  addEventMaterial,
  claimEventLoginGift,
  createEventState,
  eventPhase,
  exchangeEventMaterial,
  getActiveEventStage,
  getEventConfig,
  listEvents,
  listEventExchanges,
  listPastShop,
} from '../core/event/index.ts';
import type { EventDisplay } from '../core/event/index.ts';
import type { Loadout } from '../core/ship/loadout.ts';
import {
  ScreenManager,
  computeUnlockedShips as unlockedShipSet,
  computeUnlockedStages as unlockedStageSet,
} from './screens.ts';
import type { ScreenContext, ScreenId } from './screens.ts';
import type { LeaderboardEntry, LeaderboardType, ScoreReport } from '../platform/index.ts';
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
  /** 当前出战舰型（用于成绩上报） */
  shipId: ShipId = 'falcon';
  /** 周挑战状态（PRD §18.2） */
  readonly weekly: WeeklyChallengeState = {
    weekStart: '',
    task: null,
    claimed: false,
    streak: 0,
    lastWeekCompleted: false,
  };

  private runner: StageRunner | null = null;
  /** V3.0 C1：当前战斗是否为活动专属关卡（结算时发放 limitMaterial） */
  private eventStageId: string | null = null;
  /** V4.0 F3：无尽模式标记（结算分流用） */
  private endlessMode = false;
  /** V4.0 F4：当前战斗的幽灵轨迹录制器（普通关卡；无尽模式不录制） */
  private ghostRecorder: GhostRecorder | null = null;
  private pendingResult: ResultViewModel | null = null;
  private readonly listeners = new Set<(e: SessionEvent) => void>();

  constructor(save: SaveManager, tutorialState?: TutorialState) {
    this.save = save;
    this.tutorial = new Tutorial(tutorialState ?? createTutorialState());

    // 界面切换 → 派发事件
    this.screens.subscribe((screen, context) => {
      this.emit({ type: 'screenChanged', screen, context });
      // 界面曝光埋点（PRD §16.3）
      switch (screen) {
        case 'main_menu':
          track(EVENTS.MAIN_MENU_SHOW);
          break;
        case 'stage_map':
          track(EVENTS.STAGE_MAP_SHOW);
          break;
        case 'shipyard':
          track(EVENTS.SHIPYARD_SHOW);
          break;
        case 'collection':
          track(EVENTS.COLLECTION_SHOW);
          break;
        case 'result':
          track(EVENTS.RESULT_SHOW, { stageId: context.stageId });
          break;
        default:
          break;
      }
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

  /** 商店数据 */
  shop(shipId?: string): {
    currencies: SaveData['currencies'];
    entries: ShopEntry[];
  } {
    return {
      currencies: { ...this.save.snapshot.currencies },
      entries: listShop(this.save.snapshot, shipId),
    };
  }

  /** 设置数据 */
  settings(): SaveSettings & {
    tutorialCompleted: boolean;
    tutorialSkipped: boolean;
  } {
    return {
      ...this.save.snapshot.settings,
      tutorialCompleted: this.tutorial.snapshot.completed,
      tutorialSkipped: this.tutorial.snapshot.skipped,
    };
  }

  /** 本地榜单（未登录或服务端不可用时的降级展示） */
  localLeaderboard(
    type: LeaderboardType,
    stageId?: string,
  ): LeaderboardEntry[] {
    const snapshot = this.save.snapshot;
    const stageIds = stageId
      ? [stageId]
      : loadConfig().stageOrder.filter((id) => snapshot.stages[id]?.cleared);

    if (type === 'total_score') {
      const bestScores = Object.fromEntries(
        Object.entries(snapshot.stages).map(([id, p]) => [id, p.bestScore]),
      );
      return [
        {
          rank: 1,
          userId: 'self',
          displayName: '我',
          score: calculateTotalScore(bestScores),
          stars: Object.values(snapshot.stages).reduce((s, p) => s + p.stars, 0),
          isSelf: true,
        },
      ];
    }

    // V6.0 B：无尽榜离线回退——展示本地最佳无尽纪录
    if (type === 'endless') {
      const best = snapshot.stats.endlessBest;
      if (!best) return [];
      return [
        {
          rank: 1,
          userId: 'self',
          displayName: '我 · 无尽生存',
          score: best.score,
          stars: 0,
          isSelf: true,
        },
      ];
    }

    const entries = stageIds
      .filter((id) => snapshot.stages[id]?.cleared)
      .map((id) => ({
        rank: 0,
        userId: `self:${id}`,
        displayName: `我 · ${id}`,
        score: snapshot.stages[id]!.bestScore,
        stars: snapshot.stages[id]!.stars,
        isSelf: true,
      }));
    entries.sort((a, b) => b.score - a.score);
    entries.forEach((e, i) => {
      e.rank = i + 1;
    });
    return entries;
  }

  /** 拉取榜单（服务端不可用则回退本地） */
  async fetchLeaderboard(
    type: LeaderboardType,
    stageId?: string,
  ): Promise<LeaderboardEntry[]> {
    const token = this.getSessionToken();
    if (this.leaderboardApi && token) {
      try {
        return await this.leaderboardApi.fetch(token, type, { stageId });
      } catch {
        // 网络异常按本地榜展示
      }
    }
    return this.localLeaderboard(type, stageId);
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
          breakthrough: 0,
          weaponMode: 'standard',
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

  /** 进入商店 */
  openShop(): void {
    this.screens.navigate('shop');
  }

  /** 进入兑换码 */
  openRedeem(): void {
    this.screens.navigate('redeem');
  }

  /** 进入排行榜 */
  openLeaderboard(): void {
    this.screens.navigate('leaderboard');
  }

  /** 进入设置 */
  openSettings(): void {
    this.screens.navigate('settings');
  }

  /** 进入每日签到 */
  openSignIn(): void {
    track(EVENTS.SIGNIN_SHOW, {});
    this.screens.navigate('signin');
  }

  /** 进入每日挑战 */
  openDailyChallenge(): void {
    // 进入前确保今日任务已生成（跨日重置）
    ensureDailyTasks(this.save.snapshot.daily, new Date(), 'default');
    track(EVENTS.DAILY_CHALLENGE_SHOW, { tier: this.save.snapshot.daily.tier });
    this.screens.navigate('daily');
  }

  /** 进入节日活动 */
  openEvents(): void {
    track(EVENTS.EVENTS_SHOW, {});
    this.screens.navigate('events');
  }

  /** 进入敌舰图鉴（Cocos 主菜单入口） */
  openCollection(): void {
    this.screens.navigate('collection');
  }

  /** 进入成就（Cocos 主菜单入口） */
  openAchievement(): void {
    track(EVENTS.ACHIEVEMENT_SHOW, {});
    this.screens.navigate('achievement');
  }

  /** 进入赛季通行证（Cocos 主菜单入口） */
  openBattlePass(): void {
    this.screens.navigate('battle_pass');
  }

  // ── 节日活动操作 ─────────────────────────────────────

  /** 当前可见活动列表（预告 + 进行中，界面渲染用） */
  eventsList(): EventDisplay[] {
    return listEvents(this.save.snapshot.events);
  }

  /** 往期商店条目 */
  pastShopList() {
    return listPastShop();
  }

  /** V3.0 C2：玩家持有的活动材料（界面渲染用） */
  eventMaterials(): Record<string, number> {
    return { ...this.save.snapshot.events.materials };
  }

  /** 领取活动登录赠送并立即写盘 */
  claimEventGift(eventId: string): ReturnType<typeof claimEventLoginGift> {
    const result = claimEventLoginGift(this.save.snapshot.events, eventId);
    if (result.success) {
      this.save.flush();
      track(EVENTS.EVENT_GIFT_CLAIM, { eventId });
    }
    return result;
  }

  /**
   * V3.0 C2：用活动材料兑换永久内容（PRD §12.3）
   * 材料不足或兑换项不存在时失败；成功后扣料、入账货币并写盘
   */
  exchangeEvent(
    eventId: string,
    exchangeId: string,
  ): { success: boolean; error?: string; rewards?: Record<string, number> } {
    const exchange = listEventExchanges(eventId).find((e) => e.id === exchangeId);
    if (!exchange) return { success: false, error: '兑换项不存在' };

    const result = exchangeEventMaterial(
      this.save.snapshot.events,
      exchange.material,
      exchange.cost,
      {},
    );
    if (!result.success) return result;

    this.save.addCurrency(exchange.reward);
    this.save.flush();
    track(EVENTS.EVENT_EXCHANGE, { eventId, exchangeId });
    return { success: true, rewards: exchange.reward };
  }

  /**
   * V3.0 D2：购买活动限定皮肤（活动期主题商店 + 往期商店共用）
   * 星币扣减、ownedEventSkins 入账并写盘；已拥有 / 星币不足时失败
   */
  purchaseEventSkin(
    eventId: string,
    skinId: string,
  ): { success: boolean; error?: string } {
    const event = getEventConfig().events.find((e) => e.id === eventId);
    if (!event) return { success: false, error: '活动不存在' };

    // 活动期皮肤优先，其次往期商店条目（价格上浮）
    const skin =
      event.skins.find((s) => s.id === skinId) ??
      event.pastShopItems.find((s) => s.id === skinId);
    if (!skin) return { success: false, error: '皮肤不存在' };

    if (this.save.snapshot.events.ownedEventSkins.includes(skinId)) {
      return { success: false, error: '已拥有该皮肤' };
    }
    if (this.save.snapshot.currencies.starCoin < skin.price) {
      return { success: false, error: '星币不足' };
    }

    this.save.mutate((data) => {
      data.currencies.starCoin -= skin.price;
      data.events.ownedEventSkins.push(skinId);
    });
    this.save.flush();
    track(EVENTS.EVENT_SKIN_PURCHASE, { eventId, skinId });
    return { success: true };
  }

  // ── 签到 / 每日挑战操作 ──────────────────────────────

  /** 签到状态（界面渲染用） */
  signinStatus(): SignInStatus {
    return querySignIn(this.save.snapshot.signin, new Date());
  }

  /** 领取今日签到奖励并立即写盘 */
  claimDailySignIn(): SignInClaimResult {
    const result = claimSignIn(this.save.snapshot.signin, new Date());
    if (result.success && result.reward) {
      const r = result.reward;
      const c = this.save.snapshot.currencies;
      c.starCoin += r.starCoin;
      c.alloy += r.alloy;
      c.crystal += r.crystal;
      c.skinShard += r.skinShard;
      c.sweepTicket += r.sweepTicket;
      this.save.flush();
      track(EVENTS.SIGNIN_CLAIM, { day: this.save.snapshot.signin.cycleDay });
    }
    return result;
  }

  /** 每日挑战状态（界面渲染用，跨日自动刷新任务） */
  dailyChallengeState(): DailyChallengeState {
    return ensureDailyTasks(this.save.snapshot.daily, new Date(), 'default');
  }

  /** V3.0 E2：周挑战状态（界面渲染用，跨周自动刷新） */
  weeklyChallengeState(): WeeklyChallengeState {
    return ensureWeeklyChallenge(this.weekly, new Date(), this.clearedStageCount());
  }

  /** 领取每日挑战任务奖励并立即写盘 */
  claimDailyTask(taskId: string): { success: boolean; error?: string; rewards?: Record<string, number> } {
    const result = claimTask(this.save.snapshot.daily, taskId);
    if (result.success && result.rewards) {
      const c = this.save.snapshot.currencies;
      c.starCoin += result.rewards.starCoin ?? 0;
      c.alloy += result.rewards.alloy ?? 0;
      c.crystal += result.rewards.crystal ?? 0;
      c.skinShard += result.rewards.skinShard ?? 0;
      this.save.flush();
      track(EVENTS.DAILY_TASK_CLAIM, { taskId });
      // V4.0 F2：全部任务达成（当日全达成）时推进赛季经验
      const state = ensureDailyTasks(this.save.snapshot.daily, new Date(), 'default');
      if (state.tasks.length > 0 && state.tasks.every((t) => t.claimed)) {
        addDailyPerfectExp(this.save.snapshot);
      }
    }
    return result;
  }

  /** V4.0 F2：通行证状态（界面渲染用，跨赛季自动结算重启） */
  battlePassState(): BattlePassView {
    ensureBattlePassSeason(this.save.snapshot);
    return buildBattlePassView(this.save.snapshot);
  }

  /** V4.0 F2：购买通行证（星币扣减并写盘） */
  purchaseBattlePass(): { success: boolean; error?: string } {
    const r = purchasePass(this.save.snapshot);
    if (r.success) this.save.flush();
    return r;
  }

  /** V4.0 F2：领取通行证等级奖励并立即写盘 */
  claimBattlePass(level: number, trackId: 'free' | 'paid'): { success: boolean; error?: string; rewards?: Record<string, number> } {
    const r = claimPassLevel(this.save.snapshot, level, trackId);
    if (r.success && r.rewards) {
      this.save.addCurrency(r.rewards);
      this.save.flush();
      track(EVENTS.BATTLE_PASS_CLAIM, { level, track: trackId });
    }
    return r;
  }

  // ── 商店 / 兑换码 / 设置操作 ──────────────────────────

  /** 购买商品并立即写盘 */
  purchaseItem(itemId: string): PurchaseResult {
    const result = purchase(this.save.snapshot, itemId);
    if (result.success) this.save.flush();
    return result;
  }

  /** 舰船突破并立即写盘（V3.0 A1：晶体消耗出口） */
  breakthroughShip(shipId: string): BreakthroughResult {
    // 舰船坞的 unlocked 由关卡进度推导；存档记录可能尚未实体化（新存档首舰），
    // 此处先按进度补齐记录，避免误判「舰船未解锁」。
    if (
      !this.save.snapshot.ships[shipId] &&
      this.computeUnlockedShips().has(shipId as ShipId)
    ) {
      this.save.unlockShip(shipId);
    }
    const result = applyBreakthrough(this.save.snapshot, shipId);
    if (result.success) this.save.flush();
    return result;
  }

  /** 突破配置（界面展示用） */
  breakthroughConfig() {
    return getBreakthroughConfig();
  }

  /** 体力状态（UI 展示用） */
  staminaState() {
    return {
      ...staminaDisplay(this.save.snapshot.stamina),
      battleCost: getStaminaConfig().battleCost,
      sweepCost: getStaminaConfig().sweepCost,
    };
  }

  /**
   * 扫荡关卡（V3.0 A3：每次额外消耗体力）
   * 扫荡券校验与产出衰减仍由 performSweep 负责。
   */
  sweepStage(stageId: string, count = 1): { done: number; error?: string } {
    let done = 0;
    for (let i = 0; i < count; i++) {
      if (!spendStamina(this.save.snapshot.stamina, getStaminaConfig().sweepCost)) {
        this.flowError = '体力不足，无法继续扫荡';
        return { done, error: this.flowError };
      }
      const result = performSweep(stageId, this.save.snapshot);
      if (!result.success) {
        // 体力已扣但扫荡失败（如券不足）：退还体力，避免双重惩罚
        this.save.snapshot.stamina.current += getStaminaConfig().sweepCost;
        this.flowError = result.error ?? '扫荡失败';
        return { done, error: this.flowError };
      }
      done += 1;
    }
    this.flowError = null;
    this.save.flush();
    return { done };
  }

  /** 装备已拥有的皮肤 */
  equipSkin(shipId: string, skinId: string): PurchaseResult {
    const result = equipSkin(this.save.snapshot, shipId, skinId);
    if (result.success) this.save.flush();
    return result;
  }

  /** 兑换码兑换并立即写盘 */
  redeem(code: string): PurchaseResult {
    const result = redeemCode(this.save.snapshot, code);
    if (result.success) this.save.flush();
    return result;
  }

  /** 更新设置项 */
  updateSettings(patch: Partial<SaveSettings>): void {
    this.save.mutate((data) => {
      data.settings = { ...data.settings, ...patch };
    });
  }

  /** 重看新手引导（设置页触发，不影响关卡进度） */
  restartTutorial(): void {
    this.tutorial.restart();
  }

  // ── 战斗 ──────────────────────────────────────────────

  /**
   * 开始战斗
   * 进入 battle 界面并创建关卡运行器
   */
  /** 最近一次体力不足等流程错误（供 UI 显示） */
  flowError: string | null = null;

  startBattle(stageId: string, shipId?: ShipId): boolean {
    const config = loadConfig();

    // V3.0 C1：活动专属关卡（不在 stages 表中，活动期可进入）
    const eventStage = getActiveEventStage(stageId);
    if (eventStage) {
      // 活动关卡复用 baseStage 的波次/难度/目标，以 baseStage ID 创建运行器
      this.eventStageId = stageId; // 保留活动关卡 ID 供结算发放材料
      stageId = eventStage.stage.baseStage;
    } else if (!config.stages.has(stageId)) {
      return false;
    } else {
      this.eventStageId = null;
    }

    const ship = (shipId ?? this.save.snapshot.selectedShip) as ShipId;
    if (!config.ships.has(ship)) return false;

    // V4.2.1：无尽模式不消耗体力（高频重复挑战，体力墙与「无尽」语义冲突）
    const isEndless = stageId === 'endless';
    if (!isEndless) {
      // V3.0 A3：挑战消耗体力，不足时拒绝开局
      const cost = getStaminaConfig().battleCost;
      if (!spendStamina(this.save.snapshot.stamina, cost)) {
        this.flowError = '体力不足，可使用晶体补给或等待恢复';
        return false;
      }
      this.flowError = null;
      // 体力扣除立即写盘：中途放弃战斗也不退还（V3.0 A3）
      this.save.flush();
    }

    // 关卡开始 → 引导第一步（PRD §6.9；V4.2.1：无尽模式跳过——解锁者必然早已完成引导）
    if (!isEndless) this.tutorial.trigger('stage_start');
    this.shipId = ship;

    this.runner = new StageRunner(
      stageId,
      ship,
      undefined,
      this.currentLoadout(ship),
      this.save.snapshot.ships[ship]?.breakthrough ?? 0,
      config.stages.get(stageId)?.region ?? 'solar',
      this.save.snapshot.dropPity,
      this.save.snapshot.ships[ship]?.weaponMode ?? 'standard',
    );
    // 拾取物入账（皮肤碎片等，PRD §12.4）
    this.runner.onPickup = (item, amount) => {
      this.save.addCurrency({ [item]: amount } as Record<string, number>);
    };
    // V4.0 F4：幽灵轨迹录制（普通关卡；无尽模式不录制）
    this.ghostRecorder = stageId === 'endless' ? null : new GhostRecorder();

    this.screens.navigate('battle', { stageId, shipId: ship });
    trackBattleStart(stageId, ship);
    return true;
  }

  /** 已通关的关卡数 */
  clearedStageCount(): number {
    return Object.values(this.save.snapshot.stages).filter((p) => p.cleared).length;
  }

  /** V4.0 F3：开启无尽模式（深空终章通关后解锁；复用 endless 锚点关卡） */
  startEndless(): boolean {
    if (!isEndlessUnlocked(this.save.snapshot)) {
      this.flowError = '通关深空终章后解锁无尽模式';
      return false;
    }
    if (!this.startBattle('endless')) return false;
    this.endlessMode = true;
    return true;
  }

  /** V4.0 F3：无尽模式状态（解锁与最高纪录） */
  endlessState(): { unlocked: boolean; best: EndlessRecord | null } {
    return endlessState(this.save.snapshot);
  }

  /**
   * V4.0 F4：分享卡排名（PRD §11.5）
   * 拉取该关 high_score 榜中自己的名次；离线回退本地榜（本地榜仅自己 → 第 1 名）。
   * 拉取失败或未上榜返回 null（分享卡不展示排名）。
   */
  async fetchStageRank(stageId: string): Promise<number | null> {
    try {
      const entries = await this.fetchLeaderboard('high_score', stageId);
      const self = entries.find((e) => e.isSelf);
      return self ? self.rank : null;
    } catch {
      return null;
    }
  }

  /** V4.0 F4：本地最佳幽灵回放（自己的历史最佳轨迹） */
  ghostReplay(stageId: string): GhostReplay | null {
    return this.save.snapshot.stats.ghostReplays[stageId] ?? null;
  }

  /**
   * V4.0 F4：竞速对手幽灵
   * 在线：拉取该关榜单（high_score）取最佳非己成绩附带的轨迹回放；
   * 离线/无轨迹：回退本地最佳（与自己上一副最佳竞速）。
   */
  async fetchGhostRival(stageId: string): Promise<GhostReplay | null> {
    const token = this.getSessionToken();
    if (this.leaderboardApi && token) {
      try {
        const entries = await this.leaderboardApi.fetch(token, 'high_score', { stageId });
        const rival = entries.find((e) => !e.isSelf);
        if (rival?.replay) return rival.replay;
      } catch {
        // 网络异常回退本地
      }
    }
    return this.ghostReplay(stageId);
  }

  /** 领取周挑战奖励 */
  claimWeekly(): { success: boolean; error?: string; rewards?: Record<string, number> } {
    const r = claimWeeklyChallenge(this.weekly);
    if (r.success && r.rewards) {
      this.save.addCurrency(r.rewards);
      track(EVENTS.DAILY_TASK_CLAIM, { type: 'weekly' });
    }
    return r;
  }

  /** V4.0 F1：成就状态（界面渲染用，周挑战连续周数来自会话内存态） */
  achievementState() {
    return buildAchievementViews(this.save.snapshot, {
      weeklyStreak: this.weekly.streak,
    });
  }

  /** V4.0 F1：主菜单成就红点（存在可领取奖励） */
  unclaimedAchievements(): number {
    return unclaimedAchievementCount(this.save.snapshot, {
      weeklyStreak: this.weekly.streak,
    });
  }

  /** V4.0 F1：领取成就奖励并立即写盘 */
  claimAchievement(id: string): { success: boolean; error?: string; rewards?: Record<string, number> } {
    const r = claimAchievement(this.save.snapshot, id, {
      weeklyStreak: this.weekly.streak,
    });
    if (r.success && r.rewards) {
      this.save.addCurrency(r.rewards);
      this.save.flush();
      track(EVENTS.ACHIEVEMENT_CLAIM, { achievementId: id });
    }
    return r;
  }

  /**
   * V4.0 收尾：领取分享奖励（PRD §11.5 每日首次分享给少量材料）
   * 每日首次分享（Web 下载卡片 / Cocos 微信分享回调）调用；
   * 同一自然日只发一次，不与排行榜分数挂钩。
   */
  claimShareReward(): { success: boolean; error?: string; rewards?: Record<string, number> } {
    const shifted = new Date(Date.now() + 8 * 3600 * 1000);
    const today =
      `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, '0')}-${String(shifted.getUTCDate()).padStart(2, '0')}`;
    if (this.save.snapshot.share.lastRewardDate === today) {
      return { success: false, error: '今日已领取分享奖励' };
    }
    const rewards = { starCoin: 100, alloy: 30 };
    this.save.addCurrency(rewards);
    this.save.mutate((d) => {
      d.share.lastRewardDate = today;
    });
    this.save.flush();
    track(EVENTS.RESULT_SHARE, { rewarded: true });
    return { success: true, rewards };
  }

  /**
   * 当前出战编队
   * 从存档读取（舰船等级、改装件、僚舰），无记录时用默认
   */
  currentLoadout(shipId?: ShipId): Loadout {
    const ship = (shipId ?? (this.save.snapshot.selectedShip as ShipId)) ?? 'falcon';
    const record = this.save.snapshot.ships[ship];
    const base = createDefaultLoadout(ship);
    return {
      shipId: ship,
      level: record?.level ?? 1,
      modules: record?.modules ?? [],
      escorts: this.save.snapshot.escorts ?? [],
      escortRoles: { ...(this.save.snapshot.escortRoles ?? {}) },
    };
  }

  /** 设置出战编队（会校验合法性） */
  setLoadout(loadout: Loadout): { ok: boolean; error?: string } {
    const unlocked = new Set([
      ...Object.entries(this.save.snapshot.ships)
        .filter(([, v]) => v.unlocked)
        .map(([k]) => k),
    ]);
    const check = validateLoadout(
      loadout,
      unlocked,
      this.save.snapshot.extraEscortSlots ?? 0,
    );
    if (!check.ok) return check;

    this.save.mutate((data) => {
      const rec = data.ships[loadout.shipId] ?? {
        unlocked: true,
        equippedSkin: 'default',
        modules: [],
        level: 1,
        breakthrough: 0,
        weaponMode: 'standard',
      };
      rec.modules = loadout.modules;
      rec.level = loadout.level;
      data.ships[loadout.shipId] = rec;
      data.escorts = loadout.escorts;
      data.escortRoles = { ...(loadout.escortRoles ?? {}) };
      data.selectedShip = loadout.shipId;
    });
    return { ok: true };
  }

  /**
   * 僚舰编队状态（V3.0 B1）
   * 返回可选角色、已编队僚舰与可用僚舰位
   */
  escortsState(): {
    slots: number;
    extraSlots: number;
    roles: { id: string; name: string; description: string }[];
    assigned: { shipId: string; role: string }[];
    candidates: string[];
  } {
    const cfg = getEscortsConfig();
    const unlocked = new Set(
      Object.entries(this.save.snapshot.ships)
        .filter(([, v]) => v.unlocked)
        .map(([k]) => k),
    );
    const assigned = (this.save.snapshot.escorts ?? []).map((shipId) => ({
      shipId,
      role: this.save.snapshot.escortRoles?.[shipId] ?? 'gunner',
    }));
    return {
      slots: maxEscortSlots(this.save.snapshot.extraEscortSlots ?? 0),
      extraSlots: this.save.snapshot.extraEscortSlots ?? 0,
      roles: listEscortRoles(),
      assigned,
      candidates: [...unlocked],
    };
  }

  /** 设置僚舰角色（V3.0 B1） */
  setEscortRole(shipId: string, role: string): { ok: boolean; error?: string } {
    const roles = getEscortsConfig().roles as Record<string, unknown>;
    if (!roles[role]) return { ok: false, error: '僚舰角色不存在' };
    this.save.mutate((data) => {
      data.escortRoles = { ...(data.escortRoles ?? {}), [shipId]: role };
    });
    return { ok: true };
  }

  /** 编队僚舰（增删僚舰，V3.0 B1） */
  setEscorts(shipIds: string[]): { ok: boolean; error?: string } {
    const unlocked = new Set(
      Object.entries(this.save.snapshot.ships)
        .filter(([, v]) => v.unlocked)
        .map(([k]) => k),
    );
    const slots = maxEscortSlots(this.save.snapshot.extraEscortSlots ?? 0);
    if (shipIds.length > slots) {
      return { ok: false, error: `僚舰最多 ${slots} 艘` };
    }
    if (shipIds.some((id) => !unlocked.has(id))) {
      return { ok: false, error: '僚舰未解锁' };
    }
    this.save.mutate((data) => {
      data.escorts = [...shipIds];
    });
    return { ok: true };
  }

  /** 可选主炮模式（V3.0 B2，UI 展示用） */
  weaponModes(): { id: string; name: string; description: string }[] {
    return listWeaponModes();
  }

  /** 设置主炮模式（V3.0 B2） */
  setWeaponMode(shipId: string, mode: string): { ok: boolean; error?: string } {
    const modes = getWeaponsConfig().modes as Record<string, unknown>;
    if (!modes[mode]) return { ok: false, error: '主炮模式不存在' };
    this.save.mutate((data) => {
      const rec = data.ships[shipId];
      if (rec) rec.weaponMode = mode;
    });
    return { ok: true };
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

    // V4.0 F4：幽灵轨迹录制（旁路读取事件，不消费表现层的事件队列）
    if (this.ghostRecorder && runner.currentPhase === 'combat') {
      const world = runner.battleWorld;
      if (world) this.ghostRecorder.record(world);
    }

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

    // V4.0 F3：无尽模式——死亡即结算（无通关概念），不走关卡进度/首通/图鉴
    if (this.endlessMode) {
      this.endlessMode = false;
      this.eventStageId = null;
      const prevBest = this.save.snapshot.stats.endlessBest;
      const record = settleEndless(this.save.snapshot, {
        elapsed: outcome.elapsed,
        kills: outcome.kills,
        waves: runner.battleWorld?.waveProgress.current ?? 0,
      });
      const score = endlessScore(outcome.elapsed, outcome.kills);
      // V4.2.2：无尽击杀/擦弹/使用舰船累计进成就统计（recordBattleResult 只统计胜利局，
      // 无尽永远失败结算，故直接累计；noDamageStages 不记——无尽无「无伤通关」语义）
      const stats = this.save.snapshot.stats;
      stats.totalKills += outcome.kills;
      stats.totalGraze += outcome.graze;
      if (!stats.shipsUsed.includes(this.shipId)) stats.shipsUsed.push(this.shipId);
      this.save.flush();

      // 结算视图（无星级/首通/奖励，仅无尽分与波数），经 stageFinished 推给表现层
      const endlessVm: ResultViewModel = {
        victory: false,
        failMessage: '主舰损毁，无尽模式结束',
        stageId: 'endless',
        stageName: '无尽生存',
        shipName: loadConfig().ships.get(this.shipId)?.name ?? this.shipId,
        stars: { value: 0, max: 3, details: [] },
        score: {
          killScore: 0,
          grazeScore: 0,
          comboScore: 0,
          timeScore: 0,
          starBonus: 0,
          total: score,
        },
        stats: {
          kills: outcome.kills,
          eliteKills: outcome.eliteKills,
          bossKills: outcome.bossKills,
          graze: outcome.graze,
          maxCombo: outcome.maxCombo,
          damageTaken: Math.round(outcome.damageTaken),
          elapsed: Math.round(outcome.elapsed),
        },
        rewards: null,
        isFirstClear: false,
        newRecords: { score: false, time: false },
        endless: {
          score,
          waves: record.waves,
          elapsed: record.elapsed,
          kills: record.kills,
          best: record,
          isRecord: !prevBest || score > prevBest.score,
        },
      };
      this.pendingResult = endlessVm;

      // 埋点：无尽模式结束（PRD §16.3）
      trackBattleEnd('endless', this.shipId, {
        victory: false,
        elapsed: outcome.elapsed,
        kills: outcome.kills,
        graze: outcome.graze,
        stars: 0,
        score,
        failReason: outcome.failReason,
      });

      // V6.0 B：无尽分上报好友榜（stageId='endless'，服务端按无尽分聚合）
      void this.reportScore('endless', {
        score,
        stars: 0,
        elapsed: Math.round(outcome.elapsed),
        kills: outcome.kills,
        graze: outcome.graze,
        shipId: this.shipId,
      });

      this.emit({ type: 'stageFinished', result: endlessVm });
      this.screens.navigate('result', { stageId: 'endless' });
      this.runner = null;
      return;
    }

    // 稀有掉落保底计数写回存档（V3.0 A2：跨关累积）
    this.save.snapshot.dropPity = runner.dropPityState;

    // 记录通关（只保留历史最优）
    const record = this.save.recordClear(result.stageId, {
      stars: result.stars.stars,
      score: result.score.total,
      time: Math.round(outcome.elapsed),
    });

    // V4.0 F4：幽灵回放封存（破个人最佳时更新存档）
    const replay = this.ghostRecorder?.finish(
      result.stageId,
      this.shipId,
      { elapsed: Math.round(outcome.elapsed), score: result.score.total },
    );
    this.ghostRecorder = null;
    if (replay) {
      const prevReplay = this.save.snapshot.stats.ghostReplays[result.stageId];
      if (!prevReplay || replay.score >= prevReplay.score) {
        this.save.mutate((d) => {
          d.stats.ghostReplays[result.stageId] = replay;
        });
      }
    }

    // V4.0 F1：战斗结算推进成就累计统计（擦弹/击杀/无伤/使用舰船）
    recordBattleResult(this.save.snapshot, {
      stageId: result.stageId,
      victory: result.victory,
      damageTaken: outcome.damageTaken,
      graze: outcome.graze,
      kills: outcome.kills,
      shipId: this.currentLoadout().shipId,
    });

    // V4.0 F2：胜利通关推进赛季经验
    if (result.victory) addBattleExp(this.save.snapshot);

    // 首通奖励入账
    let granted: Record<string, number> | null = null;
    if (result.victory && record.isFirstClear && result.firstClearRewards) {
      this.save.addCurrency(result.firstClearRewards);
      granted = { ...result.firstClearRewards };
    }

    // V3.0 C1：活动专属关卡通关发放 limitMaterial
    if (result.victory && this.eventStageId) {
      const eventStage = getActiveEventStage(this.eventStageId);
      if (eventStage) {
        addEventMaterial(this.save.snapshot.events, eventStage.stage.limitMaterial, eventStage.stage.limitMaterialAmount);
      }
    }
    this.eventStageId = null;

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
    // 周挑战进度推进（PRD §18.2）
    ensureWeeklyChallenge(this.weekly, undefined, this.clearedStageCount());
    applyBattleToWeekly(this.weekly, {
      stageId: result.stageId,
      victory: result.outcome.victory,
      damageTaken: result.outcome.damageTaken,
      kills: result.outcome.kills,
      graze: result.outcome.graze,
      maxCombo: result.outcome.maxCombo,
    });

    // 每日挑战任务进度推进（PRD §18.2）
    const beforeTasks = this.save.snapshot.daily.tasks.map((t) => t.completed);
    applyBattleToChallenges(this.save.snapshot.daily, {
      stageId: result.stageId,
      shipId: this.shipId,
      victory: result.outcome.victory,
      damageTaken: result.outcome.damageTaken,
      kills: result.outcome.kills,
      graze: result.outcome.graze,
      maxCombo: result.outcome.maxCombo,
    });
    this.save.snapshot.daily.tasks.forEach((t, i) => {
      if (t.completed && !beforeTasks[i]) {
        track(EVENTS.DAILY_TASK_COMPLETE, { taskId: t.id });
      }
    });
    this.save.flush();

    // 埋点：关卡结束（PRD §16.3）
    trackBattleEnd(result.stageId, this.shipId, {
      victory: result.outcome.victory,
      elapsed: result.outcome.elapsed,
      kills: result.outcome.kills,
      graze: result.outcome.graze,
      stars: result.stars.stars,
      score: result.score.total,
      failReason: result.outcome.failReason,
    });

    // 排行榜上报（PRD §11.3：结算后异步上报，失败本地缓存）
    void this.reportScore(result.stageId, {
      score: result.score.total,
      stars: result.stars.stars,
      elapsed: Math.round(result.outcome.elapsed),
      kills: result.outcome.kills,
      graze: result.outcome.graze,
      shipId: this.shipId,
      // V4.0 F4：附带幽灵轨迹（服务端存最佳成绩轨迹，供好友竞速回放）
      replay: replay ?? undefined,
    });

    this.emit({ type: 'stageFinished', result: viewModel });

    this.screens.navigate('result', { stageId: result.stageId });
    this.runner = null;
  }

  /**
   * 上报成绩到排行榜
   * PRD §11.3：结算后异步上报，失败时本地缓存，下次联网补传。
   */
  private async reportScore(
    stageId: string,
    report: {
      score: number;
      stars: number;
      elapsed: number;
      kills: number;
      graze: number;
      shipId: string;
      /** V4.0 F4：幽灵轨迹（可选，随成绩上报） */
      replay?: GhostReplay;
    },
  ): Promise<void> {
    const api = this.leaderboardApi;
    if (!api) return;
    try {
      const token = this.getSessionToken();
      if (!token) {
        this.cachePendingReport(stageId, report);
        return;
      }
      await api.submit(token, {
        stageId,
        score: report.score,
        stars: report.stars,
        elapsed: report.elapsed,
        kills: report.kills,
        graze: report.graze,
        shipId: report.shipId,
        replay: report.replay,
      });
    } catch {
      // 上报失败：缓存待补传（PRD §11.3）
      this.cachePendingReport(stageId, report);
    }
  }

  /** 缓存待上报的成绩 */
  private cachePendingReport(
    stageId: string,
    report: {
      score: number;
      stars: number;
      elapsed: number;
      kills: number;
      graze: number;
      shipId: string;
      replay?: GhostReplay;
    },
  ): void {
    const key = 'pending_reports';
    const raw = this.storage.read(key);
    const list = raw ? (JSON.parse(raw) as unknown[]) : [];
    list.push({ stageId, ...report });
    this.storage.write(key, JSON.stringify(list));
  }

  /** 排行榜适配器（由宿主注入） */
  leaderboardApi: {
    submit(token: string, report: ScoreReport): Promise<void>;
    fetch(
      token: string,
      type: LeaderboardType,
      options?: { stageId?: string; region?: string },
    ): Promise<LeaderboardEntry[]>;
  } | null = null;

  /** 会话 token（由宿主注入） */
  getSessionToken(): string | null {
    return this.storage.read('token');
  }

  /** 存储适配（由宿主注入） */
  storage: {
    read(key: string): string | null;
    write(key: string, value: string): void;
  } = {
    read: () => null,
    write: () => {},
  };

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
    // V4.0 F3：无尽模式重开需保持 endlessMode 标志，否则结算会走普通关卡分支
    if (stageId === 'endless') this.endlessMode = true;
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
