/**
 * 货币图标 chip（Cocos 端）
 *
 * 与 Web 端 web/currency.ts 对齐：「星币 ×N / 合金 ×N / 晶体 ×N」类表述
 * 统一用图标 Sprite + 数值 Label 渲染，不再使用纯文本。
 *
 * 程序化创建节点（无需场景绑定），宿主界面 addChild 即可。
 */
import { Node, Label, Sprite, UITransform, Vec3 } from 'cc';
import { loadSpriteFrame } from '../core/SpriteLoader.ts';
import { ASSET_PATHS } from '../../../src/ui/cocos-contract.ts';

/** 货币 key → 图标资源 id */
export const CURRENCY_ICON_IDS: Record<string, string> = {
  starCoin: 'coin',
  skinShard: 'star',
  sweepTicket: 'ammo',
  alloy: 'alloy',
  crystal: 'crystal',
};

/** 中文货币名 → 图标资源 id（成就等文本格式：星币 ×800　合金 ×50） */
const CURRENCY_TEXT_TO_ICON: Record<string, string> = {
  星币: 'coin',
  合金: 'alloy',
  晶体: 'crystal',
  皮肤碎片: 'star',
  扫荡券: 'ammo',
};

/** 解析后的奖励项 */
export interface RewardPart {
  iconId: string;
  value: string;
}

/** 解析奖励（结构化对象或中文/英文文本）为图标项列表 */
export function parseRewards(input: Record<string, number> | string): RewardPart[] {
  const parts: RewardPart[] = [];
  if (typeof input === 'string') {
    const tokens = input.split(/\s+/).filter(Boolean);
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i]!;
      const m = tok.match(/^([a-zA-Z_]+)×(.+)$/);
      if (m) {
        parts.push({ iconId: CURRENCY_ICON_IDS[m[1]!] ?? '', value: m[2]! });
        continue;
      }
      const iconId = CURRENCY_TEXT_TO_ICON[tok];
      if (iconId && tokens[i + 1]?.startsWith('×')) {
        parts.push({ iconId, value: tokens[++i]!.slice(1) });
        continue;
      }
      if (tok.startsWith('×')) {
        parts.push({ iconId: '', value: tok.slice(1) });
      }
    }
  } else {
    for (const [key, v] of Object.entries(input)) {
      parts.push({ iconId: CURRENCY_ICON_IDS[key] ?? '', value: String(v ?? 0) });
    }
  }
  return parts.filter((p) => p.value !== '' && Number(p.value.replace(/,/g, '')) !== 0);
}

/**
 * 创建货币 chip 节点（图标 Sprite + 数值 Label）。
 * 图标异步加载，失败时仅显示数值 Label（兜底）。
 */
export function createCurrencyChip(
  parent: Node,
  iconId: string,
  value: string,
  iconSize = 16,
): Node {
  const node = new Node('currency-chip');
  const transform = node.addComponent(UITransform);
  transform.setContentSize(iconSize + String(value).length * 9 + 8, 24);
  transform.setAnchorPoint(0.5, 0.5);

  // 图标（异步加载，失败移除）
  const iconNode = new Node('icon');
  iconNode.addComponent(UITransform).setContentSize(iconSize, iconSize);
  const sprite = iconNode.addComponent(Sprite);
  sprite.sizeMode = Sprite.SizeMode.CUSTOM;
  void loadSpriteFrame(ASSET_PATHS.icon(iconId)).then((frame) => {
    if (frame) {
      sprite.spriteFrame = frame;
    } else {
      iconNode.removeFromParent();
    }
  });
  node.addChild(iconNode);
  iconNode.setPosition(-transform.width / 2 + iconSize / 2 + 2, 0, 0);

  // 数值
  const labelNode = new Node('value');
  const label = labelNode.addComponent(Label);
  label.string = value;
  label.fontSize = 14;
  labelNode.addComponent(UITransform).setContentSize(transform.width - iconSize, 20);
  node.addChild(labelNode);
  labelNode.setPosition(iconSize / 2 + 2, 0, 0);

  parent.addChild(node);
  return node;
}

/** 把奖励（对象或文本）渲染为一组货币 chip，追加到容器 */
export function appendRewardChips(
  parent: Node,
  rewards: Record<string, number> | string,
  xOffset = 0,
): void {
  const parts = parseRewards(rewards);
  let cursor = xOffset;
  for (const p of parts) {
    if (!p.iconId) continue;
    const chip = createCurrencyChip(parent, p.iconId, p.value);
    chip.setPosition(cursor + chip.getComponent(UITransform)!.width / 2, 0, 0);
    cursor += chip.getComponent(UITransform)!.width + 8;
  }
}
