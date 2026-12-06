/**
 * 商店界面组件（Cocos）
 * PRD §12 商店与商业化。
 *
 * 信息结构与试玩页（web/）保持一致：
 * - 顶部货币栏：星币 / 合金 / 晶体 / 皮肤碎片
 * - 舰型筛选 + 商品列表（皮肤 / 礼包 / 便利道具）
 * - 购买/装备按钮与结果提示
 *
 * 交互说明：购买按钮为 Node，点击事件由编辑器连线到 GameApp 层，
 * GameApp 调用 appFlow.purchase/equipSkin 后把 PurchaseResult 回传给 showMessage。
 */
import { _decorator, Component, Node, Label } from 'cc';
import type { ShopEntry, PurchaseResult } from '../../../src/core/shop/index.ts';
import type { SaveData } from '../../../src/core/save/index.ts';

const { ccclass, property } = _decorator;

/** 货币显示名 */
const CURRENCY_LABELS: Record<string, string> = {
  starCoin: '星币',
  alloy: '合金',
  crystal: '晶体',
  skinShard: '皮肤碎片',
  sweepTicket: '扫荡券',
  free: '免费',
};

/** 单个商品条目 */
@ccclass('ShopItem')
export class ShopItem extends Component {
  @property(Label) nameLabel: Label | null = null;
  @property(Label) descLabel: Label | null = null;
  @property(Label) rarityLabel: Label | null = null;
  @property(Label) priceLabel: Label | null = null;
  @property(Label) stateLabel: Label | null = null;
  @property(Node) buyButton: Node | null = null;
  @property(Node) ownedMark: Node | null = null;
  @property(Node) lockedOverlay: Node | null = null;

  /** 绑定的商品 ID（供 GameApp 层点击回调取用） */
  entryId = '';

  /** 绑定商品数据 */
  bind(entry: ShopEntry): void {
    this.entryId = entry.id;

    if (this.nameLabel) this.nameLabel.string = entry.name;
    if (this.descLabel) this.descLabel.string = entry.description;
    if (this.rarityLabel) {
      this.rarityLabel.string =
        entry.rarity === 'epic' ? '史诗' : entry.rarity === 'rare' ? '稀有' : '普通';
    }
    if (this.priceLabel) {
      const currencyName = CURRENCY_LABELS[entry.currency] ?? entry.currency;
      this.priceLabel.string = `${entry.price} ${currencyName}`;
    }
    if (this.ownedMark) this.ownedMark.active = entry.owned;
    if (this.lockedOverlay) this.lockedOverlay.active = !entry.purchasable && !entry.owned;
    if (this.stateLabel) {
      if (entry.owned) {
        this.stateLabel.string = '已拥有';
      } else if (!entry.purchasable) {
        this.stateLabel.string = entry.lockedReason ?? '暂不可购';
      } else {
        this.stateLabel.string = '';
      }
    }
    if (this.buyButton) {
      this.buyButton.active = entry.purchasable && !entry.owned;
    }
  }
}

@ccclass('ShopView')
export class ShopView extends Component {
  // ── 货币栏 ──
  @property(Label) starCoinLabel: Label | null = null;
  @property(Label) alloyLabel: Label | null = null;
  @property(Label) crystalLabel: Label | null = null;
  @property(Label) skinShardLabel: Label | null = null;

  // ── 筛选 ──
  /** 舰型筛选按钮根节点（子节点名 = 舰型 ID，空名 = 全部） */
  @property(Node) filterRoot: Node | null = null;
  @property(Label) filterLabel: Label | null = null;

  // ── 商品列表 ──
  @property(Node) listRoot: Node | null = null;
  @property(Node) itemTemplate: Node | null = null;
  @property(Node) emptyNode: Node | null = null;

  // ── 结果提示 ──
  @property(Label) messageLabel: Label | null = null;

  // ── 运行时 ──
  private items: ShopItem[] = [];
  private currentEntries: ShopEntry[] = [];
  private messageTimer = 0;
  private message: string = '';

  override onLoad(): void {
    this.items = [];
  }

  override update(dt: number): void {
    // 结果提示 3 秒后自动隐藏
    if (this.messageTimer > 0) {
      this.messageTimer -= dt;
      if (this.messageTimer <= 0 && this.messageLabel) {
        this.messageLabel.string = '';
      }
    }
  }

  /** 刷新商店 */
  render(currencies: SaveData['currencies'], entries: ShopEntry[], filterName = '全部'): void {
    if (this.starCoinLabel) this.starCoinLabel.string = String(currencies.starCoin);
    if (this.alloyLabel) this.alloyLabel.string = String(currencies.alloy);
    if (this.crystalLabel) this.crystalLabel.string = String(currencies.crystal);
    if (this.skinShardLabel) this.skinShardLabel.string = String(currencies.skinShard);
    if (this.filterLabel) this.filterLabel.string = filterName;

    this.currentEntries = entries;

    // 空态
    if (this.emptyNode) this.emptyNode.active = entries.length === 0;

    // 按需克隆条目节点
    if (this.listRoot && this.itemTemplate) {
      while (this.items.length < entries.length) {
        const node = this.itemTemplate.clone();
        if (!node) break;
        node.active = true;
        this.listRoot.addChild(node);
        const item = node.getComponent(ShopItem);
        if (item) this.items.push(item);
      }
      for (let i = entries.length; i < this.items.length; i++) {
        this.items[i]!.node.active = false;
      }
    }

    // 填充数据
    entries.forEach((entry, i) => {
      this.items[i]?.bind(entry);
    });
  }

  /** 显示购买/装备结果（GameApp 层在回调后调用） */
  showMessage(result: PurchaseResult): void {
    this.message = result.success ? '操作成功' : (result.error ?? '操作失败');
    if (this.messageLabel) this.messageLabel.string = this.message;
    this.messageTimer = 3;
  }

  /** 取某个商品条目节点（供编辑器连线点击事件） */
  getItemNode(index: number): Node | null {
    return this.items[index]?.node ?? null;
  }

  /** 某条目绑定的商品 ID */
  getItemEntryId(index: number): string {
    return this.items[index]?.entryId ?? '';
  }

  /** 当前列表 */
  get entries(): ShopEntry[] {
    return this.currentEntries;
  }
}
