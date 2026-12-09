/**
 * Cocos 表现层骨架
 * PRD §16.1：采用 Cocos Creator 3.x + TypeScript，逻辑与表现分离。
 *
 * 本文件给出 Cocos 侧的绑定结构与契约。实际的 Prefab / Scene 需在
 * Cocos Creator 编辑器中创建后，由对应脚本组件引用。
 *
 * 目录约定：
 *   assets/scripts/       —— Cocos 组件脚本（绑定本文件定义的契约）
 *   assets/resources/     —— 资源目录，按 §7.4 命名规范
 */

// ── 契约定义（供 Cocos 侧脚本实现） ────────────────────────

/**
 * 战斗渲染契约
 * Cocos 侧实现：把 BattleWorld 的实体状态映射为节点显示。
 */
export interface BattleRendererContract {
  /** 每帧同步战场实体到显示节点 */
  syncBattle(world: unknown): void;
  /** 播放命中/爆炸等一次性特效 */
  playEffect(type: string, x: number, y: number, scale?: number): void;
  /** 设置玩家舰船贴图（换舰时调用） */
  setPlayerShip(shipId: string): void;
  /** 设置目标单位可见性 */
  setTargetUnitVisible(visible: boolean): void;
}

/**
 * 界面契约
 * Cocos 侧实现：按 ScreenId 显示对应 Prefab。
 */
export interface UiRendererContract {
  showScreen(screenId: string): void;
  /** 更新 HUD（血条、护盾、波次进度、倒计时等） */
  updateHud(data: HudState): void;
  /** 显示结算面板 */
  showResult(data: unknown): void;
}

/** HUD 状态 */
export interface HudState {
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  energy: number;
  maxEnergy: number;
  ammo: number;
  /** 技能冷却剩余（秒），0 表示就绪 */
  skillCooldown: number;
  /** 剩余波次 */
  wavesRemaining: number;
  /** 总波次 */
  wavesTotal: number;
  /** 倒计时（秒），null 表示无倒计时 */
  timeRemaining: number | null;
  /** 目标进度 0→1（护送/防守/撤离） */
  objectiveProgress: number;
  /** 目标单位剩余血量比例 */
  targetHpRatio: number | null;
  /** 击杀数 */
  kills: number;
  /** 擦弹数 */
  graze: number;
  /** 得分 */
  score: number;
}

/**
 * 主循环契约
 * Cocos 侧在 update(dt) 中调用：先推进逻辑层，再同步渲染层。
 */
export interface MainLoopContract {
  /** 逻辑层推进 */
  updateLogic(dt: number): void;
  /** 同步到渲染层 */
  syncRender(): void;
}

/**
 * 资源命名与加载约定
 * PRD §7.4：资源命名统一为 类别_对象_变体_序号
 * PRD §7.6：资源按类别分目录，由 tools/organize-resources.py 整理到 assets/resources/
 *
 * 路径必须与真实文件名一致——由 tools/validate-paths.ts 强制校验，
 * 避免拼错导致的静默加载失败。
 */
export const ASSET_PATHS = {
  /** 玩家舰船贴图（变体：battle / idle / hit / 涂装名） */
  playerShip: (shipId: string, variant = 'battle'): string =>
    `resources/ships/player_${shipId}_${variant}_01`,
  /** 商店皮肤贴图（image 为配置表中的完整资源名，如 player_falcon_blue_01） */
  playerSkin: (image: string): string => `resources/ships/${image}`,
  /** 敌舰贴图（变体：common / core / void） */
  enemyShip: (enemyId: string, variant = 'common'): string =>
    `resources/ships/enemy_${enemyId}_${variant}_01`,
  /** Boss 贴图（变体：hive / core / void） */
  boss: (bossId: string, variant = 'hive'): string =>
    `resources/ships/boss_${bossId}_${variant}_01`,
  /** 弹幕贴图（id 已含归属与类型，如 player_laser / enemy_direct） */
  bullet: (id: string): string => `resources/bullets/bullet_${id}_01`,
  /** 特效 */
  effect: (id: string): string => `resources/effects/effect_${id}_01`,
  /** 拾取物（star_coin 的资源文件名为 coin） */
  pickup: (id: string, variant = 'common'): string =>
    `resources/pickups/pickup_${id === 'star_coin' ? 'coin' : id}_${variant}_01`,
  /** 场景背景（layer：far / mid / near，对应视差 1/2/3 层） */
  background: (location: string, layer: string): string =>
    `resources/backgrounds/bg_${location}_${layer}_01`,
  /** UI 元件（id 如 logo / button / panel / battle / main_menu） */
  ui: (id: string, variant = 'default'): string =>
    `resources/ui/ui_${id}_${variant}_01`,
  /** 图标 */
  icon: (id: string, variant = 'common'): string =>
    `resources/ui/icon_${id}_${variant}_01`,
  /**
   * 音频资源路径
   * @param fileName 完整文件名（含前缀与序号，如 `sfx_ui_click.01`、`bgm_solar_battle`）
   */
  audio: (fileName: string): string => `resources/audio/${fileName}`,
} as const;

/**
 * 音效 ID → 资源文件名映射规则
 * 与 assets/scripts/audio/CocosAudioPlayer.ts 的 resolveSfxFileName 保持一致。
 */
export const SFX_FILE_NAMES: Record<string, string> = {
  player_shot: 'sfx_player_shot.01',
  player_missile: 'sfx_player_missile.01',
  player_skill: 'sfx_player_skill.01',
  enemy_spawn: 'sfx_enemy_spawn.01',
  enemy_shot: 'sfx_enemy_shot.01',
  enemy_hit: 'sfx_enemy_hit.01',
  enemy_death: 'sfx_enemy_death.01',
  explode_small: 'sfx_explode_small.01',
  explode_mid: 'sfx_explode_mid.01',
  ui_click: 'sfx_ui_click.01',
  ui_confirm: 'sfx_ui_confirm.01',
  ui_cancel: 'sfx_ui_cancel.01',
  ui_error: 'sfx_ui_error.01',
  ui_reward: 'sfx_ui_reward.01',
  pickup: 'sfx_pickup.01',
  alarm: 'sfx_alarm.01',
  star_1: 'sfx_star_1',
  star_2: 'sfx_star_2',
  star_3: 'sfx_star_3',
};

/**
 * 视差层索引
 */
export const PARALLAX_LAYERS = [0, 1, 2] as const;

/**
 * 资源分组与分包建议
 * PRD §7.3：小游戏主包 ≤ 2MB，资源走分包/远程加载。
 */
export const ASSET_BUNDLES = {
  /** 主包：启动页 + 主菜单 + 第一关必需资源 */
  main: [
    'resources/ui/ui_logo_01',
    'resources/ui/ui_main_menu_01',
    'resources/ships/player_falcon_default',
    'resources/ships/enemy_scout_01',
    'resources/backgrounds/bg_venus_01',
  ],
  /** 分包：按关卡拆分 */
  stageSolar: [
    'resources/ships/enemy_interceptor_01',
    'resources/ships/enemy_swarmling_01',
    'resources/ships/enemy_striker_01',
    'resources/ships/enemy_turret_01',
    'resources/ships/player_anvil_default',
    'resources/backgrounds/bg_venus_02',
    'resources/backgrounds/bg_venus_03',
  ],
} as const;
