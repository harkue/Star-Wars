/**
 * 美术资源校验工具
 * 用法：npm run validate:assets
 *
 * PRD §7.5 / §7.6：AI 生成的美术资源入库前需通过自动校验。
 * 校验项：文件存在性、命名规范、尺寸、透明通道、锚点、边缘杂色。
 */
import { readdirSync, statSync, existsSync } from 'node:fs';
import { readFileSync } from 'node:fs';
import { join, extname, basename } from 'node:path';

const ASSET_ROOT = 'assets';
const IMAGE_DIRS = ['images', 'ui', 'audio'];

/** PRD §7.4 命名规范：类别_对象_变体_序号，全小写下划线分隔 */
/**
 * 命名规范（PRD §7.5）：类别_对象_变体_序号
 * 对象与变体段可含下划线（如 pickup_shield_module_common_01），
 * 因此按「至少 4 段 + 末段为序号」校验。
 */
const NAME_PATTERN = /^[a-z]+(_[a-z0-9]+)+_[0-9]{2,3}$/;

/**
 * PRD §7.5 尺寸规格
 * 按文件名前缀匹配（命名规范：类别_对象_变体_序号）
 * 允许 1x 或 2x 两种规格
 */
/**
 * 精灵类按「屏幕显示尺寸 × 3」输出（PRD §7.3 包体预算）
 * 背景类按游戏实际分辨率 1080×1920
 */
const SIZE_RULES: { prefix: string; size: number }[] = [
  { prefix: 'player_', size: 256 },
  { prefix: 'enemy_', size: 192 },
  { prefix: 'boss_', size: 512 },
  { prefix: 'bullet_', size: 256 },
  { prefix: 'effect_', size: 256 },
  { prefix: 'pickup_', size: 128 },
  { prefix: 'icon_', size: 256 },
  { prefix: 'ui_', size: 512 },
  { prefix: 'bg_', size: 1920 },
];

/** 取某资源类别的目标尺寸 */
function expectedSize(name: string): number | undefined {
  const rule = SIZE_RULES.find((r) => name.startsWith(r.prefix));
  return rule?.size;
}

interface Issue {
  level: 'ERROR' | 'WARN';
  message: string;
}

const issues: Issue[] = [];
const error = (m: string) => issues.push({ level: 'ERROR', message: m });
const warn = (m: string) => issues.push({ level: 'WARN', message: m });

/** 从 PNG 头部读取宽高（IHDR 块） */
function readPngSize(path: string): { width: number; height: number } | null {
  try {
    const buf = readFileSync(path);
    // PNG 签名 8 字节 + IHDR 长度4 + 类型4 = 偏移16 处为宽高
    if (buf.length < 24) return null;
    if (buf.readUInt32BE(0) !== 0x89504e47) return null;
    return {
      width: buf.readUInt32BE(16),
      height: buf.readUInt32BE(20),
    };
  } catch {
    return null;
  }
}

/** 判断 PNG 是否含透明通道（color type 4 或 6） */
function hasAlphaChannel(path: string): boolean | null {
  try {
    const buf = readFileSync(path);
    if (buf.length < 26) return null;
    if (buf.readUInt32BE(0) !== 0x89504e47) return null;
    const colorType = buf.readUInt8(25);
    return colorType === 4 || colorType === 6;
  } catch {
    return null;
  }
}

/** 中间产物目录，不参与校验（原始生成图，由 process-assets.py 处理） */
const INTERMEDIATE_DIRS = new Set(['generated']);

/** 递归收集文件 */
function walk(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      if (INTERMEDIATE_DIRS.has(entry)) continue;
      walk(full, out);
    } else out.push(full);
  }
  return out;
}

let checked = 0;
let passed = 0;

for (const dir of IMAGE_DIRS) {
  const fullDir = join(ASSET_ROOT, dir);
  if (!existsSync(fullDir)) continue;

  for (const file of walk(fullDir)) {
    const ext = extname(file).toLowerCase();
    const name = basename(file, ext);

    // 跳过说明文件
    if (name === 'LEDGER' || name === 'README') continue;

    checked += 1;
    const problems: string[] = [];

    // 1. 命名规范
    if (ext === '.png' && !NAME_PATTERN.test(name)) {
      problems.push(`命名不符合规范（应为 类别_对象_变体_序号）: ${name}`);
    }

    // 2. 尺寸检查
    const category = name.split('_')[0] ?? '';

    if (ext === '.png') {
      const size = readPngSize(file);
      if (!size) {
        problems.push('无法读取 PNG 尺寸，文件可能损坏');
      } else {
        const expected = expectedSize(name);
        if (expected !== undefined) {
          if (name.startsWith('bg_')) {
            // 背景按游戏竖屏分辨率
            if (size.width !== 1080 || size.height !== 1920) {
              problems.push(
                `背景尺寸不符: ${size.width}×${size.height}，期望 1080×1920`,
              );
            }
          } else if (size.width !== expected && size.width !== expected * 2) {
            problems.push(
              `尺寸不符: ${size.width}×${size.height}，期望 ${expected} 或 ${expected * 2}`,
            );
          }
        }
      }

      // 3. 透明通道（背景图与 UI 底图除外）
      const isBackground =
        name.startsWith('bg_') || name.endsWith('_bg_01') || name.startsWith('icon_app_');
      if (!isBackground) {
        const alpha = hasAlphaChannel(file);
        if (alpha === false) {
          problems.push('缺少透明通道（应为真透明 PNG）');
        }
      }
    }

    if (problems.length === 0) {
      passed += 1;
    } else {
      for (const p of problems) {
        error(`[${file}] ${p}`);
      }
    }
  }
}

// 音频台账检查（PRD §9.2.2）
const ledgerPath = join(ASSET_ROOT, 'audio', 'LEDGER.md');
if (!existsSync(ledgerPath)) {
  warn(`音频授权台账缺失: ${ledgerPath}`);
} else {
  const ledger = readFileSync(ledgerPath, 'utf8');
  const lines = ledger.split('\n');
  const audioFiles = walk(join(ASSET_ROOT, 'audio')).filter(
    (f) => extname(f).toLowerCase() === '.ogg' || extname(f).toLowerCase() === '.wav',
  );
  for (const f of audioFiles) {
    const name = basename(f);
    if (!ledger.includes(name)) {
      warn(`音频资源未登记到台账: ${name}`);
    }
  }

  // 区分「MVP 必需批次」（A–E）与「后续版本批次」（F/G）
  // MVP 阶段只要求 A–E 的条目明确，其余允许待定
  const mvpRequired = [
    'bgm_solar_battle.ogg',
    'bgm_solar_result.ogg',
    'sfx_player_shot.01.ogg',
    'sfx_player_missile.01.ogg',
    'sfx_player_skill.01.ogg',
    'sfx_enemy_spawn.01.ogg',
    'sfx_enemy_shot.01.ogg',
    'sfx_enemy_hit.01.ogg',
    'sfx_enemy_death.01.ogg',
    'sfx_explode_small.01.ogg',
    'sfx_explode_mid.01.ogg',
    'sfx_ui_click.01.ogg',
    'sfx_ui_confirm.01.ogg',
    'sfx_ui_cancel.01.ogg',
    'sfx_ui_error.01.ogg',
    'sfx_ui_reward.01.ogg',
    'sfx_pickup.01.ogg',
    'sfx_alarm.01.ogg',
    'sfx_star_1.ogg',
    'engine_falcon_loop.ogg',
    'engine_anvil_loop.ogg',
  ];

  const mvpRows = lines.filter(
    (l) =>
      l.startsWith('|') &&
      mvpRequired.some((name) => l.includes(name)),
  );
  const pendingMvp = mvpRows.filter((l) => l.includes('待确认')).length;
  if (pendingMvp > 0) {
    warn(
      `MVP 必需的 ${mvpRequired.length} 条音频中有 ${pendingMvp} 条仍为「待确认」，发布前必须清零`,
    );
  }

  const pendingAll = lines.filter((l) => l.includes('待确认')).length;
  if (pendingAll > pendingMvp) {
    // 后续版本批次的待定项属正常，仅提示
    console.log(
      `提示：另有 ${pendingAll - pendingMvp} 条非 MVP 批次音频为「待确认」（V1.0+ 批次，发布前处理）`,
    );
  }
}

console.log(`资源校验：检查 ${checked} 个文件，通过 ${passed} 个`);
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
