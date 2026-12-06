/**
 * 资源路径完整性校验
 * 用法：npm run validate:paths
 *
 * 校验 `src/ui/cocos-contract.ts` 的 ASSET_PATHS 约定，
 * 与 assets/resources/ 下的真实文件一一对应。
 *
 * ## 为什么需要
 *
 * 资源路径是**约定**（代码里拼接）而非引用（编辑器里拖拽），
 * 拼错不会报错，只会在运行时静默加载失败。
 * 例如 `player_falcon_battle` 少写 `_01` 后缀，
 * 页面上就是一片空白，没有任何提示。
 */
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ASSET_PATHS, SFX_FILE_NAMES } from '../src/ui/cocos-contract.ts';
import { loadConfig } from '../src/config/index.ts';

const RES_ROOT = join(process.cwd(), 'assets', 'resources');

interface Issue {
  level: 'ERROR' | 'WARN';
  message: string;
}
interface SkinConfig {
  id: string;
  image: string;
}

const issues: Issue[] = [];
const error = (m: string) => issues.push({ level: 'ERROR', message: m });
const warn = (m: string) => issues.push({ level: 'WARN', message: m });

/** 资源目录 → 该目录下的文件集合 */
function filesIn(dir: string): Set<string> {
  const full = join(RES_ROOT, dir);
  const set = new Set<string>();
  if (!existsSync(full)) return set;
  for (const f of readdirSync(full)) {
    if (statSync(join(full, f)).isFile()) set.add(f);
  }
  return set;
}

/** 检查一个加载路径对应的文件是否存在（自动尝试常见扩展名） */
function resolveFile(path: string): string | null {
  const rel = path.replace(/^resources\//, '');
  const dir = rel.includes('/') ? rel.slice(0, rel.lastIndexOf('/')) : '';
  const stem = rel.includes('/') ? rel.slice(rel.lastIndexOf('/') + 1) : rel;
  const files = filesIn(dir);
  for (const ext of ['.png', '.jpg', '.jpeg', '.webp', '.ogg', '.wav']) {
    if (files.has(`${stem}${ext}`)) return `${stem}${ext}`;
  }
  return null;
}

// ── 1. 玩家舰船 ──────────────────────────────────────────
const config = loadConfig();
const skins = config.shop.skins as SkinConfig[];
const backgroundLocations = new Set(
  [...config.stages.values()].map((stage) => stage.backgroundLocation),
);
let checked = 0;

/** MVP 只开放猎隼与铁砧（PRD §15），其余舰型的资源属 V0.5+ */
const MVP_SHIPS = new Set(['falcon', 'anvil']);

for (const ship of config.ships.values()) {
  for (const variant of ['battle', 'idle', 'hit']) {
    const path = ASSET_PATHS.playerShip(ship.id, variant);
    checked += 1;
    if (resolveFile(path)) continue;
    if (!MVP_SHIPS.has(ship.id)) {
      // 非 MVP 舰型：资源未生成属预期
      warn(`玩家舰贴图未生成（V0.5+ 舰型，可接受）: ${path}`);
    } else if (variant === 'battle') {
      error(`MVP 玩家舰贴图缺失: ${path}`);
    } else {
      warn(`玩家舰姿态缺失（可接受）: ${path}`);
    }
  }
}

for (const skin of skins) {
  const path = ASSET_PATHS.playerSkin(skin.image);
  checked += 1;
  if (!resolveFile(path)) error(`商店皮肤贴图缺失: ${path}（${skin.id}）`);
}

// ── 2. 敌舰与 Boss ───────────────────────────────────────
/** MVP 的 5 种普通敌舰（PRD §15） */
const MVP_ENEMIES = new Set(['scout', 'interceptor', 'striker', 'turret', 'swarmling']);

for (const enemy of config.enemies.values()) {
  const variant = (enemy as { assetVariant?: string }).assetVariant ?? 'common';
  const path = ASSET_PATHS.enemyShip(enemy.id, variant);
  checked += 1;
  if (resolveFile(path)) continue;
  if (MVP_ENEMIES.has(enemy.id)) {
    error(`MVP 敌舰贴图缺失: ${path}（${enemy.name}）`);
  } else {
    warn(`敌舰贴图未生成（V0.5+ 敌舰，可接受）: ${path}（${enemy.name}）`);
  }
}
for (const boss of config.bosses.values()) {
  const variant = (boss as { assetVariant?: string }).assetVariant ?? 'hive';
  const path = ASSET_PATHS.boss(boss.id, variant);
  checked += 1;
  if (resolveFile(path)) continue;
  if (boss.id === 'seraph') {
    error(`MVP Boss 贴图缺失: ${path}（${boss.name}）`);
  } else {
    warn(`Boss 贴图未生成（V1.0+ Boss，可接受）: ${path}（${boss.name}）`);
  }
}

// ── 3. 弹幕 / 特效 / 拾取物 ─────────────────────────────
const REQUIRED_BULLETS = ['player_laser', 'enemy_direct', 'enemy_spread', 'player_missile'];
for (const id of REQUIRED_BULLETS) {
  const path = ASSET_PATHS.bullet(id);
  checked += 1;
  if (!resolveFile(path)) error(`弹幕贴图缺失: ${path}`);
}

const REQUIRED_EFFECTS = ['explode_small', 'explode_mid', 'hit_spark'];
for (const id of REQUIRED_EFFECTS) {
  const path = ASSET_PATHS.effect(id);
  checked += 1;
  if (!resolveFile(path)) warn(`特效贴图缺失: ${path}`);
}

// 逻辑层实际掉落的所有拾取物类型（world.ts spawnDrops，#67 接入渲染）
const REQUIRED_PICKUPS = ['energy', 'coin', 'ammo', 'crystal', 'shield_module', 'skin_shard'];
for (const id of REQUIRED_PICKUPS) {
  const path = ASSET_PATHS.pickup(id);
  checked += 1;
  if (!resolveFile(path)) error(`拾取物贴图缺失: ${path}`);
}

// ── 4. 背景（每个地点 3 层） ─────────────────────────────
for (const location of backgroundLocations) {
  for (const layer of ['far', 'mid', 'near']) {
    const path = ASSET_PATHS.background(location, layer);
    checked += 1;
    if (!resolveFile(path)) error(`背景缺失: ${path}`);
  }
}

// ── 5. UI 与图标 ────────────────────────────────────────
const REQUIRED_UI: { id: string; variant: string; required: boolean }[] = [
  { id: 'logo', variant: 'main', required: true },
  { id: 'button', variant: 'default', required: true },
  { id: 'panel', variant: 'default', required: true },
  { id: 'hpbar', variant: 'default', required: true },
  { id: 'battle', variant: 'hud', required: true },
  { id: 'main_menu', variant: 'bg', required: true },
  { id: 'stage_map', variant: 'bg', required: true },
  { id: 'shipyard', variant: 'bg', required: true },
  { id: 'result', variant: 'bg', required: true },
];
for (const { id, variant, required } of REQUIRED_UI) {
  const path = ASSET_PATHS.ui(id, variant);
  checked += 1;
  if (!resolveFile(path)) {
    if (required) error(`UI 资源缺失: ${path}`);
    else warn(`UI 资源缺失: ${path}`);
  }
}

const REQUIRED_ICONS = ['hp', 'shield', 'coin', 'alloy', 'crystal', 'skill', 'star', 'objective', 'ammo'];
for (const id of REQUIRED_ICONS) {
  const path = ASSET_PATHS.icon(id);
  checked += 1;
  if (!resolveFile(path)) warn(`图标缺失: ${path}`);
}
// 六舰专属技能图标（PRD §3.2；V1.0 技能图标优化）
for (const ship of config.ships.values()) {
  const path = ASSET_PATHS.icon(ship.skill.id);
  checked += 1;
  if (!resolveFile(path)) error(`技能图标缺失: ${path}（${ship.name}）`);
}

// ── 6. 音频 ─────────────────────────────────────────────
for (const [id, fileName] of Object.entries(SFX_FILE_NAMES)) {
  const path = ASSET_PATHS.audio(fileName);
  checked += 1;
  if (!resolveFile(path)) error(`音频缺失: ${id} → ${path}`);
}
for (const bgm of ['bgm_solar_battle', 'bgm_solar_result']) {
  const path = ASSET_PATHS.audio(bgm);
  checked += 1;
  if (!resolveFile(path)) error(`BGM 缺失: ${path}`);
}

// ── 7. 孤儿资源（存在但没有任何路径约定引用）──────────────
const referenced = new Set<string>();

for (const ship of config.ships.values()) {
  for (const variant of ['battle', 'idle', 'hit']) {
    referenced.add(ASSET_PATHS.playerShip(ship.id, variant));
  }
}
for (const enemy of config.enemies.values()) {
  const variant = (enemy as { assetVariant?: string }).assetVariant ?? 'common';
  referenced.add(ASSET_PATHS.enemyShip(enemy.id, variant));
}
for (const boss of config.bosses.values()) {
  const variant = (boss as { assetVariant?: string }).assetVariant ?? 'hive';
  referenced.add(ASSET_PATHS.boss(boss.id, variant));
}
for (const skin of skins) referenced.add(ASSET_PATHS.playerSkin(skin.image));
for (const id of REQUIRED_BULLETS) referenced.add(ASSET_PATHS.bullet(id));
for (const id of REQUIRED_EFFECTS) referenced.add(ASSET_PATHS.effect(id));
for (const id of REQUIRED_PICKUPS) referenced.add(ASSET_PATHS.pickup(id));
for (const location of backgroundLocations) {
  for (const layer of ['far', 'mid', 'near']) {
    referenced.add(ASSET_PATHS.background(location, layer));
  }
}
for (const { id, variant } of REQUIRED_UI) referenced.add(ASSET_PATHS.ui(id, variant));
for (const id of REQUIRED_ICONS) referenced.add(ASSET_PATHS.icon(id));

/** 扩展资源的已知前缀（有意保留，非孤儿） */
const EXT_PREFIXES = [
  'player_', // 全部姿态与涂装
  'enemy_',
  'boss_',
  'ui_',
  'icon_',
];

/** 已登记的预留资源（V1.5 特效包范围，PRD §3.3 引擎/护盾特效切换） */
const RESERVED_ASSETS = new Set([
  'resources/effects/effect_engine_trail_01',
  'resources/effects/effect_explode_boss_01',
  'resources/effects/effect_shield_break_01',
]);

const orphanCandidates: string[] = [];
for (const dir of ['ships', 'bullets', 'effects', 'pickups', 'backgrounds', 'ui']) {
  for (const f of filesIn(dir)) {
    const stem = f.replace(/\.(png|jpg|jpeg|webp|ogg|wav)$/i, '');
    const path = `resources/${dir}/${stem}`;
    if (referenced.has(path)) continue;
    // 已登记的预留资源（V1.5 特效包）不算孤儿
    if (RESERVED_ASSETS.has(path)) continue;
    // 音频资源单独管理
    if (dir === 'audio') continue;
    // 扩展资源（多姿态/多涂装/后续版本敌舰）不算孤儿
    const isExtension = EXT_PREFIXES.some((p) => stem.startsWith(p));
    if (!isExtension) orphanCandidates.push(path);
  }
}
if (orphanCandidates.length) {
  warn(`发现 ${orphanCandidates.length} 个未被路径约定引用的资源:`);
  for (const p of orphanCandidates.slice(0, 10)) warn(`  ${p}`);
  if (orphanCandidates.length > 10) warn(`  ...还有 ${orphanCandidates.length - 10} 个`);
}

// ── 输出 ────────────────────────────────────────────────
console.log(`资源路径校验：检查 ${checked} 条路径约定`);
const errors = issues.filter((i) => i.level === 'ERROR');
const warns = issues.filter((i) => i.level === 'WARN');
if (warns.length) {
  console.log(`警告 ${warns.length} 条:`);
  for (const w of warns) console.log(`  [WARN] ${w.message}`);
}
if (errors.length) {
  console.log(`错误 ${errors.length} 条:`);
  for (const e of errors) console.log(`  [ERROR] ${e.message}`);
  process.exit(1);
}
console.log(`校验完成：0 错误，${warns.length} 警告`);
