/**
 * 音频管理
 * PRD §9 音频；PRD §9.1 音频资源清单。
 *
 * 本模块定义音频的逻辑接口与播放策略，不依赖具体引擎 API。
 * Cocos 侧实现 AudioSource 绑定即可。
 */
import type { SaveSettings } from '../core/save/index.ts';

/** 音频类别 */
export type AudioCategory = 'music' | 'sfx' | 'alarm';

/** 音效标识（对齐 PRD §9.1 清单） */
export type SfxId =
  // 玩家武器
  | 'player_shot'
  | 'player_missile'
  | 'player_skill'
  // 敌人
  | 'enemy_spawn'
  | 'enemy_shot'
  | 'enemy_hit'
  | 'enemy_death'
  // 爆炸
  | 'explode_small'
  | 'explode_mid'
  | 'explode_boss'
  // UI
  | 'ui_click'
  | 'ui_confirm'
  | 'ui_cancel'
  | 'ui_error'
  | 'ui_reward'
  // 系统
  | 'pickup'
  | 'alarm'
  | 'star_1'
  | 'star_2'
  | 'star_3'
  | 'upgrade';

/** BGM 标识 */
export type BgmId =
  | 'solar_battle'
  | 'solar_explore'
  | 'solar_result'
  | 'near_battle'
  | 'near_explore'
  | 'near_result'
  | 'galaxy_battle'
  | 'galaxy_explore'
  | 'galaxy_result'
  | 'void_battle'
  | 'void_explore'
  | 'void_result'
  | 'menu'
  | 'shop'
  | 'ranking';

/** 音频播放器接口（由表现层实现） */
export interface AudioPlayer {
  playSfx(id: SfxId, volumeScale?: number): void;
  playBgm(id: BgmId, volumeScale?: number): void;
  stopBgm(): void;
  /** 引擎循环音（随速度变化） */
  setEngineLoop(active: boolean, intensity?: number): void;
}

/**
 * 音效播放频率限制
 * 同一音效在极短时间内重复播放会显得嘈杂并占用性能。
 */
const SFX_COOLDOWN_MS: Partial<Record<SfxId, number>> = {
  player_shot: 60,
  enemy_shot: 80,
  enemy_hit: 50,
  ui_click: 40,
};

/** 音效冷却配置 */
export interface AudioThrottleConfig {
  /** 同类音效最小间隔（毫秒） */
  minIntervalMs: number;
  /** 同一帧内最多播放的同类音效数 */
  maxPerFrame: number;
}

export class AudioManager {
  private player: AudioPlayer | null = null;
  private settings: SaveSettings;
  private readonly lastPlayed = new Map<SfxId, number>();
  private frameCounts = new Map<SfxId, number>();
  private currentBgm: BgmId | null = null;
  private readonly throttle: AudioThrottleConfig;

  constructor(
    settings: SaveSettings,
    throttle: AudioThrottleConfig = {
      minIntervalMs: 40,
      maxPerFrame: 3,
    },
  ) {
    this.settings = settings;
    this.throttle = throttle;
  }

  /** 绑定表现层的播放器 */
  attach(player: AudioPlayer): void {
    this.player = player;
  }

  /** 更新设置（音量、震动等） */
  updateSettings(settings: SaveSettings): void {
    this.settings = settings;
  }

  /** 每帧开始时调用，重置频率计数 */
  beginFrame(): void {
    this.frameCounts.clear();
  }

  /** 播放音效 */
  play(id: SfxId, volumeScale = 1): void {
    if (!this.player) return;

    // 同类音效的每帧上限
    const count = this.frameCounts.get(id) ?? 0;
    if (count >= this.throttle.maxPerFrame) return;

    // 最小间隔限制
    const now = Date.now();
    const minInterval = SFX_COOLDOWN_MS[id] ?? this.throttle.minIntervalMs;
    const last = this.lastPlayed.get(id) ?? 0;
    if (now - last < minInterval) return;

    this.lastPlayed.set(id, now);
    this.frameCounts.set(id, count + 1);

    const volume = this.volumeFor('sfx') * volumeScale;
    if (volume <= 0) return;
    this.player.playSfx(id, volume);
  }

  /** 播放背景音乐 */
  playBgm(id: BgmId, volumeScale = 1): void {
    if (!this.player) return;
    if (this.currentBgm === id) return;
    this.currentBgm = id;
    const volume = this.volumeFor('music') * volumeScale;
    this.player.playBgm(id, volume);
  }

  /** 停止背景音乐 */
  stopBgm(): void {
    this.currentBgm = null;
    this.player?.stopBgm();
  }

  /** 当前 BGM */
  get bgm(): BgmId | null {
    return this.currentBgm;
  }

  /** 引擎循环音开关 */
  setEngine(active: boolean, intensity = 1): void {
    this.player?.setEngineLoop(active, intensity);
  }

  /** 分类音量 */
  private volumeFor(category: AudioCategory): number {
    switch (category) {
      case 'music':
        return this.settings.musicVolume;
      case 'alarm':
        return this.settings.alarmVolume;
      case 'sfx':
      default:
        return this.settings.sfxVolume;
    }
  }
}

/**
 * 关卡 BGM 映射
 * 依据关卡所属星域选择战斗 BGM
 */
export function bgmForStage(stageId: string): BgmId {
  if (stageId.startsWith('1-')) return 'solar_battle';
  if (stageId.startsWith('near-')) return 'near_battle';
  if (stageId.startsWith('galaxy-')) return 'galaxy_battle';
  if (stageId.startsWith('void-') || stageId.startsWith('beyond-')) return 'void_battle';
  return 'solar_battle';
}

/** 结算界面 BGM */
export function bgmForResult(region: string): BgmId {
  switch (region) {
    case 'near':
      return 'near_result';
    case 'galaxy':
      return 'galaxy_result';
    case 'void':
    case 'beyond': // V7.0：界外复用深空 BGM（专属音频随美术批次接入）
      return 'void_result';
    default:
      return 'solar_result';
  }
}
