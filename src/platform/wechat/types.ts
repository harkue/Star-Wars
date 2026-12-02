/**
 * 微信小游戏 API 类型声明
 * 仅声明本项目实际使用到的接口，避免引入完整 SDK 类型包。
 *
 * 参考：微信小游戏文档 https://developers.weixin.qq.com/minigame/dev/api/
 */

/** 登录结果 */
export interface WxLoginResult {
  code: string;
  errMsg: string;
}

/** 用户信息 */
export interface WxUserInfo {
  openId: string;
  unionId?: string;
  nickname?: string;
  avatarUrl?: string;
}

/** 支付参数 */
export interface WxMidasPaymentParams {
  mode: 'short_series_coin';
  env: number;
  mchId: string;
  appId: string;
  openId: string;
  /** 平台下发的支付流水号 */
  platformOrder: string;
  /** 商户订单号 */
  outTradeNo: string;
  /** 商品描述 */
  description: string;
  /** 金额（元） */
  price: number;
  currency: 'CNY';
  attach?: string;
  success?: () => void;
  fail?: (err: { errMsg: string }) => void;
  complete?: () => void;
}

/** 请求配置 */
export interface WxRequestOptions {
  url: string;
  data?: unknown;
  method?: 'GET' | 'POST';
  header?: Record<string, string>;
  timeout?: number;
  success?: (res: { data: unknown; statusCode: number }) => void;
  fail?: (err: { errMsg: string }) => void;
}

/** 音频上下文 */
export interface WxAudioContext {
  src: string;
  loop: boolean;
  volume: number;
  rate: number;
  autoplay: boolean;
  play(): void;
  stop(): void;
  pause(): void;
  seek(position: number): void;
  destroy(): void;
  onError(cb: (err: { errMsg: string }) => void): void;
}

/** 微信小游戏全局对象 */
export interface WxGame {
  login(options: {
    success?: (res: WxLoginResult) => void;
    fail?: (err: { errMsg: string }) => void;
  }): void;

  getUserInfo(options: {
    success?: (res: { userInfo: WxUserInfo }) => void;
    fail?: (err: { errMsg: string }) => void;
  }): void;

  getStorageSync(key: string): string;
  setStorageSync(key: string, value: string): void;
  removeStorageSync(key: string): void;

  request(options: WxRequestOptions): void;

  shareAppMessage(options: {
    title: string;
    imageUrl?: string;
    query?: string;
    success?: () => void;
    fail?: (err: { errMsg: string }) => void;
  }): void;

  createInnerAudioContext(): WxAudioContext;

  requestMidasPayment(options: WxMidasPaymentParams): void;

  getSystemInfoSync(): {
    platform: string;
    screenWidth: number;
    screenHeight: number;
    safeArea?: { top: number; bottom: number; left: number; right: number };
    benchmarkLevel?: number;
    model?: string;
    system?: string;
  };

  vibrateShort(options?: { type?: 'heavy' | 'medium' | 'light' }): void;
  vibrateLong(options?: { type?: 'heavy' | 'medium' | 'light' }): void;

  /** 开放数据域（排行榜） */
  getOpenDataContext?(): { postMessage(msg: object): void } | null;

  /** 激励视频广告 */
  createRewardedVideoAd?(options: { adUnitId: string }): {
    load(): Promise<void>;
    show(): Promise<void>;
    onClose(cb: (res: { isEnded: boolean }) => void): void;
  };

  /** 小游戏信息 */
  getAccountInfoSync?(): { miniProgram: { appId: string; envVersion: string } };
}

/** 全局 wx 对象 */
declare global {
  const wx: WxGame;
}

export {};
