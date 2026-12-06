# 美术资源生成记录（首批）

> 关联：`PRD.md` §7.4 资源清单、§7.5 规格、§7.6 流水线
> 清单与提示词模板：`assets/ART_ASSETS.md`
> 后处理脚本：`tools/process-assets.py`（抠白底 → 裁剪 → 规范化命名与尺寸）
> 校验命令：`npm run validate:assets`
> 生成日期：2026-12-02

---

## 1. 生成概况

| 项 | 值 |
| --- | --- |
| 生成模型 | `minimax-image-h3-highspeed`（MiniMax H3 高速版） |
| 原始输出目录 | `assets/images/generated/`（中间产物，不入包） |
| 正式资源目录 | `assets/images/` |
| 资源总数 | 49 |
| 命名规范 | `类别_对象_变体_序号`（PRD §7.5） |

## 2. 后处理规则

| 步骤 | 规则 |
| --- | --- |
| 抠底 | 白底 → 真透明，阈值 18–58 软过渡 |
| 去白边 | `c' = c - (255 - c) × (255 - a) / 255`，消除半透明区白色污染 |
| 裁剪 | 按 alpha 通道裁到内容 bbox，留 4% 边距 |
| 缩放 | 精灵等比缩放留 8% 边距；图标占画布 88%；UI 元件按最大边缩放 |
| 背景 | 不抠底，1920×1920 居中裁切铺满 |

## 3. 资源清单

| 文件名 | 尺寸 | 格式 | 校验 |
| --- | --- | --- | --- |
| `bg_asteroid_far_01.jpg` | 1920×1920 | 背景/不透明 | ✅ |
| `bg_asteroid_mid_01.jpg` | 1920×1920 | 背景/不透明 | ✅ |
| `bg_asteroid_near_01.jpg` | 1920×1920 | 背景/不透明 | ✅ |
| `bg_venus_far_01.jpg` | 1920×1920 | 背景/不透明 | ✅ |
| `bg_venus_mid_01.jpg` | 1920×1920 | 背景/不透明 | ✅ |
| `bg_venus_near_01.jpg` | 1920×1920 | 背景/不透明 | ✅ |
| `boss_seraph_hive_01.png` | 2048×2048 | PNG + 透明通道 | ✅ |
| `bullet_enemy_direct_01.png` | 256×256 | PNG + 透明通道 | ✅ |
| `bullet_enemy_spread_01.png` | 256×256 | PNG + 透明通道 | ✅ |
| `bullet_player_laser_01.png` | 256×256 | PNG + 透明通道 | ✅ |
| `bullet_player_missile_01.png` | 256×256 | PNG + 透明通道 | ✅ |
| `effect_engine_trail_01.png` | 512×512 | PNG + 透明通道 | ✅ |
| `effect_explode_mid_01.png` | 512×512 | PNG + 透明通道 | ✅ |
| `effect_explode_small_01.png` | 512×512 | PNG + 透明通道 | ✅ |
| `effect_hit_spark_01.png` | 512×512 | PNG + 透明通道 | ✅ |
| `effect_shield_break_01.png` | 512×512 | PNG + 透明通道 | ✅ |
| `enemy_interceptor_common_01.png` | 512×512 | PNG + 透明通道 | ✅ |
| `enemy_scout_common_01.png` | 512×512 | PNG + 透明通道 | ✅ |
| `enemy_striker_common_01.png` | 512×512 | PNG + 透明通道 | ✅ |
| `enemy_swarmling_common_01.png` | 512×512 | PNG + 透明通道 | ✅ |
| `enemy_turret_common_01.png` | 512×512 | PNG + 透明通道 | ✅ |
| `icon_alloy_common_01.png` | 256×256 | PNG + 透明通道 | ✅ |
| `icon_ammo_common_01.png` | 256×256 | PNG + 透明通道 | ✅ |
| `icon_app_1024_01.jpg` | 1024×1024 | 背景/不透明 | ✅ |
| `icon_coin_common_01.png` | 256×256 | PNG + 透明通道 | ✅ |
| `icon_crystal_common_01.png` | 256×256 | PNG + 透明通道 | ✅ |
| `icon_hp_common_01.png` | 256×256 | PNG + 透明通道 | ✅ |
| `icon_objective_common_01.png` | 256×256 | PNG + 透明通道 | ✅ |
| `icon_shield_common_01.png` | 256×256 | PNG + 透明通道 | ✅ |
| `icon_skill_common_01.png` | 256×256 | PNG + 透明通道 | ✅ |
| `icon_star_common_01.png` | 256×256 | PNG + 透明通道 | ✅ |
| `pickup_coin_common_01.png` | 128×128 | PNG + 透明通道 | ✅ |
| `pickup_energy_common_01.png` | 128×128 | PNG + 透明通道 | ✅ |
| `player_anvil_battle_01.png` | 1024×1024 | PNG + 透明通道 | ✅ |
| `player_anvil_dark_01.png` | 1024×1024 | PNG + 透明通道 | ✅ |
| `player_anvil_idle_01.png` | 1024×1024 | PNG + 透明通道 | ✅ |
| `player_falcon_battle_01.png` | 1024×1024 | PNG + 透明通道 | ✅ |
| `player_falcon_blue_01.png` | 1024×1024 | PNG + 透明通道 | ✅ |
| `player_falcon_hit_01.png` | 1024×1024 | PNG + 透明通道 | ✅ |
| `player_falcon_idle_01.png` | 1024×1024 | PNG + 透明通道 | ✅ |
| `ui_battle_hud_01.png` | 1024×326 | PNG + 透明通道 | ✅ |
| `ui_button_default_01.png` | 1024×396 | PNG + 透明通道 | ✅ |
| `ui_hpbar_default_01.png` | 1024×196 | PNG + 透明通道 | ✅ |
| `ui_logo_main_01.png` | 1024×1024 | PNG + 透明通道 | ✅ |
| `ui_main_menu_bg_01.jpg` | 1920×1920 | 背景/不透明 | ✅ |
| `ui_panel_default_01.png` | 1024×556 | PNG + 透明通道 | ✅ |
| `ui_result_bg_01.jpg` | 1920×1920 | 背景/不透明 | ✅ |
| `ui_shipyard_bg_01.jpg` | 1920×1920 | 背景/不透明 | ✅ |
| `ui_stage_map_bg_01.jpg` | 1920×1920 | 背景/不透明 | ✅ |

| `icon_phase_dash_common_01.png` | 256×256 | PNG + 透明通道 | ✅ AI 生成（去水印+边缘连通抠底） |
| `icon_shield_expand_common_01.png` | 256×256 | PNG + 透明通道 | ✅ 程序化绘制（AI 积分不足） |
| `icon_decoy_common_01.png` | 256×256 | PNG + 透明通道 | ✅ 程序化绘制（AI 积分不足） |
| `icon_missile_salvo_common_01.png` | 256×256 | PNG + 透明通道 | ✅ 程序化绘制（AI 积分不足） |
| `icon_phase_cloak_common_01.png` | 256×256 | PNG + 透明通道 | ✅ 程序化绘制（AI 积分不足） |
| `icon_titan_wall_common_01.png` | 256×256 | PNG + 透明通道 | ✅ 程序化绘制（AI 积分不足） |

## 4. 与引擎的对应关系

资源命名与 `src/ui/cocos-contract.ts` 的 `ASSET_PATHS` 约定一致：

```ts
playerShip('falcon')   → resources/ships/player_falcon_battle
enemyShip('scout')     → resources/ships/enemy_scout_common
boss('seraph')         → resources/ships/boss_seraph_hive
bullet('player_laser') → resources/bullets/bullet_player_laser
effect('explode_small')→ resources/effects/effect_explode_small
background('venus', 1) → resources/backgrounds/bg_venus_far
ui('logo')             → resources/ui/ui_logo_main
```

> **入包路径**：Cocos Creator 需把 `assets/images/` 下的文件复制到
> `assets/resources/` 对应子目录（ships / bullets / effects / backgrounds / ui），
> 并按 `ASSET_PATHS` 的路径组织。§7.6 的后处理流水线负责这一步。

## 5. 后续批次

| 批次 | 内容 | 数量 | 状态 |
| --- | --- | --- | --- |
| 首批 | MVP 必需（2 玩家舰 + 5 敌舰 + 1 Boss + 4 弹幕 + 4 特效 + 2 拾取 + 9 图标 + 4 UI + 6 背景 + 1 应用图标） | 49 | ✅ 已生成并校验通过 |
| 技能图标批次（V1.0） | 6 舰专属技能图标（相位闪避 AI 生成；其余 5 张程序化绘制，AI 生成积分不足） | 6 | ✅ 已入库、校验通过 |
| 下一批 | 其余玩家舰姿态（猎隼胜利涂装、铁砧受击/胜利）、其余敌舰（自爆虫、精英、航母、渗透者等）、其余星域 BGM 对应背景 | ~30 | 待生成 |
| V1.0+ | 全 4 星域 / 6 舰型 / 11 敌舰 / 5 Boss 全覆盖 | ~366 | 待生成 |

## 6. 已知问题与处理

| 问题 | 处理 |
| --- | --- |
| AI 模型不支持原生透明背景 | 统一生成纯白底，用 `process-assets.py` 批量抠除 |
| 部分素材主体偏小、留白多 | 后处理自动裁剪到内容边界并重新居中 |
| 玩家舰不同姿态/涂装的舰体细节不完全一致 | 属 AI 生成固有差异；正式版可改为「同图换色」以保证一致性 |
| Boss 尺寸 2048×2048 偏大 | 入包前用 Cocos 图集压缩到 1024（Boss 在屏幕上约 120px 实际显示尺寸） |
