# AI 美术资源生成清单（首批：MVP）

> 关联：`PRD.md` §7.4 资源清单、§7.5 规格要求、§7.6 生成流水线

> 命名规范：`类别_对象_变体_序号`，全小写下划线

> 校验命令：`npm run validate:assets`


---


## 1. 玩家星舰（MVP：猎隼 + 铁砧）

| 文件名 | 舰型 | 姿态 | 尺寸 | 说明 |
| --- | --- | --- | --- | --- |
| `ship_player_falcon_battle_01.png` | 猎隼 Falcon | battle | 1024×1024 | 俯视90°，舰首朝上 |
| `ship_player_falcon_idle_01.png` | 猎隼 Falcon | idle | 1024×1024 | 俯视90°，舰首朝上 |
| `ship_player_falcon_hit_01.png` | 猎隼 Falcon | hit | 1024×1024 | 俯视90°，舰首朝上 |
| `ship_player_anvil_battle_01.png` | 铁砧 Anvil | battle | 1024×1024 | 俯视90°，舰首朝上 |
| `ship_player_anvil_idle_01.png` | 铁砧 Anvil | idle | 1024×1024 | 俯视90°，舰首朝上 |
| `ship_player_anvil_hit_01.png` | 铁砧 Anvil | hit | 1024×1024 | 俯视90°，舰首朝上 |

> 舰型特征参考 PRD §3.2「外观特征」列，逐条写入提示词。


## 2. 涂装变体（MVP 每型 3 套）

| 文件名 | 舰型 | 涂装 | 尺寸 | 说明 |
| --- | --- | --- | --- | --- |
| `ship_player_falcon_default_01.png` | falcon | default | 1024×1024 | 仅改配色，轮廓不变 |
| `ship_player_falcon_blue_white_01.png` | falcon | blue_white | 1024×1024 | 仅改配色，轮廓不变 |
| `ship_player_falcon_victory_01.png` | falcon | victory | 1024×1024 | 仅改配色，轮廓不变 |
| `ship_player_anvil_default_01.png` | anvil | default | 1024×1024 | 仅改配色，轮廓不变 |
| `ship_player_anvil_dark_red_01.png` | anvil | dark_red | 1024×1024 | 仅改配色，轮廓不变 |
| `ship_player_anvil_victory_01.png` | anvil | victory | 1024×1024 | 仅改配色，轮廓不变 |

## 3. 敌方单位（MVP：5 种普通敌舰 + 1 个 Boss）

| 文件名 | 类型 | 尺寸 | 说明 |
| --- | --- | --- | --- |
| `ship_enemy_scout_01.png` | 侦察兵 Scout | 512×512 | straight_dive |
| `ship_enemy_interceptor_01.png` | 拦截者 Interceptor | 512×512 | orbit_and_shoot |
| `ship_enemy_striker_01.png` | 突击者 Striker | 512×512 | charge_and_shoot |
| `ship_enemy_turret_01.png` | 炮台 Turret | 512×512 | hover_and_fire |
| `ship_enemy_swarmling_01.png` | 蜂群机 Swarmling | 512×512 | swarm |
| `ship_boss_seraph_01.png` | 母巢 Seraph | 2048×2048 | 每 6 s 产出 2 只蜂群机；弱点在腹部（需绕后，命中倍率 ×2） |

## 4. 弹幕（MVP）

| 文件名 | 类型 | 尺寸 | 说明 |
| --- | --- | --- | --- |
| `bullet_enemy_direct_01.png` | 敌方直射弹 | 256×256 | 透明底，居中锚点 |
| `bullet_enemy_spread_01.png` | 敌方散弹 | 256×256 | 透明底，居中锚点 |
| `bullet_enemy_fan_01.png` | 敌方扇形弹 | 256×256 | 透明底，居中锚点 |
| `bullet_player_laser_01.png` | 玩家激光 | 256×256 | 透明底，居中锚点 |
| `bullet_player_missile_01.png` | 玩家导弹 | 256×256 | 透明底，居中锚点 |
| `bullet_player_pulse_01.png` | 玩家脉冲弹 | 256×256 | 透明底，居中锚点 |

## 5. 特效（MVP）

| 文件名 | 类型 | 尺寸 | 说明 |
| --- | --- | --- | --- |
| `effect_explode_small_01.png` | 小型爆炸序列 | 512×512 | 序列帧，透明底 |
| `effect_explode_mid_01.png` | 中型爆炸序列 | 512×512 | 序列帧，透明底 |
| `effect_hit_spark_01.png` | 命中火花 | 512×512 | 序列帧，透明底 |
| `effect_shield_break_01.png` | 护盾破裂 | 512×512 | 序列帧，透明底 |
| `effect_engine_trail_01.png` | 引擎尾迹 | 512×512 | 序列帧，透明底 |
| `effect_pickup_energy_01.png` | 能量拾取 | 512×512 | 序列帧，透明底 |
| `effect_pickup_ammo_01.png` | 弹药拾取 | 512×512 | 序列帧，透明底 |
| `effect_pickup_coin_01.png` | 星币拾取 | 512×512 | 序列帧，透明底 |

## 6. 场景背景（MVP：太阳系 2 地点 × 3 层视差）

| 文件名 | 地点 | 层 | 尺寸 | 说明 |
| --- | --- | --- | --- | --- |
| `background_bg_venus_01.jpg` | 金星轨道 | 1 | 1920×1080 | 第1层视差 |
| `background_bg_venus_02.jpg` | 金星轨道 | 2 | 1920×1080 | 第2层视差 |
| `background_bg_venus_03.jpg` | 金星轨道 | 3 | 1920×1080 | 第3层视差 |
| `background_bg_asteroid_01.jpg` | 小行星带 | 1 | 1920×1080 | 第1层视差 |
| `background_bg_asteroid_02.jpg` | 小行星带 | 2 | 1920×1080 | 第2层视差 |
| `background_bg_asteroid_03.jpg` | 小行星带 | 3 | 1920×1080 | 第3层视差 |

> 层级：01 = 最远（星空/星云），02 = 中景（行星/陨石带），03 = 最近（前景装饰）。


## 7. UI 资源（MVP）

| 文件名 | 用途 | 尺寸 | 说明 |
| --- | --- | --- | --- |
| `ui_logo_01.png` | 启动 Logo | 1024×1024 | 九宫格需标注拉伸区 |
| `ui_main_menu_01.png` | 主菜单背景 | 1024×1024 | 九宫格需标注拉伸区 |
| `ui_stage_map_01.png` | 星系地图背景 | 1024×1024 | 九宫格需标注拉伸区 |
| `ui_shipyard_01.png` | 舰船坞背景 | 1024×1024 | 九宫格需标注拉伸区 |
| `ui_battle_hud_01.png` | 战斗 HUD 元素 | 1024×1024 | 九宫格需标注拉伸区 |
| `ui_result_01.png` | 结算面板 | 1024×1024 | 九宫格需标注拉伸区 |
| `ui_button_01.png` | 按钮（九宫格） | 1024×1024 | 九宫格需标注拉伸区 |
| `ui_panel_01.png` | 面板（九宫格） | 1024×1024 | 九宫格需标注拉伸区 |
| `ui_hp_bar_01.png` | 血条/护盾条 | 1024×1024 | 九宫格需标注拉伸区 |

| 文件名 | 用途 | 尺寸 |
| --- | --- | --- |
| `icon_icon_hp_01.png` | 生命 | 256×256 |
| `icon_icon_shield_01.png` | 护盾 | 256×256 |
| `icon_icon_coin_01.png` | 星币 | 256×256 |
| `icon_icon_alloy_01.png` | 合金 | 256×256 |
| `icon_icon_crystal_01.png` | 晶体 | 256×256 |
| `icon_icon_skill_01.png` | 技能 | 256×256 |
| `icon_icon_star_01.png` | 星级 | 256×256 |
| `icon_icon_stage_type_01.png` | 关卡类型 | 256×256 |

## 8. 应用图标

| 文件名 | 尺寸 | 说明 |
| --- | --- | --- |
| `icon_app_1024.png` | 1024×1024 | App Store / Google Play |
| `icon_app_512.png` | 512×512 | 通用 |
| `icon_app_180.png` | 180×180 | iOS @3x |
| `icon_app_120.png` | 120×120 | iOS @2x |
| `icon_app_076.png` | 76×76 | 旧设备 |

---

## 9. 统一提示词模板（PRD §7.6）

所有资源共用以下风格前缀，保证批量一致性：

```
<资源描述>, 2D top-down view 90 degrees, nose pointing up,
cel-shaded anime style, bold dark outline (#0A0E1A, outline width 3-5% of subject),
single light source from upper-left 45 degrees, high saturation,
clear silhouette, transparent background, no text, no watermark, no logo,
no human characters, game asset, clean edges
```

### 分类后缀

| 类别 | 追加描述 |
| --- | --- |
| 玩家舰 | `player starship, [形状描述], [主色] and [副色] color scheme, [引擎焰颜色] engine glow at the rear` |
| 敌方舰 | `alien [阵营] vessel, [形态描述], [视觉基调], [弱点部位] visible` |
| Boss | `massive boss alien vessel, [机制特征], imposing, [主色] glow, weak point [位置] exposed` |
| 弹幕 | `energy bullet, [形状], glowing [颜色] core, soft outer glow, top-down` |
| 特效 | `explosion effect, [规模], [颜色] flames and smoke, anime game VFX` |
| 背景 | `space background layer, [色调], [元素], no characters, no text` |

### 生成批次建议

1. **先出小样**：每类 5 张，确认风格后再批量生成。
2. **分批生成**：按上表顺序，每批一类，共 8 批。
3. **后处理**：去背 → 缩放 → 图集打包（ETC/ASTC）。
4. **校验**：`npm run validate:assets`。
5. **人工验收**：缩至 64px 仍能辨识型号；朝向一致；无白边。

---

## 10. MVP 资源统计

| 类别 | 数量 |
| --- | --- |
| 玩家舰（含姿态） | 6 |
| 玩家涂装 | 6 |
| 敌方单位 | 6 |
| 弹幕 | 6 |
| 特效 | 8 |
| 背景 | 6 |
| UI | 9 |
| 图标 | 8 |
| 应用图标 | 5 |
| **合计** | **60** |

> 完整版本（4 星域 / 6 舰型 / 11 敌舰 / 5 Boss）约 366 张，见 PRD §7.4。
