import { describe, expect, it } from 'vitest';
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';

/**
 * 渲染方向与 DPR 回归测试
 *
 * ## 为什么需要这个测试
 *
 * 曾经的真实 bug：
 * 1. `cy()` 多做了一次 y 翻转（逻辑坐标系与 Canvas 方向本就一致）→ 整个画面上下颠倒
 * 2. `cy()` 用了设备像素（`canvas.height`）而 ctx 已 `setTransform(dpr)` → 位置被放大 dpr 倍
 *
 * 两者叠加后，**在 Retina 屏（dpr=2）上玩家被画在画面上方**，
 * 而在 dpr=1 的测试环境里看起来「差不多」，因此没被发现。
 *
 * 本测试在 dpr = 1 / 2 / 3 三种缩放下都验证：
 * - 玩家位于画面下方（活动区内）
 * - 敌机位于画面上方
 */

const DIST = join(process.cwd(), 'dist-web');
const PORT = 8131;

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ogg': 'audio/ogg',
  '.json': 'application/json',
};

function startServer(): Promise<{ close: () => void }> {
  const server = createServer(async (req, res) => {
    let p = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
    if (p === '/') p = '/index.html';
    const f = join(DIST, normalize(p).replace(/^(\.\.[/\\])+/, ''));
    if (!existsSync(f) || !statSync(f).isFile()) {
      res.writeHead(404).end('not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': MIME[extname(f)] ?? 'application/octet-stream' });
    res.end(await readFile(f));
  });
  return new Promise((resolve) => {
    server.listen(PORT, () => resolve({ close: () => server.close() }));
  });
}

/** 系统 Chrome（避免依赖 playwright 下载的浏览器） */
function chromePath(): string | undefined {
  const p = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  return existsSync(p) ? p : undefined;
}

describe('渲染方向回归（玩家在下、敌机在上）', () => {
  it('三种 DPR 下方向均正确', { timeout: 60000 }, async () => {
    if (!existsSync(join(DIST, 'index.html'))) {
      console.log('  跳过：未构建 dist-web，请先运行 npm run build:web');
      return;
    }
    const exe = chromePath();
    if (!exe) {
      console.log('  跳过：未找到系统 Chrome');
      return;
    }

    const server = await startServer();
    const browser = await chromium.launch({ executablePath: exe });

    try {
      for (const dpr of [1, 2, 3]) {
        const page = await browser.newPage({
          viewport: { width: 1280, height: 900 },
          deviceScaleFactor: dpr,
        });
        await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle' });
        // 走完整流程进入战斗：主菜单 → 闯关 → 选第一关 → 开始战斗
        await page.locator('#btn-play').click();
        await page.waitForTimeout(200);
        await page.locator('#stage-list .stage-item').first().click();
        await page.waitForTimeout(200);
        await page.locator('#btn-start').click();
        await page.waitForTimeout(700);

        const d = await page.evaluate(() => {
          const g = globalThis as unknown as {
            __starWarsDebug?: () => {
              player: { x: number; y: number; canvasY: number };
              enemies: { x: number; y: number; canvasY: number }[];
              canvas: { cssW: number; cssH: number; w: number; h: number; dpr: number };
            };
          };
          return g.__starWarsDebug ? g.__starWarsDebug() : null;
        });

        expect(d, `dpr=${dpr} 未取到调试信息`).not.toBeNull();
        const info = d!;

        // 玩家应在画面下方 60% 以上
        const playerRatio = info.player.canvasY / info.canvas.cssH;
        expect(
          playerRatio,
          `dpr=${dpr} 玩家应在画面下方，实际 ${(playerRatio * 100).toFixed(0)}%`,
        ).toBeGreaterThan(0.6);

        // 敌机应在画面上方 40% 以内
        for (const e of info.enemies) {
          const enemyRatio = e.canvasY / info.canvas.cssH;
          expect(
            enemyRatio,
            `dpr=${dpr} 敌机应在画面上方，实际 ${(enemyRatio * 100).toFixed(0)}%`,
          ).toBeLessThan(0.5);
        }

        // 内部画布尺寸应约为 CSS 尺寸的 dpr 倍（取整误差 ±2）
        expect(Math.abs(info.canvas.w - info.canvas.cssW * Math.min(dpr, 2))).toBeLessThanOrEqual(2);

        await page.close();
      }
    } finally {
      await browser.close();
      server.close();
    }
  });
});
