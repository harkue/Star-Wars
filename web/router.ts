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
 * 关卡卡片渲染
 * @param container 容器
 * @param stages 关卡摘要列表
 * @param onPick 选中回调
 *
 * 按星区（regionLabel）分组渲染，组间插入小标题；同一星区内保持 stageOrder 顺序。
 * 未解锁关卡灰显（.locked）且不可点，已通关关卡带星级。
 */
export function renderStageList(
  container: HTMLElement,
  stages: StageSummary[],
  onPick: (stageId: string) => void,
): void {
  container.textContent = '';

  let lastRegion = '';
  for (const s of stages) {
    if (s.regionLabel !== lastRegion) {
      lastRegion = s.regionLabel;
      const heading = document.createElement('div');
      heading.className = 'stage-region-heading';
      heading.textContent = s.regionLabel;
      container.appendChild(heading);
    }
    container.appendChild(buildStageCard(s, onPick));
  }
}

/** 单张关卡卡片（分组标题与卡片拆分，保持 DOM 结构稳定） */
function buildStageCard(
  s: StageSummary,
  onPick: (stageId: string) => void,
): HTMLElement {
  const item = document.createElement('div');
  item.className = 'stage-item';
  if (!s.unlocked) item.classList.add('locked');
  if (s.hasBoss) item.classList.add('boss');
  item.dataset.stageId = s.id;

  // 序号
  const no = document.createElement('div');
  no.className = 'stage-no';
  no.textContent = s.unlocked ? s.id.replace(/^[a-z]+-/, '') : '🔒';
  item.appendChild(no);

  // 信息
  const info = document.createElement('div');
  info.className = 'stage-info';

  const name = document.createElement('div');
  name.className = 'stage-name';
  name.textContent = s.unlocked ? s.name : '未解锁';
  info.appendChild(name);

  const meta = document.createElement('div');
  meta.className = 'stage-meta';

  const objTag = document.createElement('span');
  objTag.className = `tag ${s.objective.type}`;
  objTag.textContent = s.objective.label;
  meta.appendChild(objTag);

  if (s.hasBoss) {
    const bossTag = document.createElement('span');
    bossTag.className = 'tag boss-tag';
    bossTag.textContent = 'BOSS';
    meta.appendChild(bossTag);
  }
  if (s.timeLimit !== null) {
    const limitTag = document.createElement('span');
    limitTag.textContent = `限时 ${s.timeLimit}s`;
    meta.appendChild(limitTag);
  }
  const waveTag = document.createElement('span');
  waveTag.textContent = `${s.waveCount} 波`;
  meta.appendChild(waveTag);

  info.appendChild(meta);
  item.appendChild(info);

  // 星级
  const stars = document.createElement('div');
  stars.className = 'stage-stars';
  for (let i = 0; i < 3; i++) {
    const star = document.createElement('span');
    if (i < s.stars) {
      star.textContent = '★';
    } else {
      star.textContent = '☆';
      star.className = 'off';
    }
    stars.appendChild(star);
  }
  item.appendChild(stars);

  if (s.unlocked) {
    item.addEventListener('click', () => onPick(s.id));
  }
  return item;
}

/**
 * 舰船卡片渲染
 * @param container 容器
 * @param ships 舰船列表
 * @param selectedId 当前选中
 * @param onPick 选中回调
 */
export function renderShipList(
  container: HTMLElement,
  ships: ShipSummary[],
  selectedId: string,
  onPick: (shipId: ShipId) => void,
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
    } else {
      stats.textContent = s.lockHint ?? '';
    }
    info.appendChild(stats);
    item.appendChild(info);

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
