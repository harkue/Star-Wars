/**
 * 配置数据（自动生成，请勿手改）
 *
 * 由 tools/sync-config.ts 从 config/*.json 生成。
 * 修改数值请改 config/ 下的 JSON，然后运行 `npm run sync:config`。
 *
 * 生成时间：2026-12-14T12:59:22.252Z
 */

/** 来自 config/ships.json */
export const shipsData = {
  "ships": [
    {
      "id": "falcon",
      "name": "猎隼 Falcon",
      "role": "均衡突击",
      "armor": 100,
      "shield": 40,
      "shieldRegen": 6,
      "shieldRegenDelay": 3,
      "speed": 420,
      "turnSpeed": 12,
      "radius": 14,
      "mainGun": {
        "pellets": 2,
        "interval": 0.15,
        "damage": 7.5,
        "bulletSpeed": 900,
        "splashRadius": 0,
        "splashFactor": 0,
        "pierce": 1
      },
      "skill": {
        "id": "phase_dash",
        "name": "相位闪避",
        "cooldown": 8,
        "duration": 2.0,
        "description": "2s 无敌 + 冲刺 600 px/s",
        "params": {
          "dashSpeed": 600,
          "collisionDamage": 40
        }
      },
      "unlockText": "初始机体"
    },
    {
      "id": "anvil",
      "name": "铁砧 Anvil",
      "role": "重装炮台",
      "armor": 180,
      "shield": 80,
      "shieldRegen": 4,
      "shieldRegenDelay": 3,
      "speed": 280,
      "turnSpeed": 6,
      "radius": 18,
      "mainGun": {
        "pellets": 1,
        "interval": 0.9,
        "damage": 60,
        "bulletSpeed": 720,
        "splashRadius": 90,
        "splashFactor": 0.5,
        "pierce": 1
      },
      "skill": {
        "id": "shield_expand",
        "name": "护盾展开",
        "cooldown": 12,
        "duration": 3.0,
        "description": "3s 吸收伤害并反弹弹幕",
        "params": {
          "absorbRatio": 0.6,
          "damageReduction": 0.7,
          "reflectDamage": 15
        }
      },
      "unlockText": "通关「小行星带」"
    },
    {
      "id": "swift",
      "name": "蜂鸟 Swift",
      "role": "高速游击",
      "armor": 70,
      "shield": 25,
      "shieldRegen": 8,
      "shieldRegenDelay": 2,
      "speed": 620,
      "turnSpeed": 18,
      "radius": 12,
      "mainGun": {
        "pellets": 1,
        "interval": 0.09,
        "damage": 12,
        "bulletSpeed": 1000,
        "splashRadius": 0,
        "splashFactor": 0,
        "pierce": 1
      },
      "skill": {
        "id": "decoy",
        "name": "残影诱饵",
        "cooldown": 10,
        "duration": 4.0,
        "description": "释放诱饵吸引敌方火力",
        "params": {
          "decoyCount": 2,
          "decoyHp": 20
        }
      },
      "unlockText": "通关「金星轨道」"
    },
    {
      "id": "thor",
      "name": "雷霆 Thor",
      "role": "火力旗舰",
      "armor": 120,
      "shield": 55,
      "shieldRegen": 5,
      "shieldRegenDelay": 3,
      "speed": 300,
      "turnSpeed": 7,
      "radius": 16,
      "mainGun": {
        "pellets": 2,
        "interval": 0.15,
        "damage": 7.5,
        "bulletSpeed": 900,
        "splashRadius": 0,
        "splashFactor": 0,
        "pierce": 1
      },
      "skill": {
        "id": "missile_salvo",
        "name": "导弹齐射",
        "cooldown": 12,
        "duration": 0,
        "description": "一次释放 12 枚追踪弹",
        "params": {
          "missileCount": 12,
          "missileDamage": 25,
          "fireArcDegrees": 120,
          "missileCooldown": 6
        }
      },
      "unlockText": "通关「木星轨道」"
    },
    {
      "id": "shade",
      "name": "幽影 Shade",
      "role": "潜行突击",
      "armor": 60,
      "shield": 20,
      "shieldRegen": 10,
      "shieldRegenDelay": 2,
      "speed": 520,
      "turnSpeed": 15,
      "radius": 12,
      "mainGun": {
        "pellets": 1,
        "interval": 0.25,
        "damage": 35,
        "bulletSpeed": 1200,
        "splashRadius": 0,
        "splashFactor": 0,
        "pierce": 3
      },
      "skill": {
        "id": "phase_cloak",
        "name": "相位隐身",
        "cooldown": 14,
        "duration": 3.0,
        "description": "3s 隐形，接触即秒杀敌人",
        "params": {
          "contactDamage": 999
        }
      },
      "unlockText": "通关近域星区首关（半人马前哨）"
    },
    {
      "id": "titan",
      "name": "泰坦 Titan",
      "role": "终极堡垒",
      "armor": 260,
      "shield": 120,
      "shieldRegen": 3,
      "shieldRegenDelay": 4,
      "speed": 200,
      "turnSpeed": 4,
      "radius": 22,
      "mainGun": {
        "pellets": 2,
        "interval": 0.16,
        "damage": 9,
        "bulletSpeed": 820,
        "splashRadius": 0,
        "splashFactor": 0,
        "pierce": 1
      },
      "skill": {
        "id": "titan_wall",
        "name": "泰坦之壁",
        "cooldown": 20,
        "duration": 5.0,
        "description": "全屏护盾 5s",
        "params": {
          "absorb": 150,
          "damageReduction": 0.5
        }
      },
      "unlockText": "通关「银河旋臂」"
    }
  ]
} as const;

/** 来自 config/enemies.json */
export const enemiesData = {
  "enemies": [
    {
      "id": "scout",
      "name": "侦察兵 Scout",
      "faction": "common",
      "hp": 30,
      "shield": 0,
      "speed": 380,
      "radius": 22,
      "contactDamage": 20,
      "bulletSpeed": null,
      "bulletDamage": 0,
      "score": 100,
      "behavior": "straight_dive",
      "path": "straight_dive",
      "firePattern": "none",
      "fireCount": 0,
      "fireInterval": 0,
      "weakPoint": "engine",
      "firstAppear": "1-1",
      "assetVariant": "common"
    },
    {
      "id": "interceptor",
      "name": "拦截者 Interceptor",
      "faction": "common",
      "hp": 45,
      "shield": 0,
      "speed": 240,
      "radius": 22,
      "contactDamage": 10,
      "bulletSpeed": 320,
      "bulletDamage": 6,
      "score": 100,
      "behavior": "orbit_and_shoot",
      "path": "arc",
      "firePattern": "spread",
      "fireCount": 3,
      "fireInterval": 1.8,
      "weakPoint": "engine",
      "firstAppear": "1-1",
      "assetVariant": "common"
    },
    {
      "id": "striker",
      "name": "突击者 Striker",
      "faction": "common",
      "hp": 90,
      "shield": 0,
      "speed": 300,
      "radius": 25,
      "contactDamage": 25,
      "bulletSpeed": 400,
      "bulletDamage": 8,
      "score": 100,
      "behavior": "charge_and_shoot",
      "path": "straight_dive",
      "firePattern": "direct",
      "fireCount": 1,
      "fireInterval": 1.2,
      "weakPoint": "armor",
      "firstAppear": "1-2",
      "assetVariant": "common"
    },
    {
      "id": "turret",
      "name": "炮台 Turret",
      "faction": "common",
      "hp": 120,
      "shield": 40,
      "speed": 60,
      "radius": 28,
      "contactDamage": 15,
      "bulletSpeed": 260,
      "bulletDamage": 14,
      "score": 100,
      "behavior": "hover_and_fire",
      "path": "hover",
      "firePattern": "fan",
      "fireCount": 3,
      "fireInterval": 2.4,
      "weakPoint": "core",
      "firstAppear": "1-3",
      "assetVariant": "common"
    },
    {
      "id": "swarmling",
      "name": "蜂群机 Swarmling",
      "faction": "hive",
      "hp": 20,
      "shield": 0,
      "speed": 220,
      "radius": 18,
      "contactDamage": 8,
      "bulletSpeed": null,
      "bulletDamage": 0,
      "score": 100,
      "behavior": "swarm",
      "path": "straight_dive",
      "firePattern": "none",
      "fireCount": 0,
      "fireInterval": 0,
      "weakPoint": "hull",
      "firstAppear": "1-2",
      "assetVariant": "common"
    },
    {
      "id": "bomber",
      "name": "自爆虫 Bomber",
      "faction": "hive",
      "hp": 50,
      "shield": 0,
      "speed": 260,
      "radius": 20,
      "contactDamage": 45,
      "bulletSpeed": null,
      "bulletDamage": 0,
      "score": 100,
      "behavior": "kamikaze",
      "path": "straight_dive",
      "firePattern": "none",
      "fireCount": 0,
      "fireInterval": 0,
      "weakPoint": "hull",
      "firstAppear": "1-4",
      "assetVariant": "common"
    },
    {
      "id": "elite",
      "name": "精英护卫 Elite",
      "faction": "core",
      "hp": 400,
      "shield": 200,
      "speed": 180,
      "radius": 32,
      "contactDamage": 20,
      "bulletSpeed": 380,
      "bulletDamage": 12,
      "score": 500,
      "behavior": "elite_fan",
      "path": "arc",
      "firePattern": "fan",
      "fireCount": 5,
      "fireInterval": 2.0,
      "weakPoint": "core",
      "firstAppear": "1-4",
      "assetVariant": "core"
    },
    {
      "id": "elite_boss",
      "name": "精英中枢 Elite Nexus",
      "faction": "core",
      "hp": 1200,
      "shield": 400,
      "speed": 0,
      "radius": 40,
      "contactDamage": 26,
      "bulletSpeed": 360,
      "bulletDamage": 14,
      "score": 1500,
      "behavior": "elite_boss_sway",
      "path": "hover",
      "firePattern": "ring",
      "fireCount": 8,
      "fireInterval": 1.4,
      "weakPoint": "core",
      "firstAppear": "1-6",
      "phaseThresholds": [
        0.7,
        0.4
      ],
      "assetVariant": "core"
    },
    {
      "id": "carrier",
      "name": "无人机母舰 Carrier",
      "faction": "core",
      "hp": 800,
      "shield": 100,
      "speed": 90,
      "radius": 38,
      "contactDamage": 25,
      "bulletSpeed": 300,
      "bulletDamage": 10,
      "score": 500,
      "behavior": "summon",
      "path": "hover",
      "firePattern": "direct",
      "fireCount": 1,
      "fireInterval": 2.6,
      "weakPoint": "core",
      "firstAppear": "1-7",
      "assetVariant": "core"
    },
    {
      "id": "phantom",
      "name": "隐形渗透者 Phantom",
      "faction": "core",
      "hp": 120,
      "shield": 0,
      "speed": 450,
      "radius": 24,
      "contactDamage": 60,
      "bulletSpeed": null,
      "bulletDamage": 0,
      "score": 500,
      "behavior": "stealth",
      "path": "flank",
      "firePattern": "none",
      "fireCount": 0,
      "fireInterval": 0,
      "weakPoint": "hull",
      "firstAppear": "1-7",
      "assetVariant": "core"
    },
    {
      "id": "devourer",
      "name": "虚空吞噬者 Devourer",
      "faction": "void",
      "hp": 600,
      "shield": 300,
      "speed": 140,
      "radius": 36,
      "contactDamage": 25,
      "bulletSpeed": 340,
      "bulletDamage": 14,
      "score": 500,
      "behavior": "devour",
      "path": "hover",
      "firePattern": "ring",
      "fireCount": 12,
      "fireInterval": 3.0,
      "weakPoint": "core",
      "firstAppear": "void-1",
      "assetVariant": "void"
    },
    {
      "id": "warper",
      "name": "跃迁者 Warper",
      "faction": "void",
      "hp": 180,
      "shield": 0,
      "speed": 500,
      "radius": 26,
      "contactDamage": 35,
      "bulletSpeed": 420,
      "bulletDamage": 12,
      "score": 500,
      "behavior": "warp",
      "path": "flank",
      "firePattern": "direct",
      "fireCount": 2,
      "fireInterval": 1.5,
      "weakPoint": "engine",
      "firstAppear": "void-1",
      "assetVariant": "common"
    },
    {
      "id": "ripper",
      "name": "撕裂者 Ripper",
      "faction": "void",
      "hp": 110,
      "shield": 0,
      "speed": 460,
      "radius": 24,
      "contactDamage": 30,
      "bulletSpeed": 520,
      "bulletDamage": 12,
      "score": 300,
      "behavior": "charge_and_shoot",
      "path": "straight_dive",
      "firePattern": "direct",
      "fireCount": 1,
      "fireInterval": 1.1,
      "weakPoint": "hull",
      "firstAppear": "void-2",
      "assetVariant": "void"
    },
    {
      "id": "echo",
      "name": "回声 Echo",
      "faction": "void",
      "hp": 160,
      "shield": 0,
      "speed": 320,
      "radius": 26,
      "contactDamage": 22,
      "bulletSpeed": 420,
      "bulletDamage": 10,
      "score": 420,
      "behavior": "echo_split",
      "path": "arc",
      "firePattern": "direct",
      "fireCount": 1,
      "fireInterval": 1.5,
      "weakPoint": "core",
      "firstAppear": "beyond-2",
      "assetVariant": "void"
    },
    {
      "id": "echo_shard",
      "name": "回声碎片 Echo Shard",
      "faction": "void",
      "hp": 45,
      "shield": 0,
      "speed": 440,
      "radius": 16,
      "contactDamage": 16,
      "bulletSpeed": null,
      "bulletDamage": 0,
      "score": 80,
      "behavior": "swarm",
      "path": "flank",
      "firePattern": "none",
      "fireCount": 0,
      "fireInterval": 0,
      "weakPoint": "hull",
      "firstAppear": "beyond-2",
      "assetVariant": "void"
    },
    {
      "id": "warpless",
      "name": "寂灭者 Warpless",
      "faction": "void",
      "hp": 240,
      "shield": 0,
      "speed": 520,
      "radius": 30,
      "contactDamage": 38,
      "bulletSpeed": null,
      "bulletDamage": 0,
      "score": 480,
      "behavior": "silent_charge",
      "path": "straight_dive",
      "firePattern": "none",
      "fireCount": 0,
      "fireInterval": 0,
      "weakPoint": "armor",
      "firstAppear": "beyond-3",
      "assetVariant": "void"
    }
  ],
  "bosses": [
    {
      "id": "seraph",
      "name": "母巢 Seraph",
      "faction": "hive",
      "hp": 3500,
      "phaseThresholds": [
        0.7,
        0.4
      ],
      "pattern": "扇形 8 发，弹速 280，间隔 1.2s",
      "mechanics": "每 6 s 产出 2 只蜂群机；弱点在腹部（需绕后，命中倍率 ×2）",
      "stageId": "1-5",
      "weakPoint": "core",
      "assetVariant": "hive"
    },
    {
      "id": "magmion",
      "name": "熔岩巨人 Magmion",
      "faction": "core",
      "hp": 3850,
      "phaseThresholds": [
        0.7,
        0.4
      ],
      "pattern": "落石 3 发（抛物线，伤害 18）+ 环形 12 发",
      "mechanics": "背部散热口为弱点，命中倍率 ×2；落地冲击波有 0.8 s 预警",
      "stageId": "1-8",
      "weakPoint": "armor",
      "assetVariant": "hive"
    },
    {
      "id": "archon",
      "name": "机械泰坦 Archon",
      "faction": "core",
      "hp": 5500,
      "phaseThresholds": [
        0.75,
        0.5,
        0.25
      ],
      "pattern": "环绕激光炮塔 4 座（持续扫射）",
      "mechanics": "三层护盾节点需逐个击破，节点 HP 400，击破后全屏弹幕 0.6 s 预警",
      "stageId": "near-3",
      "weakPoint": "core",
      "assetVariant": "hive"
    },
    {
      "id": "nyx",
      "name": "噬星者 Nyx",
      "faction": "void",
      "hp": 2500,
      "phaseThresholds": [
        0.7,
        0.4
      ],
      "pattern": "黑洞弹幕（螺旋 16 发）+ 空间吞噬",
      "mechanics": "玩家被吸入时持续掉血，需反向冲刺挣脱",
      "stageId": "galaxy-3",
      "weakPoint": "core",
      "assetVariant": "hive"
    },
    {
      "id": "omega",
      "name": "终焉造物 Omega",
      "faction": "void",
      "hp": 11050,
      "phaseThresholds": [
        0.75,
        0.5,
        0.25
      ],
      "pattern": "召唤 + 激光 + 护盾全机制混合",
      "mechanics": "每阶段新增一种机制，阶段切换有 1 s 无敌 + 演出",
      "stageId": "void-8",
      "weakPoint": "core",
      "assetVariant": "hive"
    },
    {
      "id": "abyss",
      "name": "界外之主 Abyss",
      "faction": "void",
      "hp": 10000,
      "phaseThresholds": [
        0.75,
        0.5,
        0.25
      ],
      "pattern": "螺旋环弹 + 裂缝齐射 + 虚空裂隙分裂体",
      "mechanics": "每阶段新增一种机制，阶段切换 1s 无敌 + 演出；阶段 3 召唤回声分裂体",
      "stageId": "beyond-8",
      "weakPoint": "core",
      "assetVariant": "void"
    }
  ]
} as const;

/** 来自 config/stages.json */
export const stagesData = {
  "stages": [
    {
      "id": "1-1",
      "name": "金星轨道",
      "region": "solar",
      "objective": {
        "type": "exterminate",
        "params": {}
      },
      "difficultyKey": "solar_1_2",
      "backgroundLocation": "venus",
      "hasBoss": false,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 6,
              "interval": 2.4,
              "path": "straight_dive",
              "enemyType": "scout"
            },
            {
              "delay": 2,
              "count": 6,
              "interval": 2.4,
              "path": "arc",
              "enemyType": "interceptor"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 7,
              "interval": 2.25,
              "path": "straight_dive",
              "enemyType": "scout"
            },
            {
              "delay": 2,
              "count": 7,
              "interval": 2.25,
              "path": "arc",
              "enemyType": "interceptor"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "time_under",
          "value": 120
        },
        {
          "type": "graze_over",
          "value": 20
        }
      ]
    },
    {
      "id": "1-2",
      "name": "硫化物云",
      "region": "solar",
      "objective": {
        "type": "exterminate",
        "params": {}
      },
      "difficultyKey": "solar_1_2",
      "backgroundLocation": "venus",
      "hasBoss": false,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 10,
              "interval": 1.8,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 2,
              "count": 7,
              "interval": 2.1,
              "path": "straight_dive",
              "enemyType": "striker"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 12,
              "interval": 1.65,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 2,
              "count": 8,
              "interval": 1.95,
              "path": "straight_dive",
              "enemyType": "striker"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 11,
              "interval": 1.65,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 2,
              "count": 7,
              "interval": 1.95,
              "path": "straight_dive",
              "enemyType": "striker"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "time_under",
          "value": 130
        },
        {
          "type": "graze_over",
          "value": 25
        }
      ]
    },
    {
      "id": "1-3",
      "name": "陨石走廊",
      "region": "solar",
      "objective": {
        "type": "traverse",
        "params": {
          "corridorInterval": 0.4,
          "corridorLanes": 6,
          "segments": 16,
          "corridorTopY": 60,
          "ambushRadius": 300
        }
      },
      "difficultyKey": "solar_traverse",
      "backgroundLocation": "asteroid",
      "hasBoss": false,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0,
              "count": 8,
              "interval": 0.5,
              "path": "straight_dive",
              "enemyType": "scout"
            },
            {
              "delay": 0.6,
              "count": 8,
              "interval": 0.5,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 1.2,
              "count": 4,
              "interval": 0.7,
              "path": "hover",
              "enemyType": "turret"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0,
              "count": 10,
              "interval": 0.45,
              "path": "straight_dive",
              "enemyType": "scout"
            },
            {
              "delay": 0.4,
              "count": 10,
              "interval": 0.45,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 0.9,
              "count": 6,
              "interval": 0.6,
              "path": "hover",
              "enemyType": "turret"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "graze_over",
          "value": 30
        },
        {
          "type": "graze_over",
          "value": 60
        }
      ]
    },
    {
      "id": "1-4",
      "name": "蜂巢母体",
      "region": "solar",
      "objective": {
        "type": "exterminate",
        "params": {}
      },
      "difficultyKey": "solar_3_4",
      "backgroundLocation": "asteroid",
      "hasBoss": false,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 11,
              "interval": 1.8,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 2,
              "count": 8,
              "interval": 2.1,
              "path": "straight_dive",
              "enemyType": "striker"
            }
          ]
        },
        {
          "kind": "elite",
          "entries": [
            {
              "delay": 0.6,
              "count": 3,
              "interval": 3.9,
              "path": "arc",
              "enemyType": "elite"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "time_under",
          "value": 130
        },
        {
          "type": "graze_over",
          "value": 30
        }
      ]
    },
    {
      "id": "1-5",
      "name": "小行星带",
      "region": "solar",
      "objective": {
        "type": "exterminate",
        "params": {}
      },
      "difficultyKey": "boss_1_5",
      "backgroundLocation": "asteroid",
      "hasBoss": true,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 10,
              "interval": 1.1,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 2,
              "count": 8,
              "interval": 1.3,
              "path": "straight_dive",
              "enemyType": "striker"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 12,
              "interval": 1,
              "path": "straight_dive",
              "enemyType": "swarmling"
            }
          ]
        },
        {
          "kind": "boss",
          "entries": [
            {
              "delay": 0.6,
              "count": 1,
              "interval": 0,
              "path": "hover",
              "enemyType": "boss"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "time_under",
          "value": 90
        },
        {
          "type": "graze_over",
          "value": 30
        }
      ]
    },
    {
      "id": "1-6",
      "name": "轨道钻探",
      "region": "solar",
      "objective": {
        "type": "escort",
        "params": {
          "escortHp": 400,
          "escortShield": 150,
          "escortSpeed": 140,
          "checkpoints": 4,
          "targetAttackProb": 0.4
        }
      },
      "difficultyKey": "solar_escort",
      "backgroundLocation": "jupiter",
      "hasBoss": false,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 10,
              "interval": 2.1,
              "path": "straight_dive",
              "enemyType": "scout"
            },
            {
              "delay": 2,
              "count": 10,
              "interval": 1.8,
              "path": "straight_dive",
              "enemyType": "swarmling"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 11,
              "interval": 1.95,
              "path": "straight_dive",
              "enemyType": "scout"
            },
            {
              "delay": 2,
              "count": 11,
              "interval": 1.65,
              "path": "straight_dive",
              "enemyType": "swarmling"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 12,
              "interval": 1.8,
              "path": "straight_dive",
              "enemyType": "scout"
            },
            {
              "delay": 2,
              "count": 10,
              "interval": 1.65,
              "path": "straight_dive",
              "enemyType": "swarmling"
            }
          ]
        },
        {
          "kind": "elite",
          "entries": [
            {
              "delay": 0.8,
              "count": 1,
              "interval": 0,
              "path": "hover",
              "enemyType": "elite_boss"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "escort_hp_above",
          "value": 0.6
        },
        {
          "type": "escort_hp_above",
          "value": 0.9
        }
      ]
    },
    {
      "id": "1-7",
      "name": "木星引力井",
      "region": "solar",
      "objective": {
        "type": "exterminate",
        "params": {}
      },
      "difficultyKey": "solar_6_7",
      "backgroundLocation": "jupiter",
      "hasBoss": false,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 11,
              "interval": 1.95,
              "path": "straight_dive",
              "enemyType": "striker"
            },
            {
              "delay": 2,
              "count": 8,
              "interval": 2.4,
              "path": "hover",
              "enemyType": "turret"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 12,
              "interval": 1.8,
              "path": "straight_dive",
              "enemyType": "striker"
            },
            {
              "delay": 2,
              "count": 10,
              "interval": 2.25,
              "path": "hover",
              "enemyType": "turret"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 13,
              "interval": 1.8,
              "path": "straight_dive",
              "enemyType": "striker"
            },
            {
              "delay": 2,
              "count": 10,
              "interval": 2.25,
              "path": "hover",
              "enemyType": "turret"
            }
          ]
        },
        {
          "kind": "elite",
          "entries": [
            {
              "delay": 0.8,
              "count": 1,
              "interval": 0,
              "path": "hover",
              "enemyType": "elite_boss"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "time_under",
          "value": 140
        },
        {
          "type": "graze_over",
          "value": 35
        }
      ]
    },
    {
      "id": "1-8",
      "name": "巨行星之怒",
      "region": "solar",
      "objective": {
        "type": "exterminate",
        "params": {}
      },
      "difficultyKey": "boss_1_8",
      "backgroundLocation": "jupiter",
      "hasBoss": true,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 9,
              "interval": 1.3,
              "path": "straight_dive",
              "enemyType": "striker"
            },
            {
              "delay": 2,
              "count": 8,
              "interval": 1.2,
              "path": "straight_dive",
              "enemyType": "swarmling"
            }
          ]
        },
        {
          "kind": "elite",
          "entries": [
            {
              "delay": 0.6,
              "count": 3,
              "interval": 2.6,
              "path": "arc",
              "enemyType": "elite"
            }
          ]
        },
        {
          "kind": "boss",
          "entries": [
            {
              "delay": 0.6,
              "count": 1,
              "interval": 0,
              "path": "hover",
              "enemyType": "boss"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "time_under",
          "value": 95
        },
        {
          "type": "graze_over",
          "value": 35
        }
      ]
    },
    {
      "id": "1-9",
      "name": "海王星边境",
      "region": "solar",
      "objective": {
        "type": "hold",
        "params": {
          "outpostHp": 500,
          "outpostShield": 200,
          "targetAttackProb": 0.6,
          "waves": 5
        }
      },
      "difficultyKey": "solar_9_10",
      "backgroundLocation": "neptune",
      "hasBoss": false,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 5,
              "interval": 1.62,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 2,
              "count": 4,
              "interval": 1.89,
              "path": "straight_dive",
              "enemyType": "striker"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 6,
              "interval": 1.49,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 2,
              "count": 4,
              "interval": 1.76,
              "path": "straight_dive",
              "enemyType": "striker"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 4,
              "interval": 2.03,
              "path": "hover",
              "enemyType": "turret"
            },
            {
              "delay": 2,
              "count": 4,
              "interval": 1.76,
              "path": "straight_dive",
              "enemyType": "striker"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 6,
              "interval": 1.49,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 2,
              "count": 4,
              "interval": 1.76,
              "path": "straight_dive",
              "enemyType": "striker"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 6,
              "interval": 1.62,
              "path": "straight_dive",
              "enemyType": "striker"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "outpost_hp_above",
          "value": 0.5
        },
        {
          "type": "outpost_hp_above",
          "value": 0.85
        }
      ]
    },
    {
      "id": "1-10",
      "name": "深空之门",
      "region": "solar",
      "objective": {
        "type": "extract",
        "params": {
          "timeLimit": 120,
          "eliteKillTimeBonus": 5,
          "windPushSpeed": 60,
          "segments": 16,
          "corridorTopY": 40,
          "gateRadius": 220,
          "ambushRadius": 520,
          "corridorInterval": 0.5,
          "corridorLanes": 5,
          "extractZoneY": 40
        }
      },
      "difficultyKey": "solar_extract",
      "backgroundLocation": "neptune",
      "hasBoss": false,
      "timeLimit": 120,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0,
              "count": 10,
              "interval": 0.4,
              "path": "straight_dive",
              "enemyType": "scout"
            },
            {
              "delay": 0.5,
              "count": 8,
              "interval": 0.4,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 1,
              "count": 6,
              "interval": 0.45,
              "path": "side_cut",
              "enemyType": "interceptor"
            }
          ]
        },
        {
          "kind": "elite",
          "entries": [
            {
              "delay": 0.8,
              "count": 3,
              "interval": 1.6,
              "path": "arc",
              "enemyType": "elite"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0,
              "count": 12,
              "interval": 0.35,
              "path": "straight_dive",
              "enemyType": "scout"
            },
            {
              "delay": 0.4,
              "count": 10,
              "interval": 0.35,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 0.8,
              "count": 8,
              "interval": 0.4,
              "path": "side_cut",
              "enemyType": "interceptor"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "time_remaining_over",
          "value": 20
        },
        {
          "type": "time_remaining_over",
          "value": 40
        }
      ]
    },
    {
      "id": "near-1",
      "name": "半人马前哨",
      "region": "near",
      "objective": {
        "type": "exterminate",
        "params": {}
      },
      "difficultyKey": "near_1",
      "backgroundLocation": "centauri",
      "hasBoss": false,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 10,
              "interval": 1.8,
              "path": "straight_dive",
              "enemyType": "scout"
            },
            {
              "delay": 2,
              "count": 6,
              "interval": 2.6,
              "path": "straight_dive",
              "enemyType": "bomber"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 8,
              "interval": 2.2,
              "path": "arc",
              "enemyType": "interceptor"
            },
            {
              "delay": 2,
              "count": 10,
              "interval": 2,
              "path": "straight_dive",
              "enemyType": "scout"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 8,
              "interval": 1.8,
              "path": "straight_dive",
              "enemyType": "bomber"
            },
            {
              "delay": 2,
              "count": 8,
              "interval": 2.2,
              "path": "arc",
              "enemyType": "interceptor"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "time_under",
          "value": 150
        },
        {
          "type": "graze_over",
          "value": 45
        }
      ]
    },
    {
      "id": "near-2",
      "name": "耀斑穿越",
      "region": "near",
      "objective": {
        "type": "traverse",
        "params": {
          "corridorInterval": 0.4,
          "corridorLanes": 6,
          "segments": 26,
          "corridorTopY": 25,
          "ambushRadius": 340
        }
      },
      "difficultyKey": "near_2",
      "backgroundLocation": "centauri",
      "hasBoss": false,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0,
              "count": 10,
              "interval": 0.5,
              "path": "straight_dive",
              "enemyType": "scout"
            },
            {
              "delay": 0.6,
              "count": 10,
              "interval": 0.5,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 1.2,
              "count": 5,
              "interval": 0.8,
              "path": "hover",
              "enemyType": "turret"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0,
              "count": 12,
              "interval": 0.45,
              "path": "straight_dive",
              "enemyType": "scout"
            },
            {
              "delay": 0.5,
              "count": 12,
              "interval": 0.45,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 1,
              "count": 6,
              "interval": 0.75,
              "path": "hover",
              "enemyType": "turret"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "graze_over",
          "value": 50
        },
        {
          "type": "graze_over",
          "value": 85
        }
      ]
    },
    {
      "id": "near-3",
      "name": "机械泰坦",
      "region": "near",
      "objective": {
        "type": "exterminate",
        "params": {}
      },
      "difficultyKey": "near_3",
      "backgroundLocation": "cygnus",
      "hasBoss": true,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 12,
              "interval": 1,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 2,
              "count": 10,
              "interval": 1.2,
              "path": "straight_dive",
              "enemyType": "striker"
            }
          ]
        },
        {
          "kind": "elite",
          "entries": [
            {
              "delay": 0.6,
              "count": 3,
              "interval": 2.4,
              "path": "arc",
              "enemyType": "elite"
            }
          ]
        },
        {
          "kind": "boss",
          "entries": [
            {
              "delay": 0.6,
              "count": 1,
              "interval": 0,
              "path": "hover",
              "enemyType": "boss"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "time_under",
          "value": 100
        },
        {
          "type": "graze_over",
          "value": 40
        }
      ]
    },
    {
      "id": "near-4",
      "name": "冰雾护航",
      "region": "near",
      "objective": {
        "type": "escort",
        "params": {
          "escortHp": 600,
          "escortShield": 250,
          "escortSpeed": 110,
          "checkpoints": 5,
          "targetAttackProb": 0.5
        }
      },
      "difficultyKey": "near_4",
      "backgroundLocation": "cygnus",
      "hasBoss": false,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 10,
              "interval": 2,
              "path": "straight_dive",
              "enemyType": "scout"
            },
            {
              "delay": 2,
              "count": 8,
              "interval": 2.1,
              "path": "straight_dive",
              "enemyType": "swarmling"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 8,
              "interval": 2,
              "path": "straight_dive",
              "enemyType": "striker"
            },
            {
              "delay": 2,
              "count": 3,
              "interval": 2.6,
              "path": "straight_dive",
              "enemyType": "bomber"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 2,
              "interval": 2.8,
              "path": "flank",
              "enemyType": "phantom"
            },
            {
              "delay": 2,
              "count": 10,
              "interval": 1.9,
              "path": "straight_dive",
              "enemyType": "scout"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "escort_hp_above",
          "value": 0.6
        },
        {
          "type": "escort_hp_above",
          "value": 0.9
        }
      ]
    },
    {
      "id": "near-5",
      "name": "星门残骸",
      "region": "near",
      "objective": {
        "type": "exterminate",
        "params": {}
      },
      "difficultyKey": "near_5",
      "backgroundLocation": "cygnus",
      "hasBoss": false,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 10,
              "interval": 1.5,
              "path": "straight_dive",
              "enemyType": "bomber"
            },
            {
              "delay": 2,
              "count": 6,
              "interval": 2,
              "path": "flank",
              "enemyType": "phantom"
            }
          ]
        },
        {
          "kind": "elite",
          "entries": [
            {
              "delay": 0.6,
              "count": 2,
              "interval": 3,
              "path": "hover",
              "enemyType": "carrier"
            },
            {
              "delay": 2,
              "count": 3,
              "interval": 2.8,
              "path": "arc",
              "enemyType": "elite"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 8,
              "interval": 1.9,
              "path": "hover",
              "enemyType": "turret"
            },
            {
              "delay": 2,
              "count": 12,
              "interval": 1.6,
              "path": "straight_dive",
              "enemyType": "striker"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "time_under",
          "value": 150
        },
        {
          "type": "graze_over",
          "value": 50
        }
      ]
    },
    {
      "id": "near-6",
      "name": "X 射线据点",
      "region": "near",
      "objective": {
        "type": "hold",
        "params": {
          "outpostHp": 800,
          "outpostShield": 350,
          "targetAttackProb": 0.6,
          "waves": 5
        }
      },
      "difficultyKey": "near_6",
      "backgroundLocation": "cygnus",
      "hasBoss": false,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 8,
              "interval": 1.55,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 2,
              "count": 5,
              "interval": 2.1,
              "path": "straight_dive",
              "enemyType": "striker"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 5,
              "interval": 2.1,
              "path": "straight_dive",
              "enemyType": "bomber"
            },
            {
              "delay": 2,
              "count": 6,
              "interval": 2,
              "path": "arc",
              "enemyType": "interceptor"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 5,
              "interval": 2.1,
              "path": "hover",
              "enemyType": "turret"
            },
            {
              "delay": 2,
              "count": 6,
              "interval": 1.85,
              "path": "straight_dive",
              "enemyType": "striker"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 8,
              "interval": 1.5,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 2,
              "count": 2,
              "interval": 2.8,
              "path": "flank",
              "enemyType": "phantom"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 8,
              "interval": 1.7,
              "path": "straight_dive",
              "enemyType": "striker"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "outpost_hp_above",
          "value": 0.6
        },
        {
          "type": "outpost_hp_above",
          "value": 0.9
        }
      ]
    },
    {
      "id": "near-7",
      "name": "猎户尘幕",
      "region": "near",
      "objective": {
        "type": "traverse",
        "params": {
          "corridorInterval": 0.45,
          "corridorLanes": 6,
          "segments": 24,
          "corridorTopY": 20,
          "ambushRadius": 360
        }
      },
      "difficultyKey": "near_7",
      "backgroundLocation": "orion",
      "hasBoss": false,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0,
              "count": 12,
              "interval": 0.45,
              "path": "straight_dive",
              "enemyType": "scout"
            },
            {
              "delay": 0.5,
              "count": 10,
              "interval": 0.45,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 1,
              "count": 2,
              "interval": 0.9,
              "path": "hover",
              "enemyType": "turret"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0,
              "count": 12,
              "interval": 0.45,
              "path": "straight_dive",
              "enemyType": "scout"
            },
            {
              "delay": 0.5,
              "count": 12,
              "interval": 0.45,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 1,
              "count": 3,
              "interval": 0.9,
              "path": "hover",
              "enemyType": "turret"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0,
              "count": 6,
              "interval": 0.7,
              "path": "straight_dive",
              "enemyType": "bomber"
            },
            {
              "delay": 0.6,
              "count": 4,
              "interval": 0.7,
              "path": "flank",
              "enemyType": "phantom"
            },
            {
              "delay": 1.2,
              "count": 3,
              "interval": 0.9,
              "path": "hover",
              "enemyType": "turret"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "graze_over",
          "value": 60
        },
        {
          "type": "graze_over",
          "value": 100
        }
      ]
    },
    {
      "id": "near-8",
      "name": "跃迁伏击",
      "region": "near",
      "objective": {
        "type": "extract",
        "params": {
          "timeLimit": 90,
          "eliteKillTimeBonus": 5,
          "windPushSpeed": 65,
          "segments": 16,
          "corridorTopY": 40,
          "gateRadius": 220,
          "ambushRadius": 420,
          "corridorInterval": 0.5,
          "corridorLanes": 5,
          "extractZoneY": 40
        }
      },
      "difficultyKey": "near_8",
      "backgroundLocation": "orion",
      "hasBoss": false,
      "timeLimit": 90,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0,
              "count": 12,
              "interval": 0.45,
              "path": "straight_dive",
              "enemyType": "scout"
            },
            {
              "delay": 0.5,
              "count": 10,
              "interval": 0.45,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 1,
              "count": 6,
              "interval": 0.55,
              "path": "side_cut",
              "enemyType": "interceptor"
            }
          ]
        },
        {
          "kind": "elite",
          "entries": [
            {
              "delay": 0.8,
              "count": 3,
              "interval": 2,
              "path": "arc",
              "enemyType": "elite"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0,
              "count": 14,
              "interval": 0.4,
              "path": "straight_dive",
              "enemyType": "scout"
            },
            {
              "delay": 0.4,
              "count": 12,
              "interval": 0.4,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 0.8,
              "count": 8,
              "interval": 0.5,
              "path": "side_cut",
              "enemyType": "interceptor"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "time_remaining_over",
          "value": 20
        },
        {
          "type": "time_remaining_over",
          "value": 40
        }
      ]
    },
    {
      "id": "near-9",
      "name": "旋臂终站",
      "region": "near",
      "objective": {
        "type": "exterminate",
        "params": {}
      },
      "difficultyKey": "near_9",
      "backgroundLocation": "orion",
      "hasBoss": false,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 8,
              "interval": 1.8,
              "path": "straight_dive",
              "enemyType": "bomber"
            },
            {
              "delay": 2,
              "count": 10,
              "interval": 1.8,
              "path": "straight_dive",
              "enemyType": "striker"
            }
          ]
        },
        {
          "kind": "elite",
          "entries": [
            {
              "delay": 0.6,
              "count": 2,
              "interval": 3,
              "path": "flank",
              "enemyType": "phantom"
            },
            {
              "delay": 2,
              "count": 2,
              "interval": 3.2,
              "path": "hover",
              "enemyType": "carrier"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 5,
              "interval": 2.1,
              "path": "hover",
              "enemyType": "turret"
            },
            {
              "delay": 2,
              "count": 10,
              "interval": 1.7,
              "path": "straight_dive",
              "enemyType": "striker"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 10,
              "interval": 2.2,
              "path": "straight_dive",
              "enemyType": "scout"
            },
            {
              "delay": 2,
              "count": 8,
              "interval": 2.2,
              "path": "straight_dive",
              "enemyType": "swarmling"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "time_under",
          "value": 160
        },
        {
          "type": "graze_over",
          "value": 70
        }
      ]
    },
    {
      "id": "galaxy-1",
      "name": "仙女座边境",
      "region": "galaxy",
      "objective": {
        "type": "exterminate",
        "params": {}
      },
      "difficultyKey": "galaxy_1",
      "backgroundLocation": "centauri",
      "hasBoss": false,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 10,
              "interval": 1.8,
              "path": "straight_dive",
              "enemyType": "scout"
            },
            {
              "delay": 2,
              "count": 8,
              "interval": 1.8,
              "path": "straight_dive",
              "enemyType": "bomber"
            },
            {
              "delay": 2,
              "count": 8,
              "interval": 2.2,
              "path": "arc",
              "enemyType": "interceptor"
            }
          ]
        },
        {
          "kind": "elite",
          "entries": [
            {
              "delay": 0.6,
              "count": 2,
              "interval": 3,
              "path": "arc",
              "enemyType": "elite"
            },
            {
              "delay": 2,
              "count": 2,
              "interval": 3,
              "path": "hover",
              "enemyType": "carrier"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 10,
              "interval": 1.7,
              "path": "straight_dive",
              "enemyType": "striker"
            },
            {
              "delay": 2,
              "count": 8,
              "interval": 2,
              "path": "straight_dive",
              "enemyType": "swarmling"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "time_under",
          "value": 160
        },
        {
          "type": "graze_over",
          "value": 60
        }
      ]
    },
    {
      "id": "galaxy-2",
      "name": "猎户星云",
      "region": "galaxy",
      "objective": {
        "type": "traverse",
        "params": {
          "corridorInterval": 0.42,
          "corridorLanes": 6,
          "segments": 26,
          "corridorTopY": 25,
          "ambushRadius": 350
        }
      },
      "difficultyKey": "galaxy_2",
      "backgroundLocation": "orion",
      "hasBoss": false,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0,
              "count": 10,
              "interval": 0.5,
              "path": "straight_dive",
              "enemyType": "scout"
            },
            {
              "delay": 0.6,
              "count": 10,
              "interval": 0.5,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 1.2,
              "count": 5,
              "interval": 0.8,
              "path": "hover",
              "enemyType": "turret"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0,
              "count": 12,
              "interval": 0.45,
              "path": "straight_dive",
              "enemyType": "scout"
            },
            {
              "delay": 0.5,
              "count": 12,
              "interval": 0.45,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 1,
              "count": 6,
              "interval": 0.75,
              "path": "hover",
              "enemyType": "turret"
            }
          ]
        },
        {
          "kind": "elite",
          "entries": [
            {
              "delay": 0.8,
              "count": 1,
              "interval": 0,
              "path": "hover",
              "enemyType": "elite_boss"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "graze_over",
          "value": 55
        },
        {
          "type": "graze_over",
          "value": 90
        }
      ]
    },
    {
      "id": "galaxy-3",
      "name": "星门守卫",
      "region": "galaxy",
      "objective": {
        "type": "exterminate",
        "params": {}
      },
      "difficultyKey": "galaxy_3",
      "backgroundLocation": "centauri",
      "hasBoss": true,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 12,
              "interval": 1.2,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 2,
              "count": 10,
              "interval": 1.5,
              "path": "straight_dive",
              "enemyType": "striker"
            }
          ]
        },
        {
          "kind": "elite",
          "entries": [
            {
              "delay": 0.6,
              "count": 3,
              "interval": 2.4,
              "path": "arc",
              "enemyType": "elite"
            },
            {
              "delay": 2,
              "count": 2,
              "interval": 3,
              "path": "flank",
              "enemyType": "phantom"
            }
          ]
        },
        {
          "kind": "boss",
          "entries": [
            {
              "delay": 0.6,
              "count": 1,
              "interval": 0,
              "path": "hover",
              "enemyType": "boss"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "time_under",
          "value": 120
        },
        {
          "type": "graze_over",
          "value": 45
        }
      ]
    },
    {
      "id": "galaxy-4",
      "name": "双星轨道",
      "region": "galaxy",
      "objective": {
        "type": "escort",
        "params": {
          "escortHp": 700,
          "escortShield": 300,
          "escortSpeed": 105,
          "checkpoints": 5,
          "targetAttackProb": 0.55
        }
      },
      "difficultyKey": "galaxy_4",
      "backgroundLocation": "cygnus",
      "hasBoss": false,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 10,
              "interval": 1.9,
              "path": "straight_dive",
              "enemyType": "scout"
            },
            {
              "delay": 2,
              "count": 10,
              "interval": 1.9,
              "path": "straight_dive",
              "enemyType": "swarmling"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 8,
              "interval": 2,
              "path": "straight_dive",
              "enemyType": "striker"
            },
            {
              "delay": 2,
              "count": 4,
              "interval": 2.4,
              "path": "straight_dive",
              "enemyType": "bomber"
            }
          ]
        },
        {
          "kind": "elite",
          "entries": [
            {
              "delay": 0.6,
              "count": 2,
              "interval": 2.8,
              "path": "flank",
              "enemyType": "phantom"
            },
            {
              "delay": 2,
              "count": 10,
              "interval": 1.8,
              "path": "straight_dive",
              "enemyType": "scout"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "escort_hp_above",
          "value": 0.6
        },
        {
          "type": "escort_hp_above",
          "value": 0.9
        }
      ]
    },
    {
      "id": "galaxy-5",
      "name": "脉冲风暴",
      "region": "galaxy",
      "objective": {
        "type": "exterminate",
        "params": {}
      },
      "difficultyKey": "galaxy_5",
      "backgroundLocation": "cygnus",
      "hasBoss": false,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 10,
              "interval": 1.6,
              "path": "straight_dive",
              "enemyType": "bomber"
            },
            {
              "delay": 2,
              "count": 6,
              "interval": 2,
              "path": "flank",
              "enemyType": "phantom"
            }
          ]
        },
        {
          "kind": "elite",
          "entries": [
            {
              "delay": 0.6,
              "count": 2,
              "interval": 3,
              "path": "hover",
              "enemyType": "carrier"
            },
            {
              "delay": 2,
              "count": 3,
              "interval": 2.8,
              "path": "arc",
              "enemyType": "elite"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 8,
              "interval": 1.9,
              "path": "hover",
              "enemyType": "turret"
            },
            {
              "delay": 2,
              "count": 12,
              "interval": 1.5,
              "path": "straight_dive",
              "enemyType": "striker"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "time_under",
          "value": 155
        },
        {
          "type": "graze_over",
          "value": 55
        }
      ]
    },
    {
      "id": "galaxy-6",
      "name": "深空信标",
      "region": "galaxy",
      "objective": {
        "type": "hold",
        "params": {
          "outpostHp": 900,
          "outpostShield": 400,
          "targetAttackProb": 0.65,
          "waves": 5
        }
      },
      "difficultyKey": "galaxy_6",
      "backgroundLocation": "cygnus",
      "hasBoss": false,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 8,
              "interval": 1.5,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 2,
              "count": 5,
              "interval": 2.1,
              "path": "straight_dive",
              "enemyType": "striker"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 5,
              "interval": 2.1,
              "path": "straight_dive",
              "enemyType": "bomber"
            },
            {
              "delay": 2,
              "count": 6,
              "interval": 2,
              "path": "arc",
              "enemyType": "interceptor"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 5,
              "interval": 2.1,
              "path": "hover",
              "enemyType": "turret"
            },
            {
              "delay": 2,
              "count": 6,
              "interval": 1.8,
              "path": "straight_dive",
              "enemyType": "striker"
            }
          ]
        },
        {
          "kind": "elite",
          "entries": [
            {
              "delay": 0.6,
              "count": 3,
              "interval": 2.6,
              "path": "arc",
              "enemyType": "elite"
            },
            {
              "delay": 2,
              "count": 2,
              "interval": 3,
              "path": "flank",
              "enemyType": "phantom"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 8,
              "interval": 1.7,
              "path": "straight_dive",
              "enemyType": "striker"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "outpost_hp_above",
          "value": 0.6
        },
        {
          "type": "outpost_hp_above",
          "value": 0.9
        }
      ]
    },
    {
      "id": "galaxy-7",
      "name": "超新星走廊",
      "region": "galaxy",
      "objective": {
        "type": "traverse",
        "params": {
          "corridorInterval": 0.4,
          "corridorLanes": 6,
          "segments": 28,
          "corridorTopY": 20,
          "ambushRadius": 380
        }
      },
      "difficultyKey": "galaxy_7",
      "backgroundLocation": "orion",
      "hasBoss": false,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0,
              "count": 12,
              "interval": 0.45,
              "path": "straight_dive",
              "enemyType": "scout"
            },
            {
              "delay": 0.5,
              "count": 10,
              "interval": 0.45,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 1,
              "count": 6,
              "interval": 0.55,
              "path": "side_cut",
              "enemyType": "interceptor"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0,
              "count": 14,
              "interval": 0.4,
              "path": "straight_dive",
              "enemyType": "scout"
            },
            {
              "delay": 0.4,
              "count": 12,
              "interval": 0.4,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 0.8,
              "count": 8,
              "interval": 0.5,
              "path": "side_cut",
              "enemyType": "interceptor"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "graze_over",
          "value": 60
        },
        {
          "type": "graze_over",
          "value": 100
        }
      ]
    },
    {
      "id": "galaxy-8",
      "name": "黑洞视界",
      "region": "galaxy",
      "objective": {
        "type": "extract",
        "params": {
          "timeLimit": 130,
          "eliteKillTimeBonus": 5,
          "windPushSpeed": 70,
          "segments": 18,
          "corridorTopY": 40,
          "gateRadius": 220,
          "ambushRadius": 450,
          "corridorInterval": 0.5,
          "corridorLanes": 5,
          "extractZoneY": 40
        }
      },
      "difficultyKey": "galaxy_8",
      "backgroundLocation": "orion",
      "hasBoss": false,
      "timeLimit": 130,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0,
              "count": 12,
              "interval": 0.45,
              "path": "straight_dive",
              "enemyType": "scout"
            },
            {
              "delay": 0.5,
              "count": 10,
              "interval": 0.45,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 1,
              "count": 6,
              "interval": 0.55,
              "path": "side_cut",
              "enemyType": "interceptor"
            }
          ]
        },
        {
          "kind": "elite",
          "entries": [
            {
              "delay": 0.8,
              "count": 3,
              "interval": 2,
              "path": "arc",
              "enemyType": "elite"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0,
              "count": 14,
              "interval": 0.4,
              "path": "straight_dive",
              "enemyType": "scout"
            },
            {
              "delay": 0.4,
              "count": 12,
              "interval": 0.4,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 0.8,
              "count": 8,
              "interval": 0.5,
              "path": "side_cut",
              "enemyType": "interceptor"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "time_remaining_over",
          "value": 20
        },
        {
          "type": "time_remaining_over",
          "value": 40
        }
      ]
    },
    {
      "id": "galaxy-9",
      "name": "银河中心",
      "region": "galaxy",
      "objective": {
        "type": "exterminate",
        "params": {}
      },
      "difficultyKey": "galaxy_9",
      "backgroundLocation": "orion",
      "hasBoss": false,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 8,
              "interval": 1.8,
              "path": "straight_dive",
              "enemyType": "bomber"
            },
            {
              "delay": 2,
              "count": 10,
              "interval": 1.8,
              "path": "straight_dive",
              "enemyType": "striker"
            }
          ]
        },
        {
          "kind": "elite",
          "entries": [
            {
              "delay": 0.6,
              "count": 2,
              "interval": 3,
              "path": "flank",
              "enemyType": "phantom"
            },
            {
              "delay": 2,
              "count": 2,
              "interval": 3.2,
              "path": "hover",
              "enemyType": "carrier"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 5,
              "interval": 2.1,
              "path": "hover",
              "enemyType": "turret"
            },
            {
              "delay": 2,
              "count": 10,
              "interval": 1.7,
              "path": "straight_dive",
              "enemyType": "striker"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 10,
              "interval": 2.2,
              "path": "straight_dive",
              "enemyType": "scout"
            },
            {
              "delay": 2,
              "count": 8,
              "interval": 2.2,
              "path": "straight_dive",
              "enemyType": "swarmling"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "time_under",
          "value": 170
        },
        {
          "type": "graze_over",
          "value": 80
        }
      ]
    },
    {
      "id": "void-1",
      "name": "跃迁断层",
      "region": "void",
      "objective": {
        "type": "exterminate",
        "params": {}
      },
      "difficultyKey": "void_1",
      "backgroundLocation": "neptune",
      "hasBoss": false,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 10,
              "interval": 1.6,
              "path": "straight_dive",
              "enemyType": "striker"
            },
            {
              "delay": 2,
              "count": 8,
              "interval": 1.8,
              "path": "flank",
              "enemyType": "phantom"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 12,
              "interval": 1.5,
              "path": "straight_dive",
              "enemyType": "bomber"
            },
            {
              "delay": 2,
              "count": 10,
              "interval": 1.7,
              "path": "arc",
              "enemyType": "interceptor"
            }
          ]
        },
        {
          "kind": "elite",
          "entries": [
            {
              "delay": 0.6,
              "count": 3,
              "interval": 2.8,
              "path": "arc",
              "enemyType": "elite"
            },
            {
              "delay": 2,
              "count": 2,
              "interval": 3,
              "path": "hover",
              "enemyType": "carrier"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "time_under",
          "value": 150
        },
        {
          "type": "graze_over",
          "value": 70
        }
      ]
    },
    {
      "id": "void-2",
      "name": "虚空回廊",
      "region": "void",
      "objective": {
        "type": "traverse",
        "params": {
          "corridorInterval": 0.38,
          "corridorLanes": 6,
          "segments": 30,
          "corridorTopY": 20,
          "ambushRadius": 400
        }
      },
      "difficultyKey": "void_2",
      "backgroundLocation": "orion",
      "hasBoss": false,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0,
              "count": 12,
              "interval": 0.42,
              "path": "straight_dive",
              "enemyType": "scout"
            },
            {
              "delay": 0.5,
              "count": 10,
              "interval": 0.42,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 1,
              "count": 6,
              "interval": 0.55,
              "path": "side_cut",
              "enemyType": "interceptor"
            },
            {
              "delay": 1.6,
              "count": 4,
              "interval": 1.2,
              "path": "straight_dive",
              "enemyType": "ripper"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0,
              "count": 14,
              "interval": 0.4,
              "path": "straight_dive",
              "enemyType": "scout"
            },
            {
              "delay": 0.4,
              "count": 12,
              "interval": 0.4,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 0.8,
              "count": 8,
              "interval": 0.5,
              "path": "side_cut",
              "enemyType": "interceptor"
            }
          ]
        },
        {
          "kind": "elite",
          "entries": [
            {
              "delay": 0.8,
              "count": 1,
              "interval": 0,
              "path": "hover",
              "enemyType": "elite_boss"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "graze_over",
          "value": 70
        },
        {
          "type": "graze_over",
          "value": 110
        }
      ]
    },
    {
      "id": "void-3",
      "name": "引力残骸",
      "region": "void",
      "objective": {
        "type": "exterminate",
        "params": {}
      },
      "difficultyKey": "void_3",
      "backgroundLocation": "asteroid",
      "hasBoss": false,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 12,
              "interval": 1.5,
              "path": "straight_dive",
              "enemyType": "bomber"
            },
            {
              "delay": 2,
              "count": 8,
              "interval": 2,
              "path": "flank",
              "enemyType": "phantom"
            }
          ]
        },
        {
          "kind": "elite",
          "entries": [
            {
              "delay": 0.6,
              "count": 3,
              "interval": 2.6,
              "path": "hover",
              "enemyType": "carrier"
            },
            {
              "delay": 2,
              "count": 4,
              "interval": 2.4,
              "path": "arc",
              "enemyType": "elite"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 10,
              "interval": 1.8,
              "path": "hover",
              "enemyType": "turret"
            },
            {
              "delay": 2,
              "count": 14,
              "interval": 1.4,
              "path": "straight_dive",
              "enemyType": "striker"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "time_under",
          "value": 160
        },
        {
          "type": "graze_over",
          "value": 75
        }
      ]
    },
    {
      "id": "void-4",
      "name": "深空信标",
      "region": "void",
      "objective": {
        "type": "escort",
        "params": {
          "escortHp": 800,
          "escortShield": 350,
          "escortSpeed": 100,
          "checkpoints": 6,
          "targetAttackProb": 0.6
        }
      },
      "difficultyKey": "void_4",
      "backgroundLocation": "cygnus",
      "hasBoss": false,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 12,
              "interval": 1.8,
              "path": "straight_dive",
              "enemyType": "scout"
            },
            {
              "delay": 2,
              "count": 10,
              "interval": 1.8,
              "path": "straight_dive",
              "enemyType": "swarmling"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 10,
              "interval": 1.9,
              "path": "straight_dive",
              "enemyType": "striker"
            },
            {
              "delay": 2,
              "count": 4,
              "interval": 2.4,
              "path": "straight_dive",
              "enemyType": "bomber"
            }
          ]
        },
        {
          "kind": "elite",
          "entries": [
            {
              "delay": 0.6,
              "count": 3,
              "interval": 2.6,
              "path": "flank",
              "enemyType": "phantom"
            },
            {
              "delay": 2,
              "count": 12,
              "interval": 1.7,
              "path": "straight_dive",
              "enemyType": "scout"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "escort_hp_above",
          "value": 0.6
        },
        {
          "type": "escort_hp_above",
          "value": 0.9
        }
      ]
    },
    {
      "id": "void-5",
      "name": "时域裂隙",
      "region": "void",
      "objective": {
        "type": "exterminate",
        "params": {}
      },
      "difficultyKey": "void_5",
      "backgroundLocation": "centauri",
      "hasBoss": false,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 12,
              "interval": 1.5,
              "path": "straight_dive",
              "enemyType": "bomber"
            },
            {
              "delay": 2,
              "count": 8,
              "interval": 2,
              "path": "flank",
              "enemyType": "phantom"
            }
          ]
        },
        {
          "kind": "elite",
          "entries": [
            {
              "delay": 0.6,
              "count": 3,
              "interval": 2.8,
              "path": "hover",
              "enemyType": "carrier"
            },
            {
              "delay": 2,
              "count": 4,
              "interval": 2.6,
              "path": "arc",
              "enemyType": "elite"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 10,
              "interval": 1.8,
              "path": "hover",
              "enemyType": "turret"
            },
            {
              "delay": 2,
              "count": 14,
              "interval": 1.5,
              "path": "straight_dive",
              "enemyType": "striker"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "time_under",
          "value": 165
        },
        {
          "type": "graze_over",
          "value": 80
        }
      ]
    },
    {
      "id": "void-6",
      "name": "终焉前哨",
      "region": "void",
      "objective": {
        "type": "hold",
        "params": {
          "outpostHp": 1000,
          "outpostShield": 450,
          "targetAttackProb": 0.65,
          "waves": 5
        }
      },
      "difficultyKey": "void_6",
      "backgroundLocation": "jupiter",
      "hasBoss": false,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 9,
              "interval": 1.5,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 2,
              "count": 6,
              "interval": 2,
              "path": "straight_dive",
              "enemyType": "striker"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 6,
              "interval": 2,
              "path": "straight_dive",
              "enemyType": "bomber"
            },
            {
              "delay": 2,
              "count": 7,
              "interval": 1.9,
              "path": "arc",
              "enemyType": "interceptor"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 6,
              "interval": 2,
              "path": "hover",
              "enemyType": "turret"
            },
            {
              "delay": 2,
              "count": 8,
              "interval": 1.7,
              "path": "straight_dive",
              "enemyType": "striker"
            }
          ]
        },
        {
          "kind": "elite",
          "entries": [
            {
              "delay": 0.6,
              "count": 3,
              "interval": 2.5,
              "path": "arc",
              "enemyType": "elite"
            },
            {
              "delay": 2,
              "count": 3,
              "interval": 2.8,
              "path": "flank",
              "enemyType": "phantom"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 9,
              "interval": 1.6,
              "path": "straight_dive",
              "enemyType": "striker"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "outpost_hp_above",
          "value": 0.6
        },
        {
          "type": "outpost_hp_above",
          "value": 0.9
        }
      ]
    },
    {
      "id": "void-7",
      "name": "虚数风暴",
      "region": "void",
      "objective": {
        "type": "extract",
        "params": {
          "timeLimit": 130,
          "eliteKillTimeBonus": 5,
          "windPushSpeed": 75,
          "segments": 20,
          "corridorTopY": 40,
          "gateRadius": 220,
          "ambushRadius": 480,
          "corridorInterval": 0.48,
          "corridorLanes": 5,
          "extractZoneY": 40
        }
      },
      "difficultyKey": "void_7",
      "backgroundLocation": "orion",
      "hasBoss": false,
      "timeLimit": 130,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0,
              "count": 14,
              "interval": 0.42,
              "path": "straight_dive",
              "enemyType": "scout"
            },
            {
              "delay": 0.5,
              "count": 12,
              "interval": 0.42,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 1,
              "count": 8,
              "interval": 0.5,
              "path": "side_cut",
              "enemyType": "interceptor"
            }
          ]
        },
        {
          "kind": "elite",
          "entries": [
            {
              "delay": 0.8,
              "count": 4,
              "interval": 1.8,
              "path": "arc",
              "enemyType": "elite"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0,
              "count": 16,
              "interval": 0.38,
              "path": "straight_dive",
              "enemyType": "scout"
            },
            {
              "delay": 0.4,
              "count": 14,
              "interval": 0.38,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 0.8,
              "count": 10,
              "interval": 0.45,
              "path": "side_cut",
              "enemyType": "interceptor"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "time_remaining_over",
          "value": 20
        },
        {
          "type": "time_remaining_over",
          "value": 40
        }
      ]
    },
    {
      "id": "void-8",
      "name": "虚空之门",
      "region": "void",
      "objective": {
        "type": "exterminate",
        "params": {}
      },
      "difficultyKey": "void_8",
      "backgroundLocation": "neptune",
      "hasBoss": true,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 12,
              "interval": 1.3,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 2,
              "count": 10,
              "interval": 1.4,
              "path": "straight_dive",
              "enemyType": "striker"
            }
          ]
        },
        {
          "kind": "elite",
          "entries": [
            {
              "delay": 0.6,
              "count": 4,
              "interval": 2.2,
              "path": "arc",
              "enemyType": "elite"
            },
            {
              "delay": 2,
              "count": 3,
              "interval": 2.6,
              "path": "flank",
              "enemyType": "phantom"
            }
          ]
        },
        {
          "kind": "boss",
          "entries": [
            {
              "delay": 0.6,
              "count": 1,
              "interval": 0,
              "path": "hover",
              "enemyType": "boss"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "time_under",
          "value": 150
        },
        {
          "type": "graze_over",
          "value": 90
        }
      ]
    },
    {
      "id": "beyond-1",
      "name": "界外之门",
      "region": "beyond",
      "objective": {
        "type": "exterminate",
        "params": {}
      },
      "difficultyKey": "beyond_1",
      "backgroundLocation": "neptune",
      "hasBoss": false,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 10,
              "interval": 1.4,
              "path": "straight_dive",
              "enemyType": "striker"
            },
            {
              "delay": 2,
              "count": 8,
              "interval": 1.6,
              "path": "flank",
              "enemyType": "phantom"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 10,
              "interval": 1.5,
              "path": "straight_dive",
              "enemyType": "bomber"
            },
            {
              "delay": 2,
              "count": 10,
              "interval": 1.7,
              "path": "arc",
              "enemyType": "interceptor"
            }
          ]
        },
        {
          "kind": "elite",
          "entries": [
            {
              "delay": 0.6,
              "count": 3,
              "interval": 2.6,
              "path": "arc",
              "enemyType": "elite"
            },
            {
              "delay": 2,
              "count": 2,
              "interval": 2.8,
              "path": "hover",
              "enemyType": "carrier"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "time_under",
          "value": 160
        },
        {
          "type": "graze_over",
          "value": 80
        }
      ]
    },
    {
      "id": "beyond-2",
      "name": "失重走廊",
      "region": "beyond",
      "objective": {
        "type": "traverse",
        "params": {
          "corridorInterval": 0.36,
          "corridorLanes": 6,
          "segments": 30,
          "corridorTopY": 20,
          "ambushRadius": 420
        }
      },
      "difficultyKey": "beyond_2",
      "backgroundLocation": "orion",
      "hasBoss": false,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0,
              "count": 12,
              "interval": 0.4,
              "path": "straight_dive",
              "enemyType": "scout"
            },
            {
              "delay": 0.5,
              "count": 10,
              "interval": 0.4,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 1,
              "count": 6,
              "interval": 0.5,
              "path": "side_cut",
              "enemyType": "interceptor"
            },
            {
              "delay": 1.6,
              "count": 4,
              "interval": 1.1,
              "path": "straight_dive",
              "enemyType": "ripper"
            },
            {
              "delay": 2.2,
              "count": 2,
              "interval": 2.2,
              "path": "arc",
              "enemyType": "echo"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0,
              "count": 14,
              "interval": 0.38,
              "path": "straight_dive",
              "enemyType": "scout"
            },
            {
              "delay": 0.4,
              "count": 12,
              "interval": 0.38,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 0.8,
              "count": 8,
              "interval": 0.45,
              "path": "side_cut",
              "enemyType": "interceptor"
            }
          ]
        },
        {
          "kind": "elite",
          "entries": [
            {
              "delay": 0.8,
              "count": 1,
              "interval": 0,
              "path": "hover",
              "enemyType": "elite_boss"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "graze_over",
          "value": 80
        },
        {
          "type": "graze_over",
          "value": 120
        }
      ]
    },
    {
      "id": "beyond-3",
      "name": "静默废墟",
      "region": "beyond",
      "objective": {
        "type": "exterminate",
        "params": {}
      },
      "difficultyKey": "beyond_3",
      "backgroundLocation": "asteroid",
      "hasBoss": false,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 10,
              "interval": 1.4,
              "path": "straight_dive",
              "enemyType": "striker"
            },
            {
              "delay": 2,
              "count": 8,
              "interval": 1.6,
              "path": "flank",
              "enemyType": "phantom"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 10,
              "interval": 1.5,
              "path": "straight_dive",
              "enemyType": "bomber"
            },
            {
              "delay": 2,
              "count": 10,
              "interval": 1.6,
              "path": "arc",
              "enemyType": "interceptor"
            },
            {
              "delay": 2.4,
              "count": 3,
              "interval": 2.6,
              "path": "straight_dive",
              "enemyType": "warpless"
            }
          ]
        },
        {
          "kind": "elite",
          "entries": [
            {
              "delay": 0.6,
              "count": 3,
              "interval": 2.6,
              "path": "arc",
              "enemyType": "elite"
            },
            {
              "delay": 2,
              "count": 2,
              "interval": 2.8,
              "path": "hover",
              "enemyType": "carrier"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "time_under",
          "value": 140
        },
        {
          "type": "graze_over",
          "value": 80
        }
      ]
    },
    {
      "id": "beyond-4",
      "name": "残骸灯塔",
      "region": "beyond",
      "objective": {
        "type": "escort",
        "params": {
          "escortHp": 900,
          "escortShield": 400,
          "escortSpeed": 110,
          "checkpoints": 6,
          "targetAttackProb": 0.65
        }
      },
      "difficultyKey": "beyond_4",
      "backgroundLocation": "cygnus",
      "hasBoss": false,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 12,
              "interval": 1.7,
              "path": "straight_dive",
              "enemyType": "scout"
            },
            {
              "delay": 2,
              "count": 10,
              "interval": 1.7,
              "path": "straight_dive",
              "enemyType": "swarmling"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 10,
              "interval": 1.8,
              "path": "straight_dive",
              "enemyType": "striker"
            },
            {
              "delay": 2,
              "count": 4,
              "interval": 2.2,
              "path": "straight_dive",
              "enemyType": "bomber"
            }
          ]
        },
        {
          "kind": "elite",
          "entries": [
            {
              "delay": 0.6,
              "count": 3,
              "interval": 2.4,
              "path": "flank",
              "enemyType": "phantom"
            },
            {
              "delay": 2,
              "count": 12,
              "interval": 1.6,
              "path": "straight_dive",
              "enemyType": "scout"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "escort_hp_above",
          "value": 0.6
        },
        {
          "type": "escort_hp_above",
          "value": 0.9
        }
      ]
    },
    {
      "id": "beyond-5",
      "name": "界外风暴",
      "region": "beyond",
      "objective": {
        "type": "exterminate",
        "params": {}
      },
      "difficultyKey": "beyond_5",
      "backgroundLocation": "centauri",
      "hasBoss": false,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 9,
              "interval": 1.3,
              "path": "straight_dive",
              "enemyType": "striker"
            },
            {
              "delay": 2,
              "count": 7,
              "interval": 1.5,
              "path": "flank",
              "enemyType": "phantom"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 10,
              "interval": 1.4,
              "path": "straight_dive",
              "enemyType": "bomber"
            },
            {
              "delay": 2,
              "count": 9,
              "interval": 1.6,
              "path": "arc",
              "enemyType": "interceptor"
            }
          ]
        },
        {
          "kind": "elite",
          "entries": [
            {
              "delay": 0.6,
              "count": 2,
              "interval": 2.4,
              "path": "arc",
              "enemyType": "elite"
            },
            {
              "delay": 2,
              "count": 2,
              "interval": 2.6,
              "path": "flank",
              "enemyType": "phantom"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "time_under",
          "value": 150
        },
        {
          "type": "graze_over",
          "value": 90
        }
      ]
    },
    {
      "id": "beyond-6",
      "name": "守望据点",
      "region": "beyond",
      "objective": {
        "type": "hold",
        "params": {
          "outpostHp": 1100,
          "outpostShield": 500,
          "targetAttackProb": 0.68,
          "waves": 5
        }
      },
      "difficultyKey": "beyond_6",
      "backgroundLocation": "jupiter",
      "hasBoss": false,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 9,
              "interval": 1.4,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 2,
              "count": 7,
              "interval": 1.9,
              "path": "straight_dive",
              "enemyType": "striker"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 7,
              "interval": 1.9,
              "path": "straight_dive",
              "enemyType": "bomber"
            },
            {
              "delay": 2,
              "count": 8,
              "interval": 1.8,
              "path": "arc",
              "enemyType": "interceptor"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 7,
              "interval": 1.9,
              "path": "hover",
              "enemyType": "turret"
            },
            {
              "delay": 2,
              "count": 8,
              "interval": 1.6,
              "path": "straight_dive",
              "enemyType": "striker"
            }
          ]
        },
        {
          "kind": "elite",
          "entries": [
            {
              "delay": 0.6,
              "count": 3,
              "interval": 2.4,
              "path": "arc",
              "enemyType": "elite"
            },
            {
              "delay": 2,
              "count": 3,
              "interval": 2.7,
              "path": "flank",
              "enemyType": "phantom"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 9,
              "interval": 1.5,
              "path": "straight_dive",
              "enemyType": "striker"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "outpost_hp_above",
          "value": 0.6
        },
        {
          "type": "outpost_hp_above",
          "value": 0.9
        }
      ]
    },
    {
      "id": "beyond-7",
      "name": "时空裂口",
      "region": "beyond",
      "objective": {
        "type": "extract",
        "params": {
          "timeLimit": 140,
          "eliteKillTimeBonus": 5,
          "windPushSpeed": 80,
          "segments": 22,
          "corridorTopY": 40,
          "gateRadius": 230,
          "ambushRadius": 500,
          "corridorInterval": 0.46,
          "corridorLanes": 5,
          "extractZoneY": 40
        }
      },
      "difficultyKey": "beyond_7",
      "backgroundLocation": "orion",
      "hasBoss": false,
      "timeLimit": 140,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0,
              "count": 15,
              "interval": 0.4,
              "path": "straight_dive",
              "enemyType": "scout"
            },
            {
              "delay": 0.5,
              "count": 13,
              "interval": 0.4,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 1,
              "count": 9,
              "interval": 0.45,
              "path": "side_cut",
              "enemyType": "interceptor"
            }
          ]
        },
        {
          "kind": "elite",
          "entries": [
            {
              "delay": 0.8,
              "count": 4,
              "interval": 1.7,
              "path": "arc",
              "enemyType": "elite"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0,
              "count": 17,
              "interval": 0.36,
              "path": "straight_dive",
              "enemyType": "scout"
            },
            {
              "delay": 0.4,
              "count": 15,
              "interval": 0.36,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 0.8,
              "count": 11,
              "interval": 0.42,
              "path": "side_cut",
              "enemyType": "interceptor"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "time_remaining_over",
          "value": 20
        },
        {
          "type": "time_remaining_over",
          "value": 40
        }
      ]
    },
    {
      "id": "beyond-8",
      "name": "界外教团",
      "region": "beyond",
      "objective": {
        "type": "exterminate",
        "params": {}
      },
      "difficultyKey": "beyond_8",
      "backgroundLocation": "neptune",
      "hasBoss": true,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 13,
              "interval": 1.2,
              "path": "straight_dive",
              "enemyType": "swarmling"
            },
            {
              "delay": 2,
              "count": 11,
              "interval": 1.3,
              "path": "straight_dive",
              "enemyType": "striker"
            }
          ]
        },
        {
          "kind": "elite",
          "entries": [
            {
              "delay": 0.6,
              "count": 4,
              "interval": 2.0,
              "path": "arc",
              "enemyType": "elite"
            },
            {
              "delay": 2,
              "count": 3,
              "interval": 2.4,
              "path": "flank",
              "enemyType": "phantom"
            }
          ]
        },
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.6,
              "count": 11,
              "interval": 1.4,
              "path": "straight_dive",
              "enemyType": "bomber"
            },
            {
              "delay": 2,
              "count": 9,
              "interval": 1.5,
              "path": "arc",
              "enemyType": "interceptor"
            }
          ]
        },
        {
          "kind": "boss",
          "entries": [
            {
              "delay": 0.6,
              "count": 1,
              "interval": 0,
              "path": "hover",
              "enemyType": "boss"
            }
          ]
        }
      ],
      "starConditions": [
        {
          "type": "clear",
          "value": 0
        },
        {
          "type": "time_under",
          "value": 160
        },
        {
          "type": "graze_over",
          "value": 100
        }
      ]
    },
    {
      "id": "endless",
      "name": "无尽生存",
      "region": "void",
      "objective": {
        "type": "endless",
        "params": {}
      },
      "difficultyKey": "void_8",
      "backgroundLocation": "neptune",
      "hasBoss": false,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.5,
              "count": 8,
              "interval": 1.2,
              "path": "straight_dive",
              "enemyType": "swarmling"
            }
          ]
        }
      ],
      "starConditions": []
    }
  ]
} as const;

/** 来自 config/difficulty.json */
export const difficultyData = {
  "difficulty": [
    {
      "key": "solar_1_2",
      "hpMultiplier": 1,
      "damageMultiplier": 1,
      "bulletSpeedMultiplier": 1,
      "countMultiplier": 1,
      "expectedDuration": 50
    },
    {
      "key": "solar_3_4",
      "hpMultiplier": 1.15,
      "damageMultiplier": 1.1,
      "bulletSpeedMultiplier": 1.05,
      "countMultiplier": 1.15,
      "expectedDuration": 48
    },
    {
      "key": "boss_1_5",
      "hpMultiplier": 1,
      "damageMultiplier": 1.1,
      "bulletSpeedMultiplier": 1.05,
      "countMultiplier": 1,
      "expectedDuration": 60
    },
    {
      "key": "solar_6_7",
      "hpMultiplier": 1.35,
      "damageMultiplier": 1.25,
      "bulletSpeedMultiplier": 1.1,
      "countMultiplier": 1.45,
      "expectedDuration": 125
    },
    {
      "key": "boss_1_8",
      "hpMultiplier": 1.15,
      "damageMultiplier": 1.25,
      "bulletSpeedMultiplier": 1.1,
      "countMultiplier": 1,
      "expectedDuration": 85
    },
    {
      "key": "solar_9_10",
      "hpMultiplier": 1.6,
      "damageMultiplier": 1.4,
      "bulletSpeedMultiplier": 1.15,
      "countMultiplier": 1.5,
      "expectedDuration": 95
    },
    {
      "key": "near_1",
      "hpMultiplier": 2,
      "damageMultiplier": 2.2,
      "bulletSpeedMultiplier": 1.25,
      "countMultiplier": 2.2,
      "expectedDuration": 105
    },
    {
      "key": "near_2",
      "hpMultiplier": 2,
      "damageMultiplier": 1.3,
      "bulletSpeedMultiplier": 1,
      "countMultiplier": 1.45,
      "expectedDuration": 60
    },
    {
      "key": "near_3",
      "hpMultiplier": 2,
      "damageMultiplier": 2.2,
      "bulletSpeedMultiplier": 1.25,
      "countMultiplier": 2.2,
      "expectedDuration": 105
    },
    {
      "key": "near_4",
      "hpMultiplier": 2,
      "damageMultiplier": 2.2,
      "bulletSpeedMultiplier": 1.25,
      "countMultiplier": 2.2,
      "expectedDuration": 100
    },
    {
      "key": "near_5",
      "hpMultiplier": 2,
      "damageMultiplier": 1.65,
      "bulletSpeedMultiplier": 1.25,
      "countMultiplier": 1.9,
      "expectedDuration": 115
    },
    {
      "key": "near_6",
      "hpMultiplier": 2,
      "damageMultiplier": 2.2,
      "bulletSpeedMultiplier": 1.25,
      "countMultiplier": 2.2,
      "expectedDuration": 140
    },
    {
      "key": "near_7",
      "hpMultiplier": 2,
      "damageMultiplier": 1,
      "bulletSpeedMultiplier": 1,
      "countMultiplier": 1.25,
      "expectedDuration": 55
    },
    {
      "key": "near_8",
      "hpMultiplier": 2,
      "damageMultiplier": 2.2,
      "bulletSpeedMultiplier": 1.25,
      "countMultiplier": 2.5,
      "expectedDuration": 40
    },
    {
      "key": "near_9",
      "hpMultiplier": 2,
      "damageMultiplier": 2.2,
      "bulletSpeedMultiplier": 1.25,
      "countMultiplier": 2.2,
      "expectedDuration": 145
    },
    {
      "key": "solar_traverse",
      "hpMultiplier": 1.15,
      "damageMultiplier": 0.95,
      "bulletSpeedMultiplier": 1.05,
      "countMultiplier": 1,
      "expectedDuration": 50
    },
    {
      "key": "solar_extract",
      "hpMultiplier": 1.6,
      "damageMultiplier": 1.4,
      "bulletSpeedMultiplier": 1.15,
      "countMultiplier": 1.5,
      "expectedDuration": 62
    },
    {
      "key": "solar_escort",
      "hpMultiplier": 1.35,
      "damageMultiplier": 1.25,
      "bulletSpeedMultiplier": 1.1,
      "countMultiplier": 1.3,
      "expectedDuration": 85
    },
    {
      "key": "galaxy_1",
      "hpMultiplier": 2,
      "damageMultiplier": 2.6,
      "bulletSpeedMultiplier": 1.3,
      "countMultiplier": 2.5,
      "expectedDuration": 105
    },
    {
      "key": "galaxy_2",
      "hpMultiplier": 2,
      "damageMultiplier": 1.4,
      "bulletSpeedMultiplier": 1.1,
      "countMultiplier": 1.5,
      "expectedDuration": 65
    },
    {
      "key": "galaxy_3",
      "hpMultiplier": 2,
      "damageMultiplier": 1.9,
      "bulletSpeedMultiplier": 1.1,
      "countMultiplier": 1.8,
      "expectedDuration": 95
    },
    {
      "key": "galaxy_4",
      "hpMultiplier": 2,
      "damageMultiplier": 2.6,
      "bulletSpeedMultiplier": 1.2,
      "countMultiplier": 2.5,
      "expectedDuration": 100
    },
    {
      "key": "galaxy_5",
      "hpMultiplier": 2,
      "damageMultiplier": 1.5,
      "bulletSpeedMultiplier": 1.2,
      "countMultiplier": 1.7,
      "expectedDuration": 115
    },
    {
      "key": "galaxy_6",
      "hpMultiplier": 2,
      "damageMultiplier": 1.4,
      "bulletSpeedMultiplier": 1.2,
      "countMultiplier": 1.6,
      "expectedDuration": 140
    },
    {
      "key": "galaxy_7",
      "hpMultiplier": 2.4,
      "damageMultiplier": 1.2,
      "bulletSpeedMultiplier": 1.15,
      "countMultiplier": 1.5,
      "expectedDuration": 60
    },
    {
      "key": "galaxy_8",
      "hpMultiplier": 2,
      "damageMultiplier": 2.6,
      "bulletSpeedMultiplier": 1.2,
      "countMultiplier": 2.5,
      "expectedDuration": 45
    },
    {
      "key": "galaxy_9",
      "hpMultiplier": 2,
      "damageMultiplier": 2.6,
      "bulletSpeedMultiplier": 1.2,
      "countMultiplier": 2.5,
      "expectedDuration": 155
    },
    {
      "key": "void_1",
      "hpMultiplier": 2.3,
      "damageMultiplier": 2.1,
      "bulletSpeedMultiplier": 1.2,
      "countMultiplier": 2.0,
      "expectedDuration": 115
    },
    {
      "key": "void_2",
      "hpMultiplier": 2,
      "damageMultiplier": 1.9,
      "bulletSpeedMultiplier": 1.1,
      "countMultiplier": 1.9,
      "expectedDuration": 65
    },
    {
      "key": "void_3",
      "hpMultiplier": 2.1,
      "damageMultiplier": 2.0,
      "bulletSpeedMultiplier": 1.2,
      "countMultiplier": 2.1,
      "expectedDuration": 125
    },
    {
      "key": "void_4",
      "hpMultiplier": 2.3,
      "damageMultiplier": 2.6,
      "bulletSpeedMultiplier": 1.2,
      "countMultiplier": 2.5,
      "expectedDuration": 110
    },
    {
      "key": "void_5",
      "hpMultiplier": 2.1,
      "damageMultiplier": 1.9,
      "bulletSpeedMultiplier": 1.2,
      "countMultiplier": 2.1,
      "expectedDuration": 130
    },
    {
      "key": "void_6",
      "hpMultiplier": 2,
      "damageMultiplier": 1.9,
      "bulletSpeedMultiplier": 1.2,
      "countMultiplier": 2.0,
      "expectedDuration": 150
    },
    {
      "key": "void_7",
      "hpMultiplier": 2.3,
      "damageMultiplier": 2.6,
      "bulletSpeedMultiplier": 1.2,
      "countMultiplier": 2.5,
      "expectedDuration": 50
    },
    {
      "key": "void_8",
      "hpMultiplier": 2,
      "damageMultiplier": 1.6,
      "bulletSpeedMultiplier": 1.1,
      "countMultiplier": 1.7,
      "expectedDuration": 110
    },
    {
      "key": "beyond_1",
      "hpMultiplier": 2.3,
      "damageMultiplier": 2.0,
      "bulletSpeedMultiplier": 1.15,
      "countMultiplier": 1.9,
      "expectedDuration": 115
    },
    {
      "key": "beyond_2",
      "hpMultiplier": 2.2,
      "damageMultiplier": 2.1,
      "bulletSpeedMultiplier": 1.1,
      "countMultiplier": 2.0,
      "expectedDuration": 70
    },
    {
      "key": "beyond_3",
      "hpMultiplier": 2.4,
      "damageMultiplier": 2.1,
      "bulletSpeedMultiplier": 1.15,
      "countMultiplier": 2.0,
      "expectedDuration": 125
    },
    {
      "key": "beyond_4",
      "hpMultiplier": 2.4,
      "damageMultiplier": 2.6,
      "bulletSpeedMultiplier": 1.15,
      "countMultiplier": 2.1,
      "expectedDuration": 110
    },
    {
      "key": "beyond_5",
      "hpMultiplier": 2.3,
      "damageMultiplier": 2.0,
      "bulletSpeedMultiplier": 1.15,
      "countMultiplier": 1.9,
      "expectedDuration": 130
    },
    {
      "key": "beyond_6",
      "hpMultiplier": 2.5,
      "damageMultiplier": 2.1,
      "bulletSpeedMultiplier": 1.15,
      "countMultiplier": 2.0,
      "expectedDuration": 150
    },
    {
      "key": "beyond_7",
      "hpMultiplier": 2.4,
      "damageMultiplier": 2.5,
      "bulletSpeedMultiplier": 1.15,
      "countMultiplier": 2.0,
      "expectedDuration": 55
    },
    {
      "key": "beyond_8",
      "hpMultiplier": 2.6,
      "damageMultiplier": 2.2,
      "bulletSpeedMultiplier": 1.2,
      "countMultiplier": 2.3,
      "expectedDuration": 110
    }
  ],
  "playerDpsGrowth": [
    {
      "stageRange": "1-1~1-3",
      "multiplier": 1,
      "source": "仅主舰（MVP）"
    },
    {
      "stageRange": "1-4~1-5",
      "multiplier": 1.4,
      "source": "僚舰上线（+40%）"
    },
    {
      "stageRange": "1-6~1-10",
      "multiplier": 1.8,
      "source": "改装槽 + 舰船升级"
    },
    {
      "stageRange": "near",
      "multiplier": 2,
      "source": "升级 + 改装 + 僚舰满配"
    },
    {
      "stageRange": "galaxy",
      "multiplier": 2.6,
      "source": "升级 + 改装 + 僚舰满配"
    },
    {
      "stageRange": "void",
      "multiplier": 3.4,
      "source": "升级 + 改装 + 僚舰满配"
    },
    {
      "stageRange": "beyond",
      "multiplier": 3.6,
      "source": "升级 + 改装 + 僚舰满配（界外）"
    }
  ]
} as const;

/** 来自 config/drops.json */
export const dropsData = {
  "drops": {
    "normal": [
      { "chance": 0.08, "item": "energy", "amount": [1, 1] },
      { "chance": 0.12, "item": "ammo", "amount": [3, 3] },
      { "chance": 0.3, "item": "star_coin", "amount": [8, 20] }
    ],
    "elite": [
      { "chance": 1.0, "item": "shield_module", "amount": [1, 1] },
      { "chance": 1.0, "item": "star_coin", "amount": [200, 400] },
      { "chance": 1.0, "item": "material", "amount": [1, 1] }
    ],
    "boss": [
      { "chance": 1.0, "item": "star_coin", "amount": [3000, 5000] },
      { "chance": 1.0, "item": "crystal", "amount": [2, 5] },
      { "chance": 1.0, "item": "shield_module", "amount": [3, 5] },
      { "chance": 1.0, "item": "blueprint", "amount": [1, 1] }
    ]
  },
  "energyGain": {
    "normal": 4,
    "elite": 15,
    "boss": 60
  },
  "energy": {
    "max": 100,
    "regenPerSecond": 6,
    "regenDelay": 2
  },
  "ammo": {
    "initial": 20,
    "max": 40,
    "pickupAmount": 3
  },
  "skill": {
    "startReady": true
  },
  "targetUnitAttack": {
    "interval": 0.5,
    "damage": 20
  },
  "sweep": {
    "freeFullRuns": 3,
    "decayFactor": 0.6,
    "minRatio": 0.1,
    "dailyLimitPerStage": 20
  }
} as const;

/** 来自 config/drop-progression.json */
export const dropProgressionData = {
  "regionBonus": {
    "solar": 0,
    "near": 0.01,
    "galaxy": 0.02,
    "void": 0.03,
    "beyond": 0.04
  },
  "rareDrops": {
    "skin_shard": {
      "baseChance": 0.03,
      "pityKills": 30,
      "bonusPerKill": 0.005
    }
  }
} as const;

/** 来自 config/economy.json */
export const economyData = {
  "stageFirstClearRewards": [
    {
      "stageId": "1-1",
      "starCoin": 800,
      "alloy": 120,
      "crystal": 0,
      "skinShard": 2
    },
    {
      "stageId": "1-2",
      "starCoin": 1267,
      "alloy": 180,
      "crystal": 0,
      "skinShard": 3
    },
    {
      "stageId": "1-3",
      "starCoin": 1733,
      "alloy": 240,
      "crystal": 0,
      "skinShard": 3
    },
    {
      "stageId": "1-4",
      "starCoin": 2200,
      "alloy": 300,
      "crystal": 1,
      "skinShard": 4
    },
    {
      "stageId": "1-5",
      "starCoin": 2667,
      "alloy": 360,
      "crystal": 2,
      "skinShard": 5
    },
    {
      "stageId": "1-6",
      "starCoin": 3133,
      "alloy": 420,
      "crystal": 2,
      "skinShard": 5
    },
    {
      "stageId": "1-7",
      "starCoin": 3600,
      "alloy": 480,
      "crystal": 3,
      "skinShard": 6
    },
    {
      "stageId": "1-8",
      "starCoin": 4067,
      "alloy": 540,
      "crystal": 4,
      "skinShard": 6
    },
    {
      "stageId": "1-9",
      "starCoin": 4533,
      "alloy": 600,
      "crystal": 5,
      "skinShard": 7
    },
    {
      "stageId": "1-10",
      "starCoin": 5000,
      "alloy": 660,
      "crystal": 6,
      "skinShard": 8
    },
    {
      "stageId": "near-1",
      "starCoin": 6000,
      "alloy": 800,
      "crystal": 4,
      "skinShard": 8
    },
    {
      "stageId": "near-2",
      "starCoin": 6950,
      "alloy": 900,
      "crystal": 5,
      "skinShard": 9
    },
    {
      "stageId": "near-3",
      "starCoin": 7900,
      "alloy": 1000,
      "crystal": 6,
      "skinShard": 10
    },
    {
      "stageId": "near-4",
      "starCoin": 8850,
      "alloy": 1100,
      "crystal": 7,
      "skinShard": 11
    },
    {
      "stageId": "near-5",
      "starCoin": 9800,
      "alloy": 1200,
      "crystal": 8,
      "skinShard": 12
    },
    {
      "stageId": "near-6",
      "starCoin": 10750,
      "alloy": 1300,
      "crystal": 9,
      "skinShard": 13
    },
    {
      "stageId": "near-7",
      "starCoin": 11700,
      "alloy": 1400,
      "crystal": 10,
      "skinShard": 14
    },
    {
      "stageId": "near-8",
      "starCoin": 12650,
      "alloy": 1500,
      "crystal": 11,
      "skinShard": 15
    },
    {
      "stageId": "near-9",
      "starCoin": 13600,
      "alloy": 1600,
      "crystal": 12,
      "skinShard": 16
    },
    {
      "stageId": "galaxy-1",
      "starCoin": 18300,
      "alloy": 1700,
      "crystal": 13,
      "skinShard": 17
    },
    {
      "stageId": "galaxy-2",
      "starCoin": 19250,
      "alloy": 1800,
      "crystal": 14,
      "skinShard": 18
    },
    {
      "stageId": "galaxy-3",
      "starCoin": 20200,
      "alloy": 1900,
      "crystal": 15,
      "skinShard": 19
    },
    {
      "stageId": "galaxy-4",
      "starCoin": 21150,
      "alloy": 2000,
      "crystal": 16,
      "skinShard": 20
    },
    {
      "stageId": "galaxy-5",
      "starCoin": 22100,
      "alloy": 2100,
      "crystal": 17,
      "skinShard": 21
    },
    {
      "stageId": "galaxy-6",
      "starCoin": 23050,
      "alloy": 2200,
      "crystal": 18,
      "skinShard": 22
    },
    {
      "stageId": "galaxy-7",
      "starCoin": 24000,
      "alloy": 2300,
      "crystal": 19,
      "skinShard": 23
    },
    {
      "stageId": "galaxy-8",
      "starCoin": 24950,
      "alloy": 2400,
      "crystal": 20,
      "skinShard": 24
    },
    {
      "stageId": "galaxy-9",
      "starCoin": 25900,
      "alloy": 2500,
      "crystal": 21,
      "skinShard": 25
    },
    {
      "stageId": "void-1",
      "starCoin": 72050,
      "alloy": 2700,
      "crystal": 22,
      "skinShard": 26
    },
    {
      "stageId": "void-2",
      "starCoin": 75250,
      "alloy": 2800,
      "crystal": 23,
      "skinShard": 27
    },
    {
      "stageId": "void-3",
      "starCoin": 78450,
      "alloy": 2900,
      "crystal": 24,
      "skinShard": 28
    },
    {
      "stageId": "void-4",
      "starCoin": 81650,
      "alloy": 3000,
      "crystal": 25,
      "skinShard": 29
    },
    {
      "stageId": "void-5",
      "starCoin": 84850,
      "alloy": 3100,
      "crystal": 26,
      "skinShard": 30
    },
    {
      "stageId": "void-6",
      "starCoin": 88050,
      "alloy": 3200,
      "crystal": 27,
      "skinShard": 31
    },
    {
      "stageId": "void-7",
      "starCoin": 91250,
      "alloy": 3300,
      "crystal": 28,
      "skinShard": 32
    },
    {
      "stageId": "void-8",
      "starCoin": 94450,
      "alloy": 3400,
      "crystal": 29,
      "skinShard": 33
    },
    {
      "stageId": "beyond-1",
      "starCoin": 108000,
      "alloy": 4000,
      "crystal": 32,
      "skinShard": 38
    },
    {
      "stageId": "beyond-2",
      "starCoin": 112500,
      "alloy": 4100,
      "crystal": 33,
      "skinShard": 39
    },
    {
      "stageId": "beyond-3",
      "starCoin": 117000,
      "alloy": 4200,
      "crystal": 34,
      "skinShard": 40
    },
    {
      "stageId": "beyond-4",
      "starCoin": 121500,
      "alloy": 4300,
      "crystal": 35,
      "skinShard": 41
    },
    {
      "stageId": "beyond-5",
      "starCoin": 126000,
      "alloy": 4400,
      "crystal": 36,
      "skinShard": 42
    },
    {
      "stageId": "beyond-6",
      "starCoin": 130500,
      "alloy": 4500,
      "crystal": 37,
      "skinShard": 43
    },
    {
      "stageId": "beyond-7",
      "starCoin": 135000,
      "alloy": 4600,
      "crystal": 38,
      "skinShard": 44
    },
    {
      "stageId": "beyond-8",
      "starCoin": 139500,
      "alloy": 4700,
      "crystal": 39,
      "skinShard": 45
    }
  ],
  "repeatRewards": [
    {
      "stageId": "1-1",
      "starCoin": 120,
      "alloy": 30,
      "crystal": 0
    },
    {
      "stageId": "1-2",
      "starCoin": 180,
      "alloy": 45,
      "crystal": 0
    },
    {
      "stageId": "1-3",
      "starCoin": 240,
      "alloy": 60,
      "crystal": 0
    },
    {
      "stageId": "1-4",
      "starCoin": 300,
      "alloy": 75,
      "crystal": 0
    },
    {
      "stageId": "1-5",
      "starCoin": 400,
      "alloy": 100,
      "crystal": 0
    },
    {
      "stageId": "1-6",
      "starCoin": 360,
      "alloy": 90,
      "crystal": 0
    },
    {
      "stageId": "1-7",
      "starCoin": 420,
      "alloy": 105,
      "crystal": 0
    },
    {
      "stageId": "1-8",
      "starCoin": 480,
      "alloy": 120,
      "crystal": 0
    },
    {
      "stageId": "1-9",
      "starCoin": 500,
      "alloy": 125,
      "crystal": 0
    },
    {
      "stageId": "1-10",
      "starCoin": 560,
      "alloy": 140,
      "crystal": 0
    },
    {
      "stageId": "near-1",
      "starCoin": 700,
      "alloy": 160,
      "crystal": 0
    },
    {
      "stageId": "near-2",
      "starCoin": 800,
      "alloy": 180,
      "crystal": 0
    },
    {
      "stageId": "near-3",
      "starCoin": 900,
      "alloy": 200,
      "crystal": 1
    },
    {
      "stageId": "near-4",
      "starCoin": 1000,
      "alloy": 220,
      "crystal": 1
    },
    {
      "stageId": "near-5",
      "starCoin": 1100,
      "alloy": 240,
      "crystal": 1
    },
    {
      "stageId": "near-6",
      "starCoin": 1200,
      "alloy": 260,
      "crystal": 1
    },
    {
      "stageId": "near-7",
      "starCoin": 1300,
      "alloy": 280,
      "crystal": 2
    },
    {
      "stageId": "near-8",
      "starCoin": 1400,
      "alloy": 300,
      "crystal": 2
    },
    {
      "stageId": "near-9",
      "starCoin": 1500,
      "alloy": 320,
      "crystal": 2
    }
  ],
  "currencies": {
    "starCoin": "星币（关卡掉落）",
    "alloy": "合金材料（升级/改装）",
    "crystal": "稀有晶体（突破/限定舰）",
    "skinShard": "皮肤碎片（掉落集齐兑换）"
  }
} as const;

/** 来自 config/modifications.json */
export const modificationsData = {
  "slotsPerShip": 4,
  "modules": [
    {
      "id": "missile_bay",
      "name": "导弹巢",
      "icon": "icon_ammo_common_01",
      "description": "增加 1 发追踪导弹，可自动锁定并攻击敌人",
      "rarity": "common",
      "price": 8000,
      "effect": {
        "missileCount": 1,
        "missileDamage": 12,
        "missileInterval": 1.6
      }
    },
    {
      "id": "shield_gen",
      "name": "护盾发生器",
      "icon": "icon_shield_common_01",
      "description": "护盾上限 +30，受击时额外吸收一次伤害",
      "rarity": "common",
      "price": 6000,
      "effect": {
        "shieldBonus": 30,
        "shieldRegen": 2
      }
    },
    {
      "id": "thruster",
      "name": "推进器",
      "icon": "icon_skill_common_01",
      "description": "移速 +12%，转向更灵敏",
      "rarity": "common",
      "price": 7000,
      "effect": {
        "speedRatio": 0.12,
        "turnBonus": 2
      }
    },
    {
      "id": "aim_assist",
      "name": "瞄准辅助",
      "icon": "icon_objective_common_01",
      "description": "主炮获得 ±15° 目标方向偏移，降低对位精度要求",
      "rarity": "rare",
      "price": 12000,
      "effect": {
        "aimAssistDegrees": 15
      }
    },
    {
      "id": "drill",
      "name": "钻头",
      "icon": "icon_alloy_common_01",
      "description": "撞击敌人造成 40 伤害，冲撞后短暂无敌",
      "rarity": "rare",
      "price": 10000,
      "effect": {
        "ramDamage": 40,
        "ramInvincible": 0.6
      }
    },
    {
      "id": "heavy_barrel",
      "name": "重型炮管",
      "icon": "icon_crystal_common_01",
      "description": "主炮伤害 +25%，射速 -10%",
      "rarity": "rare",
      "price": 14000,
      "effect": {
        "mainGunDamageRatio": 0.25,
        "mainGunIntervalRatio": 0.1
      }
    },
    {
      "id": "rapid_coil",
      "name": "速射线圈",
      "icon": "icon_hp_common_01",
      "description": "主炮射速 +20%，单发伤害 -8%",
      "rarity": "rare",
      "price": 14000,
      "effect": {
        "mainGunIntervalRatio": -0.2,
        "mainGunDamageRatio": -0.08
      }
    },
    {
      "id": "reactor",
      "name": "反应堆",
      "icon": "icon_crystal_common_01",
      "description": "能量上限 +40，能量回复翻倍",
      "rarity": "epic",
      "price": 20000,
      "effect": {
        "energyBonus": 40,
        "energyRegenRatio": 1.0
      }
    }
  ],
  "upgradeTree": {
    "maxLevel": 10,
    "levels": [
      { "level": 1, "alloyCost": 0, "starCoinCost": 0, "armorBonus": 0, "shieldBonus": 0, "damageRatio": 0, "skillCooldownRatio": 0 },
      { "level": 2, "alloyCost": 120, "starCoinCost": 500, "armorBonus": 12, "shieldBonus": 6, "damageRatio": 0.04, "skillCooldownRatio": 0 },
      { "level": 3, "alloyCost": 260, "starCoinCost": 900, "armorBonus": 12, "shieldBonus": 8, "damageRatio": 0.04, "skillCooldownRatio": 0.03 },
      { "level": 4, "alloyCost": 480, "starCoinCost": 1500, "armorBonus": 16, "shieldBonus": 10, "damageRatio": 0.05, "skillCooldownRatio": 0 },
      { "level": 5, "alloyCost": 780, "starCoinCost": 2400, "armorBonus": 18, "shieldBonus": 12, "damageRatio": 0.05, "skillCooldownRatio": 0.03 },
      { "level": 6, "alloyCost": 1200, "starCoinCost": 3600, "armorBonus": 22, "shieldBonus": 14, "damageRatio": 0.06, "skillCooldownRatio": 0 },
      { "level": 7, "alloyCost": 1750, "starCoinCost": 5200, "armorBonus": 24, "shieldBonus": 16, "damageRatio": 0.06, "skillCooldownRatio": 0.02 },
      { "level": 8, "alloyCost": 2400, "starCoinCost": 7200, "armorBonus": 28, "shieldBonus": 18, "damageRatio": 0.07, "skillCooldownRatio": 0 },
      { "level": 9, "alloyCost": 3200, "starCoinCost": 9800, "armorBonus": 30, "shieldBonus": 20, "damageRatio": 0.07, "skillCooldownRatio": 0.02 },
      { "level": 10, "alloyCost": 4200, "starCoinCost": 13000, "armorBonus": 40, "shieldBonus": 26, "damageRatio": 0.1, "skillCooldownRatio": 0 }
    ]
  }
} as const;

/** 来自 config/breakthrough.json */
export const breakthroughData = {
  "maxTier": 3,
  "tiers": [
    {
      "tier": 0,
      "name": "初始",
      "crystalCost": 0,
      "alloyCost": 0,
      "armorRatio": 0,
      "shieldRatio": 0,
      "damageRatio": 0,
      "skillCooldownRatio": 0
    },
    {
      "tier": 1,
      "name": "突破 I",
      "crystalCost": 12,
      "alloyCost": 1500,
      "armorRatio": 0.08,
      "shieldRatio": 0.08,
      "damageRatio": 0.05,
      "skillCooldownRatio": 0.02
    },
    {
      "tier": 2,
      "name": "突破 II",
      "crystalCost": 30,
      "alloyCost": 4000,
      "armorRatio": 0.16,
      "shieldRatio": 0.16,
      "damageRatio": 0.1,
      "skillCooldownRatio": 0.04
    },
    {
      "tier": 3,
      "name": "突破 III",
      "crystalCost": 60,
      "alloyCost": 9000,
      "armorRatio": 0.25,
      "shieldRatio": 0.25,
      "damageRatio": 0.16,
      "skillCooldownRatio": 0.06
    }
  ]
} as const;

/** 来自 config/shop.json */
export const shopData = {
  "skins": [
    {
      "id": "falcon_classic",
      "shipId": "falcon",
      "name": "猎隼 · 经典涂装",
      "rarity": "common",
      "price": 0,
      "currency": "free",
      "unlockCondition": "初始拥有",
      "image": "player_falcon_battle_01"
    },
    {
      "id": "falcon_blue_white",
      "shipId": "falcon",
      "name": "猎隼 · 蓝白涂装",
      "rarity": "common",
      "price": 6000,
      "currency": "starCoin",
      "unlockCondition": "星币兑换",
      "image": "player_falcon_blue_01",
      "altCurrency": "skinShard",
      "altPrice": 12
    },
    {
      "id": "falcon_victory",
      "shipId": "falcon",
      "name": "猎隼 · 胜利专属",
      "rarity": "rare",
      "price": 30,
      "currency": "skinShard",
      "unlockCondition": "皮肤碎片 ×30",
      "image": "player_falcon_victory_01"
    },
    {
      "id": "anvil_classic",
      "shipId": "anvil",
      "name": "铁砧 · 经典涂装",
      "rarity": "common",
      "price": 0,
      "currency": "free",
      "unlockCondition": "解锁铁砧后拥有",
      "image": "player_anvil_battle_01"
    },
    {
      "id": "anvil_dark_red",
      "shipId": "anvil",
      "name": "铁砧 · 暗红涂装",
      "rarity": "common",
      "price": 6000,
      "currency": "starCoin",
      "unlockCondition": "星币兑换",
      "image": "player_anvil_dark_01",
      "altCurrency": "skinShard",
      "altPrice": 12
    },
    {
      "id": "anvil_victory",
      "shipId": "anvil",
      "name": "铁砧 · 胜利专属",
      "rarity": "rare",
      "price": 30,
      "currency": "skinShard",
      "unlockCondition": "皮肤碎片 ×30",
      "image": "player_anvil_victory_01"
    },
    {
      "id": "swift_classic",
      "shipId": "swift",
      "name": "蜂鸟 · 经典涂装",
      "rarity": "common",
      "price": 0,
      "currency": "free",
      "unlockCondition": "解锁蜂鸟后拥有",
      "image": "player_swift_battle_01"
    },
    {
      "id": "thor_classic",
      "shipId": "thor",
      "name": "雷霆 · 经典涂装",
      "rarity": "common",
      "price": 0,
      "currency": "free",
      "unlockCondition": "解锁雷霆后拥有",
      "image": "player_thor_battle_01"
    },
    {
      "id": "shade_classic",
      "shipId": "shade",
      "name": "幽影 · 经典涂装",
      "rarity": "common",
      "price": 0,
      "currency": "free",
      "unlockCondition": "解锁幽影后拥有",
      "image": "player_shade_battle_01"
    },
    {
      "id": "titan_classic",
      "shipId": "titan",
      "name": "泰坦 · 经典涂装",
      "rarity": "common",
      "price": 0,
      "currency": "free",
      "unlockCondition": "解锁泰坦后拥有",
      "image": "player_titan_battle_01"
    }
  ],
  "bundles": [
    {
      "id": "theme_pack_solar",
      "name": "太阳系主题包",
      "description": "1 套涂装 + 僚舰涂装 + 引擎焰 + 专属击中特效",
      "rarity": "rare",
      "price": 3800,
      "currency": "starCoin",
      "contents": [
        "skin_falcon_blue_white",
        "engine_solar",
        "hit_fx_solar"
      ]
    },
    {
      "id": "theme_pack_galaxy",
      "name": "银河系主题包",
      "description": "1 套涂装 + 僚舰涂装 + 引擎焰 + 专属击中特效",
      "rarity": "epic",
      "price": 8800,
      "currency": "starCoin",
      "contents": [
        "skin_falcon_victory",
        "engine_galaxy",
        "hit_fx_galaxy"
      ]
    }
  ],
  "convenience": [
    {
      "id": "sweep_ticket_1",
      "name": "扫荡券 ×1",
      "price": 300,
      "currency": "starCoin",
      "type": "consumable",
      "amount": 1
    },
    {
      "id": "sweep_ticket_5",
      "name": "扫荡券 ×5",
      "price": 1200,
      "currency": "starCoin",
      "type": "consumable",
      "amount": 5
    },
    {
      "id": "extra_escort_slot",
      "name": "永久僚舰位 ×1",
      "price": 2500,
      "currency": "starCoin",
      "type": "permanent",
      "amount": 1,
      "effect": "extra_escort_slot"
    },
    {
      "id": "repair_discount",
      "name": "修理折扣券",
      "price": 800,
      "currency": "starCoin",
      "type": "consumable",
      "amount": 1
    },
    {
      "id": "stamina_refill",
      "name": "晶体补给 · 体力 ×30",
      "price": 12,
      "currency": "crystal",
      "type": "consumable",
      "amount": 30,
      "effect": "stamina"
    }
  ],
  "redeemCodes": [
    {
      "code": "VIP666",
      "label": "星际新兵礼包",
      "type": "once",
      "rewards": {
        "starCoin": 30000,
        "alloy": 500,
        "skinShard": 20,
        "sweepTicket": 3
      }
    },
    {
      "code": "VIP888",
      "label": "精英指挥官礼包",
      "type": "once",
      "rewards": {
        "starCoin": 88000,
        "alloy": 2000,
        "crystal": 30,
        "skinShard": 50,
        "sweepTicket": 5
      }
    },
    {
      "code": "VIP999",
      "label": "银河统帅礼包",
      "type": "once",
      "rewards": {
        "starCoin": 199000,
        "alloy": 5000,
        "crystal": 80,
        "skinShard": 100
      }
    },
    {
      "code": "SVIP666",
      "label": "至尊战略礼包",
      "type": "once",
      "rewards": {
        "starCoin": 666000,
        "alloy": 20000,
        "crystal": 200,
        "skinShard": 300
      }
    },
    {
      "code": "DAILY888",
      "label": "每日补给",
      "type": "daily",
      "rewards": {
        "starCoin": 5000,
        "alloy": 200
      }
    },
    {
      "code": "SVIP999",
      "label": "界外至尊礼包",
      "type": "once",
      "rewards": {
        "starCoin": 999000,
        "alloy": 15000,
        "crystal": 120,
        "skinShard": 150,
        "sweepTicket": 10
      }
    }
  ]
} as const;

/** 来自 config/stamina.json */
export const staminaData = {
  "max": 60,
  "battleCost": 6,
  "sweepCost": 3,
  "regenSecondsPerPoint": 300,
  "dailyRefill": 60
} as const;

/** 来自 config/escorts.json */
export const escortsData = {
  "baseSlots": 2,
  "maxExtraSlots": 2,
  "extraSlotItemId": "extra_escort_slot",
  "roles": {
    "guardian": {
      "name": "铁壁护卫",
      "description": "为玩家提供护盾加成，自身火力偏低",
      "damageRatio": 0.25,
      "bulletSpeedRatio": 0.8,
      "fireInterval": 1.8,
      "shieldBonusRatio": 0.15,
      "repairPerSecond": 0
    },
    "gunner": {
      "name": "火力哨戒",
      "description": "高火力压制，弹速更快",
      "damageRatio": 0.65,
      "bulletSpeedRatio": 0.95,
      "fireInterval": 0.9,
      "shieldBonusRatio": 0,
      "repairPerSecond": 0
    },
    "support": {
      "name": "维修支援",
      "description": "持续修复主舰装甲，并提供少量护盾",
      "damageRatio": 0.3,
      "bulletSpeedRatio": 0.8,
      "fireInterval": 1.4,
      "shieldBonusRatio": 0.05,
      "repairPerSecond": 1.2
    }
  }
} as const;

/** 来自 config/weapons.json */
export const weaponsData = {
  "modes": {
    "standard": {
      "name": "标准齐射",
      "description": "舰载默认主炮，弹道集中、伤害均衡",
      "pelletsDelta": 0,
      "spreadDegrees": 0,
      "damageRatio": 1,
      "intervalRatio": 1,
      "pierceDelta": 0
    },
    "spread": {
      "name": "散射弹幕",
      "description": "弹丸数量更多并呈扇形展开，单发伤害下降",
      "pelletsDelta": 2,
      "spreadDegrees": 14,
      "damageRatio": 0.85,
      "intervalRatio": 1.05,
      "pierceDelta": 0
    },
    "pierce": {
      "name": "穿甲重炮",
      "description": "高单发伤害并可贯穿多个敌人，射速略慢",
      "pelletsDelta": 0,
      "spreadDegrees": 0,
      "damageRatio": 1.25,
      "intervalRatio": 1.15,
      "pierceDelta": 2
    },
    "rapid": {
      "name": "速射连发",
      "description": "极高射速的弹幕压制，单发伤害降低",
      "pelletsDelta": 0,
      "spreadDegrees": 4,
      "damageRatio": 0.9,
      "intervalRatio": 0.75,
      "pierceDelta": 0
    }
  }
} as const;

/** 来自 config/events.json */
export const eventsData = {
  "events": [
    {
      "id": "new_year_2027",
      "name": "星际庆典",
      "description": "跨年特别活动，限定涂装与专属敌人配色",
      "startDate": "2027-01-01",
      "endDate": "2027-02-10",
      "previewDays": 7,
      "theme": {
        "backgroundLocation": "neptune",
        "bgmId": "bgm_solar_battle",
        "enemySkin": "festival",
        "playerSkin": "festival"
      },
      "stages": [
        {
          "id": "event_new_year_1",
          "name": "庆典特别关 · 上",
          "baseStage": "1-7",
          "limitMaterial": "festival_token",
          "limitMaterialAmount": 10
        },
        {
          "id": "event_new_year_2",
          "name": "庆典特别关 · 下",
          "baseStage": "1-9",
          "limitMaterial": "festival_token",
          "limitMaterialAmount": 20
        }
      ],
      "skins": [
        {
          "id": "skin_event_new_year_falcon",
          "shipId": "falcon",
          "name": "猎隼 · 庆典限定",
          "rarity": "epic",
          "price": 12000,
          "currency": "starCoin",
          "image": "player_falcon_victory_01"
        }
      ],
      "loginGift": {
        "shipId": "falcon",
        "skinId": "skin_event_new_year_falcon",
        "materials": {
          "festival_token": 5
        }
      },
      "pastShopItems": [
        {
          "id": "skin_event_new_year_falcon",
          "shipId": "falcon",
          "name": "猎隼 · 庆典限定（往期）",
          "rarity": "epic",
          "price": 15000,
          "currency": "starCoin",
          "image": "player_falcon_victory_01"
        }
      ],
      "exchange": [
        {
          "id": "exchange_coin",
          "material": "festival_token",
          "cost": 10,
          "reward": {
            "starCoin": 3000
          },
          "label": "星币 ×3000"
        },
        {
          "id": "exchange_shard",
          "material": "festival_token",
          "cost": 20,
          "reward": {
            "skinShard": 30,
            "crystal": 5
          },
          "label": "皮肤碎片 ×30 + 晶体 ×5"
        }
      ]
    },
    {
      "id": "spring_festival_2027",
      "name": "新春贺岁",
      "description": "春节限定活动，红金配色主题",
      "startDate": "2027-02-17",
      "endDate": "2027-03-17",
      "previewDays": 7,
      "theme": {
        "backgroundLocation": "jupiter",
        "bgmId": "bgm_solar_battle",
        "enemySkin": "newyear",
        "playerSkin": "newyear"
      },
      "stages": [
        {
          "id": "event_spring_1",
          "name": "贺岁特别关",
          "baseStage": "1-10",
          "limitMaterial": "spring_token",
          "limitMaterialAmount": 15
        }
      ],
      "skins": [
        {
          "id": "skin_event_spring_anvil",
          "shipId": "anvil",
          "name": "铁砧 · 新春限定",
          "rarity": "epic",
          "price": 12000,
          "currency": "starCoin",
          "image": "player_anvil_victory_01"
        }
      ],
      "loginGift": {
        "shipId": "anvil",
        "skinId": "skin_event_spring_anvil",
        "materials": {
          "spring_token": 5
        }
      },
      "pastShopItems": [
        {
          "id": "skin_event_spring_anvil",
          "shipId": "anvil",
          "name": "铁砧 · 新春限定（往期）",
          "rarity": "epic",
          "price": 15000,
          "currency": "starCoin",
          "image": "player_anvil_victory_01"
        }
      ],
      "exchange": [
        {
          "id": "exchange_coin",
          "material": "spring_token",
          "cost": 15,
          "reward": {
            "starCoin": 3000
          },
          "label": "星币 ×3000"
        },
        {
          "id": "exchange_shard",
          "material": "spring_token",
          "cost": 30,
          "reward": {
            "skinShard": 30,
            "crystal": 5
          },
          "label": "皮肤碎片 ×30 + 晶体 ×5"
        }
      ]
    },
    {
      "id": "midsummer_2027",
      "name": "盛夏星港",
      "description": "夏季限时活动，冰蓝主题与流星雨弹幕",
      "startDate": "2027-06-01",
      "endDate": "2027-07-12",
      "previewDays": 7,
      "theme": {
        "backgroundLocation": "saturn",
        "bgmId": "bgm_solar_battle",
        "enemySkin": "summer",
        "playerSkin": "summer"
      },
      "stages": [
        {
          "id": "event_summer_1",
          "name": "流星雨 · 上",
          "baseStage": "near-4",
          "limitMaterial": "summer_token",
          "limitMaterialAmount": 12
        },
        {
          "id": "event_summer_2",
          "name": "流星雨 · 下",
          "baseStage": "near-8",
          "limitMaterial": "summer_token",
          "limitMaterialAmount": 22
        }
      ],
      "skins": [
        {
          "id": "skin_event_summer_swift",
          "shipId": "swift",
          "name": "蜂鸟 · 盛夏限定",
          "rarity": "epic",
          "price": 12000,
          "currency": "starCoin",
          "image": "player_swift_battle_01"
        }
      ],
      "loginGift": {
        "shipId": "swift",
        "skinId": "skin_event_summer_swift",
        "materials": {
          "summer_token": 5
        }
      },
      "pastShopItems": [
        {
          "id": "skin_event_summer_swift",
          "shipId": "swift",
          "name": "蜂鸟 · 盛夏限定（往期）",
          "rarity": "epic",
          "price": 15000,
          "currency": "starCoin",
          "image": "player_swift_battle_01"
        }
      ],
      "exchange": [
        {
          "id": "exchange_coin",
          "material": "summer_token",
          "cost": 12,
          "reward": {
            "starCoin": 2500
          },
          "label": "星币 ×2500"
        },
        {
          "id": "exchange_shard",
          "material": "summer_token",
          "cost": 24,
          "reward": {
            "skinShard": 25,
            "crystal": 4
          },
          "label": "皮肤碎片 ×25 + 晶体 ×4"
        }
      ]
    },
    {
      "id": "autumn_2027",
      "name": "秋分星港",
      "description": "秋季限时活动，金色星带与彗星尾迹",
      "startDate": "2027-09-01",
      "endDate": "2027-10-12",
      "previewDays": 7,
      "theme": {
        "backgroundLocation": "mars",
        "bgmId": "bgm_solar_battle",
        "enemySkin": "autumn",
        "playerSkin": "autumn"
      },
      "stages": [
        {
          "id": "event_autumn_1",
          "name": "彗星尾迹 · 上",
          "baseStage": "near-5",
          "limitMaterial": "autumn_token",
          "limitMaterialAmount": 12
        },
        {
          "id": "event_autumn_2",
          "name": "彗星尾迹 · 下",
          "baseStage": "near-9",
          "limitMaterial": "autumn_token",
          "limitMaterialAmount": 22
        }
      ],
      "skins": [
        {
          "id": "skin_event_autumn_thor",
          "shipId": "thor",
          "name": "雷霆 · 秋分限定",
          "rarity": "epic",
          "price": 12000,
          "currency": "starCoin",
          "image": "player_thor_battle_01"
        }
      ],
      "loginGift": {
        "shipId": "thor",
        "skinId": "skin_event_autumn_thor",
        "materials": {
          "autumn_token": 5
        }
      },
      "pastShopItems": [
        {
          "id": "skin_event_autumn_thor",
          "shipId": "thor",
          "name": "雷霆 · 秋分限定（往期）",
          "rarity": "epic",
          "price": 15000,
          "currency": "starCoin",
          "image": "player_thor_battle_01"
        }
      ],
      "exchange": [
        {
          "id": "exchange_coin",
          "material": "autumn_token",
          "cost": 12,
          "reward": {
            "starCoin": 2500
          },
          "label": "星币 ×2500"
        },
        {
          "id": "exchange_shard",
          "material": "autumn_token",
          "cost": 24,
          "reward": {
            "skinShard": 25,
            "crystal": 4
          },
          "label": "皮肤碎片 ×25 + 晶体 ×4"
        }
      ]
    }
  ]
} as const;

/** 来自 config/achievements.json */
export const achievementsData = {
  "achievements": [
    {
      "id": "at_first_clear",
      "group": "battle",
      "title": "初露锋芒",
      "description": "首次通关「木星引力井」（1-1）",
      "condition": { "type": "first_clear", "stageId": "1-1" },
      "rewards": { "starCoin": 1000, "alloy": 100 }
    },
    {
      "id": "at_clear_near",
      "group": "battle",
      "title": "近域先锋",
      "description": "首次通关近域星区",
      "condition": { "type": "zone_clear", "zone": "near" },
      "rewards": { "starCoin": 2000, "crystal": 2 }
    },
    {
      "id": "at_clear_galaxy",
      "group": "battle",
      "title": "银河旅人",
      "description": "首次通关银河系星区",
      "condition": { "type": "zone_clear", "zone": "galaxy" },
      "rewards": { "starCoin": 4000, "crystal": 4 }
    },
    {
      "id": "at_clear_void",
      "group": "battle",
      "title": "深空征服者",
      "description": "首次通关深空终章",
      "condition": { "type": "zone_clear", "zone": "void" },
      "rewards": { "starCoin": 8000, "crystal": 8, "skinShard": 10 }
    },
    {
      "id": "at_no_damage",
      "group": "battle",
      "title": "无瑕之刃",
      "description": "无伤通关「小行星带突围」（1-10）",
      "condition": { "type": "no_damage", "stageId": "1-10" },
      "rewards": { "starCoin": 3000, "crystal": 3, "skinShard": 5 }
    },
    {
      "id": "at_boss_kill",
      "group": "battle",
      "title": "弑神者",
      "description": "击败任意 Boss",
      "condition": { "type": "boss_kill" },
      "rewards": { "starCoin": 2000, "crystal": 3 }
    },
    {
      "id": "at_graze_1000",
      "group": "battle",
      "title": "擦弹艺术家",
      "description": "累计擦弹 1000 次",
      "condition": { "type": "graze_total", "count": 1000 },
      "rewards": { "starCoin": 1500, "skinShard": 5 }
    },
    {
      "id": "at_kill_1000",
      "group": "battle",
      "title": "百战之师",
      "description": "累计击杀 1000 个敌人",
      "condition": { "type": "kill_total", "count": 1000 },
      "rewards": { "starCoin": 1500, "alloy": 300 }
    },
    {
      "id": "at_ship_all",
      "group": "collect",
      "title": "舰队成军",
      "description": "收集全部 6 种星舰",
      "condition": { "type": "ship_all" },
      "rewards": { "starCoin": 3000, "crystal": 5 }
    },
    {
      "id": "at_enemy_all",
      "group": "collect",
      "title": "敌舰图鉴 · 全卷",
      "description": "图鉴敌舰全部收集",
      "condition": { "type": "enemy_all" },
      "rewards": { "starCoin": 2500, "skinShard": 8 }
    },
    {
      "id": "at_boss_all",
      "group": "collect",
      "title": "Boss 图鉴 · 全卷",
      "description": "图鉴 Boss 全部收集",
      "condition": { "type": "boss_all" },
      "rewards": { "starCoin": 2500, "crystal": 5 }
    },
    {
      "id": "at_breakthrough_1",
      "group": "growth",
      "title": "初次突破",
      "description": "任意星舰突破至 I 阶",
      "condition": { "type": "breakthrough_tier", "tier": 1 },
      "rewards": { "starCoin": 2000, "crystal": 2 }
    },
    {
      "id": "at_breakthrough_3",
      "group": "growth",
      "title": "极限突破",
      "description": "任意星舰突破至 III 阶",
      "condition": { "type": "breakthrough_tier", "tier": 3 },
      "rewards": { "starCoin": 6000, "crystal": 6, "skinShard": 15 }
    },
    {
      "id": "at_ship_use_3",
      "group": "growth",
      "title": "多面手",
      "description": "使用 3 种不同星舰通关",
      "condition": { "type": "ship_use_count", "count": 3 },
      "rewards": { "starCoin": 1500, "alloy": 200 }
    },
    {
      "id": "at_signin_7",
      "group": "daily",
      "title": "一周之约",
      "description": "签到连续 7 天",
      "condition": { "type": "signin_streak", "days": 7 },
      "rewards": { "starCoin": 2000, "sweepTicket": 3 }
    },
    {
      "id": "at_daily_perfect_7",
      "group": "daily",
      "title": "完美一周",
      "description": "每日挑战连续全达成 7 天",
      "condition": { "type": "daily_perfect_streak", "days": 7 },
      "rewards": { "starCoin": 3000, "crystal": 3 }
    },
    {
      "id": "at_weekly_4",
      "group": "daily",
      "title": "月度坚持",
      "description": "周挑战连续完成 4 周",
      "condition": { "type": "weekly_streak", "weeks": 4 },
      "rewards": { "starCoin": 4000, "crystal": 4, "skinShard": 10 }
    }
  ]
} as const;

/** 来自 config/battle-pass.json */
export const battlePassData = {
  "passPrice": 3000,
  "expPerBattle": 100,
  "expPerDailyPerfect": 150,
  "expPerEventExchange": 80,
  "maxLevel": 30,
  "baseExpPerLevel": 500,
  "expGrowthPerLevel": 60,
  "freeTrack": [
    { "level": 1, "rewards": { "starCoin": 300 } },
    { "level": 2, "rewards": { "alloy": 100 } },
    { "level": 3, "rewards": { "sweepTicket": 1 } },
    { "level": 5, "rewards": { "starCoin": 500, "crystal": 1 } },
    { "level": 8, "rewards": { "skinShard": 5 } },
    { "level": 12, "rewards": { "starCoin": 800, "crystal": 2 } },
    { "level": 16, "rewards": { "sweepTicket": 2 } },
    { "level": 20, "rewards": { "starCoin": 1200, "skinShard": 8 } },
    { "level": 24, "rewards": { "crystal": 4 } },
    { "level": 28, "rewards": { "starCoin": 2000 } },
    { "level": 30, "rewards": { "starCoin": 3000, "crystal": 5, "skinShard": 15 } }
  ],
  "paidTrack": [
    { "level": 1, "rewards": { "starCoin": 600 } },
    { "level": 2, "rewards": { "skinShard": 3 } },
    { "level": 3, "rewards": { "sweepTicket": 2 } },
    { "level": 5, "rewards": { "starCoin": 1000, "crystal": 2 } },
    { "level": 8, "rewards": { "skinShard": 8 } },
    { "level": 12, "rewards": { "starCoin": 1500, "crystal": 3 } },
    { "level": 16, "rewards": { "sweepTicket": 3 } },
    { "level": 20, "rewards": { "starCoin": 2500, "skinShard": 12 } },
    { "level": 24, "rewards": { "crystal": 6 } },
    { "level": 28, "rewards": { "starCoin": 4000 } },
    { "level": 30, "rewards": { "starCoin": 6000, "crystal": 10, "skinShard": 25 } }
  ],
  "seasonLengthDays": 42,
  "seasonName": "第 {seasonId} 赛季"
} as const;

/** 全部配置表（用于一致性校验） */
export const ALL_CONFIG_DATA = {
  'ships.json': shipsData,
  'enemies.json': enemiesData,
  'stages.json': stagesData,
  'difficulty.json': difficultyData,
  'drops.json': dropsData,
  'drop-progression.json': dropProgressionData,
  'economy.json': economyData,
  'modifications.json': modificationsData,
  'breakthrough.json': breakthroughData,
  'shop.json': shopData,
  'stamina.json': staminaData,
  'escorts.json': escortsData,
  'weapons.json': weaponsData,
  'events.json': eventsData,
  'achievements.json': achievementsData,
  'battle-pass.json': battlePassData,
} as const;
