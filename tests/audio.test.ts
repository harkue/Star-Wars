import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { SFX_FILE_NAMES } from '../src/ui/cocos-contract.ts';
import type { SfxId } from '../src/audio/manager.ts';

const AUDIO_DIR = join(process.cwd(), 'assets', 'resources', 'audio');

/**
 * 音频资源一致性测试
 *
 * 逻辑层的 SfxId（短 ID）与资源文件名（PRD §9.1 规范）之间的映射
 * 极易在新增音效时漏改，这里做强制校验：
 * - 每个 SfxId 都能解析出资源文件名
 * - 该文件真实存在于 resources/audio/ 下
 * - 反向：每个音效资源都被某个 SfxId 引用（防止孤儿资源）
 */
describe('音频资源与逻辑 ID 的一致性', () => {
  const files = existsSync(AUDIO_DIR)
    ? readdirSync(AUDIO_DIR).filter((f) => f.endsWith('.ogg'))
    : [];

  it('资源目录存在且有音频', () => {
    expect(existsSync(AUDIO_DIR)).toBe(true);
    expect(files.length).toBeGreaterThan(0);
  });

  it('每个已登记的音效都有对应文件', () => {
    const missing: string[] = [];
    for (const [id, fileName] of Object.entries(SFX_FILE_NAMES)) {
      if (!files.includes(`${fileName}.ogg`)) missing.push(`${id} → ${fileName}.ogg`);
    }
    expect(missing).toEqual([]);
  });

  it('音效资源命名符合 sfx_类别_对象_序号 规范', () => {
    // 类别、对象、序号各段可含下划线（如 sfx_ui_error.01）
    const invalid = files.filter(
      (f) =>
        f.startsWith('sfx_') &&
        !/^sfx_[a-z][a-z0-9_]*\.01?\.ogg$|^sfx_[a-z][a-z0-9_]*_[0-9]+\.ogg$/.test(f),
    );
    expect(invalid).toEqual([]);
  });

  it('BGM 命名符合 bgm_星域_用途 规范', () => {
    const bgms = files.filter((f) => f.startsWith('bgm_'));
    expect(bgms.length).toBeGreaterThan(0);
    for (const f of bgms) {
      expect(f).toMatch(/^bgm_[a-z]+_[a-z]+\.ogg$/);
    }
  });

  it('引擎音存在且为循环音', () => {
    const engines = files.filter((f) => f.startsWith('engine_'));
    expect(engines.length).toBeGreaterThan(0);
    for (const f of engines) {
      expect(f).toMatch(/^engine_[a-z]+_loop\.ogg$/);
    }
  });

  it('没有孤儿音效资源（每个 sfx_ 文件都被引用）', () => {
    const referenced = new Set(Object.values(SFX_FILE_NAMES));
    const orphans = files.filter(
      (f) => f.startsWith('sfx_') && !referenced.has(f.replace('.ogg', '')),
    );
    expect(orphans).toEqual([]);
  });
});

describe('音频播放策略（PRD §9.1）', () => {
  it('SfxId 集合覆盖核心音效需求', () => {
    // MVP 要求：主炮 / 命中 / 爆炸 / 拾取
    const required: SfxId[] = [
      'player_shot',
      'enemy_hit',
      'explode_small',
      'explode_mid',
      'pickup',
    ];
    for (const id of required) {
      expect(SFX_FILE_NAMES[id]).toBeDefined();
    }
  });

  it('UI 音效齐备', () => {
    for (const id of ['ui_click', 'ui_confirm', 'ui_cancel', 'ui_error', 'ui_reward'] as SfxId[]) {
      expect(SFX_FILE_NAMES[id]).toBeDefined();
    }
  });

  it('星级音效有 3 档', () => {
    expect(SFX_FILE_NAMES.star_1).toBeDefined();
    expect(SFX_FILE_NAMES.star_2).toBeDefined();
    expect(SFX_FILE_NAMES.star_3).toBeDefined();
  });
});
