# AI 音频资源生成规格（首批：MVP）

> 关联：`PRD.md` §9 音频、§9.1 音频资源清单、§9.2 来源策略
> 台账：`assets/audio/LEDGER.md`（每条资源必须登记）
> 校验命令：`npm run validate:assets`


---


## 1. 通用规格

| 项 | 规格 |
| --- | --- |
| 格式 | OGG Vorbis（音乐）/ OGG（音效） |
| 码率 | 音乐 128 kbps；音效 96–128 kbps |
| 采样率 | 44100 Hz；短促音效可用 22050 Hz |
| 声道 | 音乐 立体声；音效 单声道（节省体积） |
| 循环 | 音乐必须无缝循环；引擎音必须无缝；音效不循环 |
| 归一化 | 峰值 -3 dBFS，避免削波 |
| 长度 | 音效 ≤ 1s；爆炸 ≤ 1.5s；UI ≤ 0.5s |

---

## 2. BGM（首批 2 轨，MVP 必需）

| 文件名 | 用途 | 时长 | 说明 |
| --- | --- | --- | --- |
| `bgm_solar_battle.ogg` | 太阳系战斗 | 90–120s | 太空合成器 + 驱动鼓点，紧张但不压迫 |
| `bgm_solar_result.ogg` | 结算 | 30–45s | 明亮、胜利感，与战斗形成反差 |

**风格描述词**（供 AI 音乐工具使用）：

```
synthwave space combat theme, driving electronic drums, deep bass,
layered analog synth pads, arpeggios, mid-tempo 128 BPM,
cinematic, no vocals, loopable, seamless loop
```

结算曲：

```
uplifting space victory theme, bright major chords, shimmering synth pads,
triumphant arpeggio, 120 BPM, no vocals, loopable
```

> **注意**：AI 音乐工具通常无法保证无缝循环。生成后需在编辑器中做
> 首尾交叉淡化（20–50 ms），或改用「分段拼接」方案。

---

## 3. 玩家音效（首批 3 个）

| 文件名 | 触发 | 时长 | 规格 |
| --- | --- | --- | --- |
| `sfx_player_shot.01.ogg` | 主炮开火 | ≤0.3s | 短促能量脉冲，中高频，带一点金属质感 |
| `sfx_player_missile.01.ogg` | 导弹发射 | ≤0.6s | 低频推力 + 呼啸尾音 |
| `sfx_player_skill.01.ogg` | 技能释放 | ≤1s | 相位扭曲感，扫频上行 |

**提示词模板**：

```
[能量脉冲|金属撞击|相位扭曲] sound effect, sci-fi game SFX,
short and punchy, [高频|中频|低频] emphasis, clean attack, no music, no reverb tail
```

---

## 4. 敌人音效（首批 4 个）

| 文件名 | 触发 | 时长 | 规格 |
| --- | --- | --- | --- |
| `sfx_enemy_spawn.01.ogg` | 敌舰入场 | ≤0.5s | 警告性电子音，频率下坠 |
| `sfx_enemy_shot.01.ogg` | 敌方开火 | ≤0.3s | 尖锐高频，能与玩家音区分 |
| `sfx_enemy_hit.01.ogg` | 敌人受击 | ≤0.2s | 短促打击噪声 |
| `sfx_enemy_death.01.ogg` | 敌人死亡 | ≤0.8s | 小型爆裂 + 碎片 |

---

## 5. 爆炸（首批 2 个）

| 文件名 | 用途 | 时长 | 规格 |
| --- | --- | --- | --- |
| `sfx_explode_small.01.ogg` | 小型爆炸 | ≤0.6s | 紧凑爆裂，低频冲击 |
| `sfx_explode_mid.01.ogg` | 中型爆炸 | ≤1.2s | 爆裂 + 低频轰鸣 + 碎片余响 |

---

## 6. UI 音效（首批 5 个）

| 文件名 | 触发 | 时长 | 规格 |
| --- | --- | --- | --- |
| `sfx_ui_click.01.ogg` | 点击 | ≤0.15s | 极短点击，清脆 |
| `sfx_ui_confirm.01.ogg` | 确认 | ≤0.4s | 双音上行 |
| `sfx_ui_cancel.01.ogg` | 取消 | ≤0.3s | 双音下行 |
| `sfx_ui_error.01.ogg` | 错误 | ≤0.5s | 蜂鸣式不谐和音 |
| `sfx_ui_reward.01.ogg` | 获得奖励 | ≤1s | 明亮琶音，星星闪烁感 |

---

## 7. 系统音效（首批 3 个）

| 文件名 | 触发 | 时长 | 规格 |
| --- | --- | --- | --- |
| `sfx_pickup.01.ogg` | 拾取 | ≤0.3s | 上行音阶，明亮 |
| `sfx_alarm.01.ogg` | 警报 | ≤1.5s | 交替双音，紧张 |
| `sfx_star_1.ogg` | 结算 1 星 | ≤0.5s | 单音清脆 |

---

## 8. 引擎音（首批 2 个）

| 文件名 | 舰型 | 说明 |
| --- | --- | --- |
| `engine_falcon_loop.ogg` | 猎隼 | 中频轰鸣 + 高频气流，循环无缝 |
| `engine_anvil_loop.ogg` | 铁砧 | 低频轰鸣为主，更厚重 |

**提示词**：

```
[sci-fi engine|thruster] loop, layered low rumble and high airflow,
steady, seamless loop, no variation, no music
```

> 引擎音需支持动态变化（PRD §9.4：随速度与机动变化）。
> AI 生成的是静态循环，MVP 阶段用「音量随速度变化」近似，
> V0.5 再引入分层采样（idle / cruise / boost）做真正的动态。

---

## 9. 生成批次与验收

| 批次 | 内容 | 数量 | 验收标准 |
| --- | --- | --- | --- |
| A | BGM（战斗 + 结算） | 2 | 无缝循环；战斗曲不喧宾夺主 |
| B | 玩家音效 | 3 | 连续开火 10 次不刺耳 |
| C | 敌人音效 | 4 | 与玩家音在音色上可区分 |
| D | 爆炸 + UI + 系统 | 10 | 音量一致，无爆音 |
| E | 引擎音 | 2 | 循环处无咔哒声 |

**通用验收清单**：
- [ ] 峰值不超过 -3 dBFS
- [ ] 无直流偏移
- [ ] 循环点无爆音（BGM / 引擎音）
- [ ] 在 0.5 倍速播放下仍可辨识
- [ ] 与 PRD §9.1 清单条目一一对应
- [ ] 已登记到 `assets/audio/LEDGER.md`

---

## 10. 与台账的联动

生成完成后按 `assets/audio/LEDGER.md` 的格式逐条填写：

| 字段 | 填写内容 |
| --- | --- |
| 来源 | 具体 AI 工具名 + 版本 |
| 生成提示词 | 完整提示词（便于复现） |
| 授权类型 | 待确认 → 核对工具商用条款后改为「商用授权」 |
| 风险等级 | 初始「中」，核对条款后降为「低」 |
| 处理动作 | 保留 / 替换（见 §9.2.4 发布前检查） |

> **发布前必须清零**：台账中所有「待确认」条目与「中/高」风险条目
> 都要替换为采购或自制素材，或确认为低风险。检查命令：
> `npm run validate:assets`
