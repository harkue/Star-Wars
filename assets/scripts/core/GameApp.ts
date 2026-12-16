/**
 * Cocos 主循环组件
 * PRD §16.1：Cocos Creator 3.x + TypeScript，逻辑与表现分离。
 *
 * 本组件是逻辑层与引擎的唯一交汇点：
 * - 持有 GameSession（纯 TS 的会话编排）
 * - update(dt) 推进逻辑层，随后把数据同步到各界面组件
 *
 * 挂载方式：在入口场景的根节点上挂载本脚本。
 */
import {
  _decorator,
  Component,
  Node,
  director,
  game,
  screen,
  view,
  ResolutionPolicy,
  Sprite,
  SpriteFrame,
} from 'cc';
import { GameSession } from '../../../src/ui/app-flow.ts';
import { SaveManager } from '../../../src/core/save/index.ts';
import { loadConfig } from '../../../src/config/index.ts';
import { buildStageSummary } from '../../../src/ui/view-models.ts';
import { listActiveEventStages, themeForBattle } from '../../../src/core/event/index.ts';
import { BattleWorld } from '../../../src/core/battle/world.ts';
import type { BattleInput } from '../../../src/core/battle/world.ts';
import type { LeaderboardType } from '../../../src/platform/index.ts';
import { WechatShareAdapter } from '../../../src/platform/wechat/index.ts';
import type { GhostReplay } from '../../../src/core/ghost/index.ts';
import { calculateLiveScore } from '../../../src/core/score/index.ts';
import { BattleView } from '../battle/BattleView.ts';
import { loadSpriteFrame } from './SpriteLoader.ts';
import { HudView } from '../ui/HudView.ts';
import { MainMenuView } from '../ui/MainMenuView.ts';
import { ShipyardView } from '../ui/ShipyardView.ts';
import { ResultView } from '../ui/ResultView.ts';
import { ResultViewPanel } from '../ui/ResultViewPanel.ts';
import { StageBriefingView } from '../ui/StageBriefingView.ts';
import { StageMapView } from '../ui/StageMapView.ts';
import { CollectionView } from '../ui/CollectionView.ts';
import { ShopView } from '../ui/ShopView.ts';
import { RedeemView } from '../ui/RedeemView.ts';
import { SettingsView } from '../ui/SettingsView.ts';
import { LeaderboardView } from '../ui/LeaderboardView.ts';
import { SignInView } from '../ui/SignInView.ts';
import { EventsView } from '../ui/EventsView.ts';
import { AchievementView } from '../ui/AchievementView.ts';
import { AchievementItem } from '../ui/AchievementItem.ts';
import { BattlePassView } from '../ui/BattlePassView.ts';
import { CocosAudioPlayer } from '../audio/CocosAudioPlayer.ts';
import { AudioManager } from '../../../src/audio/manager.ts';
import { bgmForResult, bgmForStage } from '../../../src/audio/manager.ts';
import type { BgmId } from '../../../src/audio/manager.ts';
import { InputController } from '../core/InputController.ts';
import { initAnalytics, HttpTransport, ConsoleTransport } from '../../../src/core/analytics/index.ts';
import { pushSave } from '../../../src/core/save/cloud-sync.ts';

const { ccclass, property } = _decorator;

@ccclass('GameApp')
export class GameApp extends Component {
  // ── 场景引用（在编辑器中拖拽绑定）──
  @property(Node) battleRoot: Node | null = null;
  @property(BattleView) battleView: BattleView | null = null;
  @property(HudView) hudView: HudView | null = null;
  @property(MainMenuView) mainMenuView: MainMenuView | null = null;
  @property(ShipyardView) shipyardView: ShipyardView | null = null;
  @property(ResultView) resultView: ResultView | null = null;
  @property(StageBriefingView) briefingView: StageBriefingView | null = null;
  @property(ResultViewPanel) resultPanel: ResultViewPanel | null = null;
  @property(StageMapView) stageMapView: StageMapView | null = null;
  @property(CollectionView) collectionView: CollectionView | null = null;
  @property(ShopView) shopView: ShopView | null = null;
  @property(RedeemView) redeemView: RedeemView | null = null;
  @property(SettingsView) settingsView: SettingsView | null = null;
  @property(LeaderboardView) leaderboardView: LeaderboardView | null = null;
  @property(SignInView) signInView: SignInView | null = null;
  /** 每日挑战界面（与签到共用 SignInView，mode 区分） */
  @property(SignInView) dailyView: SignInView | null = null;
  @property(EventsView) eventsView: EventsView | null = null;
  /** V4.0 F1：成就界面（可选绑定） */
  @property(AchievementView) achievementView: AchievementView | null = null;
  /** V4.0 F2：赛季通行证界面（可选绑定） */
  @property(BattlePassView) battlePassView: BattlePassView | null = null;
  /** 退出确认浮层（#90，可选；战斗中点「返回」时弹出） */
  @property(Node) quitConfirmView: Node | null = null;
  /** 各界面层节点（用于显隐切换） */
  @property(Node) mainMenuRoot: Node | null = null;
  @property(Node) stageMapRoot: Node | null = null;
  @property(Node) briefingRoot: Node | null = null;
  @property(Node) shipyardRoot: Node | null = null;
  @property(Node) collectionRoot: Node | null = null;
  @property(Node) shopRoot: Node | null = null;
  @property(Node) redeemRoot: Node | null = null;
  @property(Node) settingsRoot: Node | null = null;
  @property(Node) leaderboardRoot: Node | null = null;
  @property(Node) signinRoot: Node | null = null;
  @property(Node) dailyRoot: Node | null = null;
  @property(Node) eventsRoot: Node | null = null;
  @property(Node) achievementRoot: Node | null = null;
  @property(Node) battlePassRoot: Node | null = null;

  // ── 运行时状态 ──
  private session!: GameSession;
  private save!: SaveManager;
  private audio!: AudioManager;
  private input = new InputController();
  private accumulator = 0;
  /** 逻辑固定步长（秒），保证不同帧率下手感一致 */
  private readonly fixedStep = 1 / 60;
  /** 单帧最大补步数，避免卡顿后的死亡螺旋 */
  private readonly maxStepsPerFrame = 5;

  /** 云存档上传用的存储引用（读 token） */
  private cloudStorage: { read(key: string): string | null } | null = null;
  /** V4.0 F4：当前竞速对手幽灵（进关时预取；结算对比用） */
  private rivalGhost: GhostReplay | null = null;
  /** 当前关卡准备页对应的关卡 ID（开始战斗 / 扫荡共用） */
  private briefingStageId = '';
  /** V4.0 F4：分享适配（微信小游戏真实分享，其余环境静默失败） */
  private shareAdapter: WechatShareAdapter | null = null;
  /** V4.0 F3：上一帧无尽波数（波数推进时触发播报；进战斗时重置） */
  private lastEndlessWave = 0;
  /** V4.1.4：上一帧 Boss id（新 Boss 出场时触发播报；进战斗时重置） */
  private lastBossId = '';

  override onLoad(): void {
    this.fitPreviewCanvas();
    this.adaptDesignResolution();
    void this.applySceneUiTextures();

    const storage = this.createStorage();
    this.save = new SaveManager(storage);
    this.cloudStorage = storage;

    // 埋点通道接线（#55）：逻辑层 track() 在会话初始化前就需要可用通道。
    // 预览/本地环境用控制台输出避免上报噪音；正式环境上报同源 /api/events，
    // token 与 GameSession.getSessionToken 使用同一存储键。
    const g = globalThis as unknown as { wx?: unknown };
    const isLocalHost = (): boolean => {
      const loc = (globalThis as unknown as { location?: { hostname?: string } }).location;
      return loc?.hostname === 'localhost' || loc?.hostname === '127.0.0.1';
    };
    initAnalytics({
      platform: g.wx ? 'minigame' : 'cocos',
      transport: isLocalHost()
        ? new ConsoleTransport()
        : new HttpTransport('/api/events', () => storage.read('token')),
    });

    this.audio = new AudioManager(this.save.snapshot.settings);
    this.audio.attach(new CocosAudioPlayer());
    this.session = new GameSession(this.save);
    // V4.0 F4：分享适配（微信小游戏真实分享；App/Web 环境静默失败）
    this.shareAdapter = new WechatShareAdapter(storage);

    // 界面切换 → 刷新对应视图 + 切 BGM
    this.session.screens.subscribe((screen, context) => {
      this.refreshScreen(screen, context.stageId);
    });

    // 设置界面回调 → 更新存档并同步音频参数
    if (this.settingsView) {
      this.settingsView.onChanged = (patch) => {
        this.session.updateSettings(patch);
        this.audio.updateSettings(this.save.snapshot.settings);
      };
      this.settingsView.onRestartTutorial = () => {
        this.session.restartTutorial();
      };
      // V5.0 A2：兑换码入口从主菜单移入设置界面
      this.settingsView.onOpenRedeem = () => {
        this.session.openRedeem();
      };
    }

    // 战斗结束 → 刷新结算页
    this.session.on((e) => {
      if (e.type === 'stageFinished') {
        // V4.0 F4：注入竞速对手幽灵（结算页对比行）
        this.resultView?.setRivalGhost(e.result.endless ? null : this.rivalGhost);
        this.resultView?.render(e.result);
        this.audio.playBgm(bgmForResult(this.regionOf(e.result.stageId)));
        // 云存档上传（PRD §14）：失败静默降级，不影响本地游玩
        void pushSave('/api/save', this.save.snapshot, this.cloudToken());
      }
    });
  }

  override start(): void {
    director.addPersistRootNode(this.node);
    void this.session.initialize();
  }

  /** 每帧推进 */
  override update(dt: number): void {
    // 固定步长累加，保证帧率无关（PRD §16.3）
    this.accumulator += Math.min(dt, 0.25);
    let steps = 0;
    while (this.accumulator >= this.fixedStep && steps < this.maxStepsPerFrame) {
      this.stepLogic(this.fixedStep);
      this.accumulator -= this.fixedStep;
      steps += 1;
    }
    if (steps >= this.maxStepsPerFrame) {
      // 补步超限，丢弃剩余时间避免死亡螺旋
      this.accumulator = 0;
    }

    this.syncRender(dt);
  }

  /** 推进逻辑层 */
  private stepLogic(dt: number): void {
    const input = this.input.sample();
    this.session.update(dt, input);
  }

  /** 同步到表现层 */
  private syncRender(dt: number): void {
    const world = this.session.currentRunner?.battleWorld ?? null;
    this.battleView?.syncBattle(world, dt);
    if (world) {
      // V4.0 F3：无尽模式波数推进 → 波次播报（「波次 N」居中大字）
      if (
        this.session.currentRunner?.stage.id === 'endless' &&
        world.waveProgress.current > this.lastEndlessWave
      ) {
        this.lastEndlessWave = world.waveProgress.current;
        this.battleView?.showWaveAnnounce(world.waveProgress.current);
      }
      // V5.0 A1：弱点命中播报（金色 ×2，短促）
      for (const ev of world.drainEvents()) {
        if (ev.type === 'enemyHit' && ev.weak) {
          this.battleView?.showWeakHit(ev.weakPoint);
        }
      }
      this.hudView?.updateHud(this.buildHudState(world));
      // Boss 血条（#90）：存活 Boss 时显示血量比例与名称
      // V3.0 B3：无真 Boss 时显示精英小 Boss（中文名）
      const boss = world.boss;
      const miniBoss = world.miniBoss;
      const focus =
        boss && boss.alive ? boss : miniBoss && miniBoss.alive ? miniBoss : null;
      // V4.1.4：Boss 出场播报（新 Boss 出现时触发）
      if (focus?.bossId && focus.bossId !== this.lastBossId) {
        this.lastBossId = focus.bossId;
        const cfg = loadConfig();
        this.battleView?.showBossAnnounce(
          cfg.bosses.get(focus.bossId)?.name ?? focus.bossId,
        );
      }
      if (focus) {
        const cfg = loadConfig();
        const name = focus.bossId
          ? cfg.bosses.get(focus.bossId)?.name
          : cfg.enemies.get(focus.typeId)?.name;
        this.hudView?.setBossData(focus.hp / focus.maxHp, name ?? focus.typeId);
      } else {
        this.hudView?.setBossData(null);
      }
    }
  }

  /** Creator 3.x 的 Node 只有 active 属性，没有 setActive() */
  private setNodeActive(node: Node | null, active: boolean): void {
    if (node) node.active = active;
  }

  /**
   * 设计分辨率自适应（竖屏 1080×1920）：
   * 窗口比设计更宽（桌面预览）用 FIXED_HEIGHT 看全纵向内容，
   * 窗口比设计更窄（手机竖屏）用 FIXED_WIDTH 保住横向内容。
   */
  private adaptDesignResolution(): void {
    const frame = screen.windowSize;
    if (!frame || frame.width <= 0 || frame.height <= 0) return;
    const designAspect = 1080 / 1920;
    const policy =
      frame.width / frame.height > designAspect
        ? ResolutionPolicy.FIXED_HEIGHT
        : ResolutionPolicy.FIXED_WIDTH;
    view.setDesignResolutionSize(1080, 1920, policy);
  }

  /**
   * 预览竖屏信箱适配（仅 Web DOM 环境）：
   * 项目为竖屏 1080×1920，桌面浏览器 / Creator 预览窗口通常远宽于竖屏比例，
   * 直接按窗口适配会把画面压成中间窄条，与 web 端及微信真机观感不一致。
   * 此处检测到窗口宽于设计比例时，用 view.setFrameSize 把游戏画面限制为
   * 竖屏比例居中（信箱模式）；引擎随后按 FIXED_WIDTH 重算，竖屏满屏效果
   * 与 web 一致。微信小游戏无 DOM（document 不存在），直接跳过，真机不受影响。
   */
  private fitPreviewCanvas(): void {
    const g = globalThis as unknown as {
      document?: { getElementById(id: string): unknown };
      ResizeObserver?: new (callback: () => void) => { observe(target: unknown): void };
    };
    const doc = g.document;
    if (!doc || typeof doc.getElementById !== 'function') return;
    // 仅 Web 预览/构建（有 GameDiv 容器）才做信箱适配
    const gameDiv = doc.getElementById('GameDiv');
    if (!gameDiv) return;
    const apply = (): void => {
      const frame = view.getFrameSize();
      if (!frame.width || !frame.height) return;
      const designAspect = 1080 / 1920;
      if (frame.width / frame.height <= designAspect) return;
      const h = Math.round(frame.height);
      const w = Math.round(h * designAspect);
      view.setFrameSize(w, h);
    };
    apply();
    // 预览工具栏（Rotate / 设备模拟 / 全屏切换）会直接改 GameDiv 的 CSS
    // 尺寸，不触发 window resize；用 ResizeObserver 监听 GameDiv 尺寸变化
    // 兜底重新信箱化。信箱状态本身满足比例条件，回调内直接返回，无死循环；
    // 窗口拖拽 / 全屏切换引起的 GameDiv 尺寸变化同样由 observer 覆盖。
    // 注意：apply 内 setFrameSize 会同步改 GameDiv 尺寸，若在 observer
    // 回调里同步执行会触发浏览器的 "ResizeObserver loop" 警告（预览模板
    // 的全局错误处理器还会连环抛 TypeError），故推迟到下一帧执行。
    if (typeof g.ResizeObserver === 'function') {
      const raf = (g as unknown as { requestAnimationFrame?: (cb: () => void) => void }).requestAnimationFrame;
      const schedule = (cb: () => void): void => {
        if (typeof raf === 'function') raf.call(g, cb);
        else cb();
      };
      const observer = new g.ResizeObserver(() => schedule(apply));
      observer.observe(gameDiv);
    }
  }

  /**
   * 场景 UI 贴图运行时绑定（项目约定：贴图为 texture 类型，SpriteFrame 经
   * SpriteLoader 从 resources 按路径加载，不依赖场景静态 uuid 引用）。
   * 规则：按钮类节点用按钮贴图，装饰线用高亮线，其余用面板底图。
   */
  private async applySceneUiTextures(): Promise<void> {
    const cache = new Map<string, Promise<SpriteFrame | null>>();
    const load = (name: string): Promise<SpriteFrame | null> => {
      if (!cache.has(name)) {
        cache.set(name, loadSpriteFrame(`resources/ui/${name}`));
      }
      return cache.get(name)!;
    };
    const walk = (node: Node): void => {
      for (const comp of node.components) {
        if (comp instanceof Sprite && comp.spriteFrame === null) {
          const name = node.name;
          // 节点命名 → 贴图映射（与 Main.scene 生成约定一致）
          let tex = 'ui_menu_panel_01';
          if (name.startsWith('UI_Icon_')) {
            tex = `icon_${name.slice('UI_Icon_'.length)}`;
          } else if (name.startsWith('UI_Dot_')) {
            tex = 'ui_dot_white';
          } else if (name === 'UI_CTA_Icon') {
            tex = 'icon_play';
          } else if (name === 'UI_CTA_Play') {
            tex = 'ui_play_cta_02';
          } else if (name.startsWith('UI_Profile')) {
            tex = 'ui_profile_card_01';
          } else if (/^UI_(Cell|Back|Btn|Skill|Result_retryButton|Result_homeButton|Result_shareButton)/.test(name)) {
            tex = 'ui_menu_button_01';
          } else if (/Bar/.test(name)) {
            tex = 'ui_hpbar_default_01';
          } else if (/Line/.test(name)) {
            tex = 'ui_accent_line_01';
          }
          void load(tex).then((frame) => {
            if (frame && comp.spriteFrame === null) {
              comp.spriteFrame = frame;
            }
          });
        }
      }
      for (const child of node.children) walk(child);
    };
    walk(this.node);
  }

  /** 界面切换时刷新对应视图 */
  private refreshScreen(
    screen: string,
    stageId?: string,
  ): void {
    // 界面层显隐切换（PRD §8 界面清单）
    this.setNodeActive(this.battleRoot, screen === 'battle');
    this.setNodeActive(this.mainMenuRoot, screen === 'main_menu');
    this.setNodeActive(this.stageMapRoot, screen === 'stage_map');
    this.setNodeActive(this.briefingRoot, screen === 'stage_briefing');
    this.setNodeActive(this.shipyardRoot, screen === 'shipyard');
    this.setNodeActive(this.collectionRoot, screen === 'collection');
    this.setNodeActive(this.shopRoot, screen === 'shop');
    this.setNodeActive(this.redeemRoot, screen === 'redeem');
    this.setNodeActive(this.settingsRoot, screen === 'settings');
    this.setNodeActive(this.leaderboardRoot, screen === 'leaderboard');
    this.setNodeActive(this.signinRoot, screen === 'signin');
    this.setNodeActive(this.dailyRoot, screen === 'daily');
    this.setNodeActive(this.eventsRoot, screen === 'events');
    this.setNodeActive(this.achievementRoot, screen === 'achievement');
    this.setNodeActive(this.battlePassRoot, screen === 'battle_pass');
    // 结算层没有独立 root 引用，通过视图所在节点显隐
    this.setNodeActive(this.resultView?.node ?? null, screen === 'result');
    this.setNodeActive(this.resultPanel?.node ?? null, screen === 'result');

    switch (screen) {
      case 'main_menu':
        this.mainMenuView?.render(this.session.mainMenu());
        this.audio.playBgm('menu');
        break;

      case 'collection': {
        this.collectionView?.render(this.session.collection());
        this.audio.playBgm('menu');
        break;
      }

      case 'stage_map': {
        this.renderStageMap();
        this.audio.playBgm('menu');
        break;
      }

      case 'shipyard': {
        this.refreshShipyard();
        this.audio.playBgm('menu');
        break;
      }

      case 'stage_briefing':
        if (stageId) {
          this.briefingStageId = stageId;
          if (this.briefingView) {
            this.briefingView.onSweep = (sid) => {
              this.sweepStage(sid);
            };
            this.briefingView.onStart = () => {
              this.onStartBattle(this.briefingStageId);
            };
          }
          this.briefingView?.render(this.session.briefing(stageId));
        }
        break;

      case 'battle':
        // V4.1.4：Boss 出场跟踪重置（本局新 Boss 出现时播报）
        this.lastBossId = '';
        // 开战按装备状态加载玩家涂装（#52：皮肤优先，缺资源回退默认）
        this.battleView?.setPlayerImage(
          this.save.snapshot.ships,
          this.save.snapshot.selectedShip,
        );
        // V4.0 F4：预取竞速对手幽灵（在线榜最佳非己成绩轨迹；离线回退本地最佳）
        if (stageId === 'endless') {
          this.rivalGhost = null;
          this.battleView?.setRivalGhost(null);
        } else if (stageId) {
          void this.session.fetchGhostRival(stageId).then((replay) => {
            this.rivalGhost = replay;
            this.battleView?.setRivalGhost(replay);
          });
        }
        if (stageId) {
          if (stageId === 'endless') {
            // V4.0 F3：无尽模式使用深空星域战斗 BGM
            this.audio.playBgm('void_battle');
            // 波次播报跟踪重置（第 1 波进战即播报）
            this.lastEndlessWave = 0;
          } else {
            // V3.0 D1：活动期战斗使用活动主题 BGM（配置带 bgm_ 前缀，映射时去除）
            const theme = themeForBattle(stageId);
            this.audio.playBgm(
              theme ? (theme.bgmId.replace(/^bgm_/, '') as BgmId) : bgmForStage(stageId),
            );
          }
        }
        break;

      case 'result': {
        const result = this.session.lastResult;
        if (result) {
          // V4.0 F4：结算页注入竞速对手幽灵（对比行）
          this.resultView?.setRivalGhost(result.endless ? null : this.rivalGhost);
          this.resultView?.render(result);
        }
        break;
      }

      case 'shop': {
        const vm = this.session.shop();
        if (this.shopView) {
          // 购买回调注入（条目克隆后运行时接线，携带商品 ID）
          this.shopView.onBuy = (entryId) => {
            const result = this.session.purchaseItem(entryId);
            this.shopView?.showMessage(result);
            if (result.success) {
              const fresh = this.session.shop();
              this.shopView?.render(fresh.currencies, fresh.entries);
              this.mainMenuView?.render(this.session.mainMenu());
            }
          };
        }
        this.shopView?.render(vm.currencies, vm.entries);
        this.audio.playBgm('menu');
        break;
      }

      case 'redeem': {
        this.redeemView?.render(
          this.save.snapshot.redeemHistory.map((r) => ({
            code: r.code,
            rewardText: r.rewards,
            timeText: new Date(r.timestamp).toLocaleString(),
          })),
        );
        this.audio.playBgm('menu');
        break;
      }

      case 'settings': {
        this.settingsView?.render(this.session.settings());
        this.audio.playBgm('menu');
        break;
      }

      case 'leaderboard': {
        void this.refreshLeaderboard();
        this.audio.playBgm('menu');
        break;
      }

      case 'signin': {
        this.signInView?.renderSignIn(this.session.signinStatus());
        this.audio.playBgm('menu');
        break;
      }

      case 'daily': {
        if (this.dailyView) {
          // 任务领取回调注入（任务条目克隆后运行时接线，携带任务序号）
          this.dailyView.onClaimTask = (index) => {
            this.claimDailyTask(index);
          };
        }
        this.dailyView?.renderDaily(
          this.session.dailyChallengeState(),
          this.session.weeklyChallengeState(),
        );
        this.audio.playBgm('menu');
        break;
      }

      case 'events': {
        this.refreshEvents();
        this.audio.playBgm('menu');
        break;
      }

      case 'achievement': {
        this.refreshAchievements();
        this.audio.playBgm('menu');
        break;
      }

      case 'battle_pass': {
        this.refreshBattlePass();
        this.audio.playBgm('menu');
        break;
      }

      default:
        break;
    }

    // 界面切换后重扫贴图：列表条目为运行时克隆，Sprite 帧为空，
    // 靠节点命名映射补齐（applySceneUiTextures 内部有帧缓存，开销可忽略）
    void this.applySceneUiTextures();
  }

  /** 领取今日签到奖励（编辑器连线调用） */
  claimSignIn(): void {
    const result = this.session.claimDailySignIn();
    if (this.signInView) {
      this.signInView.renderSignIn(this.session.signinStatus());
      if (result.success) {
        this.mainMenuView?.render(this.session.mainMenu());
      }
    }
  }

  /** 领取每日挑战任务奖励（编辑器连线调用，index 对应任务序号） */
  claimDailyTask(index: number): void {
    const state = this.session.dailyChallengeState();
    const task = state.tasks[index];
    if (!task) return;
    const result = this.session.claimDailyTask(task.id);
    if (result.success) {
      this.dailyView?.renderDaily(this.session.dailyChallengeState());
      this.mainMenuView?.render(this.session.mainMenu());
    }
  }

  /** 领取周挑战奖励（编辑器连线调用，V3.0 E2） */
  claimWeekly(): void {
    const result = this.session.claimWeekly();
    if (result.success) {
      this.dailyView?.renderDaily(
        this.session.dailyChallengeState(),
        this.session.weeklyChallengeState(),
      );
      this.mainMenuView?.render(this.session.mainMenu());
    }
  }

  /** 刷新节日活动界面 */
  private refreshEvents(): void {
    const list = this.session.eventsList();
    const past = this.session.pastShopList();
    // V3.0 C2：兑换回调注入（活动条目内动态克隆的兑换按钮）
    if (this.eventsView) {
      this.eventsView.onExchange = (eventId, exchangeId) => {
        this.exchangeEvent(eventId, exchangeId);
      };
      this.eventsView.onPurchase = (eventId, skinId) => {
        this.purchaseEventSkin(eventId, skinId);
      };
    }
    this.eventsView?.render(
      list,
      this.save.snapshot.events,
      past,
      this.save.snapshot.currencies.starCoin,
    );
  }

  /** 领取活动登录赠送（编辑器连线调用） */
  claimEventGift(eventId: string): void {
    const result = this.session.claimEventGift(eventId);
    if (result.success) {
      this.refreshEvents();
      this.mainMenuView?.render(this.session.mainMenu());
    }
  }

  /** V4.0 F1：刷新成就界面（领取回调注入条目） */
  private refreshAchievements(): void {
    if (this.achievementView) {
      this.achievementView.onClaim = (item) => {
        const r = this.session.claimAchievement(item.node.getComponent(AchievementItem)?.id ?? '');
        if (r.success) {
          this.refreshAchievements();
          this.mainMenuView?.render(this.session.mainMenu());
        }
      };
      this.achievementView.render(this.session.achievementState());
    }
  }

  /** V4.0 F1：领取成就奖励（编辑器连线调用，id 对应成就 ID） */
  claimAchievementById(id: string): void {
    const result = this.session.claimAchievement(id);
    if (result.success) {
      this.refreshAchievements();
      this.mainMenuView?.render(this.session.mainMenu());
    }
  }

  /** V4.0 F2：刷新通行证界面（购买回调注入） */
  private refreshBattlePass(): void {
    if (this.battlePassView) {
      this.battlePassView.onPurchase = () => {
        this.purchaseBattlePass();
      };
      // 领取回调注入（轨道条目克隆后运行时接线，携带等级与轨道）
      this.battlePassView.onClaim = (level, track) => {
        this.claimBattlePassLevel(level, track);
      };
      this.battlePassView.render(this.session.battlePassState());
    }
  }

  /** V4.0 F2：购买通行证（编辑器连线调用） */
  purchaseBattlePass(): void {
    const result = this.session.purchaseBattlePass();
    if (result.success) {
      this.refreshBattlePass();
      this.mainMenuView?.render(this.session.mainMenu());
    }
  }

  /** V4.0 F2：领取通行证等级奖励（编辑器连线调用，level + track） */
  claimBattlePassLevel(level: number, track: 'free' | 'paid'): void {
    const result = this.session.claimBattlePass(level, track);
    if (result.success) {
      this.refreshBattlePass();
      this.mainMenuView?.render(this.session.mainMenu());
    }
  }

  /** V3.0 C2：活动材料兑换（编辑器连线调用） */
  exchangeEvent(eventId: string, exchangeId: string): void {
    const result = this.session.exchangeEvent(eventId, exchangeId);
    if (result.success) {
      this.refreshEvents();
      this.mainMenuView?.render(this.session.mainMenu());
    }
  }

  /** V3.0 D2：购买活动限定皮肤（编辑器连线调用） */
  purchaseEventSkin(eventId: string, skinId: string): void {
    const result = this.session.purchaseEventSkin(eventId, skinId);
    if (result.success) {
      this.refreshEvents();
      this.mainMenuView?.render(this.session.mainMenu());
    }
  }

  /** V3.0 E1：扫荡关卡（编辑器连线调用） */
  sweepStage(stageId: string): void {
    const result = this.session.sweepStage(stageId);
    if (result.done > 0) {
      // 重新渲染准备页（刷新扫荡次数与产出预览）
      this.briefingView?.render(this.session.briefing(stageId));
      this.mainMenuView?.render(this.session.mainMenu());
    }
  }

  /** 拉取并渲染榜单（服务端不可用时自动回退本地榜） */
  private async refreshLeaderboard(type: LeaderboardType = 'total_score'): Promise<void> {
    const entries = await this.session.fetchLeaderboard(type);
    this.leaderboardView?.render(entries, type, 'self', false);
  }

  /** 渲染关卡选择列表 */
  private renderStageMap(): void {
    const config = loadConfig();
    const summaries = config.stageOrder
      .map((id) => buildStageSummary(id, this.save.snapshot))
      .filter((s): s is NonNullable<typeof s> => s !== null);
    // V3.0 C1：活动专属关卡叠加在末尾（活动期才可进入）
    const eventSummaries = listActiveEventStages()
      .map(({ stage }) => buildStageSummary(stage.id, this.save.snapshot))
      .filter((s): s is NonNullable<typeof s> => s !== null);
    if (this.stageMapView) {
      // 条目点击进入关卡准备页（条目克隆后运行时接线）
      this.stageMapView.onStageClick = (sid) => {
        this.onOpenBriefing(sid);
      };
    }
    this.stageMapView?.refresh([...summaries, ...eventSummaries]);
  }

  /** 构建 HUD 状态 */
  private buildHudState(world: BattleWorld) {
    const p = world.player;
    const wave = world.waveProgress;
    return {
      hp: p.hp,
      maxHp: p.maxHp,
      shield: p.shield,
      maxShield: p.maxShield,
      energy: p.energy,
      maxEnergy: p.maxEnergy,
      ammo: p.ammo,
      skillCooldown: p.skillCooldown,
      // V4.0 F3：无尽模式 total=0 → wavesRemaining 传已达波数
      wavesRemaining: wave.total > 0 ? wave.remaining : wave.current,
      wavesTotal: wave.total,
      timeRemaining: world.timeRemaining,
      objectiveProgress: world.traverseProgress,
      targetHpRatio: world.targetUnit
        ? world.targetUnit.hp / world.targetUnit.maxHp
        : null,
      kills: p.stats.kills,
      graze: p.stats.graze,
      score: calculateLiveScore(p.stats, world.elapsed),
    };
  }

  /** 关卡所属星域（用于选择结算 BGM） */
  private regionOf(stageId: string): string {
    return loadConfig().stages.get(stageId)?.region ?? 'solar';
  }

  // ── 界面事件（由编辑器中的按钮绑定）──

  /** 进入舰船坞 */
  onOpenShipyard(): void {
    this.session.openShipyard();
  }

  /** 进入关卡星图（编辑器主菜单按钮绑定） */
  onOpenStageMap(): void {
    this.session.openStageMap();
  }

  /** 进入商店（编辑器主菜单按钮绑定） */
  onOpenShop(): void {
    this.session.openShop();
  }

  /** 进入排行榜（编辑器按钮绑定） */
  onOpenLeaderboard(): void {
    this.session.openLeaderboard();
  }

  /** 进入签到（编辑器主菜单按钮绑定） */
  onOpenSignIn(): void {
    this.session.openSignIn();
  }

  /** 进入活动（编辑器主菜单按钮绑定） */
  onOpenEvents(): void {
    this.session.openEvents();
  }

  /** 进入设置（编辑器主菜单按钮绑定） */
  onOpenSettings(): void {
    this.session.openSettings();
  }

  /** 进入敌舰图鉴（主菜单图标按钮绑定） */
  onOpenCollection(): void {
    this.session.openCollection();
  }

  /** 进入每日挑战（主菜单图标按钮绑定） */
  onOpenDaily(): void {
    this.session.openDailyChallenge();
  }

  /** 进入成就（主菜单图标按钮绑定） */
  onOpenAchievement(): void {
    this.session.openAchievement();
  }

  /** 进入赛季通行证（主菜单图标按钮绑定） */
  onOpenBattlePass(): void {
    this.session.openBattlePass();
  }

  /** 返回主菜单 */
  onBackToMenu(): void {
    // 战斗中 → 先弹确认浮层（#90 对齐 Web #88 语义），避免误触丢局
    if (this.session.currentRunner) {
      this.onRequestQuit();
      return;
    }
    // V5.0 A2：兑换码是设置界面的子流程，返回时回设置而非主菜单
    if (this.session.screens.screen === 'redeem') {
      this.session.openSettings();
      return;
    }
    this.session.backToMenu();
  }

  /** V5.0 A2：设置界面 → 兑换码（编辑器按钮绑定；对齐 Web V4.1.7） */
  onOpenRedeem(): void {
    this.session.openRedeem();
  }

  /** 兑换码提交（编辑器按钮绑定；读取输入组件当前文本） */
  onRedeemSubmit(): void {
    this.submitRedeem(this.redeemView?.inputCode ?? '');
  }

  /** 兑换码快捷选择（编辑器连线，customEventData 携带兑换码） */
  onRedeemCodePick(_btn: unknown, code: string): void {
    this.redeemView?.setCode(code);
    this.submitRedeem(code);
  }

  /** 执行兑换并刷新记录与提示 */
  private submitRedeem(code: string): void {
    if (!code) return;
    const result = this.session.redeem(code);
    this.redeemView?.showMessage(result);
    if (result.success) {
      this.redeemView?.render(
        this.save.snapshot.redeemHistory.map((r) => ({
          code: r.code,
          rewardText: r.rewards,
          timeText: new Date(r.timestamp).toLocaleString(),
        })),
      );
      this.mainMenuView?.render(this.session.mainMenu());
    }
  }

  /** 战斗中请求退出（编辑器按钮 / Esc 均可绑定到本方法） */
  onRequestQuit(): void {
    if (!this.session.currentRunner) return;
    // 弹确认：由 UI 预制体显示（见 quitConfirmView 绑定），玩家确认后调用 onConfirmQuit()
    this.showQuitConfirm();
  }

  /** 玩家确认放弃并返回（#90） */
  onConfirmQuit(): void {
    this.hideQuitConfirm();
    this.audio.stopBgm();
    this.session.backToMenu();
  }

  /** 玩家选择继续战斗（#90） */
  onStayInBattle(): void {
    this.hideQuitConfirm();
  }

  /** 显示退出确认浮层（#90） */
  private showQuitConfirm(): void {
    if (this.quitConfirmView) this.quitConfirmView.active = true;
  }

  /** 隐藏退出确认浮层（#90） */
  private hideQuitConfirm(): void {
    if (this.quitConfirmView) this.quitConfirmView.active = false;
  }

  /** 选择舰船并确认 */
  onConfirmShip(shipId: string): void {
    if (this.session.selectShip(shipId as never)) {
      this.session.backToMenu();
    }
  }

  /**
   * 舰船突破（V3.0 A1）：编辑器按钮绑定本方法，默认突破当前选中舰船。
   * 成功后刷新舰船坞列表，让阶位/消耗立即更新。
   */
  onBreakthroughShip(shipId?: string): void {
    const id = shipId || this.save.snapshot.selectedShip;
    const result = this.session.breakthroughShip(id);
    if (result.success) {
      this.refreshShipyard();
    }
  }

  /** 刷新舰船坞（突破后立即更新列表） */
  private refreshShipyard(): void {
    const vm = this.session.shipyard();
    if (this.shipyardView) {
      // 条目点击选舰 + 确认返回（条目克隆后运行时接线）
      this.shipyardView.onShipClick = (shipId) => {
        if (this.session.selectShip(shipId as never)) {
          this.refreshShipyard();
        }
      };
      this.shipyardView.onConfirm = () => {
        this.onConfirmShip(this.save.snapshot.selectedShip);
      };
    }
    this.shipyardView?.renderList(vm.ships, vm.selectedShipId, this.save.snapshot.ships);
  }

  /**
   * 设置僚舰角色（V3.0 B1）
   * 角色：guardian 铁壁护卫 / gunner 火力哨戒 / support 维修支援
   */
  onSetEscortRole(shipId: string, role: string): void {
    const result = this.session.setEscortRole(shipId, role);
    if (!result.ok) return;
    this.refreshShipyard();
  }

  /** 编队/取消编队僚舰（V3.0 B1） */
  onToggleEscort(shipId: string): void {
    const current = [...this.save.snapshot.escorts];
    const idx = current.indexOf(shipId);
    if (idx >= 0) {
      current.splice(idx, 1);
    } else {
      current.push(shipId);
    }
    const result = this.session.setEscorts(current);
    if (!result.ok) return;
    this.refreshShipyard();
  }

  /** 设置主炮模式（V3.0 B2） */
  onSetWeaponMode(shipId: string, mode: string): void {
    const result = this.session.setWeaponMode(shipId, mode);
    if (!result.ok) return;
    this.refreshShipyard();
  }

  /** 进入关卡准备页 */
  onOpenBriefing(stageId: string): void {
    this.session.openBriefing(stageId);
  }

  /** 开始战斗 */
  onStartBattle(stageId: string): boolean {
    const started = this.session.startBattle(stageId);
    if (!started) {
      // 体力不足（V3.0 A3）：保持在准备页，由 UI 读取 flowError 提示
      return false;
    }
    this.session.skipBriefing();
    return true;
  }

  /** V4.0 F3：开启无尽生存（编辑器连线调用；未解锁时主菜单入口已隐藏） */
  onOpenEndless(): boolean {
    return this.session.startEndless();
  }

  /** 再来一局 */
  onRetry(): void {
    this.session.retry();
  }

  /** V4.0 F4：分享成绩（PRD §11.5；编辑器按钮连线调用；文案模板化） */
  onShareResult(): void {
    const result = this.session.lastResult;
    if (!result || result.endless) return;
    const stars = '★'.repeat(result.stars.value) || '☆';
    const base =
      `我在《星域突袭》${result.stageName}拿下 ${stars}，总分 ${result.score.total}，用时 ${result.stats.elapsed}s，来挑战我的轨迹！`;
    // 异步补排名（PRD §11.5：分享含排名）
    void this.session.fetchStageRank(result.stageId).then((rank) => {
      const title = rank !== null ? `${base}（本关第 ${rank} 名）` : base;
      return this.shareAdapter?.shareLink(title, `stage=${result.stageId}`).then(() => {
        // V4.0 收尾：PRD §11.5 每日首次分享奖励（无论平台分享是否成功，本地领取）
        const r = this.session.claimShareReward();
        if (r.success && this.mainMenuView) {
          this.mainMenuView.render(this.session.mainMenu());
        }
      });
    });
  }

  /** 云存档上传用的会话 token（与 GameSession.getSessionToken 同键） */
  private cloudToken(): string | null {
    return this.cloudStorage?.read('token') ?? null;
  }

  /** 创建存储适配 */
  private createStorage() {
    // 小游戏环境优先用微信存储，App 环境用 localStorage
    const g = globalThis as unknown as {
      wx?: {
        getStorageSync(k: string): string;
        setStorageSync(k: string, v: string): void;
      };
      localStorage?: Storage;
    };
    if (g.wx) {
      const memory = new Map<string, string>();
      return {
        read: (k: string) => g.wx!.getStorageSync(k) || memory.get(k) || null,
        write: (k: string, v: string) => {
          memory.set(k, v);
          g.wx!.setStorageSync(k, v);
        },
        remove: (k: string) => void memory.delete(k),
      };
    }
    const ls = g.localStorage;
    if (ls) {
      return {
        read: (k: string) => ls.getItem(k),
        write: (k: string, v: string) => ls.setItem(k, v),
        remove: (k: string) => ls.removeItem(k),
      };
    }
    const memory = new Map<string, string>();
    return {
      read: (k: string) => memory.get(k) ?? null,
      write: (k: string, v: string) => void memory.set(k, v),
      remove: (k: string) => void memory.delete(k),
    };
  }

  override onDestroy(): void {
    game.frameRate = 60;
  }
}
