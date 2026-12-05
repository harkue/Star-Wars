/**
 * 微信小游戏平台适配
 * PRD §17 后续待补充第 1 项：App 端接入的社交账号体系（微信 / QQ / 游客）
 * 优先级与降级策略。
 *
 * ## 登录优先级与降级策略
 *
 * | 场景 | 策略 |
 * | --- | --- |
 * | 微信小游戏 | wx.login 拿 code → 后端换 openId → 绑定微信账号；失败降级为游客 |
 * | 微信小游戏（用户拒绝授权） | 降级为游客，功能不受限，仅无法用微信身份分享/排行 |
 * | App（iOS / Android） | 微信登录 SDK → 失败降级游客；QQ 登录为可选后续 |
 * | 无网络 | 强制降级为游客，排行榜展示本地缓存 |
 *
 * 游客账号使用本地生成的持久化 id，保证进度不丢；正式账号登录后可「合并」游客进度。
 */
import type {
  DeviceAdapter,
  DeviceInfo,
  LeaderboardAdapter,
  LeaderboardEntry,
  LeaderboardType,
  LoginAdapter,
  LoginProvider,
  LoginResult,
  PaymentAdapter,
  Product,
  PurchaseResult,
  ScoreReport,
  ShareAdapter,
  StorageAdapter,
} from '../index.ts';
import type { WxAudioContext, WxGame } from './types.ts';

/** 微信环境检测 */
export function isWeChatMiniGame(): boolean {
  return (
    typeof wx !== 'undefined' &&
    typeof wx.login === 'function' &&
    typeof wx.getSystemInfoSync === 'function'
  );
}

/** 获取 wx 全局对象（不存在时返回 null） */
export function getWx(): WxGame | null {
  return typeof wx === 'undefined' ? null : wx;
}

// ── 存储 ──────────────────────────────────────────────────

export class WechatStorage implements StorageAdapter {
  private readonly memory = new Map<string, string>();
  private readonly available: boolean;
  private readonly prefix: string;

  constructor(prefix = 'sw_') {
    this.prefix = prefix;
    this.available = isWeChatMiniGame();
  }

  read(key: string): string | null {
    if (this.available) {
      try {
        const v = wx.getStorageSync(this.prefix + key);
        return v === '' || v === undefined ? null : (v as string);
      } catch {
        // 落到内存兜底
      }
    }
    return this.memory.get(key) ?? null;
  }

  write(key: string, value: string): void {
    this.memory.set(key, value);
    if (this.available) {
      try {
        wx.setStorageSync(this.prefix + key, value);
      } catch {
        // 存储失败时至少保留在内存
      }
    }
  }

  remove(key: string): void {
    this.memory.delete(key);
    if (this.available) {
      try {
        wx.removeStorageSync(this.prefix + key);
      } catch {
        // 忽略
      }
    }
  }
}

// ── 登录 ──────────────────────────────────────────────────

/** 后端会话接口 */
export interface WechatSessionApi {
  /** 用 wx.login 的 code 换取自有会话 token */
  exchangeCode(code: string): Promise<{ token: string; openId: string }>;
  /** 用 token 拉取用户资料 */
  fetchProfile(token: string): Promise<{ userId: string; displayName: string; avatarUrl?: string }>;
}

export class WechatLoginAdapter implements LoginAdapter {
  private token: string | null = null;
  private guestId: string | null = null;

  private readonly api: WechatSessionApi;
  private readonly storage: StorageAdapter;

  constructor(api: WechatSessionApi, storage: StorageAdapter) {
    this.api = api;
    this.storage = storage;
  }

  supports(provider: LoginProvider): boolean {
    if (provider === 'wechat') return isWeChatMiniGame();
    if (provider === 'guest') return true;
    return false;
  }

  async login(provider: LoginProvider): Promise<LoginResult> {
    if (provider === 'guest') {
      return this.loginAsGuest();
    }
    if (!this.supports('wechat')) {
      return {
        success: false,
        provider: 'unknown',
        userId: '',
        error: '当前环境不支持微信登录',
      };
    }

    try {
      const code = await this.wxLogin();
      const { token } = await this.api.exchangeCode(code);
      this.token = token;
      const profile = await this.api.fetchProfile(token);
      this.storage.write('token', token);
      // 正式账号登录后合并游客进度
      const guestProgress = this.storage.read('guest_progress');
      if (guestProgress) {
        this.storage.write('pending_merge', guestProgress);
        this.storage.remove('guest_progress');
      }
      return {
        success: true,
        provider: 'wechat',
        userId: profile.userId,
        displayName: profile.displayName,
        avatarUrl: profile.avatarUrl,
      };
    } catch (err) {
      // 降级为游客，不阻塞游戏
      const guest = await this.loginAsGuest();
      return {
        ...guest,
        error: `微信登录失败，已降级为游客: ${String(err)}`,
      };
    }
  }

  async restore(): Promise<LoginResult | null> {
    const token = this.storage.read('token');
    if (!token) {
      // 尝试恢复游客会话
      const guestId = this.storage.read('guest_id');
      if (guestId) {
        this.guestId = guestId;
        return { success: true, provider: 'guest', userId: guestId };
      }
      return null;
    }
    try {
      this.token = token;
      const profile = await this.api.fetchProfile(token);
      return {
        success: true,
        provider: 'wechat',
        userId: profile.userId,
        displayName: profile.displayName,
        avatarUrl: profile.avatarUrl,
      };
    } catch {
      // token 失效，清除并降级
      this.storage.remove('token');
      this.token = null;
      return this.loginAsGuest();
    }
  }

  async logout(): Promise<void> {
    this.token = null;
    this.storage.remove('token');
  }

  /** 游客登录：使用本地持久化 id */
  private async loginAsGuest(): Promise<LoginResult> {
    let id = this.storage.read('guest_id');
    if (!id) {
      id = `guest_${Date.now().toString(36)}_${Math.floor(Math.random() * 1e6).toString(36)}`;
      this.storage.write('guest_id', id);
    }
    this.guestId = id;
    return { success: true, provider: 'guest', userId: id };
  }

  /** 包装 wx.login 为 Promise */
  private wxLogin(): Promise<string> {
    return new Promise((resolve, reject) => {
      wx.login({
        success: (res) => {
          if (res.code) resolve(res.code);
          else reject(new Error(res.errMsg || 'wx.login 未返回 code'));
        },
        fail: (err) => reject(new Error(err.errMsg)),
      });
    });
  }
}

// ── 排行榜 ────────────────────────────────────────────────

/** 排行榜服务端接口 */
export interface LeaderboardApi {
  /** 上报成绩 */
  submit(token: string, report: ScoreReport): Promise<void>;
  /** 拉取榜单 */
  fetch(
    token: string,
    type: LeaderboardType,
    options?: { stageId?: string; region?: string },
  ): Promise<LeaderboardEntry[]>;
}

/**
 * 好友榜开放数据域消息（PRD §11.4 / §14）
 *
 * 微信好友关系无法从服务端获得（隐私限制），好友榜由
 * 开放数据域（openDataContext）在子域内拉取 wx.getFriendCloudStorage
 * 并自行渲染。主域只负责 postMessage 传递成绩与指令。
 *
 * 子域工程（含 game.json openDataContext 配置与子域渲染脚本）需在
 * 微信开发者工具中创建，属外部环境项（任务 #68 真机验收一并验证）。
 */
export interface FriendBoardMessage {
  /** 指令：'report' 上报成绩 / 'show' 打开好友榜 */
  kind: 'report' | 'show';
  /** 上报的成绩（kind=report 时有效） */
  score?: number;
  stageId?: string;
}

/** 向开放数据域发送消息（开放数据域未配置时静默忽略） */
export function postFriendBoardMessage(message: FriendBoardMessage): boolean {
  const wx = getWx();
  const ctx = wx?.getOpenDataContext?.();
  if (!ctx) return false;
  ctx.postMessage(message);
  return true;
}

export class WechatLeaderboardAdapter implements LeaderboardAdapter {
  /** 离线时缓存的上报队列 */
  private readonly pending: ScoreReport[] = [];
  private online = true;

  private readonly api: LeaderboardApi;
  private readonly storage: StorageAdapter;

  constructor(api: LeaderboardApi, storage: StorageAdapter) {
    this.api = api;
    this.storage = storage;
    // 恢复未上报的成绩
    const raw = storage.read('pending_reports');
    if (raw) {
      try {
        this.pending.push(...(JSON.parse(raw) as ScoreReport[]));
      } catch {
        // 忽略损坏数据
      }
    }
  }

  isAvailable(): boolean {
    return this.online;
  }

  async report(report: ScoreReport): Promise<void> {
    const token = this.storage.read('token');
    if (!this.online || !token) {
      // 缓存待上报，联网后补传
      this.pending.push(report);
      this.flushPending();
      return;
    }
    try {
      await this.api.submit(token, report);
    } catch {
      this.online = false;
      this.pending.push(report);
      this.flushPending();
    }
  }

  async fetch(
    type: LeaderboardType,
    options?: { stageId?: string; region?: string },
  ): Promise<LeaderboardEntry[]> {
    const token = this.storage.read('token');
    if (!this.online || !token) {
      // 离线时展示本地缓存
      return this.readCache(type);
    }
    try {
      const entries = await this.api.fetch(token, type, options);
      this.online = true;
      this.writeCache(type, entries);
      return entries;
    } catch {
      this.online = false;
      return this.readCache(type);
    }
  }

  /** 补传缓存的成绩 */
  private flushPending(): void {
    this.storage.write('pending_reports', JSON.stringify(this.pending));
  }

  private cacheKey(type: LeaderboardType): string {
    return `leaderboard_cache_${type}`;
  }

  private readCache(type: LeaderboardType): LeaderboardEntry[] {
    const raw = this.storage.read(this.cacheKey(type));
    if (!raw) return [];
    try {
      return JSON.parse(raw) as LeaderboardEntry[];
    } catch {
      return [];
    }
  }

  private writeCache(type: LeaderboardType, entries: LeaderboardEntry[]): void {
    this.storage.write(this.cacheKey(type), JSON.stringify(entries));
  }
}

// ── 分享 ──────────────────────────────────────────────────

export class WechatShareAdapter implements ShareAdapter {
  private readonly storage: StorageAdapter;

  constructor(storage: StorageAdapter) {
    this.storage = storage;
  }

  async shareImage(imageData: string, title: string): Promise<boolean> {
    if (!isWeChatMiniGame()) return false;
    return new Promise((resolve) => {
      wx.shareAppMessage({
        title,
        imageUrl: imageData,
        success: () => resolve(true),
        fail: () => resolve(false),
      });
    });
  }

  async shareLink(title: string, path: string): Promise<boolean> {
    if (!isWeChatMiniGame()) return false;
    return new Promise((resolve) => {
      wx.shareAppMessage({
        title,
        query: path,
        success: () => resolve(true),
        fail: () => resolve(false),
      });
    });
  }
}

// ── 支付 ──────────────────────────────────────────────────

/** 支付配置（需在发布前填入真实商户号） */
export interface WechatPaymentConfig {
  /** 商户号 mch_id */
  mchId: string;
  /** 小游戏 appid */
  appId: string;
  /** 环境：0=正式 1=沙箱 */
  env: number;
  /** 商品列表接口 */
  listProducts: () => Promise<Product[]>;
  /** 向后端下单，返回支付参数 */
  createOrder: (product: Product) => Promise<{
    platformOrder: string;
    outTradeNo: string;
    price: number;
  }>;
}

/**
 * 微信支付适配
 * 注意：微信小游戏支付必须走「后端下单 → wx.requestMidasPayment」，
 * 客户端不持有商户私钥。MVP 阶段不接入，此处保留接口。
 */
export class WechatPaymentAdapter implements PaymentAdapter {
  private readonly config: WechatPaymentConfig;
  private readonly storage: StorageAdapter;

  constructor(config: WechatPaymentConfig, storage: StorageAdapter) {
    this.config = config;
    this.storage = storage;
  }

  listProducts(): Promise<Product[]> {
    return this.config.listProducts();
  }

  async purchase(product: Product): Promise<PurchaseResult> {
    if (!isWeChatMiniGame()) {
      return {
        success: false,
        productId: product.id,
        error: '当前环境不支持微信支付',
      };
    }
    try {
      const openId = this.storage.read('open_id');
      if (!openId) {
        return {
          success: false,
          productId: product.id,
          error: '缺少 open_id，请先登录',
        };
      }
      const order = await this.config.createOrder(product);
      await this.requestMidasPayment({
        mode: 'short_series_coin',
        env: this.config.env,
        mchId: this.config.mchId,
        appId: this.config.appId,
        openId,
        platformOrder: order.platformOrder,
        outTradeNo: order.outTradeNo,
        description: product.name,
        price: order.price,
        currency: 'CNY',
      });
      return {
        success: true,
        productId: product.id,
        transactionId: order.outTradeNo,
      };
    } catch (err) {
      return {
        success: false,
        productId: product.id,
        error: String(err),
      };
    }
  }

  async restorePurchases(): Promise<PurchaseResult[]> {
    // 微信小游戏不强制提供恢复购买，MVP 不实现
    return [];
  }

  private requestMidasPayment(params: {
    mode: 'short_series_coin';
    env: number;
    mchId: string;
    appId: string;
    openId: string;
    platformOrder: string;
    outTradeNo: string;
    description: string;
    price: number;
    currency: 'CNY';
  }): Promise<void> {
    return new Promise((resolve, reject) => {
      wx.requestMidasPayment({
        ...params,
        success: () => resolve(),
        fail: (err) => reject(new Error(err.errMsg)),
      });
    });
  }
}

// ── 设备信息 ──────────────────────────────────────────────

/**
 * 性能档位判定
 * PRD §7.3：低端机需降级（弹幕上限、画质、特效）。
 */
export function resolvePerformanceTier(
  info: {
    benchmarkLevel?: number;
    system?: string;
    model?: string;
  },
): DeviceInfo['performanceTier'] {
  if (info.benchmarkLevel !== undefined) {
    // benchmarkLevel 越高性能越好
    if (info.benchmarkLevel >= 20) return 'high';
    if (info.benchmarkLevel >= 10) return 'medium';
    return 'low';
  }
  // 无 benchmarkLevel 时按系统版本粗略判断（如 'iOS 16.2' → 16）
  // iOS 14+（2020 起）视为高性能，iOS 11–13 为中等，iOS 10 及以下为低端
  const major = Number(info.system?.match(/\d+/)?.[0] ?? 0);
  if (major >= 14) return 'high';
  if (major >= 11) return 'medium';
  return 'low';
}

export class WechatDeviceAdapter implements DeviceAdapter {
  private readonly info: DeviceInfo;

  constructor() {
    if (isWeChatMiniGame()) {
      const sys = wx.getSystemInfoSync();
      this.info = {
        platform: 'wechat_minigame',
        screenWidth: sys.screenWidth,
        screenHeight: sys.screenHeight,
        safeAreaTop: sys.safeArea?.top ?? 0,
        safeAreaBottom:
          sys.screenHeight - (sys.safeArea?.bottom ?? sys.screenHeight),
        performanceTier: resolvePerformanceTier(sys),
      };
    } else {
      this.info = {
        platform: 'unknown',
        screenWidth: 1080,
        screenHeight: 1920,
        safeAreaTop: 0,
        safeAreaBottom: 0,
        performanceTier: 'high',
      };
    }
  }

  getInfo(): DeviceInfo {
    return this.info;
  }

  vibrate(pattern: 'light' | 'medium' | 'heavy'): void {
    if (!isWeChatMiniGame()) return;
    const type = pattern;
    if (pattern === 'heavy') {
      wx.vibrateLong({ type });
    } else {
      wx.vibrateShort({ type });
    }
  }
}

// ── 音频 ──────────────────────────────────────────────────

/**
 * 微信小游戏音频播放器
 * 与 src/audio/manager.ts 的 AudioPlayer 契约对齐。
 */
export class WechatAudioPlayer {
  private readonly contexts = new Map<string, WxAudioContext>();
  private bgmContext: WxAudioContext | null = null;
  private engineContext: WxAudioContext | null = null;

  /** 资源基路径（CDN 或包内） */
  private readonly baseUrl: string;

  constructor(baseUrl = 'resources/audio/') {
    this.baseUrl = baseUrl;
  }

  private ensure(id: string, loop: boolean): WxAudioContext {
    const existing = this.contexts.get(id);
    if (existing) return existing;
    const ctx = wx.createInnerAudioContext();
    ctx.src = `${this.baseUrl}${id}`;
    ctx.loop = loop;
    this.contexts.set(id, ctx);
    return ctx;
  }

  playSfx(id: string, volume = 1): void {
    if (!isWeChatMiniGame()) return;
    try {
      const ctx = this.ensure(id, false);
      ctx.volume = Math.max(0, Math.min(1, volume));
      ctx.stop();
      ctx.play();
    } catch {
      // 音频失败不阻塞游戏
    }
  }

  playBgm(id: string, volume = 1): void {
    if (!isWeChatMiniGame()) return;
    try {
      if (!this.bgmContext) {
        this.bgmContext = wx.createInnerAudioContext();
        this.bgmContext.loop = true;
      }
      this.bgmContext.src = `${this.baseUrl}${id}`;
      this.bgmContext.volume = Math.max(0, Math.min(1, volume));
      this.bgmContext.play();
    } catch {
      // 忽略
    }
  }

  stopBgm(): void {
    try {
      this.bgmContext?.stop();
    } catch {
      // 忽略
    }
  }

  setEngineLoop(active: boolean, intensity = 1): void {
    if (!isWeChatMiniGame()) return;
    try {
      if (!active) {
        this.engineContext?.stop();
        return;
      }
      if (!this.engineContext) {
        this.engineContext = wx.createInnerAudioContext();
        this.engineContext.loop = true;
        this.engineContext.src = `${this.baseUrl}engine_falcon_loop`;
      }
      this.engineContext.volume = Math.max(0, Math.min(1, 0.5 + intensity * 0.5));
      this.engineContext.play();
    } catch {
      // 忽略
    }
  }
}
