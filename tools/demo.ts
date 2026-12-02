/**
 * Headless 端到端演示
 * 用法：npm run demo [-- --stage 1-1] [-- --ship falcon] [-- --speed 4]
 *
 * 完整跑一遍用户流程，验证逻辑链路端到端可运行：
 *   启动 → 主菜单 → 舰船坞 → 选舰 → 关卡准备 → 战斗 → 结算 → 奖励入账 → 返回
 *
 * 战斗中以 ASCII 画面实时输出，可直观观察战斗是否正常进行。
 */
import { GameSession } from '../src/ui/app-flow.ts';
import { SaveManager, MemoryStorage } from '../src/core/save/index.ts';
import type { BattleInput } from '../src/core/battle/world.ts';
import { renderBattle, LEGEND } from './ascii-render.ts';

const args = process.argv.slice(2);
function arg(name: string, fallback: string): string {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1]! : fallback;
}

const STAGE_ID = arg('stage', '1-1');
const SHIP_ID = arg('ship', 'falcon');
const SPEED = Number(arg('speed', '4'));
/** 是否输出 ASCII 画面 */
const SHOW_FRAMES = args.includes('--frames');
/** 每 N 帧输出一帧画面 */
const FRAME_EVERY = Number(arg('every', '12'));

const DIM = '[2m';
const BOLD = '[1m';
const GREEN = '[32m';
const YELLOW = '[33m';
const CYAN = '[36m';
const RESET = '[0m';

function step(n: string): void {
  console.log(`${BOLD}${CYAN}${n}${RESET}`);
}

function info(msg: string): void {
  console.log(`  ${msg}`);
}

/**
 * 简易玩家 AI（与 tools/simulate.ts 同策略）
 * 横向对准最近敌人 + 躲避敌弹
 */
function makeAiInput(world: {
  player: { x: number; y: number };
  enemies: { forEach: (fn: (e: { x: number; y: number }) => void) => void };
  enemyBullets: { forEach: (fn: (b: { x: number; y: number }) => void) => void };
}): BattleInput {
  let nearestX = world.player.x;
  let best = Infinity;
  world.enemies.forEach((e) => {
    const d = Math.abs(e.x - world.player.x);
    if (d < best) {
      best = d;
      nearestX = e.x;
    }
  });

  let avoid = 0;
  let closest = Infinity;
  world.enemyBullets.forEach((b) => {
    const d = Math.hypot(b.x - world.player.x, b.y - world.player.y);
    if (d < closest && d < 150) {
      closest = d;
      avoid = b.x > world.player.x ? -1 : 1;
    }
  });

  let dx = nearestX - world.player.x;
  if (avoid !== 0) dx = dx * 0.45 + avoid * 60;
  let dy = 60;
  const len = Math.hypot(dx, dy);
  if (len > 12) {
    dx /= len;
    dy /= len;
  } else {
    dx = 0;
    dy = 0;
  }

  return {
    moveX: Math.max(-1, Math.min(1, dx)),
    moveY: Math.max(-1, Math.min(1, dy)),
    skillPressed: false,
  };
}

/** 主流程 */
async function main(): Promise<void> {
  const save = new SaveManager(new MemoryStorage());
  const session = new GameSession(save);

  console.log('');
  console.log(`${BOLD}═══════════════════════════════════════════════════════════${RESET}`);
  console.log(`${BOLD}  星际大战 · Headless 端到端演示${RESET}`);
  console.log(`${BOLD}═══════════════════════════════════════════════════════════${RESET}`);
  console.log(`${DIM}  关卡 ${STAGE_ID}　舰型 ${SHIP_ID}　速度 ${SPEED}x${RESET}`);
  console.log('');

  // ── 1. 启动 ──
  step('① 启动');
  await session.initialize();
  info(`当前界面: ${session.screens.screen}`);

  // ── 2. 主菜单 ──
  step('② 主菜单');
  const menu = session.mainMenu();
  info(`玩家: ${menu.playerName}`);
  info(`累计得分: ${menu.totalScore}　已获星数: ${menu.totalStars}　进度: ${menu.clearedStages}/${menu.totalStages}`);
  info(`货币: 星币 ${menu.currencies.starCoin}　合金 ${menu.currencies.alloy}　晶体 ${menu.currencies.crystal}`);
  info(`当前舰船: ${menu.currentShip?.name ?? '无'}（${menu.currentShip?.role ?? ''}）`);
  info(`下一个目标: ${menu.nextStage?.name ?? '无'}（${menu.nextStage?.objective.label ?? ''}）`);

  // ── 3. 舰船坞 ──
  step('③ 舰船坞');
  session.openShipyard();
  const yard = session.shipyard();
  info(`界面: ${session.screens.screen}　已解锁 ${yard.unlockedCount}/6 艘`);
  for (const s of yard.ships) {
    const mark = s.selected ? '▶' : s.unlocked ? ' ' : '🔒';
    info(
      `${mark} ${s.name.padEnd(12)} ${s.role.padEnd(8)} ` +
        `承伤 ${String(s.stats.durability).padStart(3)}　` +
        `移速 ${String(s.stats.speed).padStart(3)}　` +
        `DPS ${String(s.stats.dps).padStart(5)}　` +
        `技能 ${s.skill.name}`,
    );
  }

  // ── 4. 选舰 ──
  step('④ 选择舰船');
  const target = yard.ships.find((s) => s.id === SHIP_ID);
  if (!target) {
    console.error(`  找不到舰型 ${SHIP_ID}`);
    process.exit(1);
  }
  if (!target.unlocked) {
    console.log(`  ${target.name} 未解锁（${target.lockHint}），改用猎隼 Falcon`);
    session.selectShip('falcon');
  } else {
    session.selectShip(target.id as never);
    info(`已选择: ${target.name}`);
  }

  // ── 5. 关卡准备 ──
  step('⑤ 关卡准备');
  const briefing = session.briefing(STAGE_ID);
  info(`界面: ${session.screens.screen}`);
  info(`${briefing.name}（${briefing.regionLabel}）　目标: ${briefing.objective.label}`);
  info(`${briefing.objective.description}`);
  info(`波次 ${briefing.waveCount}　敌人 ${briefing.totalEnemies}　构成: ${briefing.enemyNames.join(' / ')}`);
  info(`星级条件: ${briefing.starConditions.map((c) => `${c.label} ${c.description}`).join('　|　')}`);
  if (briefing.hasBoss) info(`${YELLOW}⚠ Boss 关卡${RESET}`);

  // ── 6. 战斗 ──
  step('⑥ 战斗');
  session.startBattle(STAGE_ID);
  session.skipBriefing();
  info(`界面: ${session.screens.screen}`);

  const dt = 1 / 60;
  let frames = 0;
  let frameCount = 0;
  let lastPrint = 0;

  while (frames < 60 * 300) {
    const runner = session.currentRunner;
    if (!runner) break;
    const world = runner.battleWorld;
    if (!world) break;

    const input = makeAiInput(world);
    // 技能：冷却完毕就放
    if (world.player.skillCooldown <= 0 && world.player.skillDuration <= 0) {
      input.skillPressed = true;
    }

    session.update(dt, input);
    frames += 1;
    frameCount += 1;

    // 实时画面
    if (SHOW_FRAMES && frameCount % FRAME_EVERY === 0) {
      const elapsed = world.elapsed.toFixed(1);
      console.log(
        `${DIM}── t=${elapsed}s ──${RESET}`,
      );
      console.log(renderBattle(world, { width: 58, height: 22, color: true }));
    }

    // 进度提示
    if (world.elapsed - lastPrint >= 10) {
      lastPrint = world.elapsed;
      info(
        `  t=${world.elapsed.toFixed(0)}s　击杀 ${world.player.stats.kills}　` +
          `擦弹 ${world.player.stats.graze}　HP ${Math.ceil(world.player.hp)}`,
      );
    }

    if (session.screens.screen === 'result') break;
  }

  if (SHOW_FRAMES) console.log(LEGEND);

  // ── 7. 结算 ──
  step('⑦ 结算');
  const result = session.lastResult;
  if (!result) {
    console.error('  未产生结算结果（异常）');
    process.exit(1);
  }
  info(`界面: ${session.screens.screen}`);
  info(
    `结果: ${result.victory ? `${GREEN}胜利${RESET}` : `${YELLOW}失败${RESET}`}` +
      (result.failMessage ? `（${result.failMessage}）` : ''),
  );
  info(`星级: ${'★'.repeat(result.stars.value)}${'☆'.repeat(3 - result.stars.value)}  (${result.stars.value}/3)`);
  for (const d of result.stars.details) {
    info(`  ${d.met ? '✓' : '✗'} ${d.label} ${d.description}　实际 ${d.actual} / 要求 ${d.required}`);
  }
  info(`得分: ${result.score.total}`);
  info(`  击杀 ${result.score.killScore}　擦弹 ${result.score.grazeScore}　连击 ${result.score.comboScore}　时间 ${result.score.timeScore}　星级 ${result.score.starBonus}`);
  info(`统计: 用时 ${result.stats.elapsed}s　击杀 ${result.stats.kills}　擦弹 ${result.stats.graze}　最高连击 ${result.stats.maxCombo}　承伤 ${result.stats.damageTaken}`);
  if (result.rewards) {
    info(
      `奖励: 星币 +${result.rewards.starCoin}　合金 +${result.rewards.alloy}　` +
        `晶体 +${result.rewards.crystal}　碎片 +${result.rewards.skinShard}`,
    );
  } else {
    info('奖励: 无（失败或非首通）');
  }
  if (result.isFirstClear) info(`${GREEN}★ 首通奖励已发放${RESET}`);
  if (result.newRecords.score) info(`${GREEN}★ 刷新最高分纪录${RESET}`);
  if (result.newRecords.time) info(`${GREEN}★ 刷新最快通关纪录${RESET}`);

  // ── 8. 存档确认 ──
  step('⑧ 存档');
  const progress = save.getStage(STAGE_ID);
  info(`关卡 ${STAGE_ID}: ${progress.stars} 星　最高分 ${progress.bestScore}　最快 ${progress.bestTime}s　已通关 ${progress.cleared}`);
  info(`货币: 星币 ${save.snapshot.currencies.starCoin}　合金 ${save.snapshot.currencies.alloy}　晶体 ${save.snapshot.currencies.crystal}`);
  info(`图鉴: 敌舰 ${save.snapshot.collection.enemies.length} 种　Boss ${save.snapshot.collection.bosses.length} 个`);

  // ── 9. 返回主菜单 ──
  step('⑨ 返回主菜单');
  session.backToMenu();
  const menu2 = session.mainMenu();
  info(`界面: ${session.screens.screen}`);
  info(`进度: ${menu2.clearedStages}/${menu2.totalStages}　累计得分 ${menu2.totalScore}　星数 ${menu2.totalStars}`);

  console.log('');
  console.log(`${BOLD}${GREEN}✓ 端到端流程全部走通${RESET}`);
  console.log('');
}

void main();
