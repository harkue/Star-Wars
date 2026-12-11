/**
 * 界面路由（试玩页）
 * PRD §8 UI 界面清单；PRD §15 MVP 交付清单。
 *
 * 流程：
 *   主菜单 ─[闯关]→ 关卡选择 ─[选关]→ 关卡准备 ─[开始战斗]→ 战斗
 *                └[舰船坞]→ 舰船坞
 *                             └[图鉴]→ 图鉴
 *
 * 界面切换统一由 ScreenManager 驱动（src/ui/screens.ts），
 * 本模块负责把 screen id 映射到 DOM，并把 view-model 渲染进去。
 */
import type { ShipId } from '../src/core/types.ts';
import type { ShipSummary, StageSummary } from '../src/ui/view-models.ts';
import { ASSET_PATHS } from '../src/ui/cocos-contract.ts';
import { currencyChip, CURRENCY_ICON_IDS } from './currency.ts';

/** 界面 id（与 ScreenManager 的 ScreenId 对应） */
export type WebScreen =
  | 'main_menu'
  | 'stage_map'
  | 'stage_briefing'
  | 'shipyard'
  | 'collection'
  | 'shop'
  | 'redeem'
  | 'signin'
  | 'daily'
  | 'events'
  | 'achievement'
  | 'battle_pass'
  | 'leaderboard'
  | 'settings'
  | 'battle';

/** 界面元素注册表 */
interface ScreenElements {
  root: HTMLElement;
  /** 该界面的滚动容器（用于返回时复位） */
  scroller?: HTMLElement;
}

export class WebRouter {
  private readonly screens = new Map<WebScreen, ScreenElements>();
  private current: WebScreen = 'main_menu';

  constructor() {
    this.register('main_menu', 'main-menu');
    this.register('stage_map', 'stage-map');
    this.register('stage_briefing', 'stage-briefing');
    this.register('shipyard', 'shipyard');
    this.register('collection', 'collection');
    this.register('shop', 'shop');
    this.register('redeem', 'redeem');
    this.register('signin', 'signin');
    this.register('daily', 'daily');
    this.register('events', 'events');
    this.register('achievement', 'achievement');
    this.register('battle_pass', 'battle-pass');
    this.register('leaderboard', 'leaderboard');
    this.register('settings', 'settings');
    this.register('battle', 'game-stage');
  }

  /** 注册界面元素 */
  private register(screen: WebScreen, elementId: string): void {
    const root = document.getElementById(elementId);
    if (!root) throw new Error(`界面元素不存在: #${elementId}`);
    this.screens.set(screen, { root });
  }

  /** 当前界面 */
  get screen(): WebScreen {
    return this.current;
  }

  /**
   * 切换界面
   * @param screen 目标界面
   */
  show(screen: WebScreen): void {
    for (const [key, el] of this.screens) {
      el.root.classList.toggle('hidden', key !== screen);
    }
    this.current = screen;
  }

  /** 是否处于指定界面 */
  is(screen: WebScreen): boolean {
    return this.current === screen;
  }

  /** 取得界面内的元素 */
  el<T extends HTMLElement>(screen: WebScreen, selector: string): T | null {
    const root = this.screens.get(screen)?.root;
    return (root?.querySelector(selector) as T) ?? null;
  }
}

/**
 * 关卡节点化地图渲染（#91）
 *
 * 按星区分组呈现「星区标题 + 节点链」：
 *   - 每关一个圆形节点，节点间用连接线串联（线性解锁路径）
 *   - 当前推荐关（首个 unlocked 且未 cleared）节点脉冲高亮
 *   - 节点下显示序号、名称、星级、BOSS 标记
 *   - 未解锁节点灰显、锁图标，不可点
 *   - 窄屏下节点自动换行（flex-wrap）不溢出
 */
export function renderStageList(
  container: HTMLElement,
  stages: StageSummary[],
  onPick: (stageId: string) => void,
): void {
  container.textContent = '';
  container.classList.add('stage-map');

  // 推荐关 = 第一个 unlocked 且未 cleared 的关卡（线性解锁语义）
  const recommended = stages.find((s) => s.unlocked && !s.cleared);

  let lastRegion = '';
  for (const s of stages) {
    if (s.regionLabel !== lastRegion) {
      lastRegion = s.regionLabel;
      container.appendChild(buildRegionBlock(s, recommended?.id));
    }
    container.appendChild(buildStageNode(s, recommended?.id === s.id, onPick));
  }
}

/** 星区标题块 */
function buildRegionBlock(
  s: StageSummary,
  recommendedId: string | undefined,
): HTMLElement {
  const heading = document.createElement('div');
  heading.className = 'stage-region-heading';
  heading.textContent = s.regionLabel;
  void recommendedId;
  return heading;
}

/** 单个关卡节点 */
function buildStageNode(
  s: StageSummary,
  isRecommended: boolean,
  onPick: (stageId: string) => void,
): HTMLElement {
  const node = document.createElement('div');
  node.className = 'stage-node';
  if (!s.unlocked) node.classList.add('locked');
  if (isRecommended) node.classList.add('recommended');
  if (s.hasBoss) node.classList.add('boss');
  node.dataset.stageId = s.id;

  // 连接线（每个节点自带左侧连接线，首节点隐藏）
  const line = document.createElement('div');
  line.className = 'stage-node-line';
  node.appendChild(line);

  // 圆形节点
  const circle = document.createElement('div');
  circle.className = 'stage-node-circle';
  if (s.cleared) {
    circle.textContent = '✓';
    circle.classList.add('cleared');
  } else if (s.unlocked) {
    circle.textContent = s.id.replace(/^[a-z]+-/, '');
  } else {
    circle.textContent = '🔒';
  }
  node.appendChild(circle);

  // 标签信息
  const label = document.createElement('div');
  label.className = 'stage-node-label';
  const name = document.createElement('div');
  name.className = 'stage-node-name';
  name.textContent = s.unlocked ? s.name : '未解锁';
  label.appendChild(name);

  if (s.hasBoss) {
    const bossTag = document.createElement('span');
    bossTag.className = 'tag boss-tag';
    bossTag.textContent = 'BOSS';
    label.appendChild(bossTag);
  }

  // 星级
  const stars = document.createElement('div');
  stars.className = 'stage-node-stars';
  for (let i = 0; i < 3; i++) {
    const star = document.createElement('span');
    star.textContent = i < s.stars ? '★' : '☆';
    if (i >= s.stars) star.className = 'off';
    stars.appendChild(star);
  }
  label.appendChild(stars);

  node.appendChild(label);

  if (s.unlocked) {
    node.addEventListener('click', () => onPick(s.id));
  }
  return node;
}

/**
 * 舰船卡片渲染
 * @param container 容器
 * @param ships 舰船列表
 * @param selectedId 当前选中
 * @param onPick 选中回调
 * @param onBreakthrough 突破回调（传入时在已解锁舰船上显示「突破」按钮，V3.0 A1）
 */
export function renderShipList(
  container: HTMLElement,
  ships: ShipSummary[],
  selectedId: string,
  onPick: (shipId: ShipId) => void,
  onBreakthrough?: (shipId: ShipId) => void,
): void {
  container.textContent = '';

  for (const s of ships) {
    const item = document.createElement('div');
    item.className = 'ship-item';
    if (!s.unlocked) item.classList.add('locked');
    if (s.id === selectedId) item.classList.add('selected');
    item.dataset.shipId = s.id;

    // 图标
    const icon = document.createElement('div');
    icon.className = 'ship-icon';
    icon.dataset.shipId = s.id;
    item.appendChild(icon);

    // 信息
    const info = document.createElement('div');
    info.className = 'ship-info';

    const name = document.createElement('div');
    name.className = 'ship-name';
    name.textContent = s.unlocked ? s.name : `???　（${s.lockHint ?? ''}）`;
    info.appendChild(name);

    const stats = document.createElement('div');
    stats.className = 'ship-stats';
    // 突破阶位与加成（V3.0 E3）：所有舰船通用（含锁定）
    const bt = s.breakthrough;
    const pct = (r: number): string => `${Math.round(r * 100)}%`;
    if (s.unlocked) {
      // 用 DOM 构建，避免 innerHTML
      const addStat = (label: string, value: string | number): void => {
        const span = document.createElement('span');
        span.appendChild(document.createTextNode(label + ' '));
        const b = document.createElement('b');
        b.textContent = String(value);
        span.appendChild(b);
        stats.appendChild(span);
      };
      addStat('承伤', s.stats.durability);
      addStat('移速', s.stats.speed);
      addStat('DPS', s.stats.dps);
      // 技能名 + 专属图标（V1.0 技能图标优化；图标均为 PNG）
      const skillStat = document.createElement('span');
      const skillIcon = document.createElement('img');
      skillIcon.className = 'ship-skill-icon';
      skillIcon.src = `${ASSET_PATHS.icon(s.skill.id)}.png`;
      skillIcon.alt = '';
      skillStat.appendChild(skillIcon);
      skillStat.appendChild(document.createTextNode(` 技能 ${s.skill.name}`));
      stats.appendChild(skillStat);
      // 突破阶位与加成（V3.0 E3）
      const btInfo = document.createElement('div');
      btInfo.className = 'ship-breakthrough-info';
      btInfo.textContent =
        `突破 Lv${bt.tier} ${bt.name}：` +
        `装甲 +${pct(bt.bonus.armorRatio)} 护盾 +${pct(bt.bonus.shieldRatio)} ` +
        `主炮伤害 +${pct(bt.bonus.damageRatio)} 技能冷却 -${pct(bt.bonus.skillCooldownRatio)}` +
        (bt.nextBonus
          ? `（下一阶 → 装甲 +${pct(bt.nextBonus.armorRatio)} 伤害 +${pct(bt.nextBonus.damageRatio)} 冷却 -${pct(bt.nextBonus.skillCooldownRatio)}）`
          : '');
      stats.appendChild(btInfo);
    } else {
      stats.textContent = s.lockHint ?? '';
    }
    info.appendChild(stats);
    item.appendChild(info);

    // 突破按钮（V3.0 A1）：仅在舰船坞传入回调时显示
    if (s.unlocked && onBreakthrough) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ship-breakthrough-btn';
      btn.dataset.breakthroughShipId = s.id;
      if (bt.cost && bt.nextBonus) {
        btn.textContent = '';
        btn.append(`${bt.name} → ${bt.tier + 1}`);
        btn.append(`（装甲 +${pct(bt.nextBonus.armorRatio)} 伤害 +${pct(bt.nextBonus.damageRatio)} 冷却 -${pct(bt.nextBonus.skillCooldownRatio)}）`);
        btn.append(' · ');
        btn.appendChild(currencyChip(CURRENCY_ICON_IDS.crystal, String(bt.cost.crystal)));
        btn.append(' + ');
        btn.appendChild(currencyChip(CURRENCY_ICON_IDS.alloy, bt.cost.alloy.toLocaleString()));
      } else if (bt.cost) {
        btn.textContent = '';
        btn.append(`${bt.name} → ${bt.tier + 1} · `);
        btn.appendChild(currencyChip(CURRENCY_ICON_IDS.crystal, String(bt.cost.crystal)));
        btn.append(' + ');
        btn.appendChild(currencyChip(CURRENCY_ICON_IDS.alloy, bt.cost.alloy.toLocaleString()));
      } else {
        btn.textContent = `${bt.name} · 已满阶`;
        btn.disabled = true;
      }
      btn.addEventListener('click', (e) => {
        e.stopPropagation(); // 避免同时触发选中舰船
        onBreakthrough(s.id as ShipId);
      });
      item.appendChild(btn);
    }

    // 选中标记
    if (s.unlocked) {
      const mark = document.createElement('div');
      mark.className = 'ship-mark';
      mark.textContent = s.id === selectedId ? '▶' : '';
      item.appendChild(mark);

      item.addEventListener('click', () => onPick(s.id));
    }
    container.appendChild(item);
  }
}

/**
 * 图鉴列表渲染
 * @param container 容器
 * @param enemies 敌舰
 * @param bosses Boss
 */
export function renderCollection(
  container: HTMLElement,
  enemies: { id: string; name: string; collected: boolean; hp: number }[],
  bosses: { id: string; name: string; collected: boolean; hp: number }[],
): void {
  container.textContent = '';

  const add = (
    id: string,
    name: string,
    collected: boolean,
    hp: number,
    isBoss: boolean,
  ): void => {
    const item = document.createElement('div');
    item.className = 'coll-item';
    if (!collected) item.classList.add('locked');

    const icon = document.createElement('div');
    icon.className = 'coll-icon';
    icon.dataset.enemyId = id;
    item.appendChild(icon);

    const nameEl = document.createElement('span');
    nameEl.className = 'coll-name';
    nameEl.textContent = collected ? name : '???';
    item.appendChild(nameEl);

    if (isBoss) {
      const tag = document.createElement('span');
      tag.className = 'tag boss-tag';
      tag.textContent = 'BOSS';
      item.appendChild(tag);
    }

    const hpEl = document.createElement('span');
    hpEl.className = 'coll-hp';
    hpEl.textContent = collected ? `HP ${hp}` : '';
    item.appendChild(hpEl);

    container.appendChild(item);
  };

  for (const b of bosses) add(b.id, b.name, b.collected, b.hp, true);
  for (const e of enemies) add(e.id, e.name, e.collected, e.hp, false);
}
