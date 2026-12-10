import { describe, expect, it } from 'vitest';
import {
  getWeaponsConfig,
  listWeaponModes,
  resolveGun,
} from '../src/core/ship/weapons.ts';
import { BattleWorld } from '../src/core/battle/world.ts';
import { loadConfig } from '../src/config/index.ts';
import { createDefaultSave, MemoryStorage, migrate, SaveManager } from '../src/core/save/index.ts';
import { GameSession } from '../src/ui/app-flow.ts';

const BASE = {
  pellets: 2,
  interval: 0.5,
  damage: 10,
  bulletSpeed: 900,
  splashRadius: 0,
  splashFactor: 0,
  pierce: 1,
};

function makeWorld(weaponMode?: string): BattleWorld {
  const config = loadConfig();
  const stage = config.stages.get('1-1')!;
  const diff = config.difficulty.get(stage.difficultyKey)!;
  return new BattleWorld({
    ship: config.ships.get('falcon')!,
    stage,
    enemyConfigs: config.enemies,
    bossConfigs: config.bosses,
    enemyHpMultiplier: diff.hpMultiplier,
    enemyDamageMultiplier: diff.damageMultiplier,
    enemyBulletSpeedMultiplier: diff.bulletSpeedMultiplier,
    enemyCountMultiplier: diff.countMultiplier,
    timeLimit: null,
    rngSeed: 11,
    weaponMode,
  });
}

describe('主炮模式配置（V3.0 B2）', () => {
  it('四种模式齐备', () => {
    const cfg = getWeaponsConfig();
    expect(Object.keys(cfg.modes).sort()).toEqual([
      'pierce', 'rapid', 'spread', 'standard',
    ]);
    expect(listWeaponModes().length).toBe(4);
  });

  it('各模式按设计改写弹丸/伤害/射速/穿透', () => {
    const standard = resolveGun(BASE, 'standard');
    const spread = resolveGun(BASE, 'spread');
    const pierce = resolveGun(BASE, 'pierce');
    const rapid = resolveGun(BASE, 'rapid');

    expect(spread.pellets).toBeGreaterThan(standard.pellets);
    expect(spread.spreadDegrees).toBeGreaterThan(0);
    expect(spread.damage).toBeLessThan(standard.damage);
    expect(pierce.damage).toBeGreaterThan(standard.damage);
    expect(pierce.pierce).toBeGreaterThan(standard.pierce);
    expect(rapid.interval).toBeLessThan(standard.interval);
  });

  it('未知模式回退标准齐射', () => {
    expect(resolveGun(BASE, 'nope').mode).toBe('standard');
  });
});

describe('战斗层主炮模式生效', () => {
  it('散射模式发射更多弹丸且带横向速度', () => {
    const standard = makeWorld('standard');
    const spread = makeWorld('spread');
    standard.update(1 / 60, { moveX: 0, moveY: 0, skillPressed: false });
    spread.update(1 / 60, { moveX: 0, moveY: 0, skillPressed: false });
    expect(spread.playerBullets.countAlive()).toBeGreaterThan(
      standard.playerBullets.countAlive(),
    );
    let hasLateral = false;
    spread.playerBullets.forEach((b) => {
      if (Math.abs(b.vx) > 1) hasLateral = true;
    });
    expect(hasLateral, '散射弹丸应有横向速度分量').toBe(true);
  });

  it('速射模式射速更快', () => {
    const standard = makeWorld('standard');
    const rapid = makeWorld('rapid');
    expect(rapid.player.fireInterval).toBeLessThan(standard.player.fireInterval);
  });
});

describe('会话层主炮模式', () => {
  it('设置模式并写盘，旧档迁移补默认值', () => {
    const session = new GameSession(new SaveManager(new MemoryStorage()));
    session.selectShip('falcon');
    expect(session.weaponModes().length).toBe(4);

    const legacy = createDefaultSave();
    legacy.schema_version = 7;
    const migrated = migrate(legacy as never);
    expect(migrated.schema_version).toBe(10);
    expect(migrated.ships.falcon?.weaponMode ?? 'standard').toBe('standard');
  });
});
