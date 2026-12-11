import { describe, expect, it } from 'vitest';
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';

/**
 * Web 端交互回归测试（退出按钮 / 引导跳过 / 战机全屏移动）
 *
 * 覆盖：
 * 1. 战斗中退出按钮绝对定位在左上角、可见可点，并弹出确认浮层
 * 2. 新手引导点击跳过后真正隐藏（display:none）
 * 3. 指针滑出画布边界不中断拖拽，战机可移动到上半屏
 */

const DIST = join(process.cwd(), 'dist-web');
const PORT = 8135;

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

function chromePath(): string | undefined {
  const p = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  return existsSync(p) ? p : undefined;
}

describe('Web 交互回归（退出按钮 / 引导跳过 / 全屏移动）', () => {
  it(
    '退出按钮可见且定位左上、引导跳过真正隐藏、战机可移动到上半屏',
    { timeout: 60000 },
    async () => {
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
      const page = await browser.newPage({ viewport: { width: 420, height: 900 } });
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));

      try {
        await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle' });

        // 进入战斗（第一关）
        await page.locator('#btn-play').click();
        await page.waitForTimeout(300);
        await page.locator('#stage-list .stage-node').first().click();
        await page.waitForTimeout(300);
        await page.locator('#btn-start').click();
        await page.waitForTimeout(500);

        // ── 1. 退出按钮：绝对定位在左上角、可见 ──
        const quit = await page.locator('#btn-quit').evaluate((el) => {
          const r = el.getBoundingClientRect();
          const cs = el.ownerDocument.defaultView!.getComputedStyle(el);
          return { x: r.x, y: r.y, w: r.width, h: r.height, position: cs.position };
        });
        expect(quit.position).toBe('absolute');
        expect(quit.x).toBeLessThan(30); // 靠左
        expect(quit.y).toBeLessThan(60); // 靠上
        expect(quit.w).toBeGreaterThan(20);
        expect(quit.h).toBeGreaterThan(20);
        expect(await page.locator('#btn-quit').isVisible()).toBe(true);

        // 点击退出 → 确认浮层显示，再点「继续战斗」收起
        await page.locator('#btn-quit').click();
        await expect
          .poll(async () => page.locator('#quit-confirm').isVisible(), { timeout: 3000 })
          .toBe(true);
        await page.locator('#btn-quit-stay').click();
        await expect
          .poll(async () => page.locator('#quit-confirm').isVisible(), { timeout: 3000 })
          .toBe(false);

        // ── 2. 新手引导：点击跳过后真正隐藏 ──
        const tutorial = page.locator('#tutorial-overlay');
        await expect.poll(async () => tutorial.isVisible(), { timeout: 5000 }).toBe(true);
        await page.locator('#tutorial-skip').click();
        await expect.poll(async () => tutorial.isVisible(), { timeout: 3000 }).toBe(false);
        const tutDisplay = await tutorial.evaluate(
          (el) => el.ownerDocument.defaultView!.getComputedStyle(el).display,
        );
        expect(tutDisplay).toBe('none');

        // ── 3. 战机可移动到上半屏：指针拖到画布外仍持续移动 ──
        const canvas = page.locator('#game');
        const box = await canvas.boundingBox();
        expect(box).not.toBeNull();
        if (box) {
          // 从画布中部按下，向上拖到画布顶部之外，保持按住
          await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.7);
          await page.mouse.down();
          await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.1, { steps: 8 });
          // 指针移出画布上边界（pointerleave 不应中断拖拽）
          await page.mouse.move(box.x + box.width / 2, box.y - 40, { steps: 4 });
          await page.waitForTimeout(2500);
          await page.mouse.up();

          const canvasY = await page.evaluate(() => {
            const g = globalThis as unknown as {
              __starWarsDebug?: () => { player: { canvasY: number } };
            };
            return g.__starWarsDebug?.().player.canvasY ?? Number.POSITIVE_INFINITY;
          });
          // canvasY 在上半屏（画布高度的一半以内）
          expect(canvasY).toBeLessThan(box.height * 0.5);
        }

        expect(errors, errors.join('; ')).toEqual([]);
      } finally {
        await browser.close();
        server.close();
      }
    },
  );
});
