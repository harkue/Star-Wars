/**
 * 资源与功能覆盖度盘点
 * 用法：node --experimental-strip-types tools/audit.ts
 *
 * 列出：
 * 1. 美术资源覆盖度（按配置表需要的资源 vs 实际文件）
 * 2. 音频资源覆盖度
 * 3. 未实现的功能点（对照 PRD 的实现清单）
 */
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { loadConfig } from '../src/config/index.ts';
import { ASSET_PATHS, SFX_FILE_NAMES } from '../src/ui/cocos-contract.ts';

const RES = join(process.cwd(), 'assets', 'resources');

function filesIn(dir: string): Set<string> {
  const full = join(RES, dir);
  const set = new Set<string>();
  if (!existsSync(full)) return set;
  for (const f of readdirSync(full)) set.add(f);
  return set;
}

/** 去掉扩展名 */
const stem = (f: string): string => f.replace(/\.[a-z0-9]+$/i, '');

const ships = filesIn('ships');
const backgrounds = filesIn('backgrounds');
const pickups = filesIn('pickups');
const effects = filesIn('effects');
const bullets = filesIn('bullets');
const ui = filesIn('ui');

console.log('════════ 美术资源覆盖度 ════════\n');

const config = loadConfig();
const missing: { group: string; name: string }[] = [];
const have: { group: string; name: string }[] = [];

/** 玩家舰：每型至少要有 battle 姿态 */
for (const ship of config.ships.values()) {
  const id = ship.id;
  const need = `player_${id}_battle_01`;
  const variants = ['battle', 'idle', 'hit'];
  let ok = true;
  for (const v of variants) {
    const key = `player_${id}_${v}_01`;
    if (ships.has(`${key}.png`)) have.push({ group: '玩家舰', name: key });
    else {
      missing.push({ group: '玩家舰', name: key });
      ok = false;
    }
  }
  if (!ok) {
    // battle 缺失是硬伤
    if (!ships.has(`${need}.png`)) {
      console.log(`  ⚠ 玩家舰 ${id} 缺少 battle 姿态（必需）`);
    }
  }
}

/** 敌舰 */
for (const enemy of config.enemies.values()) {
  const variant = (enemy as { assetVariant?: string }).assetVariant ?? 'common';
  const key = `enemy_${enemy.id}_${variant}_01`;
  if (ships.has(`${key}.png`)) have.push({ group: '敌舰', name: key });
  else missing.push({ group: '敌舰', name: key });
}

/** Boss */
for (const boss of config.bosses.values()) {
  const variant = (boss as { assetVariant?: string }).assetVariant ?? 'hive';
  const key = `boss_${boss.id}_${variant}_01`;
  if (ships.has(`${key}.png`)) have.push({ group: 'Boss', name: key });
  else missing.push({ group: 'Boss', name: key });
}

/** 背景：每个地点 3 层 */
const LOCATIONS = ['venus', 'asteroid', 'jupiter', 'neptune'];
for (const loc of LOCATIONS) {
  for (const layer of ['far', 'mid', 'near']) {
    const key = `bg_${loc}_${layer}_01`;
    if (backgrounds.has(`${key}.jpg`)) have.push({ group: '背景', name: key });
    else missing.push({ group: '背景', name: key });
  }
}

/** 拾取物 */
for (const p of ['energy', 'coin', 'ammo', 'shield_module', 'crystal', 'skin_shard']) {
  const key = `pickup_${p}_common_01`;
  if (pickups.has(`${key}.png`)) have.push({ group: '拾取物', name: key });
  else missing.push({ group: '拾取物', name: key });
}

/** 特效 */
for (const e of ['explode_small', 'explode_mid', 'explode_boss', 'hit_spark', 'shield_break', 'engine_trail']) {
  const key = `effect_${e}_01`;
  if (effects.has(`${key}.png`)) have.push({ group: '特效', name: key });
  else missing.push({ group: '特效', name: key });
}

/** 弹幕 */
for (const b of ['player_laser', 'enemy_direct', 'enemy_spread', 'player_missile']) {
  const key = `bullet_${b}_01`;
  if (bullets.has(`${key}.png`)) have.push({ group: '弹幕', name: key });
  else missing.push({ group: '弹幕', name: key });
}

/** UI 与图标 */
for (const [id, variant] of [
  ['logo', 'main'], ['button', 'default'], ['panel', 'default'], ['hpbar', 'default'],
  ['battle', 'hud'], ['main_menu', 'bg'], ['stage_map', 'bg'], ['shipyard', 'bg'], ['result', 'bg'],
] as [string, string][]) {
  const key = `ui_${id}_${variant}_01`;
  if (ui.has(`${key}.png`) || ui.has(`${key}.jpg`)) have.push({ group: 'UI', name: key });
  else missing.push({ group: 'UI', name: key });
}
for (const i of ['hp', 'shield', 'coin', 'alloy', 'crystal', 'skill', 'star', 'objective', 'ammo']) {
  const key = `icon_${i}_common_01`;
  if (ui.has(`${key}.png`)) have.push({ group: '图标', name: key });
  else missing.push({ group: '图标', name: key });
}

/** 应用图标 */
for (const size of [1024, 512, 180, 120, 76]) {
  const key = `icon_app_${size}_01`;
  if (ui.has(`${key}.png`) || ui.has(`${key}.jpg`)) have.push({ group: '应用图标', name: key });
  else missing.push({ group: '应用图标', name: key });
}

/** 汇总 */
const byGroup = new Map<string, { have: number; miss: string[] }>();
for (const h of have) {
  const g = byGroup.get(h.group) ?? { have: 0, miss: [] };
  g.have += 1;
  byGroup.set(h.group, g);
}
for (const m of missing) {
  const g = byGroup.get(m.group) ?? { have: 0, miss: [] };
  g.miss.push(m.name);
  byGroup.set(m.group, g);
}

for (const [group, v] of byGroup) {
  const total = v.have + v.miss.length;
  const pct = Math.round((v.have / total) * 100);
  console.log(
    `  ${group.padEnd(8)} ${String(v.have).padStart(3)}/${String(total).padStart(3)} (${pct}%)` +
      (v.miss.length ? `  缺: ${v.miss.join(', ')}` : ''),
  );
}

const totalHave = have.length;
const totalAll = have.length + missing.length;
console.log(`\n  合计 ${totalHave}/${totalAll} (${Math.round((totalHave / totalAll) * 100)}%)`);

/** 音频 */
console.log('\n════════ 音频资源覆盖度 ════════\n');
const audio = filesIn('audio');
const audioMissing: string[] = [];
for (const [id, file] of Object.entries(SFX_FILE_NAMES)) {
  if (!audio.has(`${file}.ogg`)) audioMissing.push(`${id} → ${file}.ogg`);
}
for (const bgm of ['bgm_solar_battle', 'bgm_solar_result']) {
  if (!audio.has(`${bgm}.ogg`)) audioMissing.push(`${bgm}.ogg`);
}
const sfxTotal = Object.keys(SFX_FILE_NAMES).length;
const sfxHave = sfxTotal - audioMissing.length;
console.log(`  音效 ${sfxHave}/${sfxTotal}`);
const bgmHave = ['bgm_solar_battle', 'bgm_solar_result'].filter((b) => audio.has(`${b}.ogg`)).length;
console.log(`  BGM  ${bgmHave}/2`);
if (audioMissing.length) {
  console.log(`  缺: ${audioMissing.join(', ')}`);
}

/** 功能实现状态 */
console.log('\n════════ 功能实现状态 ════════\n');

interface Feature {
  name: string;
  version: string;
  status: 'done' | 'partial' | 'todo';
  note: string;
}

const features: Feature[] = [
  { name: '战斗核心（移动/开火/碰撞/敌机AI/掉落）', version: 'MVP', status: 'done', note: 'src/core/battle' },
  { name: '关卡与目标判定（5 种）', version: 'MVP', status: 'done', note: 'src/core/stage' },
  { name: '得分与评星', version: 'MVP', status: 'done', note: 'src/core/score' },
  { name: '存档与迁移', version: 'MVP', status: 'done', note: 'src/core/save' },
  { name: '界面流程（主菜单→闯关→准备→战斗→结算）', version: 'MVP', status: 'done', note: 'web/ + src/ui' },
  { name: 'Cocos 表现层组件', version: 'MVP', status: 'partial', note: '组件已写，场景需在编辑器内搭建' },
  { name: '微信小游戏适配', version: 'MVP', status: 'done', note: 'src/platform/wechat' },
  { name: '后端服务（登录/排行/兑换码）', version: 'MVP', status: 'done', note: 'server/' },
  { name: '敌机特殊行为（自爆/隐形/召唤/吞噬/闪现）', version: 'MVP', status: 'done', note: 'src/core/battle/world.ts，11 种行为' },
  { name: 'Boss 专属机制与阶段弹幕', version: 'MVP', status: 'done', note: '5 个 Boss 各自机制 + 阶段调优' },
  { name: '新手引导接入流程', version: 'V1.0', status: 'done', note: 'src/ui/app-flow.ts 驱动' },
  { name: '签到与每日挑战界面', version: 'V1.5', status: 'done', note: 'assets/scripts/ui/SignInView.ts' },
  { name: '僚舰编队', version: 'V0.5', status: 'done', note: '跟随 + 自动攻击，主舰 40% 火力' },
  { name: '改装槽 / 舰船升级树', version: 'V0.5', status: 'done', note: '4 槽位 × 8 改装件 + 10 级升级树' },
  { name: '商店与皮肤', version: 'V1.0', status: 'done', note: '皮肤/主题包/便利道具，星币+碎片双通道' },
  { name: '兑换码', version: 'V1.0', status: 'done', note: '5 档位 + 一次性/每日限制' },
  { name: '排行榜', version: 'V1.0', status: 'done', note: '5 榜单 + 防刷分 + 展示裁剪' },
  { name: '扫荡功能', version: 'V1.0', status: 'done', note: 'src/core/stage/sweep.ts' },
];

for (const f of features) {
  const mark = f.status === 'done' ? '✓' : f.status === 'partial' ? '◐' : '○';
  console.log(`  ${mark} [${f.version.padEnd(5)}] ${f.name.padEnd(34)} ${f.note}`);
}

const todo = features.filter((f) => f.status === 'todo');
const partial = features.filter((f) => f.status === 'partial');
console.log(
  `\n  完成 ${features.length - todo.length - partial.length}/${features.length}` +
    `　部分 ${partial.length}　未做 ${todo.length}`,
);
