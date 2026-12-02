/**
 * 排行榜界面组件（Cocos）
 * PRD §11 好友排行榜。
 *
 * 5 种榜单切换 + 榜单列表 + 好友筛选 + 无好友降级提示。
 */
import { _decorator, Component, Node, Label, Sprite } from 'cc';
import type { LeaderboardEntry, LeaderboardType } from '../../../src/platform/index.ts';
import { BOARD_LABELS, computeRank, trimBoard } from '../../../src/core/leaderboard/index.ts';

const { ccclass, property } = _decorator;

/** 榜单条目 */
@ccclass('LeaderboardItem')
export class LeaderboardItem extends Component {
  @property(Label) rankLabel: Label | null = null;
  @property(Label) nameLabel: Label | null = null;
  @property(Label) scoreLabel: Label | null = null;
  @property(Label) starsLabel: Label | null = null;
  @property(Node) selfHighlight: Node | null = null;
  @property(Sprite) avatarSprite: Sprite | null = null;

  /** 绑定 */
  bind(entry: LeaderboardEntry, isSelf: boolean): void {
    if (this.rankLabel) this.rankLabel.string = String(entry.rank);
    if (this.nameLabel) this.nameLabel.string = entry.displayName;
    if (this.scoreLabel) this.scoreLabel.string = entry.score.toLocaleString();
    if (this.starsLabel) this.starsLabel.string = '★'.repeat(entry.stars);
    if (this.selfHighlight) this.selfHighlight.active = isSelf;
  }
}

@ccclass('LeaderboardView')
export class LeaderboardView extends Component {
  // ── 榜单类型切换 ──
  @property(Node) tabRoot: Node | null = null;
  @property(Node) tabTemplate: Node | null = null;

  // ── 列表 ──
  @property(Node) listRoot: Node | null = null;
  @property(Node) itemTemplate: Node | null = null;
  @property(Node) loadingNode: Node | null = null;
  @property(Node) emptyNode: Node | null = null;
  @property(Label) emptyHintLabel: Label | null = null;

  // ── 顶部信息 ──
  @property(Label) titleLabel: Label | null = null;
  @property(Label) descriptionLabel: Label | null = null;
  @property(Label) selfRankLabel: Label | null = null;
  @property(Node) friendFilterNode: Node | null = null;

  // ── 运行时 ──
  private items: LeaderboardItem[] = [];
  private tabs: { node: Node; type: LeaderboardType }[] = [];
  private currentType: LeaderboardType = 'total_score';
  private selfUserId: string | null = null;

  override onLoad(): void {
    this.items = [];
    this.tabs = [];
  }

  /**
   * 刷新榜单
   * @param entries 榜单条目（服务端返回，已排序）
   * @param type 当前榜单类型
   * @param selfUserId 玩家自身 ID（用于高亮与置底）
   * @param friendOnly 是否仅看好友
   */
  render(
    entries: LeaderboardEntry[],
    type: LeaderboardType,
    selfUserId: string | null,
    friendOnly = true,
  ): void {
    this.currentType = type;
    this.selfUserId = selfUserId;

    if (this.titleLabel) this.titleLabel.string = BOARD_LABELS[type].label;
    if (this.descriptionLabel) {
      this.descriptionLabel.string = BOARD_LABELS[type].description;
    }

    // 仅看好友筛选
    const filtered = friendOnly
      ? entries.filter((e) => e.isSelf || e.friendId === selfUserId)
      : entries;

    // 展示裁剪：前 100 + 玩家自身前后各 3 名
    const shown = trimBoard(filtered, selfUserId);

    // 个人排名
    if (this.selfRankLabel) {
      const rank = computeRank(entries, selfUserId ?? '');
      this.selfRankLabel.string = rank ? `我的排名：${rank}` : '未上榜';
    }

    // 空榜降级（PRD §11.3：好友数 < 3 时不显示空榜）
    const hasEnoughFriends = entries.filter((e) => e.friendId === selfUserId).length >= 3;
    const isEmpty = shown.length === 0;
    if (this.emptyNode) {
      this.emptyNode.active = isEmpty;
    }
    if (this.emptyHintLabel) {
      this.emptyHintLabel.string = hasEnoughFriends
        ? '暂无成绩，快去挑战吧'
        : '好友不足 3 人，可切换到「全球榜」查看';
    }

    // 列表
    if (this.listRoot && this.itemTemplate) {
      while (this.items.length < shown.length) {
        const node = this.itemTemplate.clone();
        if (!node) break;
        node.active = true;
        this.listRoot.addChild(node);
        const item = node.getComponent(LeaderboardItem);
        if (item) this.items.push(item);
      }
      shown.forEach((entry, i) => {
        this.items[i]?.bind(entry, entry.userId === selfUserId);
      });
      for (let i = shown.length; i < this.items.length; i++) {
        this.items[i]!.node.active = false;
      }
    }
  }

  /** 切换榜单类型 */
  setType(type: LeaderboardType): void {
    this.currentType = type;
    if (this.titleLabel) this.titleLabel.string = BOARD_LABELS[type].label;
    if (this.descriptionLabel) {
      this.descriptionLabel.string = BOARD_LABELS[type].description;
    }
  }

  /** 当前榜单类型 */
  get boardType(): LeaderboardType {
    return this.currentType;
  }
}
