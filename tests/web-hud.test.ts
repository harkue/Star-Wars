import { describe, expect, it } from 'vitest';
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { createDefaultSave } from '../src/core/save/index.ts';

/**
 * Web 端 HUD 表现回归测试（V4.0 F3 / F5）
 *
 * 覆盖：
 * 1. 护送/据点防守关显示目标单位血条（此前 Web 缺失，Cocos 已有）
 * 2. 主菜单展示最高无尽分（解锁且有纪录时）
 */

const DIST = join(process.cwd(), 'dist-web');
const PORT = 8134;
const SAVE_KEY = 'starwars.save.v1';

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

/** 构造带进度的存档（通关 1-1 ~ 1-5 → 解锁护送关 1-6；通关 void-8 → 解锁无尽） */
function buildSave(): string {
  const save = createDefaultSave();
  for (const id of ['1-1', '1-2', '1-3', '1-4', '1-5', 'void-8']) {
    save.stages[id] = { stars: 3, bestScore: 1000, bestTime: 60, cleared: true, sweepCount: 0 };
  }
  save.stats.endlessBest = { score: 1350, elapsed: 100, kills: 10, waves: 7 };
  return JSON.stringify(save);
}

describe('Web HUD 表现（V4.0 F3 主菜单无尽分 / F5 目标血条）', () => {
  it('主菜单展示最高无尽分，护送关显示目标血条', { timeout: 60000 }, async () => {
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
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));

    try {
      // 预置存档（页面脚本执行前写入 localStorage）
      await page.addInitScript(
        ([key, data]) => {
          localStorage.setItem(key as string, data as string);
        },
        [SAVE_KEY, buildSave()] as const,
      );
      await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle' });

      // ── 1. 主菜单展示最高无尽分 ──
      const endlessTip = page.locator('#menu-endless');
      await expect
        .poll(async () => endlessTip.isVisible(), { timeout: 5000 })
        .toBe(true);
      const tipText = (await endlessTip.textContent()) ?? '';
      expect(tipText).toContain('最高无尽分');
      expect(tipText).toContain('1350');
      expect(tipText).toContain('第 7 波');

      // ── 2. 护送关显示目标单位血条 ──
      await page.locator('#btn-play').click();
      await page.waitForTimeout(300);
      // 关卡地图线性解锁：1-6 是第 6 个节点
      await page.locator('#stage-list .stage-node').nth(5).click();
      await page.waitForTimeout(300);
      await page.locator('#btn-start').click();
      await page.waitForTimeout(900);

      const targetBar = page.locator('#target-bar');
      await expect
        .poll(async () => targetBar.isVisible(), { timeout: 5000 })
        .toBe(true);
      const targetName = (await page.locator('#target-name').textContent()) ?? '';
      expect(targetName).toContain('货船');
      // 血条宽度为初始满血（100%）
      const fillWidth = await page.evaluate(() => {
        const el = document.getElementById('target-bar-fill');
        return el ? (el as HTMLElement).style.width : '';
      });
      expect(fillWidth).toBe('100%');

      // 目标单位造型按类型区分（护送=货船梯形，据点=六边形）
      const targetUnitType = await page.evaluate(() => {
        const g = globalThis as unknown as {
          __starWarsDebug?: () => { targetUnit?: { unitType: string } | null };
        };
        return g.__starWarsDebug?.().targetUnit?.unitType ?? null;
      });
      expect(targetUnitType).toBe('escort');

      // 无 JS 错误
      expect(errors, errors.join('; ')).toEqual([]);
    } finally {
      await browser.close();
      server.close();
    }
  });
});
