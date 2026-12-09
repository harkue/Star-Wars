import { describe, expect, it } from 'vitest';
import { resolvePlayerImagePath, resolvePlayerImage } from '../src/ui/player-image.ts';
import type { SaveData } from '../src/core/save/index.ts';
import type { SkinConfig } from '../src/core/shop/index.ts';

const DEFAULT_FALCON = 'resources/ships/player_falcon_battle_01';
const SKIN_BLUE = 'resources/ships/player_falcon_blue_01';
const DEFAULT_ANVIL = 'resources/ships/player_anvil_battle_01';

const SKINS: SkinConfig[] = [
  { id: 'falcon_classic', shipId: 'falcon', image: 'player_falcon_battle_01' },
  { id: 'falcon_blue_white', shipId: 'falcon', image: 'player_falcon_blue_01' },
  { id: 'anvil_steel', shipId: 'anvil', image: 'player_anvil_steel_01' },
] as SkinConfig[];

function ships(
  falcon: Partial<SaveData['ships'][string]>,
): SaveData['ships'] {
  return {
    falcon: {
      unlocked: true,
      equippedSkin: 'default',
      modules: [],
      level: 1,
      breakthrough: 0,
      weaponMode: 'standard',
      ...falcon,
    },
  } as SaveData['ships'];
}

describe('玩家贴图路径解析（#53 皮肤渲染回归）', () => {
  it('已装备皮肤且属于该舰 → 皮肤贴图', () => {
    const s = ships({ equippedSkin: 'falcon_blue_white' });
    expect(resolvePlayerImagePath(s, SKINS, 'falcon')).toBe(SKIN_BLUE);
  });

  it('equippedSkin 为 default → 默认战斗涂装', () => {
    const s = ships({ equippedSkin: 'default' });
    expect(resolvePlayerImagePath(s, SKINS, 'falcon')).toBe(DEFAULT_FALCON);
  });

  it('未记录舰船 → 默认战斗涂装', () => {
    expect(resolvePlayerImagePath({}, SKINS, 'falcon')).toBe(DEFAULT_FALCON);
  });

  it('equippedSkin 是未知 ID → 回退默认涂装', () => {
    const s = ships({ equippedSkin: 'no_such_skin' });
    expect(resolvePlayerImagePath(s, SKINS, 'falcon')).toBe(DEFAULT_FALCON);
  });

  it('equippedSkin 属于其他舰型 → 回退默认涂装（防跨舰皮肤）', () => {
    const s = ships({ equippedSkin: 'anvil_steel' });
    expect(resolvePlayerImagePath(s, SKINS, 'falcon')).toBe(DEFAULT_FALCON);
    const anvil = { anvil: { unlocked: true, equippedSkin: 'anvil_steel', modules: [], level: 1, breakthrough: 0, weaponMode: 'standard' } } as SaveData['ships'];
    expect(resolvePlayerImagePath(anvil, SKINS, 'anvil')).toBe(
      'resources/ships/player_anvil_steel_01',
    );
  });
});

describe('皮肤贴图缺失时的渲染回退（#53）', () => {
  const both = new Map<string, string>([
    [SKIN_BLUE, 'skin-img'],
    [DEFAULT_FALCON, 'default-img'],
  ]);
  const onlyDefault = new Map<string, string>([[DEFAULT_FALCON, 'default-img']]);

  it('皮肤贴图已加载 → 使用皮肤贴图', () => {
    const s = ships({ equippedSkin: 'falcon_blue_white' });
    expect(resolvePlayerImage(s, SKINS, 'falcon', both)).toBe('skin-img');
  });

  it('皮肤贴图缺失（加载失败）→ 回退默认涂装贴图', () => {
    const s = ships({ equippedSkin: 'falcon_blue_white' });
    expect(resolvePlayerImage(s, SKINS, 'falcon', onlyDefault)).toBe('default-img');
  });

  it('默认涂装也缺失 → 返回 undefined（由渲染层画占位色块）', () => {
    const s = ships({ equippedSkin: 'falcon_blue_white' });
    expect(resolvePlayerImage(s, SKINS, 'falcon', new Map())).toBeUndefined();
  });

  it('未装备皮肤 → 直接使用默认涂装贴图', () => {
    const s = ships({});
    expect(resolvePlayerImage(s, SKINS, 'falcon', onlyDefault)).toBe('default-img');
  });

  it('资源不足的舰型也走同样回退（舰船坞图标场景）', () => {
    expect(resolvePlayerImage({}, SKINS, 'anvil', new Map<string, string>([
      ['resources/ships/player_anvil_battle_01', 'anvil-default'],
    ]))).toBe('anvil-default');
    expect(resolvePlayerImagePath({}, SKINS, 'anvil')).toBe(DEFAULT_ANVIL);
  });
});
