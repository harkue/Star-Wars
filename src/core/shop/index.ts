/**
 * 商店 / 皮肤 / 兑换码
 * PRD §12 商业化设计、§13 兑换码系统。
 *
 * 设计原则（PRD §12.4 避免付费墙）：
 * - 皮肤可用**星币**或**皮肤碎片**兑换，非付费玩家 3–4 周可集齐一套常规皮肤
 * - 兑换码与商店共用一套奖励体系
 */
import { loadConfig } from '../../config/index.ts';
import type { SaveData } from '../save/index.ts';
import { shopData } from '../../config/data.ts';
import { EVENTS, track, trackRedeem } from '../analytics/index.ts';
import { addStamina } from '../stage/stamina.ts';

/** 皮肤配置 */
export interface SkinConfig {
  id: string;
  shipId: string;
  name: string;
  rarity: 'common' | 'rare' | 'epic';
  price: number;
  currency: 'free' | 'starCoin' | 'skinShard';
  /** 备用货币（碎片），用于免费获取路径 PRD §12.4 */
  altCurrency?: Currency;
  /** 备用货币价格 */
  altPrice?: number;
  unlockCondition: string;
  image: string;
}

/** 主题包配置 */
export interface BundleConfig {
  id: string;
  name: string;
  description: string;
  rarity: 'common' | 'rare' | 'epic';
  price: number;
  currency: 'starCoin';
  contents: string[];
}

/** 便利道具配置 */
export interface ConvenienceConfig {
  id: string;
  name: string;
  price: number;
  currency: Currency;
  type: 'consumable' | 'permanent';
  amount: number;
  /** 道具效果（V3.0 A3：stamina = 补充体力；V3.0 B1：extra_escort_slot = 额外僚舰位） */
  effect?: 'stamina' | 'extra_escort_slot';
}

/** 兑换码配置 */
export interface RedeemCodeConfig {
  code: string;
  label: string;
  type: 'once' | 'daily';
  rewards: Partial<Record<'starCoin' | 'alloy' | 'crystal' | 'skinShard' | 'sweepTicket', number>>;
}

/** 商店配置 */
export interface ShopConfig {
  skins: SkinConfig[];
  bundles: BundleConfig[];
  convenience: ConvenienceConfig[];
  redeemCodes: RedeemCodeConfig[];
}

/** 读取商店配置 */
export function getShopConfig(): ShopConfig {
  return shopData as unknown as ShopConfig;
}

/** 货币类型 */
export type Currency = 'starCoin' | 'alloy' | 'crystal' | 'skinShard' | 'sweepTicket';

/** 货币中文名（奖励描述与兑换记录展示用） */
export const CURRENCY_NAMES: Record<Currency, string> = {
  starCoin: '星币',
  alloy: '合金',
  crystal: '晶体',
  skinShard: '皮肤碎片',
  sweepTicket: '扫荡券',
};

/**
 * 格式化奖励描述：{starCoin: 30000, alloy: 500} → 「星币 ×30,000 · 合金 ×500」
 * 用于兑换码记录与兑换码列表的可读展示。
 */
export function formatRewardSummary(
  rewards: Partial<Record<Currency, number>>,
): string {
  return Object.entries(rewards)
    .filter(([, v]) => !!v)
    .map(
      ([k, v]) =>
        `${CURRENCY_NAMES[k as Currency] ?? k} ×${Number(v).toLocaleString()}`,
    )
    .join(' · ');
}

/**
 * 解析旧版英文奖励串（如 `starCoin×30000 alloy×500`）为中文名格式。
 * 兼容存量存档中的兑换记录；新串（含中文）原样返回。
 */
export function normalizeRewardSummary(rewards: string): string {
  if (!/[a-zA-Z]/.test(rewards)) return rewards;
  return rewards
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => {
      const m = part.match(/^([a-zA-Z]+)×(.+)$/);
      if (!m?.[1] || !m[2]) return part;
      const name = CURRENCY_NAMES[m[1] as Currency] ?? m[1];
      const n = Number(m[2].replace(/,/g, ''));
      return `${name} ×${Number.isNaN(n) ? m[2] : n.toLocaleString()}`;
    })
    .join(' · ');
}

/** 购买结果 */
export interface PurchaseResult {
  success: boolean;
  error?: string;
  /** 实际扣除的货币 */
  spent?: Partial<Record<Currency, number>>;
}

/** 商品条目（统一商店列表） */
export interface ShopEntry {
  id: string;
  kind: 'skin' | 'bundle' | 'convenience';
  name: string;
  description: string;
  rarity: 'common' | 'rare' | 'epic';
  price: number;
  currency: string;
  /** 是否已拥有 */
  owned: boolean;
  /** 是否可购买 */
  purchasable: boolean;
  /** 不可购买的原因 */
  lockedReason?: string;
}

/** 获取玩家已拥有的皮肤 ID */
export function ownedSkins(save: SaveData): Set<string> {
  const owned = new Set<string>();
  for (const [shipId, record] of Object.entries(save.ships)) {
    if (record.equippedSkin) owned.add(record.equippedSkin);
  }
  // 经典涂装默认拥有
  for (const skin of getShopConfig().skins) {
    if (skin.currency === 'free') owned.add(skin.id);
  }
  return owned;
}

/** 获取某舰已装备的皮肤 */
export function equippedSkin(save: SaveData, shipId: string): string {
  return save.ships[shipId]?.equippedSkin ?? 'default';
}

/**
 * 商店列表
 * @param shipId 限定舰型的皮肤（不传则返回全部）
 */
export function listShop(save: SaveData, shipId?: string): ShopEntry[] {
  const cfg = getShopConfig();
  const owned = ownedSkins(save);
  const entries: ShopEntry[] = [];

  for (const skin of cfg.skins) {
    if (shipId && skin.shipId !== shipId) continue;
    const isOwned = owned.has(skin.id);
    const shipUnlocked = Boolean(save.ships[skin.shipId]?.unlocked);
    entries.push({
      id: skin.id,
      kind: 'skin',
      name: skin.name,
      description: skin.unlockCondition,
      rarity: skin.rarity,
      price: skin.price,
      currency: skin.currency,
      owned: isOwned,
      purchasable: !isOwned && shipUnlocked && skin.currency !== 'free',
      lockedReason: !shipUnlocked
        ? '该舰型未解锁'
        : isOwned
          ? '已拥有'
          : skin.currency === 'free'
            ? '默认拥有'
            : undefined,
    });
  }

  for (const bundle of cfg.bundles) {
    entries.push({
      id: bundle.id,
      kind: 'bundle',
      name: bundle.name,
      description: bundle.description,
      rarity: bundle.rarity,
      price: bundle.price,
      currency: bundle.currency,
      owned: false,
      purchasable: true,
    });
  }

  for (const item of cfg.convenience) {
    entries.push({
      id: item.id,
      kind: 'convenience',
      name: item.name,
      description: item.type === 'permanent' ? '永久生效' : '消耗品',
      rarity: 'common',
      price: item.price,
      currency: item.currency,
      owned: false,
      purchasable: true,
    });
  }

  return entries;
}

/**
 * 购买商品
 * @param save 存档（会被修改）
 * @param itemId 商品 ID
 */
export function purchase(save: SaveData, itemId: string): PurchaseResult {
  const cfg = getShopConfig();
  track(EVENTS.SHOP_PURCHASE_CLICK, { itemId });

  // ── 皮肤 ──
  const skin = cfg.skins.find((s) => s.id === itemId);
  if (skin) {
    if (ownedSkins(save).has(skin.id)) {
      return { success: false, error: '已拥有该皮肤' };
    }
    if (!save.ships[skin.shipId]?.unlocked) {
      return { success: false, error: '该舰型未解锁' };
    }
    if (skin.currency === 'free') {
      return { success: false, error: '该皮肤为默认拥有' };
    }
    // 优先使用碎片（免费获取路径，PRD §12.4），不足时用主货币
    let currency = skin.currency as Currency;
    let price = skin.price;
    if (
      skin.altCurrency &&
      skin.altPrice !== undefined &&
      save.currencies[skin.altCurrency] >= skin.altPrice
    ) {
      currency = skin.altCurrency;
      price = skin.altPrice;
    }
    if (save.currencies[currency] < price) {
      return { success: false, error: '货币不足' };
    }
    save.currencies[currency] -= price;
    // 记录为已装备（首次购买直接装备）
    const record = save.ships[skin.shipId] ?? {
      unlocked: true,
      equippedSkin: 'default',
      modules: [],
      level: 1,
      breakthrough: 0,
      weaponMode: 'standard',
    };
    record.equippedSkin = skin.id;
    save.ships[skin.shipId] = record;
    track(EVENTS.SHOP_PURCHASE_RESULT, { itemId, success: true, currency, price });
    return { success: true, spent: { [currency]: price } };
  }

  // ── 主题包 ──
  const bundle = cfg.bundles.find((b) => b.id === itemId);
  if (bundle) {
    if (save.currencies.starCoin < bundle.price) {
      return { success: false, error: '星币不足' };
    }
    save.currencies.starCoin -= bundle.price;
    // 主题包内容按配置发放
    for (const content of bundle.contents) {
      if (content.startsWith('skin_')) {
        const skinId = content.slice('skin_'.length);
        const target = cfg.skins.find((s) => s.id === skinId);
        if (target && !ownedSkins(save).has(skinId)) {
          const record = save.ships[target.shipId] ?? {
            unlocked: true,
            equippedSkin: 'default',
            modules: [],
            level: 1,
            breakthrough: 0,
            weaponMode: 'standard',
          };
          record.equippedSkin = target.id;
          save.ships[target.shipId] = record;
        }
      }
    }
    return { success: true, spent: { starCoin: bundle.price } };
  }

  // ── 便利道具 ──
  const item = cfg.convenience.find((i) => i.id === itemId);
  if (item) {
    const currency = item.currency as Currency;
    if (save.currencies[currency] < item.price) {
      return { success: false, error: `${CURRENCY_NAMES[currency]}不足` };
    }
    save.currencies[currency] -= item.price;
    if (item.effect === 'stamina') {
      // V3.0 A3：晶体补给 → 体力（复用晶体消耗出口）
      addStamina(save.stamina, item.amount);
    } else if (item.effect === 'extra_escort_slot') {
      // V3.0 B1：永久僚舰位 → 真正提升编队上限
      save.extraEscortSlots = (save.extraEscortSlots ?? 0) + item.amount;
      save.redeemHistory.unshift({
        code: `shop:${item.id}`,
        rewards: item.name,
        timestamp: Date.now(),
      });
    } else if (item.type === 'permanent') {
      // 永久僚舰位等：记录在 redeemHistory 作为永久权益标记
      save.redeemHistory.unshift({
        code: `shop:${item.id}`,
        rewards: item.name,
        timestamp: Date.now(),
      });
    } else {
      save.currencies.sweepTicket += item.amount;
    }
    return { success: true, spent: { [currency]: item.price } };
  }

  return { success: false, error: '商品不存在' };
}

/** 装备已拥有的皮肤（带埋点：点击 + 结果） */
export function equipSkin(
  save: SaveData,
  shipId: string,
  skinId: string,
): PurchaseResult {
  track(EVENTS.SHOP_EQUIP_CLICK, { shipId, skinId });
  const result = equipSkinUntracked(save, shipId, skinId);
  track(EVENTS.SHOP_EQUIP_RESULT, {
    shipId,
    skinId,
    success: result.success,
    reason: result.error,
  });
  return result;
}

function equipSkinUntracked(
  save: SaveData,
  shipId: string,
  skinId: string,
): PurchaseResult {
  const skin = getShopConfig().skins.find((s) => s.id === skinId);
  if (!skin) return { success: false, error: '皮肤不存在' };
  if (skin.shipId !== shipId) {
    return { success: false, error: '该皮肤不属于此舰型' };
  }
  if (!ownedSkins(save).has(skinId)) {
    return { success: false, error: '尚未拥有该皮肤' };
  }
  const record = save.ships[shipId] ?? {
    unlocked: true,
    equippedSkin: 'default',
    modules: [],
    level: 1,
    breakthrough: 0,
    weaponMode: 'standard',
  };
  record.equippedSkin = skinId;
  save.ships[shipId] = record;
  return { success: true };
}

/**
 * 兑换码兑换（本地逻辑）
 * 服务端也应做同样校验（server/index.ts 已实现），此处为离线兜底。
 */
export function redeemCode(
  save: SaveData,
  code: string,
  now: Date = new Date(),
): PurchaseResult {
  const cfg = getShopConfig();
  const normalized = code.trim().toUpperCase();

  // 埋点（PRD §13.7）：输入字数、请求次数
  trackRedeem('input', { length: normalized.length });
  trackRedeem('request', { code: normalized });

  const spec = cfg.redeemCodes.find((c) => c.code === normalized);
  if (!spec) {
    trackRedeem('result', { code: normalized, success: false, reason: 'invalid' });
    return { success: false, error: '兑换码无效' };
  }

  // 一次性码：每账号 1 次
  if (spec.type === 'once') {
    const used = save.redeemHistory.some((r) => r.code === normalized);
    if (used) {
      trackRedeem('result', { code: normalized, success: false, reason: 'already_used' });
      return { success: false, error: '该兑换码已使用' };
    }
  } else {
    // 每日码：每账号每日 1 次
    const today = now.toISOString().slice(0, 10);
    const used = save.redeemHistory.some(
      (r) =>
        r.code === normalized && new Date(r.timestamp).toISOString().slice(0, 10) === today,
    );
    if (used) {
      trackRedeem('result', { code: normalized, success: false, reason: 'daily_used' });
      return { success: false, error: '今日已兑换该码' };
    }
  }

  // 发放奖励
  for (const [currency, amount] of Object.entries(spec.rewards)) {
    if (!amount) continue;
    save.currencies[currency as Currency] += amount;
  }
  save.redeemHistory.unshift({
    code: normalized,
    rewards: formatRewardSummary(spec.rewards),
    timestamp: now.getTime(),
  });

  trackRedeem('result', { code: normalized, success: true });
  return { success: true };
}

/**
 * 兑换码档位与星域首通产出对标校验（PRD 附录 A.6）
 * 兑换码量级应等于对应星域的首通产出
 */
export function verifyRedeemTierBalance(): {
  code: string;
  label: string;
  reward: number;
  regionTotal: number;
  /** 星域已配置时是否平衡；未配置则跳过校验 */
  balanced: boolean;
  /** 星域关卡是否已配置（未配置时首通产出为 0，无法校验） */
  regionConfigured: boolean;
}[] {
  const cfg = getShopConfig();
  const gameConfig = loadConfig();
  const regionByCode: Record<string, string> = {
    VIP666: 'solar',
    VIP888: 'near',
    VIP999: 'galaxy',
    SVIP666: 'void',
    SVIP999: 'beyond',
  };

  const result: {
    code: string;
    label: string;
    reward: number;
    regionTotal: number;
    balanced: boolean;
    regionConfigured: boolean;
  }[] = [];

  for (const code of cfg.redeemCodes) {
    const region = regionByCode[code.code];
    if (!region) continue;
    const regionTotal = gameConfig.stageOrder
      .filter((id) => gameConfig.stages.get(id)?.region === region)
      .reduce((sum, id) => sum + (gameConfig.firstClearRewards.get(id)?.starCoin ?? 0), 0);
    const reward = code.rewards.starCoin ?? 0;
    const regionConfigured = regionTotal > 0;
    const deviation = regionConfigured
      ? Math.abs(reward - regionTotal) / regionTotal
      : 0;
    result.push({
      code: code.code,
      label: code.label,
      reward,
      regionTotal,
      balanced: regionConfigured ? deviation <= 0.05 : true,
      regionConfigured,
    });
  }

  return result;
}
