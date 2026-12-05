import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ASSET_PATHS, SFX_FILE_NAMES } from '../src/ui/cocos-contract.ts';
import { loadConfig } from '../src/config/index.ts';

/**
 * 资源路径契约测试
 *
 * 资源路径是「约定」而非「引用」，拼错不会报错，只会在运行时静默加载失败。
 * 这里把 ASSET_PATHS 的每条约定都与真实文件核对。
 */
const RES_ROOT = join(process.cwd(), 'assets', 'resources');

function filesIn(dir: string): Set<string> {
  const full = join(RES_ROOT, dir);
  const set = new Set<string>();
  if (!existsSync(full)) return set;
  for (const f of readdirSync(full)) {
    if (statSync(join(full, f)).isFile()) set.add(f);
  }
  return set;
}

function resolveFile(path: string): string | null {
  const rel = path.replace(/^resources\//, '');
  const dir = rel.includes('/') ? rel.slice(0, rel.lastIndexOf('/')) : '';
  const stem = rel.includes('/') ? rel.slice(rel.lastIndexOf('/') + 1) : rel;
  const files = filesIn(dir);
  for (const ext of ['.png', '.jpg', '.jpeg', '.webp', '.ogg', '.wav']) {
    if (files.has(`${stem}${ext}`)) return `${stem}${ext}`;
  }
  return null;
}

const config = loadConfig();

describe('MVP 资源路径契约（PRD §15）', () => {
  it('MVP 玩家舰（猎隼/铁砧）贴图存在', () => {
    for (const shipId of ['falcon', 'anvil']) {
      const path = ASSET_PATHS.playerShip(shipId, 'battle');
      expect(resolveFile(path), `缺失: ${path}`).not.toBeNull();
    }
  });

  it('商店皮肤 image 均映射到真实贴图', () => {
    const skins = config.shop.skins as { id: string; image: string }[];
    expect(skins.length).toBeGreaterThan(0);
    for (const skin of skins) {
      const path = ASSET_PATHS.playerSkin(skin.image);
      expect(resolveFile(path), `缺失: ${skin.id} → ${path}`).not.toBeNull();
    }
  });

  it('MVP 5 种敌舰贴图存在', () => {
    for (const enemyId of ['scout', 'interceptor', 'striker', 'turret', 'swarmling']) {
      const enemy = config.enemies.get(enemyId)! as { assetVariant?: string };
      const path = ASSET_PATHS.enemyShip(enemyId, enemy.assetVariant ?? 'common');
      expect(resolveFile(path), `缺失: ${path}`).not.toBeNull();
    }
  });

  it('MVP Boss（母巢 Seraph）贴图存在', () => {
    const path = ASSET_PATHS.boss('seraph', 'hive');
    expect(resolveFile(path), `缺失: ${path}`).not.toBeNull();
  });

  it('弹幕贴图存在', () => {
    for (const id of ['player_laser', 'enemy_direct', 'enemy_spread', 'player_missile']) {
      const path = ASSET_PATHS.bullet(id);
      expect(resolveFile(path), `缺失: ${path}`).not.toBeNull();
    }
  });

  it('拾取物贴图存在', () => {
    for (const id of ['energy', 'coin']) {
      const path = ASSET_PATHS.pickup(id);
      expect(resolveFile(path), `缺失: ${path}`).not.toBeNull();
    }
  });

  it('全部配置背景存在（每地点 × 三层）', () => {
    const locations = new Set(
      [...config.stages.values()].map((stage) => stage.backgroundLocation),
    );
    expect(locations).toEqual(
      new Set(['venus', 'asteroid', 'jupiter', 'neptune', 'centauri', 'cygnus', 'orion']),
    );
    for (const location of locations) {
      for (const layer of ['far', 'mid', 'near']) {
        const path = ASSET_PATHS.background(location, layer);
        expect(resolveFile(path), `缺失: ${path}`).not.toBeNull();
      }
    }
  });

  it('UI 与图标资源存在', () => {
    const uiList: [string, string][] = [
      ['logo', 'main'],
      ['button', 'default'],
      ['panel', 'default'],
      ['hpbar', 'default'],
      ['battle', 'hud'],
      ['main_menu', 'bg'],
      ['stage_map', 'bg'],
      ['shipyard', 'bg'],
      ['result', 'bg'],
    ];
    for (const [id, variant] of uiList) {
      const path = ASSET_PATHS.ui(id, variant);
      expect(resolveFile(path), `缺失: ${path}`).not.toBeNull();
    }

    for (const id of ['hp', 'shield', 'coin', 'alloy', 'crystal', 'skill', 'star', 'objective', 'ammo']) {
      const path = ASSET_PATHS.icon(id);
      expect(resolveFile(path), `缺失: ${path}`).not.toBeNull();
    }
  });

  it('全部音效与 BGM 存在', () => {
    for (const [id, fileName] of Object.entries(SFX_FILE_NAMES)) {
      const path = ASSET_PATHS.audio(fileName);
      expect(resolveFile(path), `缺失: ${id} → ${path}`).not.toBeNull();
    }
    for (const bgm of ['bgm_solar_battle', 'bgm_solar_result']) {
      const path = ASSET_PATHS.audio(bgm);
      expect(resolveFile(path), `缺失: ${path}`).not.toBeNull();
    }
  });
});

describe('资源路径生成规则', () => {
  it('所有路径都带 _01 序号后缀（PRD §7.4 规范）', () => {
    const paths = [
      ASSET_PATHS.playerShip('falcon', 'battle'),
      ASSET_PATHS.enemyShip('scout', 'common'),
      ASSET_PATHS.boss('seraph', 'hive'),
      ASSET_PATHS.bullet('player_laser'),
      ASSET_PATHS.effect('explode_small'),
      ASSET_PATHS.pickup('energy'),
      ASSET_PATHS.background('venus', 'far'),
      ASSET_PATHS.ui('logo', 'main'),
      ASSET_PATHS.icon('hp'),
    ];
    for (const p of paths) {
      expect(p, `${p} 缺少序号后缀`).toMatch(/_01$/);
    }
  });

  it('资源目录按类别划分（PRD §7.6）', () => {
    expect(ASSET_PATHS.playerShip('falcon')).toContain('resources/ships/');
    expect(ASSET_PATHS.bullet('player_laser')).toContain('resources/bullets/');
    expect(ASSET_PATHS.effect('explode_small')).toContain('resources/effects/');
    expect(ASSET_PATHS.pickup('energy')).toContain('resources/pickups/');
    expect(ASSET_PATHS.background('venus', 'far')).toContain('resources/backgrounds/');
    expect(ASSET_PATHS.ui('logo')).toContain('resources/ui/');
    expect(ASSET_PATHS.icon('hp')).toContain('resources/ui/');
    expect(ASSET_PATHS.audio('bgm_solar_battle')).toContain('resources/audio/');
  });
});
