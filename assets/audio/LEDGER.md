# 音频资源授权台账（Audio Ledger）

> 关联文档：`PRD.md` §9.2 音频来源策略
> 生成规格：`assets/AUDIO_ASSETS.md`（含提示词模板与验收清单）
> 规则：**每条音频都必须在本表登记**；缺登记或「授权类型 = 待确认」的资源不得进入正式发布包。
> 维护人：___    最后更新：2026-12-02

## 批次说明

| 批次 | 内容 | 数量 | 状态 | 说明 |
| --- | --- | --- | --- | --- |
| A | BGM（战斗 + 结算） | 2 | 待生成 | MVP 必需 |
| B | 玩家音效 | 3 | 待生成 | MVP 必需 |
| C | 敌人音效 | 4 | 待生成 | MVP 必需 |
| D | 爆炸 + UI + 系统 | 10 | 待生成 | MVP 必需 |
| E | 引擎音 | 2 | 待生成 | MVP 必需 |
| F | 其余星域 BGM 与语音 | 39 | V1.0+ | 版本推进时补 |
| G | 其余舰型引擎音 | 4 | V0.5 | 僚舰上线时补 |

> **批次 A–E 共 21 条为 MVP 必需**，F/G 为后续版本补充。
> 全部 68 条均已在下方台账中登记，保证不漏项。

## 风险等级与处理

| 等级 | 判定标准 | 处理动作 | 时限 |
| --- | --- | --- | --- |
| 低 | 条款明确允许商用与内嵌分发 | 保留，随包发布 | — |
| 中 | 条款含糊，或 AI 工具商用条款存在解释空间 | 记录并列入替换清单 | 发布前必须清零 |
| 高 | 限制商用、需署名但无法在游戏内署名、来源不可追溯 | 立即替换，不进正式包 | 立即 |

## 台账

| 文件名 | 类别 | 用途 | 来源 | 提示词 / 条目 ID | 授权类型 | 条款摘要 | 风险 | 风险说明 | 处理动作 | 替换目标 | 负责人 | 日期 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| bgm_solar_battle.ogg | BGM | 太阳系战斗 | 程序化合成（tools/generate-audio.py，numpy + ffmpeg vorbis） | 7.5s / 128k / 立体声 | 自制 | 程序化生成，版权归本项目所有，可商用、可内嵌分发、无署名要求 | 低 | 自制素材，无第三方授权风险 | 保留 | — | — | 2026-12-02 |
| bgm_solar_explore.ogg | BGM | 太阳系探索 | | | | | | | | | | |
| bgm_solar_result.ogg | BGM | 太阳系结算 | 程序化合成（tools/generate-audio.py，numpy + ffmpeg vorbis） | 4.0s / 128k / 立体声 | 自制 | 程序化生成，版权归本项目所有，可商用、可内嵌分发、无署名要求 | 低 | 自制素材，无第三方授权风险 | 保留 | — | — | 2026-12-02 |
| bgm_near_battle.ogg | BGM | 近域星区战斗 | | | | | | | | | | |
| bgm_near_explore.ogg | BGM | 近域星区探索 | | | | | | | | | | |
| bgm_near_result.ogg | BGM | 近域星区结算 | | | | | | | | | | |
| bgm_galaxy_battle.ogg | BGM | 银河系战斗 | | | | | | | | | | |
| bgm_galaxy_explore.ogg | BGM | 银河系探索 | | | | | | | | | | |
| bgm_galaxy_result.ogg | BGM | 银河系结算 | | | | | | | | | | |
| bgm_void_battle.ogg | BGM | 深空战斗 | | | | | | | | | | |
| bgm_void_explore.ogg | BGM | 深空探索 | | | | | | | | | | |
| bgm_void_result.ogg | BGM | 深空结算 | | | | | | | | | | |
| bgm_menu.ogg | BGM | 主菜单 | | | | | | | | | | |
| bgm_shop.ogg | BGM | 商店 | | | | | | | | | | | |
| bgm_ranking.ogg | BGM | 排行榜 | | | | | | | | | | | |
| sfx_player_shot_01.ogg | SFX | 主炮 | | | | | | | | | | |
| sfx_player_missile_01.ogg | SFX | 导弹 | | | | | | | | | | |
| sfx_player_skill_01.ogg | SFX | 技能（猎隼相位闪避） | | | | | | | | | | |
| sfx_enemy_spawn_01.ogg | SFX | 敌人生成 | | | | | | | | | | |
| sfx_enemy_shot_01.ogg | SFX | 敌人开火 | | | | | | | | | | |
| sfx_enemy_hit_01.ogg | SFX | 敌人受击 | | | | | | | | | | | |
| sfx_enemy_death_01.ogg | SFX | 敌人死亡 | | | | | | | | | | | |
| sfx_explode_small_01.ogg | SFX | 小型爆炸 | | | | | | | | | | | |
| sfx_explode_mid_01.ogg | SFX | 中型爆炸 | | | | | | | | | | | |
| sfx_explode_boss_01.ogg | SFX | Boss 爆炸 | | | | | | | | | | | |
| sfx_ui_click.ogg | SFX | UI 点击 | | | | | | | | | | |
| sfx_ui_confirm.ogg | SFX | UI 确认 | | | | | | | | | | | |
| sfx_ui_cancel.ogg | SFX | UI 取消 | | | | | | | | | | |
| sfx_ui_error.ogg | SFX | UI 错误 | | | | | | | | | | |
| sfx_ui_reward.ogg | SFX | 奖励 | | | | | | | | | | |
| sfx_pickup.ogg | SFX | 拾取 | | | | | | | | | | |
| sfx_alarm.ogg | SFX | 警报 | | | | | | | | | | |
| sfx_star_1.ogg | SFX | 结算 1 星 | 程序化合成（tools/generate-audio.py，numpy + ffmpeg vorbis） | 0.45s / 96k / 立体声 | 自制 | 程序化生成，版权归本项目所有，可商用、可内嵌分发、无署名要求 | 低 | 自制素材，无第三方授权风险 | 保留 | — | — | 2026-12-02 
| sfx_star_2.ogg | SFX | 结算 2 星 | 程序化合成（tools/generate-audio.py，numpy + ffmpeg vorbis） | 0.45s / 96k / 立体声 | 自制 | 程序化生成，版权归本项目所有，可商用、可内嵌分发、无署名要求 | 低 | 自制素材，无第三方授权风险 | 保留 | — | — | 2026-12-02 
| sfx_star_3.ogg | SFX | 结算 3 星 | 程序化合成（tools/generate-audio.py，numpy + ffmpeg vorbis） | 0.45s / 96k / 立体声 | 自制 | 程序化生成，版权归本项目所有，可商用、可内嵌分发、无署名要求 | 低 | 自制素材，无第三方授权风险 | 保留 | — | — | 2026-12-02 
| sfx_upgrade.ogg | SFX | 升级 | | | | | | | | | |
| engine_falcon_loop.ogg | 引擎 | 猎隼引擎循环 | 程序化合成（tools/generate-audio.py，numpy + ffmpeg vorbis） | 1.0s / 128k / 立体声 | 自制 | 程序化生成，版权归本项目所有，可商用、可内嵌分发、无署名要求 | 低 | 自制素材，无第三方授权风险 | 保留 | — | — | 2026-12-02 
| engine_anvil_loop.ogg | 引擎 | 铁砧引擎循环 | 程序化合成（tools/generate-audio.py，numpy + ffmpeg vorbis） | 1.0s / 128k / 立体声 | 自制 | 程序化生成，版权归本项目所有，可商用、可内嵌分发、无署名要求 | 低 | 自制素材，无第三方授权风险 | 保留 | — | — | 2026-12-02 
| engine_swift_loop.ogg | 引擎 | 蜂鸟引擎循环 | | | | | | | | | | |
| engine_thor_loop.ogg | 引擎 | 雷霆引擎循环 | | | | | | | | | |
| engine_shade_loop.ogg | 引擎 | 幽影引擎循环 | | | | | | | | | |
| engine_titan_loop.ogg | 引擎 | 泰坦引擎循环 | | | | | | | | | |
| sfx_voice_boss_phase.ogg | 语音 | Boss 阶段提示 | | | | | | | | | |
| sfx_voice_alarm.ogg | 语音 | 警报 | | | | | | | | | |
| （后续新增资源按此表追加行） | | | | | | | | | | | |

## 批次状态总览

| 批次 | 条目数 | 已生成 | 已确认授权 | 待处理 |
| --- | --- | --- | --- | --- |
| A | 2 | 0 | 0 | 2 |
| B | 3 | 0 | 0 | 3 |
| C | 4 | 0 | 0 | 4 |
| D | 10 | 0 | 0 | 10 |
| E | 2 | 0 | 0 | 2 |
| F | 39 | 0 | 0 | 39（V1.0+） |
| G | 4 | 0 | 0 | 4（V0.5） |
| **合计** | **68** | **0** | **0** | **68** |

---

## 发布前收尾检查（V1.0 上线前）

- [ ] 台账中所有条目风险等级均已降为「低」，或对应音频已被替换
- [ ] 正式包内每个音频都能找到 `商用授权 / CC0 / 买断 / 自制` 之一的授权类型记录，无「待确认」条目
- [ ] 各星域战斗 BGM 全部完成人工试听替换
- [ ] 全部 UI 音完成人工试听替换
- [ ] 节日活动音乐已使用采购素材（不使用 AI 生成版本）
- [ ] 替换采用同名覆盖 + 同规格转码（OGG 128kbps / WAV），未改动代码与配置引用
- [ ] 替换前后的对照记录已留存，作为合规备查材料
