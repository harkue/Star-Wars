/**
 * 星际大战 - 一键搭建扩展（主进程）
 *
 * 菜单「星际大战 / 一键搭建」提供三个操作：
 * - 创建主场景：Main.scene（各界面层 + 战斗层 + 音频源 + 组件绑定）
 * - 创建预制体：敌人、弹幕、特效、拾取物、列表条目
 * - 一键搭建全部
 *
 * 实际场景操作由 scene.js（场景脚本）执行，本文件负责编排。
 */
'use strict';

const { readFileSync, writeFileSync, mkdirSync } = require('node:fs');
const { join, dirname } = require('node:path');

/** 主场景路径 */
const SCENE_TEMPLATE_PATH = join(__dirname, 'static', 'Main.scene.template');
const SCENE_PATH = 'db://assets/scenes/Main.scene';

/** 预制体输出目录 */
const PREFAB_DIR = 'db://assets/resources/prefabs';

/** 组件类名 → 脚本路径（类名即 @ccclass 名，挂载时按类名添加） */
const SCRIPT = {
  GameApp: 'db://assets/scripts/core/GameApp.ts',
  InputController: 'db://assets/scripts/core/InputController.ts',
  BattleView: 'db://assets/scripts/battle/BattleView.ts',
  HudView: 'db://assets/scripts/ui/HudView.ts',
  MainMenuView: 'db://assets/scripts/ui/MainMenuView.ts',
  ShipyardView: 'db://assets/scripts/ui/ShipyardView.ts',
  ResultView: 'db://assets/scripts/ui/ResultView.ts',
  StageBriefingView: 'db://assets/scripts/ui/StageBriefingView.ts',
  SignInView: 'db://assets/scripts/ui/SignInView.ts',
  EventsView: 'db://assets/scripts/ui/EventsView.ts',
  CollectionView: 'db://assets/scripts/ui/CollectionView.ts',
  LeaderboardView: 'db://assets/scripts/ui/LeaderboardView.ts',
  ShopView: 'db://assets/scripts/ui/ShopView.ts',
  RedeemView: 'db://assets/scripts/ui/RedeemView.ts',
  SettingsView: 'db://assets/scripts/ui/SettingsView.ts',
  ShipyardItem: 'db://assets/scripts/ui/ShipyardItem.ts',
  StarItem: 'db://assets/scripts/ui/StarItem.ts',
  SignInCell: 'db://assets/scripts/ui/SignInCell.ts',
  DailyTaskItem: 'db://assets/scripts/ui/DailyTaskItem.ts',
  CollectionEntry: 'db://assets/scripts/ui/CollectionEntry.ts',
  LeaderboardItem: 'db://assets/scripts/ui/LeaderboardItem.ts',
  ShopItem: 'db://assets/scripts/ui/ShopItem.ts',
  RedeemHistoryItem: 'db://assets/scripts/ui/RedeemHistoryItem.ts',
  EventItem: 'db://assets/scripts/ui/EventItem.ts',
  PastShopItem: 'db://assets/scripts/ui/PastShopItem.ts',
  ResultStar: 'db://assets/scripts/ui/ResultStar.ts',
  StageMapItem: 'db://assets/scripts/ui/StageMapItem.ts',
};

/** 界面层定义 */
const LAYERS = [
  { name: 'MainMenuLayer', script: 'MainMenuView' },
  { name: 'StageMapLayer' },
  { name: 'ShipyardLayer', script: 'ShipyardView' },
  { name: 'StageBriefingLayer', script: 'StageBriefingView' },
  { name: 'SignInLayer', script: 'SignInView' },
  { name: 'DailyLayer', script: 'SignInView' },
  { name: 'EventsLayer', script: 'EventsView' },
  { name: 'CollectionLayer', script: 'CollectionView' },
  { name: 'LeaderboardLayer', script: 'LeaderboardView' },
  { name: 'ShopLayer', script: 'ShopView' },
  { name: 'RedeemLayer', script: 'RedeemView' },
  { name: 'SettingsLayer', script: 'SettingsView' },
  { name: 'BattleLayer', script: 'BattleView' },
  { name: 'ResultLayer', script: 'ResultView' },
];

/** 战斗层子节点 */
const BATTLE_CHILDREN = [
  'ParallaxLayer_01',
  'ParallaxLayer_02',
  'ParallaxLayer_03',
  'EnemyRoot',
  'BulletRoot',
  'PickupRoot',
  'PlayerNode',
  'TargetUnitNode',
  'DecoyRoot',
];

/** 预制体定义 */
const PREFABS = [
  { name: 'EnemyTemplate', width: 192, height: 192 },
  { name: 'PlayerBulletTemplate', width: 32, height: 64 },
  { name: 'EnemyBulletTemplate', width: 48, height: 48 },
  { name: 'PickupTemplate', width: 64, height: 64 },
  { name: 'DecoyTemplate', width: 120, height: 120 },
  { name: 'ShipyardItemTemplate', width: 320, height: 180, script: 'ShipyardItem' },
  { name: 'StarItemTemplate', width: 96, height: 96, script: 'StarItem' },
  { name: 'SignInCellTemplate', width: 120, height: 120, script: 'SignInCell' },
  { name: 'DailyTaskTemplate', width: 640, height: 140, script: 'DailyTaskItem' },
  { name: 'CollectionEntryTemplate', width: 200, height: 260, script: 'CollectionEntry' },
  { name: 'LeaderboardItemTemplate', width: 640, height: 96, script: 'LeaderboardItem' },
  { name: 'ShopItemTemplate', width: 640, height: 180, script: 'ShopItem' },
  { name: 'RedeemHistoryTemplate', width: 640, height: 96, script: 'RedeemHistoryItem' },
  { name: 'EventTemplate', width: 640, height: 160, script: 'EventItem' },
  { name: 'PastShopTemplate', width: 640, height: 120, script: 'PastShopItem' },
  { name: 'StageMapItemTemplate', width: 320, height: 160, script: 'StageMapItem' },
];

/** 调用场景脚本 */
async function scene(method, args = []) {
  return Editor.Message.request('scene', 'execute-scene-script', {
    name: 'star-wars-builder',
    method,
    args,
  });
}

/** 刷新资源数据库 */
async function refreshAssets() {
  try {
    // 3.8.8 公开消息：单资源刷新；失败时回退到全库 refresh（受保护但常被开放）
    await Editor.Message.request('asset-db', 'refresh-asset', SCENE_PATH);
  } catch {
    try {
      await Editor.Message.send('asset-db', 'refresh');
    } catch (err) {
      console.warn('[star-wars-builder] 资源刷新失败:', err);
    }
  }
}

/** 写入 Main.scene 并等待 asset-db 识别，返回场景资源 uuid */
async function ensureSceneAsset() {
  const sceneFile = join(__dirname, '..', '..', 'assets', 'scenes', 'Main.scene');
  mkdirSync(dirname(sceneFile), { recursive: true });
  writeFileSync(sceneFile, readFileSync(SCENE_TEMPLATE_PATH, 'utf8'));
  await refreshAssets();

  for (let i = 0; i < 50; i++) {
    try {
      const uuid = await Editor.Message.request('asset-db', 'query-uuid', SCENE_PATH);
      if (uuid) return uuid;
    } catch {
      // 资源库还在导入，继续等待
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error('Main.scene 未被资源数据库识别');
}

/** 等待场景进程就绪（open-scene 后需要） */
async function waitSceneReady() {
  for (let i = 0; i < 30; i++) {
    try {
      if (await Editor.Message.request('scene', 'query-is-ready')) return;
    } catch {
      // 场景正在切换，继续等待
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
}

/** 创建主场景 */
async function createScene() {
  // 已含手工/脚本生成的可见 UI 时拒绝重建，避免覆盖精美界面（见 PRD Cocos 预览灰屏修复）
  const fs = require('node:fs');
  const scenePath = require('node:path').join(
    Editor.Project.path,
    'assets',
    'scenes',
    'Main.scene',
  );
  if (fs.existsSync(scenePath) && fs.readFileSync(scenePath, 'utf8').includes('UI_Title_')) {
    throw new Error('Main.scene 已包含生成的 UI（UI_Title_*），为避免覆盖未重建；如确需重建请先手动删除 UI 节点');
  }
  // Creator 3.8 没有 scene:new-scene 消息，create-asset 也不接受 .scene 内容：
  // 直接写入默认场景模板，等资源库索引后打开。
  const sceneUuid = await ensureSceneAsset();
  await Editor.Message.request('scene', 'open-scene', sceneUuid);
  await waitSceneReady();

  const rootUuid = await scene('create-root', ['Canvas', 1080, 1920]);

  // 各界面层
  for (const layer of LAYERS) {
    const uuid = await scene('create-child', [rootUuid, layer.name, 1080, 1920]);
    if (!uuid) continue;
    if (layer.script) {
      await scene('add-component', [uuid, layer.script]);
    }
  }

  // DailyLayer 复用 SignInView 组件，切到每日挑战模式
  const dailyLayerUuid = await scene('find-child', [rootUuid, 'DailyLayer']);
  if (dailyLayerUuid) {
    await scene('set-property', [dailyLayerUuid, 'SignInView', 'mode', 'daily']);
  }

  // V5.0 B2：舰船坞三舰位编队槽（左/中/右）
  const shipyardUuid = await scene('find-child', [rootUuid, 'ShipyardLayer']);
  if (shipyardUuid) {
    const slots = [
      ['FormationSlot_Left', -300, -120, 260, 200],
      ['FormationSlot_Center', 0, -120, 260, 200],
      ['FormationSlot_Right', 300, -120, 260, 200],
    ];
    for (const [name, x, y, w, h] of slots) {
      await scene('create-child', [shipyardUuid, name, w, h, x, y]);
    }
  }

  // 战斗层子节点 + HUD
  const battleUuid = await scene('find-child', [rootUuid, 'BattleLayer']);
  if (battleUuid) {
    for (const child of BATTLE_CHILDREN) {
      await scene('create-child', [battleUuid, child, 1080, 1920]);
    }
    await scene('add-component', [battleUuid, 'HudView']);
  }

  // 音频源
  const audioUuid = await scene('create-child', [rootUuid, 'AudioSources', 200, 200]);
  if (audioUuid) {
    for (const src of ['BgmSource', 'SfxSource', 'EngineSource']) {
      const u = await scene('create-child', [audioUuid, src, 10, 10]);
      if (u) await scene('add-builtin-component', [u, 'cc.AudioSource']);
    }
  }

  // GameApp + InputController 挂在 Canvas
  await scene('add-component', [rootUuid, 'GameApp']);
  await scene('add-component', [rootUuid, 'InputController']);

  await bindProperties(rootUuid);

  await Editor.Message.request('scene', 'save-scene');
  await refreshAssets();

  const nodes = await scene('list-nodes', []);
  return { root: rootUuid, nodeCount: Array.isArray(nodes) ? nodes.length : 0 };
}

/** 界面层节点上的视图组件 → GameApp 的 @property 名 */
const VIEW_PROP = {
  MainMenuLayer: 'mainMenuView',
  ShipyardLayer: 'shipyardView',
  StageBriefingLayer: 'briefingView',
  BattleLayer: 'battleView',
  ResultLayer: 'resultView',
  LeaderboardLayer: 'leaderboardView',
  ShopLayer: 'shopView',
  RedeemLayer: 'redeemView',
  SettingsLayer: 'settingsView',
  SignInLayer: 'signInView',
  EventsLayer: 'eventsView',
};

/** 界面层节点 → GameApp 的显隐根节点 @property 名 */
const ROOT_PROP = {
  MainMenuLayer: 'mainMenuRoot',
  StageMapLayer: 'stageMapRoot',
  ShipyardLayer: 'shipyardRoot',
  StageBriefingLayer: 'briefingRoot',
  CollectionLayer: 'collectionRoot',
  ShopLayer: 'shopRoot',
  RedeemLayer: 'redeemRoot',
  SettingsLayer: 'settingsRoot',
  LeaderboardLayer: 'leaderboardRoot',
  SignInLayer: 'signinRoot',
  DailyLayer: 'dailyRoot',
  EventsLayer: 'eventsRoot',
  BattleLayer: 'battleRoot',
};

/** 节点引用描述：scene.js 会把它解析成真实 Node */
const nodeRef = (nodeUuid) => ({ nodeUuid });

/** 组件引用描述：scene.js 会把它解析成该节点上的真实组件 */
const componentRef = (nodeUuid, componentName) => ({ nodeUuid, componentName });

/** 绑定组件属性 */
async function bindProperties(rootUuid) {
  const find = async (name) => scene('find-child', [rootUuid, name]);

  for (const layer of LAYERS) {
    const uuid = await find(layer.name);
    if (!uuid) continue;

    const viewProp = VIEW_PROP[layer.name];
    if (layer.script && viewProp) {
      await scene('set-property', [
        rootUuid,
        'GameApp',
        viewProp,
        componentRef(uuid, layer.script),
      ]);
    }

    const rootProp = ROOT_PROP[layer.name];
    if (rootProp) {
      await scene('set-property', [rootUuid, 'GameApp', rootProp, nodeRef(uuid)]);
    }
  }

  const battleUuid = await find('BattleLayer');
  if (battleUuid) {
    await scene('set-property', [
      rootUuid,
      'GameApp',
      'hudView',
      componentRef(battleUuid, 'HudView'),
    ]);
  }

  // V5.0 B2：舰船坞编队槽绑定到 ShipyardView.formationSlots
  const shipyardLayerUuid = await find('ShipyardLayer');
  if (shipyardLayerUuid) {
    const slots = [];
    for (const name of ['FormationSlot_Left', 'FormationSlot_Center', 'FormationSlot_Right']) {
      const slotUuid = await scene('find-child', [shipyardLayerUuid, name]);
      if (slotUuid) slots.push(nodeRef(slotUuid));
    }
    if (slots.length) {
      await scene('set-property', [shipyardLayerUuid, 'ShipyardView', 'formationSlots', slots]);
    }
  }

  // BattleView 的节点模板引用
  if (battleUuid) {
    const templateMap = {
      EnemyRoot: 'enemyTemplate',
      BulletRoot: 'playerBulletTemplate',
      PickupRoot: 'pickupTemplate',
      PlayerNode: 'playerNode',
      TargetUnitNode: 'targetUnitNode',
      DecoyRoot: 'decoyTemplate',
    };
    for (const [nodeName, prop] of Object.entries(templateMap)) {
      const childUuid = await scene('find-child', [battleUuid, nodeName]);
      if (childUuid) {
        await scene('set-property', [battleUuid, 'BattleView', prop, nodeRef(childUuid)]);
      }
    }
  }
}

/** 创建预制体 */
async function createPrefabs() {
  const created = [];
  for (const def of PREFABS) {
    const uuid = await scene('create-root', [def.name, def.width, def.height]);
    if (!uuid) continue;

    if (def.script) {
      await scene('add-component', [uuid, def.script]);
    }

    await scene('save-prefab', [uuid, `${PREFAB_DIR}/${def.name}`]);
    created.push({ name: def.name, uuid });
  }
  await refreshAssets();
  return created;
}

/** 一键搭建全部 */
async function createAll() {
  await createPrefabs();
  return createScene();
}

// ── 扩展入口 ──────────────────────────────────────────────

exports.load = function () {
  console.log('[star-wars-builder] 扩展已加载，可在「星际大战」菜单中使用');
};

exports.unload = function () {
  console.log('[star-wars-builder] 扩展已卸载');
};

/**
 * 菜单消息处理
 * 菜单项的 message 格式为 `扩展名:方法名`
 */
exports.methods = {
  async 'create-scene'() {
    try {
      const result = await createScene();
      console.log('[star-wars-builder] 主场景创建完成', result);
      return { ok: true, result };
    } catch (err) {
      console.error('[star-wars-builder] 主场景创建失败:', err);
      return { ok: false, error: String(err) };
    }
  },

  async 'create-prefabs'() {
    try {
      const result = await createPrefabs();
      console.log('[star-wars-builder] 预制体创建完成', result.length);
      return { ok: true, result };
    } catch (err) {
      console.error('[star-wars-builder] 预制体创建失败:', err);
      return { ok: false, error: String(err) };
    }
  },

  async 'create-all'() {
    try {
      const result = await createAll();
      console.log('[star-wars-builder] 搭建完成');
      return { ok: true, result };
    } catch (err) {
      console.error('[star-wars-builder] 搭建失败:', err);
      return { ok: false, error: String(err) };
    }
  },
};
