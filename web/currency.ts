/**
 * 货币图标 chip（Web 端共享）
 *
 * 所有「星币 ×N / 合金 ×N / 晶体 ×N」类表述统一用图标 + 数值渲染，
 * 不再使用「星币 300」纯文本（试玩页界面一致性）。
 */
import { ASSET_PATHS as RES } from '../src/ui/cocos-contract.ts';

/** 货币 → 图标资源 id（icon_coin / icon_alloy / icon_crystal / icon_star / icon_ammo） */
export const CURRENCY_ICON_IDS: Record<string, string> = {
  starCoin: 'coin',
  skinShard: 'star',
  sweepTicket: 'ammo',
  alloy: 'alloy',
  crystal: 'crystal',
};

/** 货币中文标签（图标缺失时的兜底文案） */
export const CURRENCY_LABELS: Record<string, string> = {
  starCoin: '星币',
  skinShard: '碎片',
  sweepTicket: '扫荡券',
  alloy: '合金',
  crystal: '晶体',
};

/** 尝试过的图片扩展名（与 main.ts loadImage 的尝试顺序一致） */
const ICON_EXTS = ['.png', '.jpg', '.jpeg', '.webp'];

/**
 * 渲染单个货币图标 chip（img + 数值）。
 * 图片按扩展名依次尝试，全部失败时仅显示数值（兜底）。
 */
export function currencyChip(
  iconId: string,
  value: string,
  cls = '',
): HTMLSpanElement {
  const chip = document.createElement('span');
  chip.className = cls ? `cur-chip ${cls}` : 'cur-chip';
  const img = document.createElement('img');
  img.className = 'cur-icon';
  img.alt = '';
  let tried = 0;
  const tryNext = (): void => {
    if (tried >= ICON_EXTS.length) {
      img.remove();
      return;
    }
    img.src = RES.icon(iconId) + ICON_EXTS[tried++];
  };
  img.onerror = tryNext;
  tryNext();
  const num = document.createElement('b');
  num.textContent = value;
  chip.append(img, num);
  return chip;
}

/** 解析后的奖励项（图标 id + 数值；label 为无图标时的兜底文案） */
export interface RewardPart {
  iconId: string;
  value: string;
  label?: string;
}

/** 中文货币名 → 图标资源 id（存档 redeemHistory 文本格式：星币 ×N · 合金 ×N） */
const CURRENCY_TEXT_TO_ICON: Record<string, string> = {
  星币: 'coin',
  合金: 'alloy',
  晶体: 'crystal',
  皮肤碎片: 'star',
  扫荡券: 'ammo',
};

/**
 * 解析奖励文本为图标项列表。
 * 支持三种输入：
 *  - 结构化对象：`{ starCoin: 300, alloy: 500 }`
 *  - 英文 key 文本（`starCoin ×300 alloy ×500`）
 *  - 中文名文本（存档 redeemHistory 格式：`星币 ×30,000 · 合金 ×500`）
 * 未知的项原样保留（仅数值，无图标）。
 */
export function parseRewards(input: Record<string, number> | string): RewardPart[] {
  const parts: { iconId: string; value: string }[] = [];
  if (typeof input === 'string') {
    const tokens = input.split(/\s+/).filter(Boolean);
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i]!;
      // 组合形式：英文 key×value
      const m = tok.match(/^([a-zA-Z_]+)×(.+)$/);
      if (m) {
        parts.push({ iconId: CURRENCY_ICON_IDS[m[1]!] ?? '', value: m[2]! });
        continue;
      }
      // 中文货币名：数值在下一个 token（×N）
      const iconId = CURRENCY_TEXT_TO_ICON[tok];
      if (iconId && tokens[i + 1]?.startsWith('×')) {
        parts.push({ iconId, value: tokens[++i]!.slice(1) });
        continue;
      }
      // 裸数值 token（×N 开头，无名称）
      if (tok.startsWith('×')) {
        parts.push({ iconId: '', value: tok.slice(1) });
        continue;
      }
      // 未知 token：跳过
    }
  } else {
    for (const [key, v] of Object.entries(input)) {
      parts.push({
        iconId: CURRENCY_ICON_IDS[key] ?? '',
        label: CURRENCY_LABELS[key] ?? key,
        value: String(v ?? 0),
      });
    }
  }
  return parts
    .filter((p) => p.value !== '' && Number(p.value.replace(/,/g, '')) !== 0)
    .map((p) => ({
      iconId: p.iconId,
      value: Number(p.value.replace(/,/g, '')).toLocaleString(),
    }));
}

/** 把奖励（对象或文本）渲染为一组货币图标 chip，追加到容器 */
export function appendRewardChips(
  container: HTMLElement,
  rewards: Record<string, number> | string,
  separator = ' ',
): void {
  const parts = parseRewards(rewards);
  parts.forEach((p, i) => {
    if (i > 0) container.append(separator);
    if (p.iconId) {
      container.appendChild(currencyChip(p.iconId, p.value));
    } else {
      // 未知货币：无图标资源，兜底为「label 数值」文本
      const span = document.createElement('span');
      span.textContent = `${p.label ?? ''} ${p.value}`.trim();
      container.appendChild(span);
    }
  });
}
