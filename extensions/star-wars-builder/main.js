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

/** 主场景路径 */
const SCENE_PATH = 'db://assets/scenes/Main.scene';

/** 预制体输出目录 */
const PREFAB_DIR = 'db://assets/resources/prefabs';

/** 组件脚本路径 */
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
];

/** 预制体定义 */
const PREFABS = [
  { name: 'EnemyTemplate', width: 192, height: 192 },
  { name: 'PlayerBulletTemplate', width: 32, height: 64 },
  { name: 'EnemyBulletTemplate', width: 48, height: 48 },
  { name: 'PickupTemplate', width: 64, height: 64 },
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

/** 查询脚本资源 UUID */
async function scriptUuid(path) {
  try {
    const asset = await Editor.Message.request('asset-db', 'query-asset-info', path);
    return asset ? asset.uuid : null;
  } catch {
    return null;
  }
}

/** 刷新资源数据库 */
function refreshAssets() {
  Editor.Message.send('assets', 'refresh-asset', 'db://assets');
}

/** 创建主场景 */
async function createScene() {
  await Editor.Message.request('scene', 'new-scene', { name: 'Main', save: false });

  const rootUuid = await scene('create-root', ['Canvas', 1080, 1920]);

  // 各界面层
  for (const layer of LAYERS) {
    const uuid = await scene('create-child', [rootUuid, layer.name, 1080, 1920]);
    if (!uuid) continue;
    if (layer.script) {
      const su = await scriptUuid(SCRIPT[layer.script]);
      if (su) await scene('add-component', [uuid, su]);
    }
  }

  // DailyLayer 复用 SignInView 组件，切到每日挑战模式
  const dailyLayerUuid = await scene('find-child', [rootUuid, 'DailyLayer']);
  const signInScriptUuid = await scriptUuid(SCRIPT.SignInView);
  if (dailyLayerUuid && signInScriptUuid) {
    await scene('set-property', [dailyLayerUuid, signInScriptUuid, 'mode', 'daily']);
  }

  // 战斗层子节点 + HUD
  const battleUuid = await scene('find-child', [rootUuid, 'BattleLayer']);
  if (battleUuid) {
    for (const child of BATTLE_CHILDREN) {
      await scene('create-child', [battleUuid, child, 1080, 1920]);
    }
    const hudUuid = await scriptUuid(SCRIPT.HudView);
    if (hudUuid) await scene('add-component', [battleUuid, hudUuid]);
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
  const gameAppUuid = await scriptUuid(SCRIPT.GameApp);
  if (gameAppUuid) await scene('add-component', [rootUuid, gameAppUuid]);
  const inputUuid = await scriptUuid(SCRIPT.InputController);
  if (inputUuid) await scene('add-component', [rootUuid, inputUuid]);

  await bindProperties(rootUuid);

  await Editor.Message.request('scene', 'save-scene', { url: SCENE_PATH });
  refreshAssets();

  const nodes = await scene('list-nodes', []);
  return { root: rootUuid, nodeCount: Array.isArray(nodes) ? nodes.length : 0 };
}

/** 界面层 → GameApp 的属性名 */
function propOf(layerName) {
  switch (layerName) {
    case 'MainMenuLayer':
      return 'mainMenuView';
    case 'ShipyardLayer':
      return 'shipyardView';
    case 'StageBriefingLayer':
      return 'briefingView';
    case 'BattleLayer':
      return 'battleView';
    case 'ResultLayer':
      return 'resultView';
    case 'LeaderboardLayer':
      return 'leaderboardView';
    case 'ShopLayer':
      return 'shopView';
    case 'RedeemLayer':
      return 'redeemView';
    case 'SettingsLayer':
      return 'settingsView';
    case 'SignInLayer':
      return 'signInView';
    case 'DailyLayer':
      return 'dailyRoot';
    case 'EventsLayer':
      return 'eventsView';
    default:
      return 'battleRoot';
  }
}

/** 绑定组件属性 */
async function bindProperties(rootUuid) {
  const find = async (name) => scene('find-child', [rootUuid, name]);

  // GameApp 的界面引用
  const gameAppUuid = await scriptUuid(SCRIPT.GameApp);
  if (gameAppUuid) {
    for (const name of LAYERS.map((l) => l.name)) {
      const uuid = await find(name);
      if (uuid) {
        await scene('set-property', [rootUuid, gameAppUuid, propOf(name), uuid]);
      }
    }
    // SignInLayer 同时绑定 signinRoot（GameApp 显隐切换用）
    const signinLayerUuid = await find('SignInLayer');
    if (signinLayerUuid) {
      await scene('set-property', [rootUuid, gameAppUuid, 'signinRoot', signinLayerUuid]);
    }
    // EventsLayer 同时绑定 eventsRoot（GameApp 显隐切换用）
    const eventsLayerUuid = await find('EventsLayer');
    if (eventsLayerUuid) {
      await scene('set-property', [rootUuid, gameAppUuid, 'eventsRoot', eventsLayerUuid]);
    }
  }

  // BattleView 的节点模板引用
  const battleUuid = await find('BattleLayer');
  const battleViewUuid = await scriptUuid(SCRIPT.BattleView);
  if (battleUuid && battleViewUuid) {
    const templateMap = {
      EnemyRoot: 'enemyTemplate',
      BulletRoot: 'playerBulletTemplate',
      PickupRoot: 'pickupTemplate',
      PlayerNode: 'playerNode',
      TargetUnitNode: 'targetUnitNode',
    };
    for (const [nodeName, prop] of Object.entries(templateMap)) {
      const childUuid = await scene('find-child', [battleUuid, nodeName]);
      if (childUuid) {
        await scene('set-property', [battleUuid, battleViewUuid, prop, childUuid]);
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
      const su = await scriptUuid(SCRIPT[def.script]);
      if (su) await scene('add-component', [uuid, su]);
    }

    await scene('save-prefab', [uuid, `${PREFAB_DIR}/${def.name}`]);
    created.push({ name: def.name, uuid });
  }
  refreshAssets();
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
