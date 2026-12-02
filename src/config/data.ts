/**
 * 配置数据（自动生成，请勿手改）
 *
 * 由 tools/sync-config.ts 从 config/*.json 生成。
 * 修改数值请改 config/ 下的 JSON，然后运行 `npm run sync:config`。
 *
 * 生成时间：2026-12-02T10:21:58.924Z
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
      "unlockText": "通关「近域星区」"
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
      "hp": 7800,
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
              "delay": 2.0,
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
              "delay": 2.0,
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
              "delay": 2.0,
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
              "delay": 2.0,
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
              "delay": 2.0,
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
      "difficultyKey": "solar_3_4",
      "backgroundLocation": "asteroid",
      "hasBoss": false,
      "timeLimit": null,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.0,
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
              "delay": 0.0,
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
              "delay": 2.0,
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
              "delay": 2.0,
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
              "interval": 1.0,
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
              "count": 10,
              "interval": 2.1,
              "path": "straight_dive",
              "enemyType": "scout"
            },
            {
              "delay": 2.0,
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
              "delay": 2.0,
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
              "delay": 2.0,
              "count": 10,
              "interval": 1.65,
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
              "delay": 2.0,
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
              "delay": 2.0,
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
              "delay": 2.0,
              "count": 10,
              "interval": 2.25,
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
              "delay": 2.0,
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
              "delay": 2.0,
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
              "delay": 2.0,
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
              "delay": 2.0,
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
              "delay": 2.0,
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
          "timeLimit": 90,
          "eliteKillTimeBonus": 5,
          "windPushSpeed": 60,
          "segments": 12,
          "corridorTopY": 260,
          "gateRadius": 220,
          "ambushRadius": 520,
          "corridorInterval": 0.5,
          "corridorLanes": 5
        }
      },
      "difficultyKey": "solar_9_10",
      "backgroundLocation": "neptune",
      "hasBoss": false,
      "timeLimit": 90,
      "waves": [
        {
          "kind": "trash",
          "entries": [
            {
              "delay": 0.0,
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
              "delay": 1.0,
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
              "delay": 0.0,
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
    }
  ]
} as const;

/** 来自 config/difficulty.json */
export const difficultyData = {
  "difficulty": [
    { "key": "solar_1_2", "hpMultiplier": 1.0, "damageMultiplier": 1.0, "bulletSpeedMultiplier": 1.0, "countMultiplier": 1.0, "expectedDuration": 105 },
    { "key": "solar_3_4", "hpMultiplier": 1.15, "damageMultiplier": 1.1, "bulletSpeedMultiplier": 1.05, "countMultiplier": 1.15, "expectedDuration": 115 },
    { "key": "boss_1_5", "hpMultiplier": 1.0, "damageMultiplier": 1.1, "bulletSpeedMultiplier": 1.05, "countMultiplier": 1.0, "expectedDuration": 60 },
    { "key": "solar_6_7", "hpMultiplier": 1.35, "damageMultiplier": 1.25, "bulletSpeedMultiplier": 1.1, "countMultiplier": 1.3, "expectedDuration": 125 },
    { "key": "boss_1_8", "hpMultiplier": 1.15, "damageMultiplier": 1.25, "bulletSpeedMultiplier": 1.1, "countMultiplier": 1.0, "expectedDuration": 60 },
    { "key": "solar_9_10", "hpMultiplier": 1.6, "damageMultiplier": 1.4, "bulletSpeedMultiplier": 1.15, "countMultiplier": 1.5, "expectedDuration": 135 },
    { "key": "near", "hpMultiplier": 2.0, "damageMultiplier": 1.7, "bulletSpeedMultiplier": 1.25, "countMultiplier": 1.7, "expectedDuration": 145 },
    { "key": "galaxy", "hpMultiplier": 3.2, "damageMultiplier": 2.4, "bulletSpeedMultiplier": 1.4, "countMultiplier": 2.2, "expectedDuration": 155 },
    { "key": "void", "hpMultiplier": 5.0, "damageMultiplier": 3.2, "bulletSpeedMultiplier": 1.55, "countMultiplier": 2.8, "expectedDuration": 165 }
  ],
  "playerDpsGrowth": [
    { "stageRange": "1-1~1-3", "multiplier": 1.0, "source": "仅主舰（MVP）" },
    { "stageRange": "1-4~1-5", "multiplier": 1.4, "source": "僚舰上线（+40%）" },
    { "stageRange": "1-6~1-10", "multiplier": 1.8, "source": "改装槽 + 舰船升级" },
    { "stageRange": "near", "multiplier": 2.0, "source": "升级 + 改装 + 僚舰满配" },
    { "stageRange": "galaxy", "multiplier": 2.6, "source": "升级 + 改装 + 僚舰满配" },
    { "stageRange": "void", "multiplier": 3.4, "source": "升级 + 改装 + 僚舰满配" }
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

/** 来自 config/economy.json */
export const economyData = {
  "stageFirstClearRewards": [
    { "stageId": "1-1", "starCoin": 800, "alloy": 120, "crystal": 0, "skinShard": 2 },
    { "stageId": "1-2", "starCoin": 1267, "alloy": 180, "crystal": 0, "skinShard": 3 },
    { "stageId": "1-3", "starCoin": 1733, "alloy": 240, "crystal": 0, "skinShard": 3 },
    { "stageId": "1-4", "starCoin": 2200, "alloy": 300, "crystal": 1, "skinShard": 4 },
    { "stageId": "1-5", "starCoin": 2667, "alloy": 360, "crystal": 2, "skinShard": 5 },
    { "stageId": "1-6", "starCoin": 3133, "alloy": 420, "crystal": 2, "skinShard": 5 },
    { "stageId": "1-7", "starCoin": 3600, "alloy": 480, "crystal": 3, "skinShard": 6 },
    { "stageId": "1-8", "starCoin": 4067, "alloy": 540, "crystal": 4, "skinShard": 6 },
    { "stageId": "1-9", "starCoin": 4533, "alloy": 600, "crystal": 5, "skinShard": 7 },
    { "stageId": "1-10", "starCoin": 5000, "alloy": 660, "crystal": 6, "skinShard": 8 }
  ],
  "repeatRewards": [
    { "stageId": "1-1", "starCoin": 120, "alloy": 30, "crystal": 0 },
    { "stageId": "1-2", "starCoin": 180, "alloy": 45, "crystal": 0 },
    { "stageId": "1-3", "starCoin": 240, "alloy": 60, "crystal": 0 },
    { "stageId": "1-4", "starCoin": 300, "alloy": 75, "crystal": 0 },
    { "stageId": "1-5", "starCoin": 400, "alloy": 100, "crystal": 0 },
    { "stageId": "1-6", "starCoin": 360, "alloy": 90, "crystal": 0 },
    { "stageId": "1-7", "starCoin": 420, "alloy": 105, "crystal": 0 },
    { "stageId": "1-8", "starCoin": 480, "alloy": 120, "crystal": 0 },
    { "stageId": "1-9", "starCoin": 500, "alloy": 125, "crystal": 0 },
    { "stageId": "1-10", "starCoin": 560, "alloy": 140, "crystal": 0 }
  ],
  "currencies": {
    "starCoin": "星币（关卡掉落）",
    "alloy": "合金材料（升级/改装）",
    "crystal": "稀有晶体（突破/限定舰）",
    "skinShard": "皮肤碎片（掉落集齐兑换）"
  }
} as const;

/** 全部配置表（用于一致性校验） */
export const ALL_CONFIG_DATA = {
  'ships.json': shipsData,
  'enemies.json': enemiesData,
  'stages.json': stagesData,
  'difficulty.json': difficultyData,
  'drops.json': dropsData,
  'economy.json': economyData,
} as const;
