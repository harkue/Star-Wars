/**
 * Cocos 音频播放器
 * 实现 src/audio/manager.ts 的 AudioPlayer 契约。
 *
 * PRD §9：音频分为音乐 / 音效 / 警报三类，音量独立可调；
 * 引擎音随速度与机动动态变化。
 */
import { _decorator, Component, AudioSource, AudioClip, resources } from 'cc';
import type { AudioPlayer, BgmId, SfxId } from '../../../src/audio/manager.ts';

const { ccclass, property } = _decorator;

@ccclass('CocosAudioPlayer')
export class CocosAudioPlayer extends Component implements AudioPlayer {
  // ── 音频源 ──
  @property(AudioSource) bgmSource: AudioSource | null = null;
  @property(AudioSource) sfxSource: AudioSource | null = null;
  @property(AudioSource) engineSource: AudioSource | null = null;

  // ── 资源缓存 ──
  private readonly sfxClips = new Map<string, AudioClip>();
  private readonly bgmClips = new Map<string, AudioClip>();

  /** 资源加载根路径 */
  private readonly root = 'audio';

  // ── AudioPlayer 契约实现 ──

  playSfx(id: SfxId, volumeScale = 1): void {
    const source = this.sfxSource;
    if (!source) return;
    const clip = this.getSfxClip(id);
    if (!clip) return;
    source.playOneShot(clip, volumeScale);
  }

  playBgm(id: BgmId, volumeScale = 1): void {
    const source = this.bgmSource;
    if (!source) return;
    const clip = this.getBgmClip(id);
    if (!clip) return;
    source.clip = clip;
    source.volume = volumeScale;
    source.loop = true;
    source.play();
  }

  stopBgm(): void {
    this.bgmSource?.stop();
  }

  setEngineLoop(active: boolean, intensity = 1): void {
    const source = this.engineSource;
    if (!source) return;
    if (!active) {
      source.stop();
      return;
    }
    if (!source.clip) {
      const clip = this.getSfxClip('engine_falcon_loop' as SfxId);
      if (!clip) return;
      source.clip = clip;
      source.loop = true;
    }
    // 音量随机动强度变化（PRD §9）
    source.volume = Math.max(0, Math.min(1, 0.4 + intensity * 0.6));
    if (!source.playing) source.play();
  }

  // ── 资源加载 ──

  private getSfxClip(id: string): AudioClip | null {
    const cached = this.sfxClips.get(id);
    if (cached) return cached;
    const clip = this.loadClip(`${this.root}/${resolveSfxFileName(id)}`);
    if (clip) this.sfxClips.set(id, clip);
    return clip;
  }

  private getBgmClip(id: string): AudioClip | null {
    const cached = this.bgmClips.get(id);
    if (cached) return cached;
    const clip = this.loadClip(`${this.root}/bgm_${id}`);
    if (clip) this.bgmClips.set(id, clip);
    return clip;
  }

  /**
   * 加载音频资源
   * 音频属于「低频加载」资源，PRD §7.3 要求走分包，
   * 这里用 resources 加载作为 MVP 方案，正式版应改为 bundle。
   */
  private loadClip(path: string): AudioClip | null {
    // Cocos 的 resources.load 需要完整路径（不带扩展名）
    const parts = path.split('/');
    const name = parts.pop()!;
    const folder = parts.join('/');
    try {
      const assets = resources.getAllWithPath(`${folder}/${name}`);
      for (const asset of assets) {
        if (asset instanceof AudioClip) return asset;
      }
    } catch {
      // 资源不存在
    }
    return null;
  }

  /** 预加载常用音效，避免战斗中首次播放的延迟 */
  preload(ids: string[]): void {
    for (const id of ids) this.getSfxClip(id);
  }
}

/**
 * 音效 ID → 资源文件名
 *
 * 逻辑层的 SfxId 是短 ID（如 `ui_click`），资源文件名遵循
 * PRD §9.1 的 `sfx_类别_对象_序号` 规范，此处做映射。
 */
export function resolveSfxFileName(id: string): string {
  if (id.startsWith('engine_')) return id;
  if (id.startsWith('star_')) return `sfx_${id}`;
  // 已带前缀的直接用
  if (id.startsWith('sfx_')) return id;
  // 其余按类别补前缀与序号
  return `sfx_${id}.01`;
}
