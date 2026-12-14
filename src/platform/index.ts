/**
 * 平台适配层
 * PRD §16.2 / §16.3：核心逻辑与表现层分离，平台能力通过适配层对接。
 *
 * App（iOS / Android）与微信小游戏共用核心逻辑，仅以下能力需要平台实现：
 * - 登录（微信 / QQ / 游客）
 * - 存储（localStorage / 文件 / 小游戏 wx storage）
 * - 排行榜（服务端 / 微信开放数据域）
 * - 分享（系统分享 / 微信分享）
 * - 支付（IAP / 微信支付）
 */
import type { GhostReplay } from '../core/ghost/index.ts';

// ── 登录 ──────────────────────────────────────────────────

/** 登录方式 */
export type LoginProvider = 'wechat' | 'qq' | 'guest' | 'apple' | 'unknown';

/** 登录结果 */
export interface LoginResult {
  success: boolean;
  provider: LoginProvider;
  /** 平台用户标识（openid / uid），游客为本地生成的 id */
  userId: string;
  /** 平台显示名 */
  displayName?: string;
  /** 头像 URL */
  avatarUrl?: string;
  /** 错误信息 */
  error?: string;
}

export interface LoginAdapter {
  /** 是否支持该登录方式 */
  supports(provider: LoginProvider): boolean;
  /** 发起登录 */
  login(provider: LoginProvider): Promise<LoginResult>;
  /** 静默登录（读取已有会话，无则失败） */
  restore(): Promise<LoginResult | null>;
  /** 登出 */
  logout(): Promise<void>;
}

// ── 存储 ──────────────────────────────────────────────────

export interface StorageAdapter {
  read(key: string): string | null;
  write(key: string, value: string): void;
  remove(key: string): void;
}

// ── 排行榜 ────────────────────────────────────────────────

/** 上报的关卡成绩 */
export interface ScoreReport {
  stageId: string;
  score: number;
  stars: number;
  elapsed: number;
  kills: number;
  graze: number;
  shipId: string;
  /** V4.0 F4：幽灵轨迹（可选，随成绩上报） */
  replay?: GhostReplay;
}

/** 榜单条目 */
export interface LeaderboardEntry {
  rank: number;
  userId: string;
  displayName: string;
  avatarUrl?: string;
  score: number;
  stars: number;
  /** 是否是当前玩家 */
  isSelf: boolean;
  /**
   * 是否是好友
   * 好友关系来自平台（微信/QQ），服务端据此标注；
   * 用于「仅看好友」筛选（PRD §11.4）
   */
  friendId?: string;
  /**
   * 幽灵轨迹回放（V4.0 F4）
   * 服务端随 high_score 榜单返回最佳成绩的轨迹，供好友幽灵竞速
   */
  replay?: GhostReplay;
}

/** 榜单类型 */
export type LeaderboardType =
  | 'progress'
  | 'total_score'
  | 'high_score'
  | 'speed_run'
  | 'region'
  | 'endless'; // V6.0 B：无尽生存分榜

export interface LeaderboardAdapter {
  /** 上报成绩（失败时本地缓存，下次联网补传） */
  report(report: ScoreReport): Promise<void>;
  /** 拉取榜单 */
  fetch(
    type: LeaderboardType,
    options?: { stageId?: string; region?: string },
  ): Promise<LeaderboardEntry[]>;
  /** 是否可用（无网络/未登录时降级为本地缓存） */
  isAvailable(): boolean;
}

// ── 分享 ──────────────────────────────────────────────────

export interface ShareAdapter {
  /** 分享成绩卡片 */
  shareImage(imageData: string, title: string): Promise<boolean>;
  /** 分享链接 */
  shareLink(title: string, path: string): Promise<boolean>;
}

// ── 支付 ──────────────────────────────────────────────────

/** 商品信息 */
export interface Product {
  id: string;
  /** 展示名 */
  name: string;
  /** 价格（分） */
  priceCents: number;
  /** 商品类型 */
  kind: 'skin' | 'bundle' | 'consumable' | 'ui' | 'music';
  /** 关联内容 ID */
  contentId: string;
}

export interface PurchaseResult {
  success: boolean;
  productId: string;
  /** 订单号 */
  transactionId?: string;
  error?: string;
}

export interface PaymentAdapter {
  /** 商品列表 */
  listProducts(): Promise<Product[]>;
  /** 发起购买 */
  purchase(product: Product): Promise<PurchaseResult>;
  /** 恢复购买（iOS 必需） */
  restorePurchases(): Promise<PurchaseResult[]>;
}

// ── 设备信息 ──────────────────────────────────────────────

export interface DeviceInfo {
  platform: 'ios' | 'android' | 'wechat_minigame' | 'web' | 'unknown';
  screenWidth: number;
  screenHeight: number;
  /** 安全区上边距（状态栏/刘海） */
  safeAreaTop: number;
  /** 安全区下边距（Home Indicator） */
  safeAreaBottom: number;
  /** 设备性能档位，用于画质自动降级 */
  performanceTier: 'high' | 'medium' | 'low';
}

export interface DeviceAdapter {
  getInfo(): DeviceInfo;
  /** 震动 */
  vibrate(pattern: 'light' | 'medium' | 'heavy'): void;
}

// ── 平台聚合 ──────────────────────────────────────────────

/** 平台能力集合 */
export interface Platform {
  login: LoginAdapter;
  storage: StorageAdapter;
  leaderboard: LeaderboardAdapter;
  share: ShareAdapter;
  payment: PaymentAdapter;
  device: DeviceAdapter;
}

/** 离线降级实现：所有平台能力都退化为本地可用 */
export function createOfflinePlatform(
  storage: StorageAdapter,
  device: DeviceAdapter,
): Platform {
  const noop = async () => false;
  return {
    login: {
      supports: () => true,
      login: async (provider) => ({
        success: true,
        provider: 'guest',
        userId: 'offline-guest',
      }),
      restore: async () => null,
      logout: async () => {},
    },
    storage,
    leaderboard: {
      report: async () => {},
      fetch: async () => [],
      isAvailable: () => false,
    },
    share: {
      shareImage: noop,
      shareLink: noop,
    },
    payment: {
      listProducts: async () => [],
      purchase: async (product) => ({
        success: false,
        productId: product.id,
        error: '当前环境不支持支付',
      }),
      restorePurchases: async () => [],
    },
    device,
  };
}
