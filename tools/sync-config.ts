/**
 * 配置数据同步
 * 用法：npm run sync:config
 *
 * 把 config/*.json 编译为 src/config/data.ts。
 *
 * ## 为什么要这一步
 *
 * 配置数据必须能被 **Node 工具链**（模拟器、校验器、后端）与 **浏览器**（试玩页）
 * 同时读取，但：
 * - Node 工具链用 `fs` 同步读，最自然
 * - 浏览器不能用 `fs`，且 `import ... with { type: 'json' }` 在部分构建链上支持不佳
 *
 * 因此把 JSON **编译为 TS 数据模块**：既保持同步 API，
 * 又让任何环境都能直接 import，无需运行时 IO。
 *
 * config/*.json 仍是唯一数据源，本脚本保证两者一致
 * （由 tests/config.test.ts 的「数据同步一致性」用例校验）。
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const configDir = join(root, 'config');
const outFile = join(root, 'src', 'config', 'data.ts');

const FILES = [
  'ships.json',
  'enemies.json',
  'stages.json',
  'difficulty.json',
  'drops.json',
  'drop-progression.json',
  'economy.json',
  'modifications.json',
  'breakthrough.json',
  'shop.json',
  'stamina.json',
  'escorts.json',
  'weapons.json',
  'events.json',
  'achievements.json',
  'battle-pass.json',
];

const parts: string[] = [];

/** 把标识符转成合法的 TS 导出名 */
function exportName(file: string): string {
  return (
    file
      .replace('.json', '')
      .replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())
      .replace(/([a-z])([A-Z])/g, '$1$2') + 'Data'
  );
}

parts.push(`/**
 * 配置数据（自动生成，请勿手改）
 *
 * 由 tools/sync-config.ts 从 config/*.json 生成。
 * 修改数值请改 config/ 下的 JSON，然后运行 \`npm run sync:config\`。
 *
 * 生成时间：${new Date().toISOString()}
 */
`);

for (const file of FILES) {
  const raw = readFileSync(join(configDir, file), 'utf8');
  // 保持 JSON 格式嵌入，便于阅读与 diff
  const formatted = raw.trimEnd();
  parts.push(
    `/** 来自 config/${file} */\nexport const ${exportName(file)} = ${formatted} as const;\n`,
  );
}

parts.push(`/** 全部配置表（用于一致性校验） */
export const ALL_CONFIG_DATA = {
  ${FILES.map((f) => `'${f}': ${exportName(f)}`).join(',\n  ')},
} as const;
`);

writeFileSync(outFile, parts.join('\n'), 'utf8');

console.log(`已生成 ${outFile}`);
console.log(`  源文件：${FILES.length} 张配置表`);
console.log(`  输出大小：${(parts.join('\n').length / 1024).toFixed(1)} KB`);
