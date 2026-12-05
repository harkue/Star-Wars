/**
 * 玩家舰船贴图路径解析（#51/#53）
 *
 * 纯函数、无 DOM 依赖，便于单测覆盖：
 * - 已装备皮肤（属于该舰）→ 皮肤贴图
 * - 未装备 / 'default' / 未知 ID / 跨舰皮肤 → 默认战斗涂装
 * - 皮肤贴图资源缺失时渲染层回退默认涂装
 */
import { ASSET_PATHS } from '../src/ui/cocos-contract.ts';
import type { ShipId } from '../src/core/types.ts';
import type { SaveData } from '../src/core/save/index.ts';
import type { SkinConfig } from '../src/core/shop/index.ts';

type ShipMap = SaveData['ships'];

/** 计算当前舰船应使用的贴图路径（皮肤优先，回退默认涂装） */
export function resolvePlayerImagePath(
  ships: ShipMap,
  skins: SkinConfig[],
  shipId: ShipId,
): string {
  const skinId = ships[shipId]?.equippedSkin;
  const skin =
    skinId && skinId !== 'default'
      ? skins.find((s) => s.id === skinId)
      : undefined;
  if (skin && skin.shipId === shipId) return ASSET_PATHS.playerSkin(skin.image);
  return ASSET_PATHS.playerShip(shipId, 'battle');
}

/**
 * 战斗渲染取图：按解析出的路径查已加载资源，
 * 皮肤贴图加载失败（缺资源）时回退默认涂装贴图。
 */
export function resolvePlayerImage<T>(
  ships: ShipMap,
  skins: SkinConfig[],
  shipId: ShipId,
  images: ReadonlyMap<string, T>,
): T | undefined {
  const skinPath = resolvePlayerImagePath(ships, skins, shipId);
  const fallbackPath = ASSET_PATHS.playerShip(shipId, 'battle');
  return images.get(skinPath) ?? images.get(fallbackPath);
}
