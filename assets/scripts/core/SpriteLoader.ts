/**
 * SpriteFrame 加载器（带缓存）
 *
 * ASSET_PATHS 返回 `resources/xxx` 形式的契约路径，
 * Cocos resources.load 的入参是相对 resources 目录的路径（不含前缀）。
 */
import { resources, SpriteFrame } from 'cc';
import type { SaveData } from '../../../src/core/save/index.ts';
import { ASSET_PATHS } from '../../../src/ui/cocos-contract.ts';
import { resolvePlayerImagePath } from '../../../src/ui/player-image.ts';
import { getShopConfig } from '../../../src/core/shop/index.ts';

const cache = new Map<string, SpriteFrame>();

/** 从 resources 加载 SpriteFrame（带缓存；失败返回 null，不影响主流程） */
export function loadSpriteFrame(path: string): Promise<SpriteFrame | null> {
  const rel = path.replace(/^resources\//, '');
  const hit = cache.get(rel);
  if (hit) return Promise.resolve(hit);
  return new Promise((resolve) => {
    resources.load(rel, SpriteFrame, (err, frame) => {
      if (err || !frame) {
        resolve(null);
        return;
      }
      cache.set(rel, frame);
      resolve(frame);
    });
  });
}

/**
 * 加载当前舰船应使用的玩家贴图（#52）
 * 皮肤优先；皮肤资源缺失时回退默认涂装（与 web 端 #53 回退约定一致）。
 */
export async function loadPlayerSprite(
  ships: SaveData['ships'],
  shipId: string,
): Promise<SpriteFrame | null> {
  const skins = getShopConfig().skins;
  const path = resolvePlayerImagePath(ships, skins, shipId);
  const frame = await loadSpriteFrame(path);
  if (frame) return frame;
  const fallback = ASSET_PATHS.playerShip(shipId, 'battle');
  if (fallback === path) return null;
  return loadSpriteFrame(fallback);
}
