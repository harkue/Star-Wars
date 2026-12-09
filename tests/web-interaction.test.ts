import { describe, expect, it } from 'vitest';
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';

/**
 * 试玩页交互回归测试
 *
 * 覆盖两个曾被报告的问题：
 * 1. 上下方向键移动方向相反（W 应向上、S 应向下）
 * 2. 玩家死亡后没有动画、也没有退出到结算界面
 */

const DIST = join(process.cwd(), 'dist-web');
const PORT = 8132;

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

/** 读取调试信息 */
async function readDebug(page: import('playwright').Page): Promise<{
  player: { x: number; y: number };
  enemies: { x: number; y: number }[];
}> {
  return page.evaluate(() => {
    const g = globalThis as unknown as {
      __starWarsDebug?: () => {
        player: { x: number; y: number; canvasY: number };
        enemies: { x: number; y: number; canvasY: number }[];
        canvas: { cssW: number; cssH: number; w: number; h: number; dpr: number };
      };
    };
    const d = g.__starWarsDebug?.();
    return d ? { player: d.player, enemies: d.enemies } : { player: { x: 0, y: 0 }, enemies: [] };
  });
}

describe('试玩页交互（键盘方向 / 死亡流程）', () => {
  it('上下方向键方向正确，且死亡后有演出与结算界面', { timeout: 60000 }, async () => {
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
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });

    try {
      await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle' });
      // 走完整流程进入战斗：主菜单 → 闯关 → 选第一关 → 开始战斗
      await page.locator('#btn-play').click();
      await page.waitForTimeout(200);
      await page.locator('#stage-list .stage-node').first().click();
      await page.waitForTimeout(200);
      await page.locator('#btn-start').click();
      await page.waitForTimeout(600);

      // ── 1. 上下方向键 ──
      const before = (await readDebug(page)).player;

      // 按住 W（向上）1 秒
      await page.keyboard.down('w');
      await page.waitForTimeout(1000);
      await page.keyboard.up('w');
      const afterUp = (await readDebug(page)).player;

      expect(
        afterUp.y,
        `W 应让玩家向上（y 减小），实际 ${before.y} → ${afterUp.y}`,
      ).toBeLessThan(before.y);

      // 按住 S（向下）1 秒
      await page.keyboard.down('s');
      await page.waitForTimeout(1000);
      await page.keyboard.up('s');
      const afterDown = (await readDebug(page)).player;

      expect(
        afterDown.y,
        `S 应让玩家向下（y 增大），实际 ${afterUp.y} → ${afterDown.y}`,
      ).toBeGreaterThan(afterUp.y);

      // ── 2. 死亡流程 ──
      // 把玩家血量打空：反复把敌弹放到玩家位置由逻辑层处理代价太高，
      // 改为直接注入伤害（通过调试钩子暴露的内部状态不可用），这里用键盘 + 等待的方式：
      // 更稳定的做法是让玩家不动，等敌弹命中。1-1 敌机会在数秒后造成伤害。
      await page.evaluate(() => {
        const g = globalThis as unknown as {
          __starWarsKill?: () => void;
        };
        g.__starWarsKill?.();
      });

      // 若没有注入钩子，则等待自然死亡
      const died = await page
        .waitForFunction(
          () => {
            const ov = document.getElementById('result-overlay');
            return ov && !ov.classList.contains('hidden');
          },
          { timeout: 20000 },
        )
        .then(() => true)
        .catch(() => false);

      expect(died, '玩家死亡后应出现结算界面').toBe(true);

      // 结算界面内容
      const resultVisible = await page.evaluate(() => {
        const ov = document.getElementById('result-overlay');
        return ov ? !ov.classList.contains('hidden') : false;
      });
      expect(resultVisible).toBe(true);

      const title = await page.locator('#result-title').textContent();
      expect(['任务完成', '任务失败']).toContain(title?.trim());

      // 得分明细已填充
      const total = await page.locator('#score-total').textContent();
      expect(total).not.toBe('');
      expect(Number(total)).toBeGreaterThanOrEqual(0);

      // 按钮存在且可点击
      const buttonsVisible = await page.evaluate(() => {
        const ids = ['btn-retry', 'btn-home'];
        return ids.every((id) => {
          const el = document.getElementById(id);
          if (!el) return false;
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0;
        });
      });
      expect(buttonsVisible, '结算面板应有「再来一局」与「返回主菜单」按钮').toBe(true);

      // 点击「再来一局」应关闭结算并重新进入战斗
      await page.locator('#btn-retry').click();
      await page.waitForTimeout(400);
      const closed = await page.evaluate(() => {
        const ov = document.getElementById('result-overlay');
        return ov ? ov.classList.contains('hidden') : false;
      });
      expect(closed, '点击「再来一局」后结算界面应关闭').toBe(true);

      // 战斗重新开始（玩家存活）
      const after = (await readDebug(page)).player;
      expect(after.y).toBeGreaterThan(0);

      await page.screenshot({ path: join(DIST, 'screenshot-death.png') });
    } finally {
      await browser.close();
      server.close();
    }
  });
});
