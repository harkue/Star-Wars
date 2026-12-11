import { describe, expect, it } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { loadConfig } from '../src/config/index.ts';

/**
 * 配置 ↔ 美术资源一致性（回归：enemy_elite_boss_core_01.png 曾缺失导致 404）
 *
 * 逻辑层按 ASSET_PATHS 约定（resources/ships/enemy_{id}_{variant}_01）拼贴图路径，
 * 配置里登记的每个单位都必须有对应文件，否则运行时 404（Web 静默 null、Cocos 空贴图）。
 */
const ROOT = join(__dirname, '..');

describe('配置单位贴图资源覆盖', () => {
  const config = loadConfig();

  it('所有敌舰贴图文件存在', () => {
    const missing: string[] = [];
    for (const enemy of config.enemies.values()) {
      const variant = (enemy as { assetVariant?: string }).assetVariant ?? 'common';
      const path = `assets/resources/ships/enemy_${enemy.id}_${variant}_01.png`;
      if (!existsSync(join(ROOT, path))) missing.push(path);
    }
    expect(missing, `缺失贴图: ${missing.join(', ')}`).toEqual([]);
  });

  it('所有玩家舰战斗贴图文件存在', () => {
    const missing: string[] = [];
    for (const ship of config.ships.values()) {
      const path = `assets/resources/ships/player_${ship.id}_battle_01.png`;
      if (!existsSync(join(ROOT, path))) missing.push(path);
    }
    expect(missing, `缺失贴图: ${missing.join(', ')}`).toEqual([]);
  });

  it('Boss 贴图文件存在', () => {
    const missing: string[] = [];
    for (const boss of config.bosses.values()) {
      const path = `assets/resources/ships/boss_${boss.id}_hive_01.png`;
      if (!existsSync(join(ROOT, path))) missing.push(path);
    }
    expect(missing, `缺失贴图: ${missing.join(', ')}`).toEqual([]);
  });

  it('elite_boss（精英中枢）专属贴图存在且与 elite 区分', () => {
    // 精英中枢是独立单位（1200 HP，stages.json 多关卡出场），
    // 不能复用 elite 的贴图文件名——曾因缺失导致双端 404
    expect(existsSync(join(ROOT, 'assets/resources/ships/enemy_elite_boss_core_01.png'))).toBe(true);
    // 文件内容必须与 elite 不同（专属衍生贴图：船体放大 + 警示光环 + 中枢核心）
    const elite = readFileSync(join(ROOT, 'assets/resources/ships/enemy_elite_core_01.png'));
    const boss = readFileSync(join(ROOT, 'assets/resources/ships/enemy_elite_boss_core_01.png'));
    expect(boss.equals(elite)).toBe(false);
  });
});
