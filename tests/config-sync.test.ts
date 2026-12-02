import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import {
  ALL_CONFIG_DATA,
  shipsData,
  enemiesData,
  stagesData,
  difficultyData,
  dropsData,
  economyData,
} from '../src/config/data.ts';

/**
 * 配置数据一致性测试
 *
 * config/*.json 是唯一数据源，src/config/data.ts 由 tools/sync-config.ts 编译生成。
 * 若两者脱节（改了 JSON 忘了重新生成），配置会静默使用旧值 —— 这里强制校验。
 */
const CONFIG_DIR = join(process.cwd(), 'config');

function readJson(file: string): unknown {
  return JSON.parse(readFileSync(join(CONFIG_DIR, file), 'utf8'));
}

describe('配置数据与 JSON 源一致', () => {
  it('ships.json 一致', () => {
    expect(shipsData).toEqual(readJson('ships.json'));
  });

  it('enemies.json 一致', () => {
    expect(enemiesData).toEqual(readJson('enemies.json'));
  });

  it('stages.json 一致', () => {
    expect(stagesData).toEqual(readJson('stages.json'));
  });

  it('difficulty.json 一致', () => {
    expect(difficultyData).toEqual(readJson('difficulty.json'));
  });

  it('drops.json 一致', () => {
    expect(dropsData).toEqual(readJson('drops.json'));
  });

  it('economy.json 一致', () => {
    expect(economyData).toEqual(readJson('economy.json'));
  });

  it('ALL_CONFIG_DATA 覆盖 config/ 下的全部配置表', () => {
    const files = readdirSync(CONFIG_DIR).filter((f) => f.endsWith('.json')).sort();
    expect(Object.keys(ALL_CONFIG_DATA).sort()).toEqual(files);
    for (const key of Object.keys(ALL_CONFIG_DATA)) {
      expect(ALL_CONFIG_DATA[key as keyof typeof ALL_CONFIG_DATA]).toEqual(
        readJson(key),
      );
    }
  });
});
