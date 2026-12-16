import { describe, expect, it } from 'vitest';
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';

/**
 * 界面流程回归测试
 *
 * PRD §15 MVP 交付清单：启动 → 主菜单 → 关卡选择 → 关卡准备 → 战斗 → 结算
 * 验证新增的主界面与【闯关】入口能正确串起整个流程。
 */

const DIST = join(process.cwd(), 'dist-web');
const PORT = 8133;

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

/** 界面是否可见 */
async function isVisible(page: import('playwright').Page, id: string): Promise<boolean> {
  return page.evaluate((sel) => {
    const el = document.getElementById(sel);
    if (!el) return false;
    return !el.classList.contains('hidden');
  }, id);
}

describe('界面流程：主菜单 → 闯关 → 关卡准备 → 战斗', () => {
  it('完整流程可走通', { timeout: 60000 }, async () => {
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
      await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle' });

      // ── 1. 初始在主菜单 ──
      expect(await isVisible(page, 'main-menu'), '初始应显示主菜单').toBe(true);
      expect(await isVisible(page, 'stage-map'), '关卡选择此时应隐藏').toBe(false);
      expect(await isVisible(page, 'game-stage'), '战斗画面此时应隐藏').toBe(false);

      // 主菜单有闯关入口
      const playBtn = await page.locator('#btn-play').textContent();
      expect(playBtn).toContain('闯');

      // ── 1b. 未解锁的无尽入口：视觉置灰但可点，弹出提示（V5.0 A4） ──
      const endlessBtn = page.locator('#btn-endless');
      expect(await endlessBtn.evaluate((el) => el.classList.contains('locked'))).toBe(true);
      expect(await endlessBtn.isDisabled()).toBe(false);
      await endlessBtn.click();
      expect(await page.locator('#ui-toast').textContent()).toContain('通关深空星区关卡后开启');
      expect(await isVisible(page, 'main-menu')).toBe(true); // 仍在主菜单，不误入战斗
      await page.locator('#ui-toast').evaluate((el) => el.remove());

      // ── 2. 点【闯关】进入关卡选择 ──
      await page.locator('#btn-play').click();
      await page.waitForTimeout(300);
      expect(await isVisible(page, 'stage-map'), '点闯关后应显示关卡选择').toBe(true);
      expect(await isVisible(page, 'main-menu'), '此时主菜单应隐藏').toBe(false);

      // 关卡节点化地图节点数随内容批次增长：V7.0 界外 8 关后共 44 个（#91/#160）
      const stageCount = await page.locator('#stage-list .stage-node').count();
      expect(stageCount, '应有 44 个关卡').toBe(44);

      // 线性解锁：只有第 1 关可点（未灰显）
      const lockedCount = await page.locator('#stage-list .stage-node.locked').count();
      expect(lockedCount, '新存档应有 43 关未解锁').toBe(43);

      // ── 3. 选第 1 关 → 关卡准备 ──
      await page.locator('#stage-list .stage-node').first().click();
      await page.waitForTimeout(300);
      expect(await isVisible(page, 'stage-briefing'), '选关后应显示关卡准备').toBe(true);

      // 准备页有目标类型与舰船列表
      const objective = await page.locator('#brief-objective').textContent();
      expect(objective?.trim()).toBeTruthy();
      const shipCount = await page.locator('#ship-list .ship-item').count();
      expect(shipCount, '应有 6 艘舰船可选').toBe(6);

      // ── 4. 点【开始战斗】进入战斗 ──
      await page.locator('#btn-start').click();
      await page.waitForTimeout(800);
      expect(await isVisible(page, 'game-stage'), '应进入战斗画面').toBe(true);
      expect(await isVisible(page, 'stage-briefing'), '此时准备页应隐藏').toBe(false);

      // 战斗真的在跑
      const info = await page.locator('#info').textContent();
      expect(info).toContain('击杀');
      expect(await page.locator('#wave').textContent()).toContain('波次');
      expect(await page.locator('#score').textContent()).toContain('得分');

      // 新手引导可见且可跳过
      expect(await isVisible(page, 'tutorial-overlay'), '战斗开始应显示引导').toBe(true);
      expect((await page.locator('#tutorial-text').textContent())?.trim()).toBeTruthy();
      await page.locator('#tutorial-skip').click();
      await page.waitForTimeout(120);
      expect(await isVisible(page, 'tutorial-overlay'), '跳过引导后应隐藏').toBe(false);

      // ── 5. 战斗中退出需确认（#88），放弃后返回主菜单 ──
      await page.locator('#btn-quit').click();
      await page.waitForTimeout(120);
      expect(await isVisible(page, 'quit-confirm'), '应弹出退出确认浮层').toBe(true);
      expect(await isVisible(page, 'game-stage'), '确认期间战斗画面仍在').toBe(true);
      await page.locator('#btn-quit-stay').click();
      await page.waitForTimeout(120);
      expect(await isVisible(page, 'quit-confirm'), '继续战斗后浮层应关闭').toBe(false);
      await page.locator('#btn-quit').click();
      await page.waitForTimeout(120);
      await page.locator('#btn-quit-confirm').click();
      await page.waitForTimeout(300);
      expect(await isVisible(page, 'main-menu'), '放弃后应能返回主菜单').toBe(true);
      expect(await isVisible(page, 'game-stage'), '返回后战斗画面应隐藏').toBe(false);

      // ── 6. 舰船坞与图鉴 ──
      await page.locator('#btn-shipyard').click();
      await page.waitForTimeout(200);
      expect(await isVisible(page, 'shipyard')).toBe(true);
      expect(await page.locator('#yard-list .ship-item').count()).toBe(6);

      // 舰船突破按钮（V3.0 A1）：新存档晶体为 0，点击给出不足提示
      expect(await page.locator('#yard-list .ship-breakthrough-btn').count()).toBeGreaterThan(0);
      await page.locator('#yard-list .ship-breakthrough-btn').first().click();
      expect(await page.locator('#yard-message').textContent()).toContain('晶体不足');

      // 从舰船坞返回主菜单，再进入图鉴
      await page.locator('#btn-yard-back').click();
      await page.waitForTimeout(200);
      expect(await isVisible(page, 'main-menu')).toBe(true);

      await page.locator('#btn-collection').click();
      await page.waitForTimeout(200);
      expect(await isVisible(page, 'collection')).toBe(true);
      expect(await page.locator('#coll-list .coll-item').count()).toBeGreaterThan(0);

      // 图鉴返回
      await page.locator('#btn-coll-back').click();
      await page.waitForTimeout(200);
      expect(await isVisible(page, 'main-menu')).toBe(true);

      // ── 7. 设置页（含兑换码区块，V4.1.7 兑换码并入设置） ──
      await page.locator('#btn-settings').click();
      await page.waitForTimeout(200);
      expect(await isVisible(page, 'settings')).toBe(true);
      expect(await isVisible(page, 'redeem-code')).toBe(true);
      await page.locator('#set-quality').selectOption('low');
      expect(await page.locator('#settings-message').textContent()).toContain('设置已保存');

      // ── 8. 兑换码（设置界面内） ──
      await page.locator('#redeem-code').fill('VIP666');
      await page.locator('#btn-redeem-code').click();
      expect(await page.locator('#redeem-message').textContent()).toContain('兑换成功');
      expect(await page.locator('#redeem-history .rank-item').count()).toBeGreaterThan(0);
      await page.locator('#btn-restart-tutorial').click();
      expect(await page.locator('#settings-message').textContent()).toContain('新手引导');
      await page.locator('#btn-settings-back').click();
      await page.waitForTimeout(200);
      expect(await isVisible(page, 'main-menu')).toBe(true);

      await page.locator('#btn-shop').click();
      expect(await isVisible(page, 'shop')).toBe(true);
      expect(await page.locator('#shop-list .shop-item').count()).toBeGreaterThan(0);
      await page.locator('[data-item-id="sweep_ticket_5"] button').click();
      expect(await page.locator('#shop-message').textContent()).toContain('已购买');
      await page.locator('#btn-shop-back').click();

      // ── 9. 排行榜 ──
      await page.locator('#btn-leaderboard').click();
      expect(await isVisible(page, 'leaderboard')).toBe(true);
      await page.waitForTimeout(200);
      expect(await page.locator('#leaderboard-list').textContent()).toContain('我');
      await page.locator('#btn-leaderboard-back').click();

      // ── 10. 无 JS 错误 ──
      expect(errors, errors.join('; ')).toEqual([]);

      await page.screenshot({ path: join(DIST, 'screenshot-menu.png') });
    } finally {
      await browser.close();
      server.close();
    }
  });
});

describe('舰船坞编队预览（V5.0 B2）', () => {
  it('左右僚机可循环切换，主舰不会留在僚位', { timeout: 60000 }, async () => {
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
    const page = await browser.newPage({ viewport: { width: 390, height: 780 } });
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));

    try {
      // 从 schema v0 起步让迁移链补齐默认字段，预置三艘已解锁舰船
      await page.addInitScript(() => {
        const ship = {
          unlocked: true,
          equippedSkin: 'default',
          modules: [],
          level: 1,
          breakthrough: 0,
          weaponMode: 'standard',
        };
        localStorage.setItem('starwars.save.v1', JSON.stringify({
          schema_version: 0,
          stages: {
            '1-1': { stars: 1, bestScore: 1, bestTime: 1, cleared: true, sweepCount: 0 },
            '1-5': { stars: 1, bestScore: 1, bestTime: 1, cleared: true, sweepCount: 0 },
          },
          ships: { falcon: ship, swift: ship, anvil: ship },
          selectedShip: 'falcon',
        }));
      });
      await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle' });
      await page.locator('#btn-shipyard').click();
      await page.waitForTimeout(200);

      expect(await isVisible(page, 'shipyard')).toBe(true);
      expect(await page.locator('#yard-formation .yard-ship-card').count()).toBe(3);
      expect(await page.locator('#yard-formation .yard-ship-card.center').getAttribute('data-ship-id')).toBe('falcon');
      expect(await page.locator('#yard-formation .yard-ship-card.center').textContent()).toContain('当前出战');

      const left = page.locator('#yard-formation .yard-ship-card.side.left');
      const right = page.locator('#yard-formation .yard-ship-card.side.right');
      expect(await left.textContent()).toContain('空位');
      expect(await right.textContent()).toContain('空位');

      // 左僚机在已解锁舰船中循环：空位 → swift → anvil
      await left.click();
      expect(await left.getAttribute('data-ship-id')).toBe('swift');
      expect(await page.locator('#yard-message').textContent()).toContain('左僚机已切换');
      await left.click();
      expect(await left.getAttribute('data-ship-id')).toBe('anvil');

      // 右僚机不重复另一侧已编入的舰船
      await right.click();
      expect(await right.getAttribute('data-ship-id')).toBe('swift');
      await page.locator('#yard-formation').scrollIntoViewIfNeeded();
      await page.screenshot({ path: join(DIST, 'screenshot-shipyard.png') });

      // 舰船坞原有列表/突破仍可用；选已编队的舰船为主舰时自动移出僚位
      expect(await page.locator('#yard-list .ship-item').count()).toBe(6);
      expect(await page.locator('#yard-list .ship-breakthrough-btn').count()).toBeGreaterThan(0);
      await page.locator('#yard-list .ship-item[data-ship-id="anvil"] .ship-name').click();
      expect(await page.locator('#yard-formation .yard-ship-card.center').getAttribute('data-ship-id')).toBe('anvil');
      expect(await left.getAttribute('data-ship-id')).not.toBe('anvil');
      expect(await right.getAttribute('data-ship-id')).not.toBe('anvil');
      expect(await page.locator('#yard-message').textContent()).toContain('已从僚舰位移出');
      expect(errors, errors.join('; ')).toEqual([]);
    } finally {
      await browser.close();
      server.close();
    }
  });
});

describe('残影诱饵技能（V5.0 B3）', () => {
  it('蜂鸟释放技能生成两个诱饵，4 秒后消散', { timeout: 60000 }, async () => {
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
    const page = await browser.newPage({ viewport: { width: 390, height: 780 } });
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));

    try {
      // 预置通关 1-1 解锁蜂鸟，并直接选为出战舰
      await page.addInitScript(() => {
        const ship = {
          unlocked: true,
          equippedSkin: 'default',
          modules: [],
          level: 1,
          breakthrough: 0,
          weaponMode: 'standard',
        };
        localStorage.setItem('starwars.save.v1', JSON.stringify({
          schema_version: 0,
          stages: { '1-1': { stars: 1, bestScore: 1, bestTime: 1, cleared: true, sweepCount: 0 } },
          ships: { falcon: ship, swift: ship },
          selectedShip: 'swift',
        }));
      });
      await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle' });
      await page.locator('#btn-play').click();
      await page.waitForTimeout(200);
      await page.locator('#stage-list .stage-node').first().click();
      await page.waitForTimeout(200);
      await page.locator('#ship-list .ship-item[data-ship-id="swift"] .ship-name').click();
      await page.locator('#btn-start').click();
      await page.waitForTimeout(500);
      expect(await isVisible(page, 'tutorial-overlay')).toBe(true);
      await page.locator('#tutorial-skip').click();

      const decoysBefore = await page.evaluate(() => window.__starWarsDebug?.().decoys ?? []);
      expect(decoysBefore).toHaveLength(0);

      await page.locator('#skill').click();
      await page.waitForTimeout(150);
      const decoys = await page.evaluate(() => window.__starWarsDebug?.().decoys ?? []);
      expect(decoys).toHaveLength(2);
      expect(decoys.every((d) => d.hp === 20 && d.maxHp === 20 && d.life > 0 && d.life <= 4)).toBe(true);
      await page.screenshot({ path: join(DIST, 'screenshot-decoy.png') });

      await page.waitForTimeout(4200);
      const decoysAfter = await page.evaluate(() => window.__starWarsDebug?.().decoys ?? []);
      expect(decoysAfter).toHaveLength(0);
      expect(errors, errors.join('; ')).toEqual([]);
    } finally {
      await browser.close();
      server.close();
    }
  });
});
