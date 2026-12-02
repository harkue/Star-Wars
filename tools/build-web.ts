/**
 * 浏览器试玩页构建
 * 用法：npm run build:web
 *
 * 把 src/core 的纯逻辑层 + src/config + src/ui 的数据层编译为浏览器可运行的 ESM，
 * 与 web/ 下的渲染层一起输出到 dist-web/。
 *
 * 关键：逻辑层零引擎依赖，因此可以直接在浏览器里跑，
 * 这也是「程序可正常运行」最直接的证明。
 */
import { build } from 'esbuild';
import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const outDir = join(root, 'dist-web');

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

// 1. 打包逻辑层为 ESM
const result = await build({
  entryPoints: [join(root, 'web', 'main.ts')],
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: ['es2022'],
  outfile: join(outDir, 'app.js'),
  sourcemap: true,
  // JSON 配置表需要内联（浏览器不能读文件系统）
  loader: { '.json': 'json' },
  logLevel: 'info',
});

// 2. 复制静态资源
cpSync(join(root, 'web', 'index.html'), join(outDir, 'index.html'));
cpSync(join(root, 'web', 'style.css'), join(outDir, 'style.css'));
cpSync(join(root, 'assets', 'resources'), join(outDir, 'resources'), {
  recursive: true,
});

console.log('');
console.log('构建完成 → dist-web/');
console.log('  在该目录启动静态服务器即可试玩：');
console.log('    cd dist-web && python3 -m http.server 8080');
console.log('  然后浏览器打开 http://localhost:8080');
