/**
 * 浏览器试玩页 —— 主逻辑
 *
 * 直接复用 src/core 的纯逻辑层（战斗、关卡、得分、存档），
 * 用 Canvas 2D 做渲染，Web Audio 做音频。
 *
 * 存在的意义：证明「程序可以正常运行」——
 * 同一个逻辑层在 Node（模拟器）与浏览器（试玩页）中跑出相同行为。
 */
import { GameSession } from '../src/ui/app-flow.ts';
import { SaveManager } from '../src/core/save/index.ts';
import type { StorageAdapter } from '../src/core/save/index.ts';
import type { BattleWorld } from '../src/core/battle/world.ts';
import { weakPointOffset, WEAK_POINT_LABEL } from '../src/core/battle/entities.ts';
import { sampleGhostAt, GhostEventPlayer } from '../src/core/ghost/index.ts';
import type { GhostReplay } from '../src/core/ghost/index.ts';
import { SCREEN } from '../src/core/types.ts';
import type { ShipId } from '../src/core/types.ts';
import { loadConfig } from '../src/config/index.ts';
import { ASSET_PATHS } from '../src/ui/cocos-contract.ts';
import { buildStageSummary } from '../src/ui/view-models.ts';
import type { StageSummary } from '../src/ui/view-models.ts';
import {
  ACHIEVEMENT_GROUPS,
} from '../src/core/achievement/index.ts';
import type { AchievementView } from '../src/core/achievement/index.ts';
import { listActiveEventStages, getEventConfig, themeForBattle } from '../src/core/event/index.ts';
import type { EventConfig } from '../src/core/event/index.ts';
import { calculateLiveScore } from '../src/core/score/index.ts';
import { endlessScore } from '../src/core/endless/index.ts';
import { getShopConfig } from '../src/core/shop/index.ts';
import { initAnalytics, HttpTransport, ConsoleTransport, EVENTS, track } from '../src/core/analytics/index.ts';
import { pushSave } from '../src/core/save/cloud-sync.ts';
import { resolvePlayerImagePath, resolvePlayerImage } from '../src/ui/player-image.ts';
import { Effects, EFFECT_COLORS } from './effects.ts';
import { WebRouter, renderStageList, renderShipList, renderCollection } from './router.ts';

// ── DOM 元素 ──────────────────────────────────────────────
const canvas = document.getElementById('game') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;

// Boss 血条（#90）：默认隐藏，世界中存在 Boss 时显示
const bossBar = document.getElementById('boss-bar') as HTMLElement;
const bossBarFill = document.getElementById('boss-bar-fill') as HTMLElement;
const bossName = document.getElementById('boss-name') as HTMLElement;
/** 低血量屏幕红闪（#90）：血量 ≤25% 时常亮呼吸 */
const lowHpVignette = document.getElementById('low-hp-vignette') as HTMLElement;
/** V4.0 F5：目标单位血条（护送/据点防守），默认隐藏 */
const targetBar = document.getElementById('target-bar') as HTMLElement;
const targetBarFill = document.getElementById('target-bar-fill') as HTMLElement;
const targetName = document.getElementById('target-name') as HTMLElement;

// ── 存档（localStorage） ──────────────────────────────────
class WebStorage implements StorageAdapter {
  read(key: string): string | null {
    return localStorage.getItem(key);
  }
  write(key: string, value: string): void {
    localStorage.setItem(key, value);
  }
  remove(key: string): void {
    localStorage.removeItem(key);
  }
}

const save = new SaveManager(new WebStorage());

// ── 埋点通道接线（#55/#56）────────────────────────────────
// 逻辑层（app-flow / shop）已调用 track()，这里在会话创建前绑定上报通道：
// 开发环境（本地主机）用控制台输出避免上报噪音；生产环境上报同源 /api/events，
// 并带上会话 token（与 app-flow getSessionToken 同一存储键）。
// E2E 可用 localStorage 标记强制走 HTTP 通道，以便验证完整链路。
const isDevHost = (): boolean => {
  const host = globalThis.location.hostname;
  return host === 'localhost' || host === '127.0.0.1';
};
const forceHttpEvents = localStorage.getItem('starwars.force_http_events') === '1';
const analytics = initAnalytics({
  platform: 'web',
  transport:
    isDevHost() && !forceHttpEvents
      ? new ConsoleTransport()
      : new HttpTransport('/api/events', () => localStorage.getItem('token')),
});
// 失败重试：上报失败的事件留在队列，由定期 flush 与页面卸载前 flush 补传
analytics.startAutoFlush(30_000);
window.addEventListener('pagehide', () => analytics.flush());
window.addEventListener('beforeunload', () => analytics.flush());

const session = new GameSession(save);

// ── 输入 ──────────────────────────────────────────────────
const input = { moveX: 0, moveY: 0, skillPressed: false };
let dragging = false;
let dragAnchor = { x: 0, y: 0 };
let dragCurrent = { x: 0, y: 0 };

/**
 * 屏幕坐标 → 逻辑坐标
 * 两者 y 方向一致（顶部为 0），直接线性映射。
 */
function toLogical(clientX: number, clientY: number): { x: number; y: number } {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * SCREEN.width,
    y: ((clientY - rect.top) / rect.height) * SCREEN.height,
  };
}

canvas.addEventListener('pointerdown', (e) => {
  canvas.setPointerCapture(e.pointerId);
  dragging = true;
  dragAnchor = toLogical(e.clientX, e.clientY);
  dragCurrent = dragAnchor;
});

canvas.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  dragCurrent = toLogical(e.clientX, e.clientY);
});

const endDrag = (): void => {
  dragging = false;
};
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);
// 注意：不可用 pointerleave 结束拖拽 —— setPointerCapture 已捕获指针，
// 手指滑出画布边界（窄屏下画布只占部分屏幕）时仍应能继续操控战机飞向上半屏。

// 技能按钮
const skillBtn = document.getElementById('skill') as HTMLButtonElement;
skillBtn.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  input.skillPressed = true;
});

// 新手引导
const tutorialOverlay = document.getElementById('tutorial-overlay') as HTMLElement;
const tutorialHighlight = document.getElementById('tutorial-highlight') as HTMLElement;
const tutorialText = document.getElementById('tutorial-text') as HTMLElement;
const tutorialSkip = document.getElementById('tutorial-skip') as HTMLButtonElement;
tutorialSkip.addEventListener('click', (e) => {
  e.preventDefault();
  session.tutorial.skip();
  tutorialOverlay.classList.add('hidden');
});

// 键盘辅助（桌面端调试）
const keys = new Set<string>();
window.addEventListener('keydown', (e) => {
  keys.add(e.key.toLowerCase());
  if (e.key === ' ') {
    e.preventDefault();
    input.skillPressed = true;
  }
  // Esc：战斗中 → 弹确认浮层；确认浮层已显示 → 等价「继续战斗」收起
  if (e.key === 'Escape') {
    if (quitConfirmVisible()) {
      dismissQuit();
    } else {
      requestQuit();
    }
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

// ── 演出 ──────────────────────────────────────────────────
const effects = new Effects();
/** 拾取飘字（V3.0 C3：+N 反馈） */
const floatingTexts: { x: number; y: number; text: string; age: number; color: string }[] = [];
/** V4.0 F3：无尽模式波次播报；V4.1.4：Boss 出场播报（kind 区分风格） */
const banners: { text: string; age: number; kind: 'wave' | 'boss' }[] = [];
/** 待显示的结算结果（等待演出结束后展示） */
let pendingResult: Parameters<typeof showResult>[0] | null = null;
/** 上一帧的敌人存活集合，用于检测新击破 */
let previousEnemyIds = new Set<number>();
/** 上一帧玩家是否存活 */
let previousPlayerAlive = true;
/** V4.0 F4：幽灵事件播放器（按回放时间轴同步幽灵开火/技能） */
const ghostEvents = new GhostEventPlayer();
/** V4.0 F4：幽灵开火/技能演出（枪口闪光与技能环） */
const ghostFlashes: {
  x: number; y: number; age: number; kind: 'shoot' | 'skill';
}[] = [];

// ── 资源加载 ──────────────────────────────────────────────
const images = new Map<string, HTMLImageElement>();

async function loadImage(path: string): Promise<HTMLImageElement | null> {
  const cached = images.get(path);
  if (cached) return cached;
  const ext = await resolveImage(path);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      images.set(path, img);
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = path + ext;
  });
}

/**
 * 资源路径：直接复用 Cocos 契约，保证两侧一致（由 validate:paths 校验）
 *
 * Cocos 的 resources.load 不需要扩展名，浏览器需要 —— 这里按常见扩展名依次尝试。
 */
const RES = ASSET_PATHS;

/**
 * 当前舰船实际使用的玩家贴图路径（#51）
 * 已装备商店皮肤（且属于该舰船）→ 皮肤贴图；否则回退默认战斗涂装。
 * 逐帧读取 snapshot，商店装备后无需额外刷新即立即生效。
 */
function playerImagePath(shipId: ShipId): string {
  return resolvePlayerImagePath(
    session.snapshot.ships,
    getShopConfig().skins,
    shipId,
  );
}

/**
 * 资源扩展名探测
 *
 * Cocos 的 resources.load 不需要扩展名，浏览器需要。
 * 用构建期生成的清单（dist-web/resources/MANIFEST.json）直接查表，
 * 避免运行时探测产生 404 噪音。
 */
const IMAGE_EXT = ['.png', '.jpg', '.jpeg', '.webp'] as const;
const extCache = new Map<string, string>();
let manifestPromise: Promise<Map<string, string>> | null = null;

/** 资源清单条目 */
interface ManifestEntry {
  file: string;
  path: string;
  size: number;
  bundle: string;
}

/**
 * 同步查询资源扩展名
 * ASSET_PATHS 返回的是 Cocos 用的无扩展名路径，
 * 而 CSS background-image 必须带扩展名。
 * preload 阶段已把扩展名解析进 extCache，这里直接取。
 */
function imageExt(path: string): string {
  return extCache.get(path) ?? '.png';
}

/** 加载资源清单（无扩展名路径 → 含扩展名文件名） */
async function loadManifest(): Promise<Map<string, string>> {
  if (!manifestPromise) {
    manifestPromise = fetch('./resources/MANIFEST.json')
      .then((r) => (r.ok ? r.json() : { assets: [] }))
      .then((data: { assets?: ManifestEntry[] }) => {
        const map = new Map<string, string>();
        for (const a of data.assets ?? []) {
          // path: resources/xxx/yyy_01   file: xxx/yyy_01.jpg
          const ext = a.file.slice(a.path.replace(/^resources\//, '').length);
          map.set(a.path, ext);
        }
        return map;
      })
      .catch(() => new Map<string, string>());
  }
  return manifestPromise;
}

/** 探测资源的实际扩展名（优先查清单，回退逐个尝试） */
async function resolveImage(path: string): Promise<string> {
  const cached = extCache.get(path);
  if (cached) return cached;

  const manifest = await loadManifest();
  const fromManifest = manifest.get(path);
  if (fromManifest) {
    extCache.set(path, fromManifest);
    return fromManifest;
  }

  for (const ext of IMAGE_EXT) {
    const resp = await fetch(path + ext, { method: 'HEAD' });
    if (resp.ok) {
      extCache.set(path, ext);
      return ext;
    }
  }
  extCache.set(path, '.png');
  return '.png';
}

// ── 音频（Web Audio API） ─────────────────────────────────
const audioCtx = new AudioContext();
const bgmGain = audioCtx.createGain();
bgmGain.gain.value = 0.4;
bgmGain.connect(audioCtx.destination);

let bgmSource: AudioBufferSourceNode | null = null;
let bgmBuffer: AudioBuffer | null = null;

async function loadAudio(file: string): Promise<AudioBuffer | null> {
  try {
    const resp = await fetch(RES.audio(file));
    if (!resp.ok) return null;
    return await audioCtx.decodeAudioData(await resp.arrayBuffer());
  } catch {
    return null;
  }
}

function playBgm(file: string): void {
  void (async () => {
    if (!bgmBuffer || bgmBuffer !== undefined) {
      // 每次切歌重新加载（简单可靠）
    }
    const buffer = await loadAudio(file);
    if (!buffer) return;
    bgmBuffer = buffer;
    bgmSource?.stop();
    bgmSource = audioCtx.createBufferSource();
    bgmSource.buffer = buffer;
    bgmSource.loop = true;
    bgmSource.connect(bgmGain);
    bgmSource.start();
  })();
}

function playSfx(file: string, volume = 0.5): void {
  void (async () => {
    const buffer = await loadAudio(file);
    if (!buffer) return;
    const src = audioCtx.createBufferSource();
    src.buffer = buffer;
    const gain = audioCtx.createGain();
    gain.gain.value = volume;
    src.connect(gain);
    gain.connect(audioCtx.destination);
    src.start();
  })();
}

function stopBgm(): void {
  try {
    bgmSource?.stop();
  } catch {
    // stop 在重复调用时可能抛错，忽略
  }
  bgmSource = null;
  bgmBuffer = null;
}

// ── 渲染 ──────────────────────────────────────────────────
function resize(): void {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = canvas.getBoundingClientRect();
  // 战斗画面可能处于 display:none（界面未切换到战斗），
  // 此时 rect 为 0，回退到逻辑分辨率按比例计算，避免画布尺寸为 0。
  const ratio = rect.width > 0 ? rect.width / SCREEN.width : 0;
  const cssWidth = rect.width > 0 ? rect.width : SCREEN.width * 0.4;
  const cssHeight = rect.height > 0 ? rect.height : SCREEN.height * 0.4;
  canvas.width = Math.floor(cssWidth * dpr);
  canvas.height = Math.floor(cssHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  void ratio;
}
window.addEventListener('resize', resize);

// 战斗画面显示后需要重算尺寸（此前为 display:none 时尺寸为 0）
const canvasObserver = new ResizeObserver(() => resize());
canvasObserver.observe(canvas);
resize();

/** 逻辑坐标 → Canvas 坐标 */
/**
 * 逻辑坐标 → Canvas 坐标
 *
 * 注意：ctx 已通过 setTransform(dpr, ...) 缩放，
 * 因此工作坐标系是 **CSS 像素**，这里必须用 cssW()/cssH()，
 * 不能用 canvas.width/height（设备像素），否则位置会被放大 dpr 倍。
 */
function cx(x: number): number {
  return (x / SCREEN.width) * cssW();
}

/**
 * 逻辑 y → Canvas y
 *
 * 逻辑坐标系与 Canvas 坐标系的 y 方向**一致**：
 * - 逻辑 y = 0 是屏幕顶部（敌机在此之上出生），y = height 是屏幕底部
 * - Canvas y = 0 是画布顶部
 *
 * 因此直接线性映射，**不要翻转**—— 多加一次翻转会让整个画面上下颠倒
 * （玩家跑到上方、敌机从下方冒出来）。
 */
function cy(y: number): number {
  return (y / SCREEN.height) * cssH();
}

/** 画布实际 CSS 尺寸 */
function cssW(): number {
  const w = canvas.getBoundingClientRect().width;
  return w > 0 ? w : canvas.width / Math.min(window.devicePixelRatio || 1, 2);
}
function cssH(): number {
  const h = canvas.getBoundingClientRect().height;
  return h > 0 ? h : canvas.height / Math.min(window.devicePixelRatio || 1, 2);
}

/** 绘制精灵 */
function drawSprite(
  img: HTMLImageElement | undefined,
  x: number,
  y: number,
  size: number,
): void {
  if (!img || !img.complete || img.naturalWidth === 0) {
    // 缺资源时用色块占位，保证仍能看清逻辑
    ctx.fillStyle = 'rgba(120,180,255,0.5)';
    ctx.fillRect(cx(x) - size / 2, cy(y) - size / 2, size, size);
    return;
  }
  const scale = size / Math.max(img.naturalWidth, img.naturalHeight);
  const w = img.naturalWidth * scale;
  const h = img.naturalHeight * scale;
  ctx.drawImage(img, cx(x) - w / 2, cy(y) - h / 2, w, h);
}

// ── 弹幕细化渲染（#炮弹效果：贴图旋转 + 辉光拖尾）─────────
// 光晕用离屏画布预渲染缓存，避免逐帧创建渐变（弹幕量大时保持帧预算）
const glowCache = new Map<string, HTMLCanvasElement>();
function glowSprite(color: string): HTMLCanvasElement {
  let c = glowCache.get(color);
  if (!c) {
    const size = 64;
    c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g2 = c.getContext('2d')!;
    const grad = g2.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g2.fillStyle = grad;
    g2.fillRect(0, 0, size, size);
    glowCache.set(color, c);
  }
  return c;
}

/** 在逻辑坐标绘制旋转贴图（贴图默认朝上，angle 为速度方向相对「上」的偏角） */
function drawRotatedSprite(
  img: HTMLImageElement | undefined,
  x: number,
  y: number,
  angle: number,
  w: number,
  h: number,
): void {
  if (!img || !img.complete || img.naturalWidth === 0) return;
  ctx.save();
  ctx.translate(cx(x), cy(y));
  ctx.rotate(angle);
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();
}

/** 速度方向相对「上」的偏角（贴图按朝上绘制） */
function headingAngle(vx: number, vy: number): number {
  return Math.atan2(vx, -vy);
}

/**
 * 单发弹幕绘制：辉光拖尾 → 贴图（缺资源回退细化色块）
 * @param glowColor 拖尾光晕主色
 * @param path 弹幕贴图路径
 * @param size 弹体宽度（px）
 */
function drawBullet(
  x: number,
  y: number,
  vx: number,
  vy: number,
  glowColor: string,
  path: string,
  size: number,
  fallback: () => void,
): void {
  // 拖尾：沿速度反方向叠两层渐隐光晕
  const speed = Math.hypot(vx, vy) || 1;
  const nx = vx / speed;
  const ny = vy / speed;
  const glow = glowSprite(glowColor);
  const gs = size * 2.2;
  ctx.drawImage(glow, cx(x - nx * size * 0.9) - gs / 2, cy(y - ny * size * 0.9) - gs / 2, gs, gs);
  ctx.drawImage(glow, cx(x - nx * size * 2.0) - gs / 2, cy(y - ny * size * 2.0) - gs / 2, gs * 0.7, gs * 0.7);
  const img = images.get(path);
  if (img) {
    drawRotatedSprite(img, x, y, headingAngle(vx, vy), size, size * 1.6);
  } else {
    fallback();
  }
}

/** 圆点 */
function drawCircle(x: number, y: number, r: number, color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx(x), cy(y), r, 0, Math.PI * 2);
  ctx.fill();
}

/** 背景视差（V3.0 D1：活动期切换为活动主题背景） */
let backgroundLocation = 'venus';
let bgLayers: HTMLImageElement[] = [];

/** V3.0 D1：当前战斗的活动主题（无主题为 null） */
let activeEventTheme: EventConfig['theme'] | null = null;

async function loadBackgrounds(): Promise<void> {
  bgLayers = await Promise.all(
    ['far', 'mid', 'near'].map((l) => loadImage(RES.background(backgroundLocation, l))),
  );
}

/** 活动敌人配色：把 enemySkin 映射为 Canvas 色相旋转滤镜 */
function enemyTintFilter(skin: string): string {
  let hash = 0;
  for (let i = 0; i < skin.length; i++) hash = (hash * 31 + skin.charCodeAt(i)) % 360;
  return `hue-rotate(${hash}deg) saturate(1.5) brightness(1.1)`;
}

/** 敌舰贴图缓存 */
const enemyImages = new Map<string, HTMLImageElement | null>();

/** 敌舰的资源变体（势力） */
function enemyVariantOf(typeId: string): string {
  const cfg = loadConfig();
  const e = cfg.enemies.get(typeId) as { assetVariant?: string } | undefined;
  return e?.assetVariant ?? 'common';
}
function enemyImage(typeId: string): HTMLImageElement | null {
  if (enemyImages.has(typeId)) return enemyImages.get(typeId)!;
  const path =
    typeId === 'seraph'
      ? RES.boss(typeId, 'hive')
      : typeId === 'abyss'
        ? RES.boss(typeId, 'hive') // V7.0：第 6 Boss 专属贴图
        : RES.enemyShip(typeId, enemyVariantOf(typeId));
  const img = images.get(path) ?? null;
  enemyImages.set(typeId, img);
  return img;
}

/** 预加载所有会用到���资源 */
async function preload(): Promise<void> {
  const config = loadConfig();
  const paths = new Set<string>();

  for (const ship of config.ships.values()) {
    paths.add(RES.playerShip(ship.id, 'battle'));
  }
  // 商店皮肤贴图一并预加载，装备后战斗画面立即可用（#51）
  for (const skin of getShopConfig().skins) {
    paths.add(RES.playerSkin(skin.image));
  }
  for (const enemy of config.enemies.values()) {
    const variant = (enemy as { assetVariant?: string }).assetVariant ?? 'common';
    paths.add(RES.enemyShip(enemy.id, variant));
  }
  paths.add(RES.boss('seraph', 'hive'));
  paths.add(RES.boss('abyss', 'hive'));
  for (const b of ['player_laser', 'enemy_direct', 'enemy_spread', 'player_missile']) {
    paths.add(RES.bullet(b));
  }
  for (const e of ['explode_small', 'explode_mid', 'hit_spark']) {
    paths.add(RES.effect(e));
  }
  for (const p of ['energy', 'coin', 'ammo', 'crystal', 'shield_module', 'skin_shard']) {
    paths.add(RES.pickup(p));
  }

  await Promise.all([...paths].map((p) => loadImage(p)));
  await loadBackgrounds();
}

// ── 主循环 ────────────────────────────────────────────────
const FIXED_STEP = 1 / 60;
let accumulator = 0;
let lastTime = performance.now();
let lastSfx = { shot: 0, hit: 0, death: 0 };

/**
 * 拖拽距离 → 移动向量的换算（双端一致，见 InputController.ts）
 *
 * 历史上用 maxDrag=220 逻辑像素做距离钳制（约 0.5s 全速位移），
 * 限制过严导致玩家难以自由移动至屏幕上半部。
 * 现放宽到 540（= SCREEN.width/2，约 1.5s 全速位移，接近屏幕半宽）：
 * 拖满 540 逻辑像素才达到满速 1.0，短拖则按距离比例缩放移动。
 * 逻辑层（PLAYER_AREA 全屏）不设纵向限制，本处为唯一输入端距离上限。
 */
const MAX_DRAG = 540;

function updateInput(): void {
  if (dragging) {
    const dx = dragCurrent.x - dragAnchor.x;
    const dy = dragCurrent.y - dragAnchor.y;
    const len = Math.hypot(dx, dy);
    if (len > 0) {
      const clamped = Math.min(len, MAX_DRAG);
      input.moveX = (dx / len) * (clamped / MAX_DRAG);
      input.moveY = (dy / len) * (clamped / MAX_DRAG);
    } else {
      input.moveX = 0;
      input.moveY = 0;
    }
  } else {
    input.moveX = 0;
    input.moveY = 0;
  }

  // 键盘覆盖
  // 键盘辅助（桌面端调试）
  // 注意：逻辑层 y 增大 = 向下（p.y += p.vy * dt），
  // 因此「向上」对应 moveY = -1，与屏幕方向直觉一致。
  if (keys.has('a') || keys.has('arrowleft')) input.moveX = -1;
  if (keys.has('d') || keys.has('arrowright')) input.moveX = 1;
  if (keys.has('w') || keys.has('arrowup')) input.moveY = -1;
  if (keys.has('s') || keys.has('arrowdown')) input.moveY = 1;
}

function render(world: BattleWorld | null): void {
  const w = cssW();
  const h = cssH();
  ctx.save();

  // 背景：三层视差，逐层向下滚动并无缝平铺
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#050a18';
  ctx.fillRect(0, 0, w, h);

  // 背景层是「整屏场景图」而非可平铺贴图，因此只画一次并做视差偏移，
  // 空出的区域用深色填充（而不是重复绘制造成怪异重复）。
  const layerAlpha = [0.6, 0.8, 0.35];
  const layerSpeed = [4, 8, 16];
  bgLayers.forEach((img, i) => {
    if (!img) return;
    const scroll = (world?.elapsed ?? 0) * layerSpeed[i]!;
    const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    // 视差：越近的层偏移越大（向上滚动）
    const offset = -((scroll % 220) / 220) * 60 * (i + 1);
    ctx.globalAlpha = layerAlpha[i]!;
    ctx.drawImage(img, (w - dw) / 2, offset, dw, dh);
    ctx.globalAlpha = 1;
  });

  // 演出特效必须在 world 为空时也绘制 ——
  // 战斗结束后 world 变 null，但死亡演出仍在播放。

  // 特效（爆炸 / 火花）
  for (const e of effects.effects) {
    const t = e.age / e.duration;
    const scale = e.scale + (e.endScale - e.scale) * t;
    const alpha = t < 0.25 ? t / 0.25 : 1 - (t - 0.25) / 0.75;
    const colors = EFFECT_COLORS[e.variant] ?? EFFECT_COLORS[0]!;
    const radius = (e.kind === 'hit' ? 26 : 60) * scale;
    const g = ctx.createRadialGradient(
      cx(e.x), cy(e.y), 0, cx(e.x), cy(e.y), radius,
    );
    g.addColorStop(0, colors.core);
    g.addColorStop(0.45, colors.edge);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx(e.x), cy(e.y), radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  if (!world) return;

  // V4.0 F5：目标单位（护送货船 / 据点）——造型按类型区分，血量比例染色
  const t = world.targetUnit;
  if (t && t.alive) {
    const tRatio = Math.max(0, t.hp / t.maxHp);
    // 血量越低越偏红（100% 青蓝 → 30% 以下橙红）
    const glow = tRatio <= 0.3 ? 'rgba(248,113,113,' : 'rgba(80,220,255,';
    const stroke = tRatio <= 0.3 ? '#f87171' : '#4ce0ff';
    if (t.unitType === 'escort') {
      // 货船：梯形船体 + 推进器尾焰（向下移动时向上喷焰）
      ctx.fillStyle = `${glow}0.5)`;
      ctx.beginPath();
      ctx.moveTo(cx(t.x), cy(t.y) - 26);
      ctx.lineTo(cx(t.x) + 22, cy(t.y) + 20);
      ctx.lineTo(cx(t.x) - 22, cy(t.y) + 20);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.stroke();
      // 尾焰
      ctx.fillStyle = `${glow}0.35)`;
      ctx.beginPath();
      ctx.moveTo(cx(t.x) - 8, cy(t.y) + 20);
      ctx.lineTo(cx(t.x) + 8, cy(t.y) + 20);
      ctx.lineTo(cx(t.x), cy(t.y) + 38);
      ctx.closePath();
      ctx.fill();
    } else {
      // 据点：六边形堡垒 + 底座
      ctx.fillStyle = `${glow}0.5)`;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const ang = (Math.PI / 3) * i - Math.PI / 2;
        const px = cx(t.x) + Math.cos(ang) * 28;
        const py = cy(t.y) + Math.sin(ang) * 28;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.stroke();
      // 底座阴影
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(cx(t.x) - 24, cy(t.y) + 26, 48, 6);
    }
  }

  // V5.0 B3：残影诱饵（半透明蜂鸟轮廓 + 脉动环 + 血量条）
  world.decoys.forEach((d) => {
    const ratio = Math.max(0, d.hp / d.maxHp);
    const pulse = 0.5 + Math.sin(world.elapsed * 9 + d.id) * 0.12;
    const stroke = ratio <= 0.3 ? '#f87171' : '#7fe8ff';
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.translate(cx(d.x), cy(d.y));
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 14 + Math.sin(world.elapsed * 9 + d.id) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(127,232,255,0.42)';
    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.lineTo(9, 4);
    ctx.lineTo(0, 13);
    ctx.lineTo(-9, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(-15, 19, 30, 4);
    ctx.fillStyle = stroke;
    ctx.fillRect(-15, 19, 30 * ratio, 4);
    ctx.restore();
  });

  // 敌方弹幕（V3.0 C3：按弹幕型配色区分直射/散射/环射/螺旋/落石/炮塔）
  const BULLET_COLORS: Record<string, string> = {
    direct: 'rgba(255,92,224,0.55)',
    spread: 'rgba(255,92,224,0.55)',
    fan: 'rgba(255,140,62,0.6)',
    ring: 'rgba(196,107,255,0.6)',
    spiral: 'rgba(255,122,217,0.6)',
    lava: 'rgba(255,157,60,0.65)',
    turret: 'rgba(80,220,255,0.6)',
  };
  world.enemyBullets.forEach((b) => {
    const lobbed = b.gravity > 0 || Math.abs(b.vx) > 40;
    const path = lobbed ? RES.bullet('enemy_spread') : RES.bullet('enemy_direct');
    drawBullet(
      b.x, b.y, b.vx, b.vy,
      BULLET_COLORS[b.pattern] ?? 'rgba(255,92,224,0.55)',
      path,
      Math.max(10, b.radius * 1.6),
      () => {
        // 回退：辉光珠 + 白芯
        ctx.fillStyle = '#ff5ce0';
        ctx.beginPath();
        ctx.arc(cx(b.x), cy(b.y), b.radius * 0.75, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath();
        ctx.arc(cx(b.x), cy(b.y), b.radius * 0.35, 0, Math.PI * 2);
        ctx.fill();
      },
    );
  });

  // 玩家弹幕（细化）：主炮 → 等离子激光弹；僚舰 → 追踪导弹
  world.playerBullets.forEach((b) => {
    const isMissile = b.homingTarget > 0;
    const path = RES.bullet(isMissile ? 'player_missile' : 'player_laser');
    drawBullet(
      b.x, b.y, b.vx, b.vy,
      isMissile ? 'rgba(255,196,92,0.5)' : 'rgba(127,232,255,0.5)',
      path,
      isMissile ? 12 : 10,
      () => {
        // 回退：等离子胶囊（白芯 + 青辉光壳）
        const g = ctx.createLinearGradient(0, cy(b.y) - 14, 0, cy(b.y) + 14);
        g.addColorStop(0, 'rgba(127,232,255,0.1)');
        g.addColorStop(0.5, '#7fe8ff');
        g.addColorStop(1, 'rgba(127,232,255,0.1)');
        ctx.fillStyle = g;
        ctx.fillRect(cx(b.x) - 3, cy(b.y) - 14, 6, 28);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx(b.x) - 1.5, cy(b.y) - 10, 3, 20);
      },
    );
  });

  // 拾取物（V3.0 C3：按 item 配色 + 脉冲 + 磁吸光环；贴图优先）
  // 资源缺失时按 item 用程序化色块，保证八种掉落一眼可辨
  const PICKUP_COLORS: Record<string, string> = {
    energy: '#ffd94a',
    ammo: '#7dff8a',
    star_coin: '#ffcf5c',
    material: '#8fa8ff',
    crystal: '#c46bff',
    shield_module: '#4ce0ff',
    blueprint: '#ff9d5c',
    skin_shard: '#ff7ad9',
  };
  world.pickups.forEach((p) => {
    const path = RES.pickup(p.item);
    const img = images.get(path);
    // 脉冲：随存活时间轻微缩放（4% 幅度，1.6s 周期）
    const pulse = 1 + Math.sin(p.life * 4) * 0.04;
    if (img) {
      drawSprite(img, p.x, p.y, 26 * pulse);
    } else {
      drawCircle(p.x, p.y, 10 * pulse, PICKUP_COLORS[p.item] ?? '#7dff8a');
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.font = 'bold 12px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(p.item === 'blueprint' ? 'B' : '', cx(p.x), cy(p.y) + 4);
    }
    // 磁吸光环：靠近玩家时显示吸引范围提示
    const pdx = world.player.x - p.x;
    const pdy = world.player.y - p.y;
    if (Math.hypot(pdx, pdy) < 170) {
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx(p.x), cy(p.y), 14, 0, Math.PI * 2);
      ctx.stroke();
    }
  });

  // 敌舰
  world.enemies.forEach((e) => {
    const img = enemyImage(e.typeId);
    const size = e.typeId === 'seraph' ? 180 : e.radius * 3.4;
    // V3.0 D1：活动主题敌人配色（色相旋转滤镜）
    if (activeEventTheme) {
      ctx.save();
      ctx.filter = enemyTintFilter(activeEventTheme.enemySkin);
      drawSprite(img ?? undefined, e.x, e.y, size);
      ctx.restore();
    } else {
      drawSprite(img ?? undefined, e.x, e.y, size);
    }
    // 血条
    const ratio = Math.max(0, e.hp / e.maxHp);
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(cx(e.x) - 22, cy(e.y) - size / 2 - 8, 44, 4);
    ctx.fillStyle = '#ff4a4a';
    ctx.fillRect(cx(e.x) - 22, cy(e.y) - size / 2 - 8, 44 * ratio, 4);
    // V5.0 A1：弱点程序化高亮（替代 PRD §7.4 的 17 张覆盖图）
    if (e.weakPoint) {
      const off = weakPointOffset(e);
      const wx = cx(e.x + off.x);
      const wy = cy(e.y + off.y);
      const pulse = 0.75 + Math.sin(world.elapsed * 5 + e.id) * 0.25;
      ctx.save();
      ctx.globalAlpha = 0.55 + pulse * 0.35;
      ctx.strokeStyle = '#ffd34d';
      ctx.lineWidth = 2;
      ctx.shadowColor = 'rgba(255,211,77,0.9)';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(wx, wy, Math.max(6, e.radius * 0.28), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  });

  // V4.0 F4：好友幽灵（半透明叠加，按回放时间轴采样位置）
  if (rivalGhost) {
    const pos = sampleGhostAt(rivalGhost, world.elapsed);
    if (pos) {
      const ghostImg = images.get(RES.playerShip(rivalGhost.shipId, 'battle'));
      ctx.globalAlpha = 0.4;
      if (ghostImg) {
        drawSprite(ghostImg, pos.x, pos.y, 34);
      } else {
        drawCircle(pos.x, pos.y, 16, 'rgba(127,232,255,0.35)');
        ctx.strokeStyle = 'rgba(127,232,255,0.8)';
        ctx.lineWidth = 2;
        ctx.strokeRect(cx(pos.x) - 14, cy(pos.y) - 14, 28, 28);
      }
      ctx.globalAlpha = 1;
    }
    // V4.0 F4：幽灵开火/技能演出（按回放时间轴同步）
    for (const ev of ghostEvents.advance(world.elapsed)) {
      const p = sampleGhostAt(rivalGhost, ev.t);
      const x = ev.x ?? p?.x ?? 0;
      const y = ev.y ?? p?.y ?? 0;
      ghostFlashes.push({ x, y, age: 0, kind: ev.kind });
    }
  }

  // 幽灵演出（枪口闪光 / 技能环），半透明淡出
  for (let i = ghostFlashes.length - 1; i >= 0; i--) {
    const f = ghostFlashes[i]!;
    f.age += 1 / 60;
    const life = f.kind === 'skill' ? 0.6 : 0.18;
    if (f.age >= life) {
      ghostFlashes.splice(i, 1);
      continue;
    }
    const k = 1 - f.age / life;
    ctx.globalAlpha = 0.55 * k;
    if (f.kind === 'skill') {
      // 技能环：由内向外扩张
      ctx.strokeStyle = 'rgba(127,232,255,0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx(f.x), cy(f.y), 12 + (1 - k) * 46, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // 枪口闪光：小十字光
      ctx.strokeStyle = 'rgba(255,214,102,0.95)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx(f.x) - 7, cy(f.y));
      ctx.lineTo(cx(f.x) + 7, cy(f.y));
      ctx.moveTo(cx(f.x), cy(f.y) - 7);
      ctx.lineTo(cx(f.x), cy(f.y) + 7);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // 玩家
  const p = world.player;
  if (p.alive) {
    const shipImg = resolvePlayerImage(
      session.snapshot.ships,
      getShopConfig().skins,
      session.snapshot.selectedShip,
      images,
    );
    drawSprite(shipImg ?? undefined, p.x, p.y, p.radius * 3.2);
    if (p.invincibleTimer > 0) {
      ctx.globalAlpha = 0.5;
      drawSprite(shipImg ?? undefined, p.x, p.y, p.radius * 3.2);
      ctx.globalAlpha = 1;
    }
  }


  // 拾取飘字（V3.0 C3）：向上漂浮并淡出
  floatingTexts.forEach((f) => {
    const alpha = Math.max(0, 1 - f.age / 0.8);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = f.color;
    ctx.font = 'bold 16px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText(f.text, cx(f.x), cy(f.y) - f.age * 60);
    ctx.globalAlpha = 1;
  });

  // V4.0 F3：波次播报 / V4.1.4：Boss 出场播报（居中大字，先放大后渐隐）
  banners.forEach((b) => {
    const t = b.age / (b.kind === 'boss' ? 1.8 : 1.4);
    const alpha = t < 0.15 ? t / 0.15 : Math.max(0, 1 - (t - 0.15) / 0.85);
    const scale = 0.8 + Math.min(1, b.age / 0.18) * 0.25;
    ctx.save();
    ctx.globalAlpha = alpha;
    if (b.kind === 'boss') {
      ctx.fillStyle = '#ff5a5a';
      ctx.shadowColor = 'rgba(255,90,90,0.85)';
    } else {
      ctx.fillStyle = '#4ce0ff';
      ctx.shadowColor = 'rgba(76,224,255,0.8)';
    }
    ctx.shadowBlur = 18;
    ctx.font = `bold ${Math.round((b.kind === 'boss' ? 52 : 44) * scale)}px system-ui`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.text, w / 2, h * 0.32);
    ctx.restore();
  });

  ctx.restore();
}

/**
 * 检测演出触发
 * - 玩家死亡 → 爆炸 + 震动 + 顿帧
 * - 敌人被击破 → 爆点
 */
function detectEvents(world: BattleWorld | null): void {
  if (!world) {
    previousPlayerAlive = true;
    previousEnemyIds.clear();
    return;
  }

  // 玩家死亡
  if (previousPlayerAlive && !world.player.alive) {
    effects.playerDeath(world.player.x, world.player.y);
    playSfx('sfx_explode_mid.01.ogg', 0.8);
  }
  previousPlayerAlive = world.player.alive;

  // 敌人被击破
  const currentIds = new Set<number>();
  world.enemies.forEach((e) => {
    currentIds.add(e.id);
    if (!previousEnemyIds.has(e.id)) {
      // 新生成的敌人不触发击破效果（仅在 hp 明显低于上限时）
      if (e.hp < e.maxHp * 0.9) {
        effects.enemyDeath(e.x, e.y);
        playSfx('sfx_enemy_death.01.ogg', 0.35);
      }
    }
  });
  previousEnemyIds = currentIds;
}

function updateHud(world: BattleWorld | null): void {
  const hp = document.getElementById('hp') as HTMLElement;
  const hpFill = document.getElementById('hp-fill') as HTMLElement;
  const info = document.getElementById('info') as HTMLElement;
  const timer = document.getElementById('timer') as HTMLElement;
  const wave = document.getElementById('wave') as HTMLElement;
  const score = document.getElementById('score') as HTMLElement;
  const skill = document.getElementById('skill') as HTMLButtonElement;

  if (!world) {
    hp.textContent = '—';
    hpFill.style.width = '0%';
    hpFill.classList.remove('low');
    info.textContent = '点击「开始战斗」进入';
    timer.textContent = '';
    timer.classList.remove('warn');
    wave.textContent = '波次 —';
    score.textContent = '得分 0';
    bossBar.classList.add('hidden');
    targetBar.classList.add('hidden');
    lowHpVignette.classList.remove('on');
    return;
  }

  const p = world.player;
  const ratio = Math.max(0, p.hp / p.maxHp);
  hp.textContent = `${Math.ceil(p.hp)} / ${p.maxHp}`;
  hpFill.style.width = `${ratio * 100}%`;
  // 低血量（≤ 25%）切红色高亮，CSS 接管渐变与辉光
  hpFill.classList.toggle('low', ratio <= 0.25);
  // 低血量屏幕红闪（#90）：与血条同步，≤25% 呼吸
  lowHpVignette.classList.toggle('on', ratio <= 0.25);

  // Boss 血条（#90）：世界中存在 Boss 时显示，名称随 Boss 型号
  // V3.0 B3：无真 Boss 时显示精英小 Boss（中文名）
  const boss = world.boss;
  const miniBoss = world.miniBoss;
  const focus = boss && boss.alive ? boss : miniBoss && miniBoss.alive ? miniBoss : null;
  if (focus) {
    bossBar.classList.remove('hidden');
    const cfg = focus.bossId
      ? loadConfig().bosses.get(focus.bossId)
      : loadConfig().enemies.get(focus.typeId);
    bossName.textContent = cfg?.name ?? focus.typeId.toUpperCase();
    bossBarFill.style.width = `${Math.max(0, (focus.hp / focus.maxHp) * 100)}%`;
  } else {
    bossBar.classList.add('hidden');
  }

  // V4.0 F5：目标单位血条（护送/据点防守）——对齐 Cocos HudView 的 objectiveLabel
  const target = world.targetUnit;
  if (target && target.alive) {
    targetBar.classList.remove('hidden');
    const tRatio = Math.max(0, target.hp / target.maxHp);
    targetBarFill.style.width = `${tRatio * 100}%`;
    targetBarFill.classList.toggle('low', tRatio <= 0.3);
    targetName.textContent =
      `${target.unitType === 'escort' ? '货船' : '据点'} ${Math.round(tRatio * 100)}%`;
  } else {
    targetBar.classList.add('hidden');
  }

  const waveProgress = world.waveProgress;
  // V4.0 F3：无尽模式 total=0 → 只显示已达波数
  wave.textContent =
    waveProgress.total > 0
      ? `波次 ${waveProgress.remaining}/${waveProgress.total}`
      : `波次 ${waveProgress.current}`;
  // V4.2.2：无尽模式 HUD 得分与结算口径一致（存活×10 + 击杀×5），
  // 而非普通关卡的 calculateLiveScore 口径
  score.textContent = `得分 ${
    waveProgress.total > 0
      ? calculateLiveScore(p.stats, world.elapsed).toLocaleString()
      : endlessScore(world.elapsed, p.stats.kills).toLocaleString()
  }`;

  const parts = [
    `击杀 ${p.stats.kills}`,
    `擦弹 ${p.stats.graze}`,
    `连击 ${p.stats.combo}`,
    `${world.elapsed.toFixed(1)}s`,
  ];
  if (world.timeRemaining !== null) {
    parts.push(`倒计时 ${world.timeRemaining.toFixed(1)}s`);
    timer.textContent = world.timeRemaining.toFixed(0);
    // 剩余 ≤15s 进入告警脉冲
    timer.classList.toggle('warn', world.timeRemaining <= 15);
  } else {
    timer.textContent = '';
    timer.classList.remove('warn');
  }
  info.textContent = parts.join('　');

  const ready = p.skillCooldown <= 0;
  skill.disabled = !ready;
  // 只更新文字节点，避免 textContent 覆盖技能图标 <img>
  const skillLabel = document.getElementById('skill-label');
  if (skillLabel) {
    skillLabel.textContent = ready ? '技能 (空格)' : `技能 ${p.skillCooldown.toFixed(1)}s`;
  }
}

function updateTutorial(world: BattleWorld | null): void {
  const step = session.tutorial.currentStep;
  if (!world || !session.tutorial.active || !step) {
    tutorialOverlay.classList.add('hidden');
    return;
  }
  tutorialOverlay.classList.remove('hidden');
  tutorialText.textContent = step.text;

  const box = step.highlight;
  if (!box) {
    tutorialHighlight.style.display = 'none';
    return;
  }
  tutorialHighlight.style.display = 'block';
  tutorialHighlight.style.left = `${box.x * 100}%`;
  tutorialHighlight.style.top = `${box.y * 100}%`;
  tutorialHighlight.style.width = `${box.w * 100}%`;
  tutorialHighlight.style.height = `${box.h * 100}%`;
}

function frame(now: number): void {
  const dt = Math.min((now - lastTime) / 1000, 0.25);
  lastTime = now;

  // 确认浮层显示期间冻结帧：跳过输入、逻辑推进与演出（#88）
  if (quitConfirmVisible()) {
    requestAnimationFrame(frame);
    return;
  }

  updateInput();

  // 演出检测必须在逻辑推进**之前**：
  // 战斗结束的那一帧 runner 会变为 null，
  // 之后再检测就拿不到死亡瞬间的世界状态了。
  const worldBefore = session.currentRunner?.battleWorld ?? null;
  detectEvents(worldBefore);

  // 顿帧：演出继续，但逻辑暂停
  if (effects.hitStop > 0) {
    effects.update(dt);
  } else {
    accumulator += dt;
    let steps = 0;
    while (accumulator >= FIXED_STEP && steps < 5) {
      session.update(FIXED_STEP, input);
      input.skillPressed = false;
      accumulator -= FIXED_STEP;
      steps += 1;
    }
    effects.update(dt);
  }

  const world = session.currentRunner?.battleWorld ?? null;
  // V3.0 C3：消费逻辑层事件 —— 命中火花 / 拾取飘字与音效 / 射击音效
  if (world) {
    const nowSfx = performance.now();
    for (const ev of world.drainEvents()) {
      if (ev.type === 'hit') {
        effects.hit(ev.x, ev.y);
        if (nowSfx - lastSfx.hit > 50) {
          lastSfx.hit = nowSfx;
          playSfx('sfx_enemy_hit.01.ogg', 0.18);
        }
      } else if (ev.type === 'enemyHit' && ev.weak) {
        // V5.0 A1：弱点命中反馈（金色 ×2 飘字 + 强化火花）
        const off = ev.weakPoint ? WEAK_POINT_LABEL[ev.weakPoint] : '';
        floatingTexts.push({
          x: ev.x,
          y: ev.y - 22,
          text: `${off ? off + ' ' : ''}弱点 ×2`,
          age: 0,
          color: '#ffd34d',
        });
        effects.hit(ev.x, ev.y);
      } else if (ev.type === 'pickup') {
        floatingTexts.push({
          x: world.player.x,
          y: world.player.y - 40,
          text: `+${ev.amount}`,
          age: 0,
          color: ev.item === 'energy' ? '#ffd94a' : '#7dff8a',
        });
        playSfx('sfx_pickup.01.ogg', 0.3);
      } else if (ev.type === 'shoot') {
        if (nowSfx - lastSfx.shot > 90) {
          lastSfx.shot = nowSfx;
          playSfx('sfx_player_shot.01.ogg', 0.22);
        }
      } else if (ev.type === 'bossSkill') {
        // V3.0 C4：Boss 专属技能 —— 警报 + 强震动
        effects.addShake(0.5, 16);
        playSfx('sfx_alarm.01.ogg', 0.4);
      } else if (ev.type === 'phaseChanged') {
        // Boss 阶段切换：中等震动提示压迫升级
        effects.addShake(0.3, 10);
      } else if (ev.type === 'enemyKilled' && ev.kind === 'boss') {
        // Boss 击破：大震动 + 爆炸音
        effects.addShake(0.6, 22);
        playSfx('sfx_explode_mid.01.ogg', 0.6);
      } else if (ev.type === 'waveAnnounce') {
        // V4.0 F3：无尽模式新一波播报（居中大字渐隐）
        banners.push({ text: `波次 ${ev.wave}`, age: 0, kind: 'wave' });
        playSfx('sfx_enemy_spawn.01.ogg', 0.35);
      } else if (ev.type === 'bossEnter') {
        // V4.1.4：Boss 出场播报（红色警示大字 + 警报音）
        banners.push({ text: `BOSS 来袭 · ${ev.name}`, age: 0, kind: 'boss' });
        effects.addShake(0.35, 12);
        playSfx('sfx_alarm.01.ogg', 0.5);
      }
    }
    // 飘字寿命推进
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      floatingTexts[i]!.age += dt;
      if (floatingTexts[i]!.age > 0.8) floatingTexts.splice(i, 1);
    }
    // 播报寿命推进（波次 1.4s / Boss 出场 1.8s 渐隐）
    for (let i = banners.length - 1; i >= 0; i--) {
      const life = banners[i]!.kind === 'boss' ? 1.8 : 1.4;
      banners[i]!.age += dt;
      if (banners[i]!.age > life) banners.splice(i, 1);
    }
  }
  render(world, now / 1000);
  updateHud(world);
  updateTutorial(world);

  requestAnimationFrame(frame);
}

// ── 结算界面 ──────────────────────────────────────────────
const resultOverlay = document.getElementById('result-overlay') as HTMLElement;
const resultTitle = document.getElementById('result-title') as HTMLElement;
const resultReason = document.getElementById('result-reason') as HTMLElement;
const resultConditions = document.getElementById('result-conditions') as HTMLElement;
const resultReward = document.getElementById('result-reward') as HTMLElement;
const resultEndless = document.getElementById('result-endless') as HTMLElement;
/** V4.0 F4：幽灵竞速对比行 */
const resultGhost = document.getElementById('result-ghost') as HTMLElement;
/** 界面优化：结算面板分区标签（战绩/得分明细/统计/奖励） */
const sectionLabels: Record<string, HTMLElement> = {
  battle: document.getElementById('section-label-battle') as HTMLElement,
  score: document.getElementById('section-label-score') as HTMLElement,
  stats: document.getElementById('section-label-stats') as HTMLElement,
  reward: document.getElementById('section-label-reward') as HTMLElement,
};
const endlessScoreEl = document.getElementById('endless-score') as HTMLElement;
const endlessWavesEl = document.getElementById('endless-waves') as HTMLElement;
const endlessElapsedEl = document.getElementById('endless-elapsed') as HTMLElement;
const endlessKillsEl = document.getElementById('endless-kills') as HTMLElement;
const endlessRecordEl = document.getElementById('endless-record') as HTMLElement;
/** 主菜单提示（无尽未解锁等） */
const menuMessage = document.getElementById('menu-message') as HTMLElement;
const starNodes = Array.from(
  document.querySelectorAll('#result-stars .star'),
) as HTMLElement[];

function setText(id: string, value: string): void {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

/** 显示结算面板 */
function showResult(vm: {
  victory: boolean;
  failMessage?: string;
  stars: {
    value: number;
    details: { label: string; description: string; met: boolean }[];
  };
  score: {
    killScore: number; grazeScore: number; comboScore: number;
    timeScore: number; starBonus: number; total: number;
  };
  stats: { elapsed: number; kills: number; graze: number; damageTaken: number };
  rewards: {
    starCoin: number; alloy: number; crystal: number; skinShard: number;
  } | null;
  /** V4.0 F3：无尽模式专用数据（存在时隐藏星级/得分明细/奖励） */
  endless?: {
    score: number; waves: number; elapsed: number; kills: number;
    best: { score: number }; isRecord: boolean;
  };
}): void {
  // V4.0 F3：无尽模式——无星级/首通/奖励，改渲染无尽分与波数
  const isEndless = vm.endless !== undefined;
  const resultStars = document.getElementById('result-stars') as HTMLElement;
  const resultScoreBox = document.getElementById('result-score-box') as HTMLElement;
  const resultStats = document.querySelector('#result-panel .stat-row') as HTMLElement | null;
  // 界面优化：控制分区标签显隐
  const setSection = (show: boolean, ...keys: Array<keyof typeof sectionLabels>) => {
    keys.forEach((k) => sectionLabels[k]?.classList.toggle('hidden', !show));
  };
  if (isEndless) {
    resultTitle.textContent = '无尽结束';
    resultTitle.className = 'endless';
    resultReason.textContent = vm.failMessage ?? '';
    if (resultStars) resultStars.classList.add('hidden');
    if (resultConditions) resultConditions.classList.add('hidden');
    if (resultScoreBox) resultScoreBox.classList.add('hidden');
    if (resultStats) resultStats.classList.add('hidden');
    if (resultReward) resultReward.classList.add('hidden');
    // 无尽模式隐藏「得分明细/统计/奖励」分区标签，只保留「战绩」
    setSection(false, 'score', 'stats', 'reward');
    setSection(true, 'battle');
    // V4.0 F4：无尽模式无幽灵对比
    resultGhost.classList.add('hidden');
    // V6.0 B：无尽结算也支持分享卡（无尽分/波数专属卡片），不再隐藏分享按钮
    const shareBtn = document.getElementById('btn-share') as HTMLButtonElement | null;
    if (shareBtn) shareBtn.classList.remove('hidden');
    resultEndless.classList.remove('hidden');
    if (endlessScoreEl) endlessScoreEl.textContent = String(vm.endless.score);
    if (endlessWavesEl) endlessWavesEl.textContent = String(vm.endless.waves);
    if (endlessElapsedEl) endlessElapsedEl.textContent = `${vm.endless.elapsed}s`;
    if (endlessKillsEl) endlessKillsEl.textContent = String(vm.endless.kills);
    if (endlessRecordEl) {
      endlessRecordEl.classList.toggle('record', vm.endless.isRecord);
      endlessRecordEl.textContent = vm.endless.isRecord
        ? `新纪录！最高无尽分 ${vm.endless.best.score}`
        : `最高无尽分 ${vm.endless.best.score}`;
    }
    resultOverlay.classList.remove('hidden');
    return;
  }
  resultEndless.classList.add('hidden');
  // V4.2.1：标准模式恢复「分享成绩」按钮显示
  const shareBtn = document.getElementById('btn-share') as HTMLButtonElement | null;
  if (shareBtn) shareBtn.classList.remove('hidden');
  resultTitle.textContent = vm.victory ? '任务完成' : '任务失败';
  resultTitle.className = vm.victory ? 'win' : 'fail';
  resultReason.textContent = vm.failMessage ?? '';
  // 界面优化：标准模式显示所有分区标签
  setSection(true, 'battle', 'score', 'stats', 'reward');

  // 星级
  starNodes.forEach((node, i) => {
    const lit = i < vm.stars.value;
    node.classList.toggle('lit', lit);
    node.classList.remove('pop');
    if (lit) {
      // 重新触发动画
      void node.offsetWidth;
      setTimeout(() => node.classList.add('pop'), i * 140);
    }
  });

  const met = vm.stars.details.filter((d) => d.met).length;
  resultConditions.textContent =
    `${met}/${vm.stars.details.length} 项条件达成` +
    (vm.stars.details.length
      ? '　' + vm.stars.details.map((d) => `${d.met ? '✓' : '✗'} ${d.description}`).join('　')
      : '');

  // 得分
  setText('score-kill', String(vm.score.killScore));
  setText('score-graze', String(vm.score.grazeScore));
  setText('score-combo', String(vm.score.comboScore));
  setText('score-time', String(vm.score.timeScore));
  setText('score-star', String(vm.score.starBonus));
  setText('score-total', String(vm.score.total));

  // 统计
  setText('stat-time', `${vm.stats.elapsed}s`);
  setText('stat-kill', String(vm.stats.kills));
  setText('stat-graze', String(vm.stats.graze));
  setText('stat-damage', String(vm.stats.damageTaken));

  // V4.0 F4：幽灵竞速对比（有对手幽灵且同关卡时显示用时/得分胜负）
  if (rivalGhost && rivalGhost.stageId === vm.stageId) {
    resultGhost.classList.remove('hidden');
    const beat = vm.score.total >= rivalGhost.score;
    resultGhost.classList.toggle('win', beat);
    resultGhost.classList.toggle('lose', !beat);
    resultGhost.textContent = beat
      ? `击败幽灵！得分 ${vm.score.total}（幽灵 ${rivalGhost.score}）· 用时 ${vm.stats.elapsed}s（幽灵 ${rivalGhost.elapsed}s）`
      : `惜败幽灵：得分 ${vm.score.total}（幽灵 ${rivalGhost.score}）· 用时 ${vm.stats.elapsed}s（幽灵 ${rivalGhost.elapsed}s）`;
  } else {
    resultGhost.classList.add('hidden');
  }

  // 奖励
  if (vm.rewards) {
    resultReward.classList.remove('hidden');
    setText('reward-coin', `+${vm.rewards.starCoin}`);
    setText('reward-alloy', `+${vm.rewards.alloy}`);
    setText('reward-crystal', `+${vm.rewards.crystal}`);
    flashSuccess(null, resultReward);
  } else {
    resultReward.classList.add('hidden');
  }

  resultOverlay.classList.remove('hidden');
}

function hideResult(): void {
  resultOverlay.classList.add('hidden');
}

// ── V4.0 F4：分享成绩卡片（PRD §11.5） ──────────────────
const shareOverlay = document.getElementById('share-overlay') as HTMLElement;
const shareCanvas = document.getElementById('share-canvas') as HTMLCanvasElement;
/** 最近一次结算（分享卡内容来源） */
let lastShareVm: {
  victory: boolean;
  stageName: string;
  shipName: string;
  stars: { value: number; max: number };
  score: { total: number };
  stats: { elapsed: number; kills: number };
  /** V4.0 F4：本关名次（null = 未上榜，不展示） */
  rank: number | null;
  /** V6.0 B：无尽模式专用数据（存在时无星级/幽灵对比，展示无尽分/波数） */
  endless?: { score: number; waves: number; elapsed: number; kills: number };
} | null = null;

/** 绘制分享卡片到 #share-canvas（模板化文案，无外部图片依赖） */
function drawShareCard(vm: NonNullable<typeof lastShareVm>): void {
  const c = shareCanvas;
  const g = c.getContext('2d');
  if (!g) return;
  const W = c.width;
  const H = c.height;
  // 背景
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#0a1428');
  grad.addColorStop(1, '#050a18');
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  // 星点
  g.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 60; i++) {
    const x = (i * 97) % W;
    const y = (i * 211) % H;
    g.fillRect(x, y, 2, 2);
  }
  // 标题
  g.textAlign = 'center';
  g.fillStyle = '#4ee0ff';
  g.font = 'bold 34px sans-serif';
  g.fillText('STAR WARS · 战绩卡', W / 2, 90);

  // V6.0 B：无尽模式专属战绩卡（无星级/幽灵对比，展示无尽分/波数）
  if (vm.endless) {
    g.fillStyle = '#4ade80';
    g.font = 'bold 26px sans-serif';
    g.fillText(`${vm.stageName} · 生存 ${vm.endless.waves} 波`, W / 2, 150);
    g.fillStyle = '#7fa8d8';
    g.font = '18px sans-serif';
    g.fillText(vm.shipName, W / 2, 182);
    // 无尽分
    g.fillStyle = '#e8f0ff';
    g.font = 'bold 72px sans-serif';
    g.fillText(String(vm.endless.score), W / 2, 330);
    g.fillStyle = '#7fa8d8';
    g.font = '20px sans-serif';
    g.fillText('无尽分', W / 2, 365);
    // 明细
    g.fillStyle = '#b8c8e8';
    g.font = '22px sans-serif';
    g.fillText(`存活 ${vm.endless.elapsed}s · 击杀 ${vm.endless.kills}`, W / 2, 430);
    // 名次（无尽榜；未上榜则不展示）
    if (vm.rank !== null) {
      g.fillStyle = '#ffd75e';
      g.font = 'bold 22px sans-serif';
      g.fillText(`无尽榜第 ${vm.rank} 名`, W / 2, 466);
    }
    // 底部口号
    g.fillStyle = '#5a7aa8';
    g.font = '18px sans-serif';
    g.fillText('在无尽深空，你能撑到第几波？', W / 2, H - 60);
    return;
  }

  // 关卡名
  g.fillStyle = vm.victory ? '#4ade80' : '#f87171';
  g.font = 'bold 26px sans-serif';
  g.fillText(vm.victory ? `${vm.stageName} · 通关` : `${vm.stageName} · 失败`, W / 2, 150);
  // 舰型
  g.fillStyle = '#7fa8d8';
  g.font = '18px sans-serif';
  g.fillText(vm.shipName, W / 2, 182);
  // 星级
  const starY = 210;
  g.font = '40px sans-serif';
  for (let i = 0; i < vm.stars.max; i++) {
    g.fillStyle = i < vm.stars.value ? '#ffd75e' : 'rgba(255,255,255,0.18)';
    g.fillText('★', W / 2 + (i - (vm.stars.max - 1) / 2) * 52, starY);
  }
  // 总分
  g.fillStyle = '#e8f0ff';
  g.font = 'bold 72px sans-serif';
  g.fillText(String(vm.score.total), W / 2, 330);
  g.fillStyle = '#7fa8d8';
  g.font = '20px sans-serif';
  g.fillText('总得分', W / 2, 365);
  // 明细
  g.fillStyle = '#b8c8e8';
  g.font = '22px sans-serif';
  g.fillText(`用时 ${vm.stats.elapsed}s · 击杀 ${vm.stats.kills}`, W / 2, 430);
  // 名次（PRD §11.5：分享卡含排名；未上榜则不展示）
  if (vm.rank !== null) {
    g.fillStyle = '#ffd75e';
    g.font = 'bold 22px sans-serif';
    g.fillText(`本关第 ${vm.rank} 名`, W / 2, 466);
  }
  // 幽灵竞速对比（有对手幽灵时）
  if (rivalGhost && lastShareVm && rivalGhost.stageId === currentStageId) {
    const beat = vm.score.total >= rivalGhost.score;
    g.fillStyle = beat ? '#4ade80' : '#f87171';
    g.font = '20px sans-serif';
    g.fillText(
      beat ? '击败好友幽灵！' : '惜败好友幽灵…',
      W / 2,
      512,
    );
    g.fillStyle = '#8aa8cc';
    g.font = '18px sans-serif';
    g.fillText(`幽灵得分 ${rivalGhost.score} · 用时 ${rivalGhost.elapsed}s`, W / 2, 544);
  }
  // 底部口号
  g.fillStyle = '#5a7aa8';
  g.font = '18px sans-serif';
  g.fillText('来深空，证明你的轨迹', W / 2, H - 60);
}

/** 轻量成功反馈：按钮绿色闪烁 + 奖励块弹出（视觉确认） */
function flashSuccess(btn?: HTMLButtonElement | null, rewardEl?: HTMLElement | null): void {
  if (btn) {
    btn.classList.remove('success-flash');
    void btn.offsetWidth;
    btn.classList.add('success-flash');
  }
  if (rewardEl) {
    rewardEl.classList.remove('reward-pop');
    void rewardEl.offsetWidth;
    rewardEl.classList.add('reward-pop');
  }
}

/** V5.0 A4：居中 toast 提示（自动消失，用于锁定入口点击反馈） */
function showToast(text: string, duration = 2400): void {
  document.getElementById('ui-toast')?.remove();
  const toast = document.createElement('div');
  toast.id = 'ui-toast';
  toast.className = 'ui-toast';
  toast.textContent = text;
  document.body.appendChild(toast);
  window.setTimeout(() => {
    toast.classList.add('fade-out');
    window.setTimeout(() => toast.remove(), 300);
  }, duration);
}

// ── 战斗中退出确认（#88） ────────────────────────────────
const quitConfirm = document.getElementById('quit-confirm') as HTMLElement;
const quitStay = document.getElementById('btn-quit-stay') as HTMLButtonElement;
const quitConfirmBtn = document.getElementById('btn-quit-confirm') as HTMLButtonElement;

/** 确认浮层是否正在显示（战斗中） */
function quitConfirmVisible(): boolean {
  return !quitConfirm.classList.contains('hidden');
}

/** 战斗中点「‹」/ 按 Esc 时弹出确认；结算面板已显示时直接忽略 */
function requestQuit(): void {
  if (!session.currentRunner) return; // 非战斗中
  if (!resultOverlay.classList.contains('hidden')) return; // 结算面板已显示
  quitConfirm.classList.remove('hidden');
  quitStay.focus();
}

/** 点「继续战斗」或再按一次 Esc：收起确认，战斗继续 */
function dismissQuit(): void {
  quitConfirm.classList.add('hidden');
}

/** 点「放弃并返回」：干净收尾并回主菜单，本局无结算 */
function confirmQuit(): void {
  dismissQuit();
  tutorialOverlay.classList.add('hidden');
  effects.clear();
  stopBgm();
  hideResult();
  pendingResult = null;
  session.backToMenu();
  openMainMenu();
}

// ── 界面路由 ──────────────────────────────────────────────
const router = new WebRouter();

/** 当前选中的关卡（准备阶段） */
let currentStageId = '';
/** V4.0 F3：刚结束的是否为无尽模式（「再来一局」据此重开无尽） */
let endlessRun = false;
/** V4.0 F4：当前竞速对手幽灵（关卡准备时加载；null = 无对手） */
let rivalGhost: GhostReplay | null = null;

/** V4.0 F4：加载竞速对手幽灵（在线榜最佳非己成绩轨迹；离线回退本地最佳） */
async function loadRivalGhost(stageId: string): Promise<void> {
  rivalGhost = await session.fetchGhostRival(stageId);
  // 同步幽灵事件播放器（换对手时重置游标）
  ghostEvents.setReplay(rivalGhost);
  ghostFlashes.length = 0;
}

// ── 各界面渲染 ────────────────────────────────────────────

/** 渲染主菜单 */
function renderMainMenu(): void {
  const vm = session.mainMenu();
  const set = (id: string, v: string): void => {
    const el = document.getElementById(id);
    if (el) el.textContent = v;
  };
  set('menu-player-name', vm.playerName);
  set('menu-progress', `${vm.clearedStages}/${vm.totalStages}`);
  set('menu-coin', String(vm.currencies.starCoin));
  set('menu-alloy', String(vm.currencies.alloy));
  set('menu-crystal', String(vm.currencies.crystal));
  set('menu-shard', String(vm.currencies.skinShard));
  const st = vm.stamina;
  set('menu-stamina', `${st.current}/${st.max}`);
  // V5.0 A4：无尽入口未解锁「视觉置灰」但保留点击（disabled 会吞掉 click，提示无从触发）
  const endlessBtn = document.getElementById('btn-endless') as HTMLButtonElement | null;
  if (endlessBtn) endlessBtn.classList.toggle('locked', !vm.endlessUnlocked);
  // V4.0 F3：主菜单展示最高无尽分（解锁且有纪录时显示）
  const endlessTip = document.getElementById('menu-endless');
  if (endlessTip) {
    const best = vm.endlessBest;
    if (vm.endlessUnlocked && best) {
      endlessTip.textContent = `最高无尽分 ${best.score}（第 ${best.waves} 波 · 存活 ${best.elapsed}s · 击杀 ${best.kills}）`;
      endlessTip.classList.remove('hidden');
    } else {
      endlessTip.classList.add('hidden');
    }
  }
}

/** 渲染关卡选择 */
function renderStageMap(): void {
  const config = loadConfig();
  const container = document.getElementById('stage-list');
  if (!container) return;

  const summaries = config.stageOrder
    .map((id) => buildStageSummary(id, save.snapshot))
    .filter((s): s is NonNullable<typeof s> => s !== null);

  renderStageList(container, summaries, (stageId) => {
    currentStageId = stageId;
    openBriefing(stageId);
  });

  // V3.0 C1：活动专属关卡区块（活动期叠加在关卡地图末尾）
  renderEventStages(container, (stageId) => {
    currentStageId = stageId;
    openBriefing(stageId);
  });

  const region = document.getElementById('map-region');
  if (region) {
    const cleared = summaries.filter((s) => s.cleared).length;
    region.textContent = `进度 ${cleared}/${summaries.length}`;
  }
}

/**
 * 渲染活动专属关卡区块（V3.0 C1）
 * 仅活动期显示；复用 renderStageList 的节点样式，附活动名与材料奖励
 */
function renderEventStages(
  container: HTMLElement,
  onPick: (stageId: string) => void,
): void {
  const eventStages = listActiveEventStages()
    .map(({ event, stage }) => ({
      summary: buildStageSummary(stage.id, save.snapshot),
      event,
      stage,
    }))
    .filter((e): e is { summary: NonNullable<typeof e.summary>; event: typeof e.event; stage: typeof e.stage } => e.summary !== null);

  if (eventStages.length === 0) return;

  const block = document.createElement('div');
  block.className = 'stage-event-block';

  const heading = document.createElement('div');
  heading.className = 'stage-event-heading';
  heading.textContent = '限时活动关卡';
  block.appendChild(heading);

  for (const { summary, event, stage } of eventStages) {
    const node = buildEventStageNode(summary, event, stage, onPick);
    block.appendChild(node);
  }

  container.appendChild(block);
}

/** 活动关卡节点（圆形节点 + 活动名 + 材料奖励标签） */
function buildEventStageNode(
  summary: StageSummary,
  event: EventConfig,
  stage: EventConfig['stages'][number],
  onPick: (stageId: string) => void,
): HTMLElement {
  const node = document.createElement('div');
  node.className = 'stage-node event';
  node.dataset.stageId = summary.id;

  const line = document.createElement('div');
  line.className = 'stage-node-line';
  node.appendChild(line);

  const circle = document.createElement('div');
  circle.className = 'stage-node-circle';
  circle.textContent = '限';
  node.appendChild(circle);

  const label = document.createElement('div');
  label.className = 'stage-node-label';
  const name = document.createElement('div');
  name.className = 'stage-node-name';
  name.textContent = `${event.name} · ${summary.name}`;
  label.appendChild(name);

  const reward = document.createElement('span');
  reward.className = 'tag event-reward-tag';
  reward.textContent = `通关奖励 ${stage.limitMaterial} ×${stage.limitMaterialAmount}`;
  label.appendChild(reward);

  node.appendChild(label);

  node.addEventListener('click', () => onPick(summary.id));
  return node;
}

/** 渲染关卡准备 */
function renderBriefing(stageId: string): void {
  const vm = session.briefing(stageId);
  const set = (id: string, v: string): void => {
    const el = document.getElementById(id);
    if (el) el.textContent = v;
  };

  set('brief-title', vm.name);
  set('brief-region', vm.regionLabel);
  set('brief-objective', vm.objective.label);
  set('brief-objective-desc', vm.objective.description);
  set('brief-waves', `${vm.waveCount} 波 · ${vm.totalEnemies} 敌`);
  set('brief-enemies', vm.enemyNames.join(' / '));
  set(
    'brief-conditions',
    vm.starConditions.map((c) => `${c.label} ${c.description}`).join('　|　'),
  );
  set(
    'brief-record',
    vm.bestScore > 0
      ? `最佳 ${'★'.repeat(vm.stars)}　${vm.bestScore} 分　${vm.bestTime}s`
      : '尚未通关',
  );
  // V3.0 C1：活动关卡显示通关材料奖励
  const eventRow = document.getElementById('brief-event');
  if (eventRow) {
    eventRow.textContent = vm.event
      ? `活动关卡 · 通关发放 ${vm.event.limitMaterial} ×${vm.event.limitMaterialAmount}`
      : '';
  }

  // V3.0 E1：扫荡按钮（已通关且可扫荡时显示）
  const sweepBtn = document.getElementById('btn-sweep') as HTMLButtonElement;
  if (sweepBtn) {
    if (vm.sweep && vm.sweep.ok) {
      sweepBtn.classList.remove('hidden');
      const st = session.staminaState();
      const ticket = save.snapshot.currencies.sweepTicket;
      sweepBtn.textContent = '';
      sweepBtn.append('扫荡 ×1 ');
      if (vm.sweep.rewards.starCoin > 0) {
        sweepBtn.appendChild(currencyChip(CURRENCY_ICON_IDS.starCoin, `+${vm.sweep.rewards.starCoin}`));
      }
      if (vm.sweep.rewards.alloy > 0) {
        sweepBtn.appendChild(currencyChip(CURRENCY_ICON_IDS.alloy, `+${vm.sweep.rewards.alloy}`));
      }
      sweepBtn.append(` · 券 ${ticket} · 体力 -${st.sweepCost ?? 3}`);
      sweepBtn.disabled = ticket < 1 || st.current < (st.sweepCost ?? 3);
    } else {
      sweepBtn.classList.add('hidden');
    }
  }
  const staminaMsg = document.getElementById('brief-message');
  if (staminaMsg) {
    const st = session.staminaState();
    staminaMsg.textContent = `体力 ${st.current}/${st.max} · 本关消耗 ${st.battleCost}`;
  }

  const shipContainer = document.getElementById('ship-list');
  if (shipContainer) {
    renderShipList(
      shipContainer,
      session.shipyard().ships,
      save.snapshot.selectedShip,
      (shipId) => {
        session.selectShip(shipId);
        renderBriefing(stageId);
      },
    );
    // 列表是动态创建的，图标需在渲染后填充
    applyShipIcons();
  }

  renderEscorts();
  renderWeaponModes();
}

/**
 * 渲染主炮模式选择（V3.0 B2）
 */
function renderWeaponModes(): void {
  const container = document.getElementById('weapon-mode-list');
  if (!container) return;
  container.textContent = '';

  const shipId = save.snapshot.selectedShip;
  const current = save.snapshot.ships[shipId]?.weaponMode ?? 'standard';

  for (const mode of session.weaponModes()) {
    const row = document.createElement('div');
    row.className = 'weapon-mode-row';
    if (mode.id === current) row.classList.add('selected');

    const name = document.createElement('div');
    name.className = 'weapon-mode-name';
    name.textContent = mode.name;

    const desc = document.createElement('div');
    desc.className = 'weapon-mode-desc';
    desc.textContent = mode.description;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'weapon-mode-btn';
    btn.textContent = mode.id === current ? '使用中' : '装备';
    btn.disabled = mode.id === current;
    btn.addEventListener('click', () => {
      session.setWeaponMode(shipId, mode.id);
      renderWeaponModes();
    });

    row.append(name, desc, btn);
    container.appendChild(row);
  }
}

/**
 * 渲染僚舰编队（V3.0 B1；V4.1.5 描述优化）
 * 每个僚舰位：选择僚舰舰型（中文名）+ 选择角色定位（含描述）
 */
function renderEscorts(): void {
  const container = document.getElementById('escort-list');
  const slotsLabel = document.getElementById('escort-slots');
  if (!container) return;
  container.textContent = '';

  const state = session.escortsState();
  if (slotsLabel) {
    slotsLabel.textContent = `${state.assigned.length}/${state.slots} 位${state.extraSlots > 0 ? `（含 ${state.extraSlots} 额外位）` : ''}`;
  }

  const mainShip = save.snapshot.selectedShip;
  const shipNames = loadConfig().ships;

  for (let i = 0; i < state.slots; i++) {
    const assigned = state.assigned[i];
    const row = document.createElement('div');
    row.className = 'escort-row';

    // 僚舰舰型选择（显示中文名而非原始 ID）
    const shipSelect = document.createElement('select');
    shipSelect.className = 'escort-ship-select';
    const empty = document.createElement('option');
    empty.value = '';
    empty.textContent = '空位';
    shipSelect.appendChild(empty);
    for (const shipId of state.candidates) {
      if (shipId === mainShip) continue;
      const opt = document.createElement('option');
      opt.value = shipId;
      opt.textContent = shipNames.get(shipId)?.name ?? shipId;
      shipSelect.appendChild(opt);
    }
    shipSelect.value = assigned?.shipId ?? '';

    // 角色选择（option 附描述提示）
    const roleSelect = document.createElement('select');
    roleSelect.className = 'escort-role-select';
    for (const role of state.roles) {
      const opt = document.createElement('option');
      opt.value = role.id;
      opt.textContent = role.name;
      opt.title = role.description;
      roleSelect.appendChild(opt);
    }
    roleSelect.value = assigned?.role ?? 'gunner';
    roleSelect.disabled = !assigned;

    // 实时描述：舰型 + 角色行为说明（含具体数值）
    const desc = document.createElement('div');
    desc.className = 'escort-desc';
    const updateDesc = (): void => {
      const shipId = shipSelect.value;
      const roleId = roleSelect.value;
      if (!shipId) {
        desc.textContent = '选择僚舰舰型';
        return;
      }
      const shipName = shipNames.get(shipId)?.name ?? shipId;
      const role = state.roles.find((r) => r.id === roleId);
      if (!role) return;
      const s = role.stats;
      const pct = (r: number): string => `${Math.round(r * 100)}%`;
      const parts: string[] = [`火力 ${pct(s.damageRatio)}`, `弹速 ${pct(s.bulletSpeedRatio)}`, `射速 ${s.fireInterval}s`];
      if (s.shieldBonusRatio > 0) parts.push(`护盾 +${pct(s.shieldBonusRatio)}`);
      if (s.repairPerSecond > 0) parts.push(`修复 ${s.repairPerSecond}/s`);
      desc.textContent = `${shipName} · ${role.name}　${role.description}（${parts.join(' · ')}）`;
    };
    updateDesc();

    shipSelect.addEventListener('change', () => {
      const next = state.assigned.map((a) => a.shipId);
      const value = shipSelect.value;
      if (!value) {
        // 清空该位：移除该僚舰
        const idx = next.indexOf(assigned?.shipId ?? '');
        if (idx >= 0) next.splice(idx, 1);
      } else {
        if (assigned) next[i] = value;
        else next.push(value);
      }
      // 角色随僚舰切换时重置为默认
      if (value && value !== assigned?.shipId) {
        session.setEscortRole(value, 'gunner');
      }
      session.setEscorts(next);
      renderEscorts();
    });

    roleSelect.addEventListener('change', () => {
      if (!assigned) return;
      session.setEscortRole(assigned.shipId, roleSelect.value);
      renderEscorts();
    });

    row.append(shipSelect, roleSelect, desc);
    container.appendChild(row);
  }
}

/** 渲染舰船坞编队预览（V5.0 B2）：左僚机 — 当前舰 — 右僚机 */
function renderYardFormation(): void {
  const container = document.getElementById('yard-formation');
  if (!container) return;
  container.textContent = '';

  const vm = session.shipyard();
  const state = session.escortsState();
  const shipNames = loadConfig().ships;
  const main = vm.ships.find((s) => s.id === vm.selectedShipId);
  if (!main) return;

  const addIcon = (card: HTMLElement, shipId: string | undefined): void => {
    const icon = document.createElement('div');
    icon.className = 'ship-icon yard-ship-icon';
    if (shipId) icon.dataset.shipId = shipId;
    else icon.classList.add('empty');
    card.appendChild(icon);
  };
  const yardMessage = (text: string): void => {
    const message = document.getElementById('yard-message');
    if (message) message.textContent = text;
  };

  // 中间：当前出战舰（高亮卡片）
  const center = document.createElement('div');
  center.className = 'yard-ship-card center';
  center.dataset.role = 'main';
  center.dataset.shipId = main.id;
  const centerLabel = document.createElement('div');
  centerLabel.className = 'yard-slot-label';
  centerLabel.textContent = '当前出战';
  center.appendChild(centerLabel);
  addIcon(center, main.id);
  const centerName = document.createElement('div');
  centerName.className = 'yard-ship-name';
  centerName.textContent = main.name;
  const centerRole = document.createElement('div');
  centerRole.className = 'yard-ship-meta';
  centerRole.textContent = `${main.role} · 技能 ${main.skill.name}`;
  const centerStats = document.createElement('div');
  centerStats.className = 'yard-ship-meta';
  centerStats.textContent = `承伤 ${main.stats.durability} · 移速 ${main.stats.speed} · DPS ${main.stats.dps}`;
  center.append(centerName, centerRole, centerStats);
  container.appendChild(center);

  // 左右：两个僚舰位，点击在已解锁舰船中循环切换（主舰与另一侧僚舰不重复）
  const candidates = state.candidates.filter((id) => id !== main.id);
  const slotLabels = ['左僚机', '右僚机'];
  for (let slot = 0; slot < 2; slot += 1) {
    const assigned = state.assigned[slot];
    const otherId = state.assigned[1 - slot]?.shipId;
    const options = candidates.filter((id) => id !== otherId);
    const currentId = assigned?.shipId && options.includes(assigned.shipId)
      ? assigned.shipId
      : undefined;

    const card = document.createElement('button');
    card.type = 'button';
    card.className = `yard-ship-card side ${slot === 0 ? 'left' : 'right'}`;
    card.dataset.slot = String(slot);
    if (currentId) card.dataset.shipId = currentId;

    const label = document.createElement('div');
    label.className = 'yard-slot-label';
    label.textContent = slotLabels[slot] ?? `僚机 ${slot + 1}`;
    addIcon(card, currentId);
    const name = document.createElement('div');
    name.className = 'yard-ship-name';
    name.textContent = currentId
      ? (shipNames.get(currentId as ShipId)?.name ?? currentId)
      : '空位';
    const meta = document.createElement('div');
    meta.className = 'yard-ship-meta';
    if (currentId) {
      const roleId = assigned?.role ?? 'gunner';
      meta.textContent = `${state.roles.find((r) => r.id === roleId)?.name ?? roleId} · 点击切换`;
    } else {
      meta.textContent = '点击编入僚舰';
    }
    card.append(label, name, meta);

    card.addEventListener('click', () => {
      if (options.length === 0) {
        yardMessage('暂无可切换的僚舰：请先解锁其他舰船');
        return;
      }
      const currentIndex = currentId ? options.indexOf(currentId) : -1;
      const nextId = options[(currentIndex + 1) % options.length]!;
      const next = state.assigned.map((a) => (a.shipId === main.id ? '' : a.shipId));
      while (next.length < state.slots) next.push('');
      next[slot] = nextId;
      const result = session.setEscorts(next.filter(Boolean));
      if (!result.ok) {
        yardMessage(result.error ?? '僚舰编入失败');
        return;
      }
      session.setEscortRole(nextId, 'gunner');
      yardMessage(`${slotLabels[slot] ?? '僚舰'}已切换为 ${shipNames.get(nextId as ShipId)?.name ?? nextId}`);
      renderShipyard();
    });
    container.appendChild(card);
  }
}

/** 渲染舰船坞 */
function renderShipyard(): void {
  const vm = session.shipyard();
  renderYardFormation();
  const container = document.getElementById('yard-list');
  if (!container) return;

  renderShipList(
    container,
    vm.ships,
    vm.selectedShipId,
    (shipId) => {
      const wasEscort = session.escortsState().assigned.some((a) => a.shipId === shipId);
      session.selectShip(shipId);
      if (wasEscort) {
        session.setEscorts(
          session.escortsState().assigned
            .map((a) => a.shipId)
            .filter((id) => id !== shipId),
        );
        const message = document.getElementById('yard-message');
        if (message) {
          message.textContent = `${loadConfig().ships.get(shipId)?.name ?? shipId} 已从僚舰位移出`;
        }
      }
      renderShipyard();
    },
    (shipId) => {
      const result = session.breakthroughShip(shipId);
      const message = document.getElementById('yard-message');
      if (message) {
        message.textContent = result.success
          ? `突破成功：${shipId} 达到 ${result.tier} 阶`
          : (result.error ?? '突破失败');
      }
      if (result.success) renderShipyard();
    },
  );
  applyShipIcons();

  const count = document.getElementById('yard-count');
  if (count) count.textContent = `已解锁 ${vm.unlockedCount}/6`;
}

/** 渲染图鉴 */
function renderCollectionScreen(): void {
  const vm = session.collection();
  const container = document.getElementById('coll-list');
  if (!container) return;

  renderCollection(container, vm.enemies, vm.bosses);
  applyEnemyIcons();

  const count = document.getElementById('coll-count');
  if (count) {
    count.textContent = `敌舰 ${vm.counts.enemies.collected}/${vm.counts.enemies.total}　Boss ${vm.counts.bosses.collected}/${vm.counts.bosses.total}`;
  }
}

// ── 商店 / 兑换码 / 排行榜 / 设置 ─────────────────────────

const RARITY_LABELS: Record<string, string> = {
  common: '普通',
  rare: '稀有',
  epic: '史诗',
};

/** 渲染商店 */
/** 货币图标 chip（星币/合金/晶体等统一图标化，见 web/currency.ts） */
import { currencyChip, CURRENCY_ICON_IDS, appendRewardChips } from './currency.ts';

/** 非皮肤商品的语义化图标映射（扫荡券/僚舰位/修理券/主题礼包） */
function shopFallbackIcon(itemId: string): string | null {
  if (itemId.startsWith('sweep_ticket')) return 'ammo';
  if (itemId === 'extra_escort_slot') return 'skill';
  if (itemId === 'repair_discount') return 'shield';
  if (itemId.startsWith('theme_pack')) return 'star';
  return null;
}

function renderShop(clearMessage = false): void {
  const filter = document.getElementById('shop-filter') as HTMLSelectElement | null;
  const vm = session.shop(filter?.value || undefined);
  const currencies = document.getElementById('shop-currencies');
  if (currencies) {
    currencies.textContent = '';
    currencies.append(
      currencyChip('coin', vm.currencies.starCoin.toLocaleString()),
      currencyChip('star', String(vm.currencies.skinShard)),
      currencyChip('ammo', String(vm.currencies.sweepTicket)),
    );
  }

  const container = document.getElementById('shop-list');
  const message = document.getElementById('shop-message');
  if (!container) return;
  container.textContent = '';
  if (clearMessage && message) message.textContent = '';

  const report = (text: string): void => {
    if (message) message.textContent = text;
  };

  for (const entry of vm.entries) {
    const skin = getShopConfig().skins.find((s) => s.id === entry.id);
    const item = document.createElement('div');
    item.className = 'shop-item';
    item.dataset.itemId = entry.id;
    if (entry.owned) item.classList.add('owned');
    if (!entry.purchasable && !entry.owned) item.classList.add('locked');

    // 商品缩略图：皮肤用贴图；消耗品/礼包用语义化图标（加载失败隐藏，不占位）
    const thumb = document.createElement('div');
    thumb.className = 'shop-thumb';
    const fallbackIcon = shopFallbackIcon(entry.id);
    if (skin?.image) {
      loadImage(RES.playerSkin(skin.image)).then((img) => {
        if (img && thumb.isConnected) {
          img.className = 'shop-thumb-img';
          img.alt = entry.name;
          thumb.appendChild(img);
        } else {
          thumb.remove();
        }
      });
    } else if (fallbackIcon) {
      const icon = document.createElement('img');
      icon.className = 'shop-thumb-icon';
      icon.alt = '';
      resolveImage(RES.icon(fallbackIcon))
        .then((ext) => {
          icon.src = RES.icon(fallbackIcon) + ext;
        })
        .catch(() => thumb.remove());
      icon.onerror = () => thumb.remove();
      thumb.appendChild(icon);
    } else {
      thumb.remove();
    }
    item.appendChild(thumb);

    const info = document.createElement('div');
    info.className = 'shop-info';
    const name = document.createElement('div');
    name.className = 'shop-name';
    name.textContent = entry.name;

    // 价格行：主货币 + 可选碎片价，均用小图标
    const meta = document.createElement('div');
    meta.className = 'shop-meta';
    meta.append(
      currencyChip(CURRENCY_ICON_IDS[entry.currency] ?? 'coin',
        entry.price.toLocaleString(), 'shop-price'),
    );
    if (skin?.altCurrency && skin.altPrice !== undefined) {
      meta.append(
        currencyChip(CURRENCY_ICON_IDS[skin.altCurrency] ?? 'star',
          String(skin.altPrice), 'shop-price'),
      );
    }
    const tags = document.createElement('div');
    tags.className = 'shop-tags';
    tags.textContent =
      `${RARITY_LABELS[entry.rarity] ?? entry.rarity}　${entry.description}`;
    info.append(name, meta, tags);
    item.appendChild(info);

    const button = document.createElement('button');
    button.type = 'button';
    if (entry.owned) {
      const shipId = skin?.shipId;
      const equipped = shipId
        ? save.snapshot.ships[shipId]?.equippedSkin === entry.id
        : false;
      button.textContent = equipped ? '已装备' : '装备';
      button.disabled = !shipId || equipped;
      button.addEventListener('click', () => {
        if (!shipId) return;
        const r = session.equipSkin(shipId, entry.id);
        report(r.success ? `已装备 ${entry.name}` : (r.error ?? '装备失败'));
        renderShop();
      });
    } else if (!entry.purchasable) {
      button.textContent = entry.lockedReason ?? '不可购买';
      button.disabled = true;
    } else {
      button.textContent = '购买';
      button.addEventListener('click', () => {
        const r = session.purchaseItem(entry.id);
        report(r.success ? `已购买 ${entry.name}` : (r.error ?? '购买失败'));
        renderShop();
        renderMainMenu();
      });
    }
    item.appendChild(button);
    container.appendChild(item);
  }
}

/** 渲染兑换记录 */
function renderRedeemHistory(): void {
  const container = document.getElementById('redeem-history');
  if (!container) return;
  container.textContent = '';
  for (const h of save.snapshot.redeemHistory.slice(0, 20)) {
    const item = document.createElement('div');
    item.className = 'rank-item';
    const code = document.createElement('span');
    code.className = 'rank-name';
    code.textContent = h.code;
    const rewards = document.createElement('span');
    rewards.className = 'rank-score reward-inline';
    appendRewardChips(rewards, h.rewards);
    const time = document.createElement('span');
    time.className = 'muted';
    time.textContent = new Date(h.timestamp).toLocaleDateString();
    item.append(code, rewards, time);
    container.appendChild(item);
  }
}

/** 执行兑换 */
function submitRedeem(): void {
  const input = document.getElementById('redeem-code') as HTMLInputElement | null;
  const message = document.getElementById('redeem-message');
  if (!input) return;
  const code = input.value.trim();
  if (!code) {
    if (message) message.textContent = '请输入兑换码';
    return;
  }
  const r = session.redeem(code);
  if (message) message.textContent = r.success ? '兑换成功，奖励已到账' : (r.error ?? '兑换失败');
  if (r.success) {
    input.value = '';
    renderMainMenu();
  }
  renderRedeemHistory();
}

/** 渲染每日签到 */
function renderSignin(): void {
  const status = session.signinStatus();
  const summary = document.getElementById('signin-summary');
  if (summary) {
    summary.textContent = status.streakBroken
      ? `连续中断（上月 ${status.streakDays} 天）· 今日第 ${status.todayDay} 天`
      : `连续 ${status.streakDays} 天 · 今日第 ${status.todayDay} 天`;
  }

  const grid = document.getElementById('signin-grid');
  if (grid) {
    grid.textContent = '';
    status.rewards.forEach((reward, i) => {
      const day = i + 1;
      const cell = document.createElement('div');
      cell.className = 'signin-cell';
      const claimed = status.claimedDays.includes(day);
      const isToday = day === status.todayDay;
      if (claimed) cell.classList.add('claimed');
      if (isToday && !claimed) cell.classList.add('today');
      const dayEl = document.createElement('span');
      dayEl.className = 'signin-day';
      dayEl.textContent = `D${day}`;
      const rewardEl = document.createElement('span');
      rewardEl.className = 'signin-reward';
      appendRewardChips(rewardEl, reward, ' ');
      if (!rewardEl.children.length) rewardEl.textContent = '—';
      cell.append(dayEl, rewardEl);
      grid.appendChild(cell);
    });
  }

  const claimBtn = document.getElementById('btn-claim-signin') as HTMLButtonElement | null;
  if (claimBtn) {
    claimBtn.disabled = status.claimedToday;
    claimBtn.textContent = status.claimedToday
      ? '今日已签到'
      : status.streakBroken
        ? '用补签卡签到'
        : '领取今日奖励';
  }
  const makeupBtn = document.getElementById('btn-makeup') as HTMLButtonElement | null;
  if (makeupBtn) {
    makeupBtn.classList.toggle('hidden', !status.canMakeup || status.claimedToday);
    makeupBtn.textContent = `补签（剩 ${status.makeupTickets} 张）`;
  }
}

/** 领取签到（含补签，自动消耗补签卡） */
function claimSigninReward(): void {
  const status = session.signinStatus();
  if (status.claimedToday) return;
  const r = session.claimDailySignIn();
  const message = document.getElementById('signin-message');
  if (message) {
    message.textContent = r.success
      ? `签到成功！${r.usedMakeup ? '（消耗 1 张补签卡）' : ''}`
      : (r.error ?? '签到失败');
  }
  if (r.success) {
    renderMainMenu();
    renderSignin();
    const claimBtn = document.getElementById('btn-claim-signin');
    flashSuccess(claimBtn ?? undefined);
  }
}

/** 渲染每日挑战 */
function renderDailyChallenge(): void {
  const state = session.dailyChallengeState();
  const summary = document.getElementById('daily-summary');
  if (summary) {
    summary.textContent = `难度 ${state.tier} 档 · 连续全达成 ${state.perfectStreak} 天`;
  }

  const container = document.getElementById('daily-tasks');
  const message = document.getElementById('daily-message');
  if (!container) return;
  container.textContent = '';
  if (message) message.textContent = '';

  for (const task of state.tasks) {
    const item = document.createElement('div');
    item.className = 'daily-task';
    if (task.completed) item.classList.add('completed');

    const info = document.createElement('div');
    info.className = 'daily-task-info';
    const title = document.createElement('div');
    title.className = 'daily-task-title';
    title.textContent = task.title;
    const progress = document.createElement('div');
    progress.className = 'daily-task-progress';
    const pct = Math.min(100, Math.round((task.progress / task.threshold) * 100));
    progress.textContent = `${Math.min(task.progress, task.threshold)}/${task.threshold}（${pct}%）`;
    info.append(title, progress);
    item.appendChild(info);

    const button = document.createElement('button');
    button.type = 'button';
    if (task.claimed) {
      button.textContent = '已领取';
      button.disabled = true;
    } else if (task.completed) {
      button.textContent = '领取奖励';
      button.addEventListener('click', () => {
        const r = session.claimDailyTask(task.id);
        if (message) {
          message.textContent = r.success ? '奖励已领取' : (r.error ?? '领取失败');
        }
        if (r.success) {
          renderMainMenu();
          renderDailyChallenge();
        }
      });
    } else {
      button.textContent = '未完成';
      button.disabled = true;
    }
    item.appendChild(button);
    container.appendChild(item);
  }

  // V3.0 E2：周挑战区块
  const weekly = session.weeklyChallengeState();
  if (weekly.task) {
    const weeklySection = document.createElement('div');
    weeklySection.className = 'weekly-challenge';
    const wTitle = document.createElement('div');
    wTitle.className = 'weekly-title';
    wTitle.textContent = `周挑战 · 连续 ${weekly.streak} 周`;
    weeklySection.appendChild(wTitle);

    const wDesc = document.createElement('div');
    wDesc.className = 'weekly-desc';
    const wt = weekly.task;
    wDesc.textContent = wt.completed
      ? `已完成：${wt.title}`
      : `进行中：${wt.title}（进度 ${wt.progress}/${wt.threshold})`;
    weeklySection.appendChild(wDesc);

    const wBtn = document.createElement('button');
    wBtn.type = 'button';
    if (weekly.claimed) {
      wBtn.textContent = '已领取';
      wBtn.disabled = true;
    } else if (!wt.completed) {
      wBtn.textContent = '未完成';
      wBtn.disabled = true;
    } else {
      wBtn.textContent = '领取奖励（';
      appendRewardChips(wBtn, wt.rewards);
      wBtn.append('）');
      wBtn.addEventListener('click', () => {
        const r = session.claimWeekly();
        if (r.success) {
          renderDailyChallenge();
          renderMainMenu();
        }
      });
    }
    weeklySection.appendChild(wBtn);
    container.appendChild(weeklySection);
  }
}

/** 渲染排行榜 */
async function renderLeaderboard(): Promise<void> {
  const container = document.getElementById('leaderboard-list');
  const note = document.getElementById('leaderboard-note');
  const select = document.getElementById('board-type') as HTMLSelectElement | null;
  if (!container || !select) return;
  const type = select.value as 'total_score' | 'high_score' | 'endless';
  container.textContent = '';
  if (note) note.textContent = '正在加载榜单…';

  const entries = await session.fetchLeaderboard(type);
  if (note) {
    note.textContent = session.leaderboardApi
      ? '在线排行榜'
      : '离线模式：展示本地历史最佳成绩';
  }
  if (entries.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'empty';
    empty.textContent = '暂无成绩，先去闯关吧';
    container.appendChild(empty);
    return;
  }
  for (const e of entries) {
    const item = document.createElement('div');
    item.className = 'rank-item';
    if (e.isSelf) item.classList.add('self');
    const rank = document.createElement('span');
    rank.className = 'rank-no';
    rank.textContent = String(e.rank);
    const name = document.createElement('span');
    name.className = 'rank-name';
    name.textContent = `${e.displayName}　${'★'.repeat(e.stars)}`;
    const score = document.createElement('span');
    score.className = 'rank-score';
    score.textContent = e.score.toLocaleString();
    item.append(rank, name, score);
    container.appendChild(item);
  }
}

/** 渲染设置 */
function renderSettings(): void {
  const s = session.settings();
  const setSelect = (id: string, value: string): void => {
    const el = document.getElementById(id) as HTMLSelectElement | null;
    if (el) el.value = value;
  };
  const setCheckbox = (id: string, value: boolean): void => {
    const el = document.getElementById(id) as HTMLInputElement | null;
    if (el) el.checked = value;
  };
  const setRange = (id: string, value: number): void => {
    const el = document.getElementById(id) as HTMLInputElement | null;
    if (el) el.value = String(value);
  };
  setSelect('set-quality', s.quality);
  setSelect('set-fps', String(s.maxFps));
  setCheckbox('set-vibration', s.vibration);
  setCheckbox('set-handed', s.leftHanded);
  setRange('set-music', s.musicVolume);
  setRange('set-sfx', s.sfxVolume);
  setRange('set-alarm', s.alarmVolume);
  setRange('set-aim', s.aimAssist);
}

/** 绑定设置控件（只绑定一次） */
function bindSettingsControls(): void {
  const message = document.getElementById('settings-message');
  const changed = (text = '设置已保存'): void => {
    if (message) message.textContent = text;
  };
  const select = (id: string, apply: (value: string) => void): void => {
    document.getElementById(id)?.addEventListener('change', (e) => {
      apply((e.target as HTMLSelectElement).value);
      changed();
    });
  };
  const checkbox = (id: string, apply: (value: boolean) => void): void => {
    document.getElementById(id)?.addEventListener('change', (e) => {
      apply((e.target as HTMLInputElement).checked);
      changed();
    });
  };
  const range = (id: string, apply: (value: number) => void): void => {
    document.getElementById(id)?.addEventListener('input', (e) => {
      apply(Number((e.target as HTMLInputElement).value));
      changed();
    });
  };

  select('set-quality', (v) => session.updateSettings({ quality: v as 'high' | 'medium' | 'low' }));
  select('set-fps', (v) => session.updateSettings({ maxFps: Number(v) as 30 | 60 }));
  checkbox('set-vibration', (v) => session.updateSettings({ vibration: v }));
  checkbox('set-handed', (v) => session.updateSettings({ leftHanded: v }));
  range('set-music', (v) => session.updateSettings({ musicVolume: v }));
  range('set-sfx', (v) => session.updateSettings({ sfxVolume: v }));
  range('set-alarm', (v) => session.updateSettings({ alarmVolume: v }));
  range('set-aim', (v) => session.updateSettings({ aimAssist: v }));
  document.getElementById('btn-restart-tutorial')?.addEventListener('click', () => {
    session.restartTutorial();
    changed('新手引导已重置，下次进入战斗时会重新显示');
  });
}

// ── 界面切换 ──────────────────────────────────────────────

/** 打开关卡选择 */
function openStageMap(): void {
  router.show('stage_map');
  renderStageMap();
}

/** 打开关卡准备 */
function openBriefing(stageId: string): void {
  currentStageId = stageId;
  router.show('stage_briefing');
  renderBriefing(stageId);
  // V4.0 F4：预取竞速对手幽灵（战斗画面叠加半透明幽灵）
  void loadRivalGhost(stageId);
}

/** V4.0 F3：开启无尽生存（深空终章通关后解锁；未解锁在主菜单提示） */
function openEndless(): void {
  const state = session.endlessState();
  if (!state.unlocked) {
    // V5.0 A4：点击置灰入口弹出居中提示（disabled 会吞 click，故仅视觉置灰）
    showToast('通关深空星区关卡后开启');
    if (menuMessage) {
      menuMessage.textContent = '通关深空星区关卡后开启';
      menuMessage.classList.remove('hidden');
    }
    return;
  }
  if (menuMessage) menuMessage.classList.add('hidden');
  dismissQuit();
  const started = session.startEndless();
  if (!started) {
    if (menuMessage) {
      menuMessage.textContent = session.flowError ?? '无法开始无尽模式';
      menuMessage.classList.remove('hidden');
    }
    return;
  }
  endlessRun = true;
  router.show('battle');
  // 战斗画面此前隐藏，显示后需重算画布尺寸
  requestAnimationFrame(resize);
  session.skipBriefing();
  playBgm('bgm_void_battle.ogg');
  applyShipIcons();
}

/** 打开主菜单 */
function openMainMenu(): void {
  router.show('main_menu');
  renderMainMenu();
}

/** 打开舰船坞 */
function openShipyard(): void {
  router.show('shipyard');
  renderShipyard();
}

/** 打开图鉴 */
function openCollection(): void {
  router.show('collection');
  renderCollectionScreen();
}

/** 打开商店 */
function openShop(): void {
  session.openShop();
  track(EVENTS.SHOP_SHOW);
  router.show('shop');
  renderShop(true);
}

/** 打开排行榜 */
function openLeaderboard(): void {
  session.openLeaderboard();
  track(EVENTS.LEADERBOARD_SHOW);
  router.show('leaderboard');
  void renderLeaderboard();
}

/** 打开设置（V4.1.7：兑换码区块并入本界面） */
function openSettings(): void {
  session.openSettings();
  track(EVENTS.SETTINGS_SHOW);
  router.show('settings');
  renderSettings();
  renderRedeemHistory();
}

/** 打开每日签到 */
function openSignIn(): void {
  session.openSignIn();
  router.show('signin');
  renderSignin();
}

/** 打开每日挑战 */
function openDailyChallenge(): void {
  session.openDailyChallenge();
  router.show('daily');
  renderDailyChallenge();
}

/** 打开节日活动 */
function openEvents(): void {
  session.openEvents();
  router.show('events');
  renderEvents();
}

/** 打开成就页（V4.0 F1） */
function openAchievement(): void {
  router.show('achievement');
  renderAchievement();
}

/**
 * 渲染成就列表（V4.0 F1）
 * 按分组展示：进度环 + 标题 + 描述 + 进度 + 领取按钮
 */
function renderAchievement(): void {
  const container = document.getElementById('achievement-list');
  if (!container) return;

  const groups = new Map<string, { label: string; items: AchievementView[] }>();
  for (const g of ACHIEVEMENT_GROUPS) {
    groups.set(g.id, { label: g.label, items: [] });
  }
  for (const a of session.achievementState()) {
    groups.get(a.group)?.items.push(a);
  }

  container.textContent = '';
  let done = 0;
  let total = 0;
  for (const [groupId, group] of groups) {
    if (group.items.length === 0) continue;
    const section = document.createElement('div');
    section.className = 'ach-group';
    const title = document.createElement('div');
    title.className = 'ach-group-title';
    title.textContent = group.label;
    section.appendChild(title);
    for (const a of group.items) {
      total += 1;
      if (a.completed) done += 1;
      const item = document.createElement('div');
      item.className = 'ach-item';
      if (a.completed) item.classList.add('done');
      if (a.claimed) item.classList.add('claimed');

      const ring = document.createElement('div');
      ring.className = 'ach-ring';
      ring.textContent = a.claimed ? '✓' : (a.completed ? '!' : `${Math.round((a.progress / a.target) * 100)}`);
      item.appendChild(ring);

      const info = document.createElement('div');
      info.className = 'ach-info';
      const t = document.createElement('div');
      t.className = 'ach-title';
      t.textContent = a.title;
      const d = document.createElement('div');
      d.className = 'ach-desc';
      d.textContent = a.description;
      const p = document.createElement('div');
      p.className = 'ach-progress';
      p.textContent = a.progressText;
      const rw = document.createElement('div');
      rw.className = 'ach-rewards';
      rw.textContent = `奖励：${a.rewardsText}`;
      info.append(t, d, p, rw);
      item.appendChild(info);

      if (a.completed && !a.claimed) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ach-claim-btn';
        btn.textContent = '领取';
        btn.addEventListener('click', () => {
          const r = session.claimAchievement(a.id);
          if (r.success) {
            renderAchievement();
            renderMainMenu();
          }
        });
        item.appendChild(btn);
      }
      section.appendChild(item);
    }
    container.appendChild(section);
  }

  const summary = document.getElementById('achievement-summary');
  if (summary) summary.textContent = `${done}/${total}`;
}

/** 打开通行证页（V4.0 F2） */
function openBattlePass(): void {
  router.show('battle_pass');
  renderBattlePass();
}

/**
 * 渲染赛季通行证（V4.0 F2）
 * 赛季名/等级/经验进度条/购买按钮/双轨奖励列表
 */
function renderBattlePass(): void {
  const view = session.battlePassState();

  const name = document.getElementById('bp-season-name');
  if (name) name.textContent = view.seasonName;
  const level = document.getElementById('bp-level');
  if (level) level.textContent = `Lv ${view.level}/${view.maxLevel}`;

  const fill = document.getElementById('bp-progress-fill');
  if (fill) fill.style.width = `${Math.round(view.levelProgress * 100)}%`;
  const exp = document.getElementById('bp-exp');
  if (exp) {
    exp.textContent = view.expToNext > 0
      ? `距下一级 ${view.expToNext} 经验`
      : '已满级';
  }

  const purchaseBtn = document.getElementById('btn-bp-purchase') as HTMLButtonElement | null;
  if (purchaseBtn) {
    if (view.paid) {
      purchaseBtn.textContent = '已购买付费轨';
      purchaseBtn.disabled = true;
    } else {
      purchaseBtn.textContent = '';
      purchaseBtn.append('购买通行证 ');
      purchaseBtn.appendChild(currencyChip(CURRENCY_ICON_IDS.starCoin, view.passPrice.toLocaleString()));
      purchaseBtn.disabled = false;
      purchaseBtn.onclick = () => {
        const r = session.purchaseBattlePass();
        if (r.success) {
          renderBattlePass();
          renderMainMenu();
        }
      };
    }
  }

  const renderTrack = (
    containerId: string,
    entries: { level: number; rewards: Record<string, number>; claimed: boolean; affordable?: boolean }[],
    paid: boolean,
  ): void => {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.textContent = '';
    for (const entry of entries) {
      const item = document.createElement('div');
      item.className = 'bp-entry';
      if (entry.claimed) item.classList.add('claimed');

      const lv = document.createElement('span');
      lv.className = 'bp-level';
      lv.textContent = String(entry.level);
      item.appendChild(lv);

      const rw = document.createElement('span');
      rw.className = 'bp-rewards';
      appendRewardChips(rw, entry.rewards, '　');
      item.appendChild(rw);

      const canClaim = !entry.claimed && (entry.affordable ?? false) && entry.level <= view.level;
      if (canClaim) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'bp-claim-btn';
        btn.textContent = '领取';
        btn.addEventListener('click', () => {
          const track = containerId === 'bp-free-track' ? 'free' : 'paid';
          const r = session.claimBattlePass(entry.level, track);
          if (r.success) {
            renderBattlePass();
            renderMainMenu();
          }
        });
        item.appendChild(btn);
      } else if (!entry.claimed && !paid) {
        const lock = document.createElement('span');
        lock.className = 'bp-lock';
        lock.textContent = '🔒';
        item.appendChild(lock);
      }
      container.appendChild(item);
    }
  };

  renderTrack('bp-free-track', view.freeTrack, view.paid);
  renderTrack('bp-paid-track', view.paidTrack, view.paid);
}

/**
 * 渲染活动材料兑换面板（V3.0 C2）
 * 按持有材料聚合各活动的兑换项；活动结束后材料保留仍可兑换
 */
function renderEventExchanges(message: HTMLElement | null): void {
  const panel = document.getElementById('event-exchange');
  if (!panel) return;
  panel.textContent = '';

  const events = getEventConfig().events;
  // material → { eventId, 兑换项 }
  const byMaterial = new Map<
    string,
    { eventId: string; eventName: string; exchanges: { id: string; label: string; cost: number; reward: Record<string, number> }[] }
  >();
  for (const ev of events) {
    for (const ex of ev.exchange ?? []) {
      let group = byMaterial.get(ex.material);
      if (!group) {
        group = { eventId: ev.id, eventName: ev.name, exchanges: [] };
        byMaterial.set(ex.material, group);
      }
      group.exchanges.push({
        id: ex.id,
        label: ex.label ?? ex.material,
        cost: ex.cost,
        reward: ex.reward ?? {},
      });
    }
  }

  const materials = session.eventMaterials();
  let hasAny = false;
  for (const [material, group] of byMaterial) {
    const have = materials[material] ?? 0;
    if (have <= 0) continue;
    hasAny = true;
    const section = document.createElement('div');
    section.className = 'event-exchange-section';
    const title = document.createElement('div');
    title.className = 'event-exchange-title';
    title.textContent = `${material} ×${have}（来源：${group.eventName}）`;
    section.appendChild(title);
    for (const ex of group.exchanges) {
      const row = document.createElement('div');
      row.className = 'event-exchange-row';
      const info = document.createElement('span');
      info.className = 'event-exchange-info';
      info.append(`${ex.label} → `);
      appendRewardChips(info, ex.reward);
      info.append(`（消耗 ${ex.cost}）`);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = '兑换';
      btn.disabled = have < ex.cost;
      btn.addEventListener('click', () => {
        const r = session.exchangeEvent(group.eventId, ex.id);
        if (message) {
          if (r.success) {
            message.textContent = '';
            message.append(`兑换成功：${ex.label} → `);
            appendRewardChips(message, r.rewards ?? {});
          } else {
            message.textContent = r.error ?? '兑换失败';
          }
        }
        if (r.success) {
          renderEvents();
          renderMainMenu();
        }
      });
      row.append(info, btn);
      section.appendChild(row);
    }
    panel.appendChild(section);
  }

  if (!hasAny) {
    const empty = document.createElement('p');
    empty.className = 'empty small';
    empty.textContent = '暂无活动材料 · 通关限时活动关卡获取';
    panel.appendChild(empty);
  }
}

/** 渲染节日活动 */
function renderEvents(): void {
  const container = document.getElementById('events-list');
  const pastShop = document.getElementById('past-shop');
  const message = document.getElementById('events-message');
  if (!container) return;
  container.textContent = '';
  if (pastShop) pastShop.textContent = '';
  if (message) message.textContent = '';

  // V3.0 C2：活动材料兑换面板（持有材料即可兑换，活动结束后仍可用）
  renderEventExchanges(message);

  const list = session.eventsList();
  if (list.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'empty';
    empty.textContent = '暂无进行中的活动，敬请期待';
    container.appendChild(empty);
  }

  for (const e of list) {
    const item = document.createElement('div');
    item.className = 'event-item';
    const cfg = e.config;

    const header = document.createElement('div');
    header.className = 'event-item-header';
    const nameEl = document.createElement('div');
    nameEl.className = 'event-item-name';
    nameEl.textContent = cfg.name;
    const phaseTag = document.createElement('span');
    phaseTag.className = `tag ${e.phase === 'active' ? 'active' : 'upcoming'}`;
    phaseTag.textContent = e.phase === 'active' ? `进行中 · 剩 ${e.daysRemaining} 天` : `预告 · ${e.daysRemaining} 天后开始`;
    header.append(nameEl, phaseTag);
    item.appendChild(header);

    const desc = document.createElement('p');
    desc.className = 'event-item-desc';
    desc.textContent = cfg.description;
    item.appendChild(desc);

    // 登录赠送
    const gift = document.createElement('div');
    gift.className = 'event-item-gift';
    const giftLabel = document.createElement('span');
    giftLabel.textContent = e.giftClaimed ? '登录赠送：已领取' : '登录赠送：';
    const giftBtn = document.createElement('button');
    giftBtn.type = 'button';
    if (e.giftClaimed) {
      giftBtn.textContent = '已领取';
      giftBtn.disabled = true;
    } else if (e.phase !== 'active') {
      giftBtn.textContent = '活动未开始';
      giftBtn.disabled = true;
    } else {
      const matParts = Object.entries(cfg.loginGift.materials).map(([k, v]) => `${k}×${v}`);
      giftBtn.textContent = `领取赠送（${cfg.loginGift.skinId}${matParts.length ? '，' + matParts.join('，') : ''}）`;
      giftBtn.addEventListener('click', () => {
        const r = session.claimEventGift(cfg.id);
        if (message) {
          message.textContent = r.success ? `已领取「${cfg.name}」登录赠送` : (r.error ?? '领取失败');
        }
        if (r.success) {
          renderEvents();
          renderMainMenu();
        }
      });
    }
    gift.append(giftLabel, giftBtn);
    item.appendChild(gift);

    // 限定皮肤（V3.0 D2：活动期可购买）
    if (cfg.skins.length > 0) {
      const skinSection = document.createElement('div');
      skinSection.className = 'event-item-skins';
      for (const skin of cfg.skins) {
        const sEl = document.createElement('div');
        sEl.className = 'event-skin-item';
        const owned = save.snapshot.events.ownedEventSkins.includes(skin.id);
        const nameEl = document.createElement('div');
        nameEl.className = 'event-skin-name';
        nameEl.textContent = `${skin.name}　${RARITY_LABELS[skin.rarity] ?? skin.rarity}`;
        const priceEl = document.createElement('div');
        priceEl.className = 'event-skin-price';
        priceEl.appendChild(currencyChip(CURRENCY_ICON_IDS.starCoin, skin.price.toLocaleString()));
        sEl.append(nameEl, priceEl);
        if (e.phase === 'active' && !owned) {
          const buyBtn = document.createElement('button');
          buyBtn.type = 'button';
          buyBtn.textContent =
            save.snapshot.currencies.starCoin >= skin.price ? '购买' : '星币不足';
          buyBtn.disabled = save.snapshot.currencies.starCoin < skin.price;
          buyBtn.addEventListener('click', () => {
            const r = session.purchaseEventSkin(cfg.id, skin.id);
            if (message) {
              message.textContent = r.success
                ? `已购买「${skin.name}」`
                : (r.error ?? '购买失败');
            }
            if (r.success) {
              renderEvents();
              renderMainMenu();
            }
          });
          sEl.appendChild(buyBtn);
        } else if (owned) {
          priceEl.append('　已拥有');
        }
        skinSection.appendChild(sEl);
      }
      item.appendChild(skinSection);
    }

    container.appendChild(item);
  }

  // 往期商店（V3.0 D2：活动结束后限定皮肤永久可购）
  const past = session.pastShopList();
  if (past.length > 0 && pastShop) {
    for (const p of past) {
      const item = document.createElement('div');
      item.className = 'shop-item';
      const owned = save.snapshot.events.ownedEventSkins.includes(p.id);
      if (owned) item.classList.add('owned');
      const info = document.createElement('div');
      info.className = 'shop-info';
      const name = document.createElement('div');
      name.className = 'shop-name';
      name.textContent = p.name;
      const meta = document.createElement('div');
      meta.className = 'shop-meta';
      meta.appendChild(currencyChip(CURRENCY_ICON_IDS.starCoin, p.price.toLocaleString()));
      meta.append(`　${RARITY_LABELS[p.rarity] ?? p.rarity}`);
      info.append(name, meta);
      item.appendChild(info);
      const button = document.createElement('button');
      button.type = 'button';
      if (owned) {
        button.textContent = '已拥有';
        button.disabled = true;
      } else {
        button.textContent = save.snapshot.currencies.starCoin >= p.price ? '购买' : '星币不足';
        button.disabled = save.snapshot.currencies.starCoin < p.price;
        button.addEventListener('click', () => {
          // 往期条目无所属活动上下文，按皮肤 ID 全活动检索
          const event = getEventConfig().events.find((ev) =>
            ev.pastShopItems.some((it) => it.id === p.id),
          );
          const r = event
            ? session.purchaseEventSkin(event.id, p.id)
            : { success: false, error: '皮肤不存在' };
          if (message) {
            message.textContent = r.success
              ? `已购买「${p.name}」`
              : (r.error ?? '购买失败');
          }
          if (r.success) {
            renderEvents();
            renderMainMenu();
          }
        });
      }
      item.appendChild(button);
      pastShop.appendChild(item);
    }
  }
}

/** 开始战斗 */
function startBattle(): void {
  if (!currentStageId) {
    openStageMap();
    return;
  }
  // 开局收起可能残留的确认浮层，避免新战斗被冻结帧挡住
  dismissQuit();
  const msg = document.getElementById('brief-message');
  // V3.0 D1：解析活动主题（背景/BGM/敌人配色）
  activeEventTheme = themeForBattle(currentStageId);
  if (activeEventTheme && activeEventTheme.backgroundLocation !== backgroundLocation) {
    backgroundLocation = activeEventTheme.backgroundLocation;
    void loadBackgrounds();
  }

  const started = session.startBattle(currentStageId);
  if (!started) {
    activeEventTheme = null;
    if (msg) msg.textContent = session.flowError ?? '无法开始战斗';
    renderMainMenu();
    return;
  }
  if (msg) msg.textContent = `体力 -${session.staminaState().battleCost}`;
  router.show('battle');
  // 战斗画面此前隐藏，显示后需重算画布尺寸
  requestAnimationFrame(resize);
  session.skipBriefing();
  playBgm(activeEventTheme ? `${activeEventTheme.bgmId}.ogg` : 'bgm_solar_battle.ogg');
  applyShipIcons();
}

// ── 舰船图标填充 ──────────────────────────────────────────
function applyShipIcons(): void {
  const config = loadConfig();
  // 只针对图标元素 —— .ship-item 本身也带 data-ship-id，
  // 若一并设置背景图会让整行被原图铺满（background-size: auto 会溢出）。
  for (const el of document.querySelectorAll<HTMLElement>('.ship-icon[data-ship-id]')) {
    const shipId = el.dataset.shipId!;
    const ship = config.ships.get(shipId as ShipId);
    if (!ship) continue;
    const path = RES.playerShip(shipId, 'battle');
    el.style.backgroundImage = `url(${path}${imageExt(path)})`;
  }
  // 战斗 HUD 技能按钮：按当前出战舰显示专属技能图标
  const skillIcon = document.getElementById('skill-icon') as HTMLImageElement | null;
  if (skillIcon) {
    const skillId = config.ships.get(session.snapshot.selectedShip)?.skill.id ?? 'skill';
    const path = RES.icon(skillId);
    skillIcon.src = `${path}${imageExt(path)}`;
  }
}

/** 敌舰图标填充（图鉴用） */
function applyEnemyIcons(): void {
  const config = loadConfig();
  for (const el of document.querySelectorAll<HTMLElement>('.coll-icon[data-enemy-id]')) {
    const id = el.dataset.enemyId!;
    const enemy = config.enemies.get(id as never);
    const variant = (enemy as { assetVariant?: string } | undefined)?.assetVariant ?? 'common';
    const path = RES.enemyShip(id, variant);
    el.style.backgroundImage = `url(${path}${imageExt(path)})`;
  }
}

// ── 调试钩子（供端到端测试读取实际坐标） ────────────────────
declare global {
  interface Window {
    __starWarsDebug?: () => {
      player: { x: number; y: number; canvasY: number };
      enemies: { x: number; y: number; canvasY: number }[];
      /** V5.0 B3：残影诱饵位置与血量（E2E 断言吸弹/到期） */
      decoys: { x: number; y: number; hp: number; maxHp: number; life: number }[];
      canvas: { cssW: number; cssH: number; w: number; h: number; dpr: number };
      /** V4.0 F5：当前目标单位（护送货船 / 据点），无则 null */
      targetUnit: { unitType: string; hp: number; maxHp: number } | null;
      /** V5.0 B1：击杀与技能释放次数（E2E 断言技能伤害生效） */
      stats: { kills: number; skillUses: number };
    };
    __starWarsKill?: () => void;
    __starWarsSetTime?: (seconds: number) => void;
    /** E2E 用：当前战斗使用的玩家贴图路径（#53 皮肤渲染断言） */
    __starWarsPlayerImage?: () => string;
  }
}

window.__starWarsDebug = () => {
  const world = session.currentRunner?.battleWorld ?? null;
  return {
    player: world
      ? { x: world.player.x, y: world.player.y, canvasY: cy(world.player.y) }
      : { x: 0, y: 0, canvasY: 0 },
    enemies: world
      ? (() => {
          const list: { x: number; y: number; canvasY: number }[] = [];
          world.enemies.forEach((e) => {
            list.push({ x: e.x, y: e.y, canvasY: cy(e.y) });
          });
          return list;
        })()
      : [],
    decoys: world
      ? (() => {
          const list: { x: number; y: number; hp: number; maxHp: number; life: number }[] = [];
          world.decoys.forEach((d) => {
            list.push({ x: d.x, y: d.y, hp: d.hp, maxHp: d.maxHp, life: d.life });
          });
          return list;
        })()
      : [],
    canvas: {
      cssW: cssW(),
      cssH: cssH(),
      w: canvas.width,
      h: canvas.height,
      dpr: Math.min(window.devicePixelRatio || 1, 2),
    },
    // V5.0 B1：技能与击杀统计（供 E2E 断言技能伤害生效）
    stats: world
      ? { kills: world.player.stats.kills, skillUses: world.player.stats.skillUses }
      : { kills: 0, skillUses: 0 },
    // V4.0 F5：目标单位（供 E2E 断言造型/血量表现）
    targetUnit: world?.targetUnit
      ? {
          unitType: world.targetUnit.unitType,
          hp: world.targetUnit.hp,
          maxHp: world.targetUnit.maxHp,
        }
      : null,
  };
};

/** 设置剩余时间（用于测试超时流程） */
window.__starWarsSetTime = (seconds: number) => {
  const world = session.currentRunner?.battleWorld;
  if (!world) return;
  world.timeRemaining = seconds;
};

/** 强制结束战斗（用于测试死亡流程） */
window.__starWarsKill = () => {
  const world = session.currentRunner?.battleWorld;
  if (!world) return;
  // 逻辑层只在受伤路径置 alive=false，因此这里必须同时设置 alive
  world.player.shield = 0;
  world.player.invincibleTimer = 0;
  world.player.hp = 0;
  world.player.alive = false;
};

/** 当前战斗使用的玩家贴图路径（皮肤渲染 E2E 断言） */
window.__starWarsPlayerImage = () => playerImagePath(session.snapshot.selectedShip);

// ── 启动 ──────────────────────────────────────────────────
async function boot(): Promise<void> {
  await session.initialize();
  await preload();

  // ── 按钮绑定 ──
  document.getElementById('btn-play')!.addEventListener('click', openStageMap);
  document.getElementById('btn-shipyard')!.addEventListener('click', openShipyard);
  document.getElementById('btn-collection')!.addEventListener('click', openCollection);
  document.getElementById('btn-shop')!.addEventListener('click', openShop);
  document.getElementById('btn-signin')!.addEventListener('click', openSignIn);
  document.getElementById('btn-daily')!.addEventListener('click', openDailyChallenge);
  document.getElementById('btn-events')!.addEventListener('click', openEvents);
  document.getElementById('btn-achievement')!.addEventListener('click', openAchievement);
  document.getElementById('btn-battlepass')!.addEventListener('click', openBattlePass);
  // V4.0 F3：无尽生存入口（未解锁时按钮置灰 + 提示）
  document.getElementById('btn-endless')!.addEventListener('click', openEndless);
  document.getElementById('btn-claim-signin')!.addEventListener('click', claimSigninReward);
  document.getElementById('btn-makeup')!.addEventListener('click', claimSigninReward);
  document.getElementById('btn-leaderboard')!.addEventListener('click', openLeaderboard);
  document.getElementById('btn-settings')!.addEventListener('click', openSettings);
  document.getElementById('btn-map-back')!.addEventListener('click', openMainMenu);
  document.getElementById('btn-brief-back')!.addEventListener('click', openStageMap);
  document.getElementById('btn-yard-back')!.addEventListener('click', openMainMenu);
  document.getElementById('btn-coll-back')!.addEventListener('click', openMainMenu);
  document.getElementById('btn-shop-back')!.addEventListener('click', openMainMenu);
  document.getElementById('btn-signin-back')!.addEventListener('click', openMainMenu);
  document.getElementById('btn-daily-back')!.addEventListener('click', openMainMenu);
  document.getElementById('btn-events-back')!.addEventListener('click', openMainMenu);
  document.getElementById('btn-achievement-back')!.addEventListener('click', openMainMenu);
  document.getElementById('btn-battlepass-back')!.addEventListener('click', openMainMenu);
  document.getElementById('btn-leaderboard-back')!.addEventListener('click', openMainMenu);
  document.getElementById('btn-settings-back')!.addEventListener('click', openMainMenu);
  document.getElementById('shop-filter')!.addEventListener('change', () => renderShop());
  document.getElementById('btn-redeem-code')!.addEventListener('click', submitRedeem);
  document.getElementById('btn-leaderboard-refresh')!.addEventListener('click', () => {
    void renderLeaderboard();
  });
  document.getElementById('board-type')!.addEventListener('change', () => {
    void renderLeaderboard();
  });
  bindSettingsControls();
  document.getElementById('btn-reset')!.addEventListener('click', () => {
    localStorage.clear();
    location.reload();
  });
  document.getElementById('btn-start')!.addEventListener('click', startBattle);
  // V3.0 E1：扫荡按钮（已通关关卡）
  document.getElementById('btn-sweep')!.addEventListener('click', () => {
    if (!currentStageId) return;
    const r = session.sweepStage(currentStageId);
    const msg = document.getElementById('brief-message');
    if (msg) {
      msg.textContent = r.error ?? `扫荡完成 ×${r.done}，奖励已入账`;
    }
    renderBriefing(currentStageId);
    renderMainMenu();
  });
  // 战斗中点「‹」→ 弹确认浮层；结算面板已显示时 btn-quit 不可见，无需处理
  document.getElementById('btn-quit')!.addEventListener('click', requestQuit);
  quitStay.addEventListener('click', dismissQuit);
  quitConfirmBtn.addEventListener('click', confirmQuit);

  // 战斗结束 → 等演出播完再显示结算面板
  // 死亡演出约 1.1s，若立刻弹面板会完全遮住爆炸，演出等于没有。
  session.on((e) => {
    if (e.type !== 'stageFinished') return;
    const vm = e.result;
    endlessRun = vm.stageId === 'endless';
    const delay = vm.victory ? 500 : 1200;
    pendingResult = vm;
    // 云存档上传（PRD §14）：结算入账后同步，失败静默降级
    void pushSave('/api/save', save.snapshot, localStorage.getItem('token'));
    setTimeout(() => {
      if (pendingResult === vm) {
        showResult(vm);
      }
    }, delay);
  });

  // 结算按钮
  const btnRetry = document.getElementById('btn-retry') as HTMLButtonElement;
  btnRetry.addEventListener('click', () => {
    // 进度反馈：按钮短暂高亮 + 提示「重新部署」，再进入战斗（#89）
    flashSuccess(btnRetry, null);
    hideResult();
    effects.clear();
    if (endlessRun) {
      // V4.0 F3：无尽模式结算后重开无尽
      endlessRun = false;
      openEndless();
      return;
    }
    startBattle();
  });
  document.getElementById('btn-home')!.addEventListener('click', () => {
    hideResult();
    effects.clear();
    session.backToMenu();
    openMainMenu();
  });

  // V4.0 F4：分享成绩卡片（PRD §11.5）
  document.getElementById('btn-share')!.addEventListener('click', () => {
    const vm = pendingResult;
    if (!vm) return;
    // V6.0 B：无尽模式专属分享卡（无尽分/波数/存活/击杀，无星级无幽灵对比）
    if (vm.endless) {
      lastShareVm = {
        victory: false,
        stageName: vm.stageName,
        shipName: vm.shipName,
        stars: { value: 0, max: 3 },
        score: { total: vm.endless.score },
        stats: { elapsed: vm.endless.elapsed, kills: vm.endless.kills },
        rank: null,
        endless: {
          score: vm.endless.score,
          waves: vm.endless.waves,
          elapsed: vm.endless.elapsed,
          kills: vm.endless.kills,
        },
      };
      drawShareCard(lastShareVm);
      shareOverlay.classList.remove('hidden');
      // 异步补无尽榜名次（拉到后重绘）
      void session.fetchLeaderboard('endless').then((entries) => {
        if (!lastShareVm || !lastShareVm.endless) return;
        const self = entries.find((e) => e.isSelf);
        lastShareVm.rank = self ? self.rank : null;
        if (!shareOverlay.classList.contains('hidden')) drawShareCard(lastShareVm);
      });
      return;
    }
    lastShareVm = {
      victory: vm.victory,
      stageName: vm.stageName,
      shipName: vm.shipName,
      stars: vm.stars,
      score: vm.score,
      stats: vm.stats,
      rank: null,
    };
    drawShareCard(lastShareVm);
    shareOverlay.classList.remove('hidden');
    // 异步补排名（PRD §11.5 分享卡含排名）：拉到后重绘
    void session.fetchStageRank(vm.stageId).then((rank) => {
      if (!lastShareVm || lastShareVm.stageName !== vm.stageName) return;
      lastShareVm.rank = rank;
      if (!shareOverlay.classList.contains('hidden')) drawShareCard(lastShareVm);
    });
  });
  /** V4.0 收尾：PRD §11.5 每日首次分享奖励（分享/下载任一生效，每日限一次） */
  const claimShareRewardToast = (): void => {
    const r = session.claimShareReward();
    if (r.success && r.rewards) {
      menuMessage.textContent = '';
      menuMessage.append('分享奖励已领取：');
      menuMessage.appendChild(currencyChip(CURRENCY_ICON_IDS.starCoin, `+${r.rewards.starCoin}`));
      menuMessage.appendChild(currencyChip(CURRENCY_ICON_IDS.alloy, `+${r.rewards.alloy}`));
      menuMessage.classList.remove('hidden');
    }
  };
  document.getElementById('btn-share-download')!.addEventListener('click', () => {
    const url = shareCanvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `starwars-${lastShareVm?.stageName ?? 'result'}.png`;
    a.click();
    claimShareRewardToast();
  });
  // V4.1.6：系统分享按钮（navigator.share 可用时分享卡片图片，否则提示走下载）
  const shareSendBtn = document.getElementById('btn-share-send') as HTMLButtonElement;
  if (typeof navigator.share !== 'function') {
    shareSendBtn.disabled = true;
    shareSendBtn.title = '当前浏览器不支持系统分享，可使用「下载卡片」保存后手动分享';
  }
  document.getElementById('btn-share-send')!.addEventListener('click', async () => {
    if (!lastShareVm) return;
    // V6.0 B：无尽模式分享文案走波数/无尽分分支（无星级语义）
    const text = lastShareVm.endless
      ? `我在《星际大战》无尽生存撑到第 ${lastShareVm.endless.waves} 波，无尽分 ${lastShareVm.endless.score}！`
      : `我在《星际大战》${lastShareVm.stageName}拿下 ${lastShareVm.stars.value} 星，得分 ${lastShareVm.score.total}！`;
    try {
      const blob = await new Promise<Blob | null>((resolve) => shareCanvas.toBlob((b) => resolve(b), 'image/png'));
      if (blob && typeof navigator.share === 'function' && typeof File !== 'undefined') {
        await navigator.share({
          title: '星际大战 · 战绩',
          text,
          files: [new File([blob], `starwars-${lastShareVm.stageName}.png`, { type: 'image/png' })],
        });
      } else if (typeof navigator.share === 'function') {
        await navigator.share({ title: '星际大战 · 战绩', text });
      } else {
        menuMessage.textContent = '当前环境不支持系统分享，点击「下载卡片」保存图片后可手动分享';
        menuMessage.classList.remove('hidden');
        return;
      }
      claimShareRewardToast();
    } catch {
      // 用户取消分享或分享失败：静默关闭
    }
  });
  document.getElementById('btn-share-close')!.addEventListener('click', () => {
    shareOverlay.classList.add('hidden');
  });

  // 初始进入主菜单
  openMainMenu();
  applyShipIcons();
  applyEnemyIcons();

  requestAnimationFrame(frame);
}

void boot();
