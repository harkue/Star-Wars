/**
 * ASCII 战场渲染器
 *
 * 把 BattleWorld 的状态渲染成终端字符画，用于 headless 演示与调试。
 * 纯逻辑层，不依赖任何引擎。
 */
import type { BattleWorld } from '../src/core/battle/world.ts';
import { SCREEN } from '../src/core/types.ts';

/** 渲染选项 */
export interface AsciiOptions {
  /** 输出宽度（列） */
  width?: number;
  /** 输出高度（行） */
  height?: number;
  /** 是否显示 HUD */
  showHud?: boolean;
  /** 是否使用 ANSI 颜色 */
  color?: boolean;
}

/** ANSI 颜色 */
const C = {
  reset: '[0m',
  dim: '[2m',
  bold: '[1m',
  red: '[31m',
  green: '[32m',
  yellow: '[33m',
  blue: '[34m',
  magenta: '[35m',
  cyan: '[36m',
  white: '[37m',
  gray: '[90m',
};

/** 角色 */
const CH = {
  player: '@',
  enemy: 'x',
  elite: 'X',
  boss: 'B',
  playerBullet: '|',
  enemyBullet: '*',
  pickup: '+',
  target: 'T',
  empty: ' ',
};

/**
 * 渲染战场
 * @param world 战斗世界
 */
export function renderBattle(world: BattleWorld, options: AsciiOptions = {}): string {
  const width = options.width ?? 60;
  const height = options.height ?? 26;
  const color = options.color ?? false;

  // 建立字符画布
  const grid: string[][] = [];
  for (let y = 0; y < height; y++) {
    grid.push(new Array<string>(width).fill(CH.empty));
  }

  /** 逻辑坐标 → 字符画布坐标 */
  const toCol = (x: number): number =>
    Math.floor((x / SCREEN.width) * width);
  const toRow = (y: number): number =>
    Math.floor((y / SCREEN.height) * height);

  const put = (x: number, y: number, ch: string, tint?: string): void => {
    const c = toCol(x);
    const r = toRow(y);
    if (r < 0 || r >= height || c < 0 || c >= width) return;
    // 后绘制的覆盖先绘制的（玩家与目标单位优先）
    grid[r]![c] = color && tint ? `${tint}${ch}${C.reset}` : ch;
  };

  // 目标单位
  const t = world.targetUnit;
  if (t && t.alive) put(t.x, t.y, CH.target, C.cyan);

  // 敌方弹幕
  world.enemyBullets.forEach((b) => put(b.x, b.y, CH.enemyBullet, C.magenta));

  // 玩家弹幕
  world.playerBullets.forEach((b) => put(b.x, b.y, CH.playerBullet, C.blue));

  // 拾取物
  world.pickups.forEach((p) => put(p.x, p.y, CH.pickup, C.green));

  // 敌舰
  world.enemies.forEach((e) => {
    const isBoss = e.phaseThresholds.length > 0;
    put(e.x, e.y, isBoss ? CH.boss : e.elite ? CH.elite : CH.enemy,
        isBoss ? C.red : e.elite ? C.yellow : C.red);
  });

  // 玩家（最后画，保证在最上层）
  const p = world.player;
  if (p.alive) put(p.x, p.y, CH.player, C.green);

  const lines = grid.map((row) => row.join(''));

  if (options.showHud !== false) {
    lines.push('');
    lines.push(hudText(world, color));
  }

  return lines.join('\n');
}

/** HUD 文本 */
function hudText(world: BattleWorld, color: boolean): string {
  const p = world.player;
  const t = world.targetUnit;
  const parts = [
    `HP ${Math.ceil(p.hp)}/${p.maxHp}`,
    `盾 ${Math.ceil(p.shield)}`,
    `击杀 ${p.stats.kills}`,
    `擦弹 ${p.stats.graze}`,
    `连击 ${p.stats.combo}`,
    `用时 ${world.elapsed.toFixed(1)}s`,
  ];
  if (world.timeRemaining !== null) {
    parts.push(`倒计时 ${world.timeRemaining.toFixed(1)}s`);
  }
  if (t) {
    parts.push(`目标 ${Math.ceil(t.hp)}/${t.maxHp}`);
  }
  const body = parts.join('  ');
  return color ? `${C.gray}${body}${C.reset}` : body;
}

/** 图例 */
export const LEGEND = `
图例: ${CH.player}=玩家  ${CH.enemy}=敌舰  ${CH.elite}=精英  ${CH.boss}=Boss
      ${CH.playerBullet}=玩家弹  ${CH.enemyBullet}=敌弹  ${CH.pickup}=拾取  ${CH.target}=目标单位
`;
