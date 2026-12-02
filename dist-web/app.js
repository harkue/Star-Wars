// src/config/data.ts
var shipsData = {
  "ships": [
    {
      "id": "falcon",
      "name": "\u730E\u96BC Falcon",
      "role": "\u5747\u8861\u7A81\u51FB",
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
        "name": "\u76F8\u4F4D\u95EA\u907F",
        "cooldown": 8,
        "duration": 2,
        "description": "2s \u65E0\u654C + \u51B2\u523A 600 px/s",
        "params": {
          "dashSpeed": 600,
          "collisionDamage": 40
        }
      },
      "unlockText": "\u521D\u59CB\u673A\u4F53"
    },
    {
      "id": "anvil",
      "name": "\u94C1\u7827 Anvil",
      "role": "\u91CD\u88C5\u70AE\u53F0",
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
        "name": "\u62A4\u76FE\u5C55\u5F00",
        "cooldown": 12,
        "duration": 3,
        "description": "3s \u5438\u6536\u4F24\u5BB3\u5E76\u53CD\u5F39\u5F39\u5E55",
        "params": {
          "absorbRatio": 0.6,
          "damageReduction": 0.7,
          "reflectDamage": 15
        }
      },
      "unlockText": "\u901A\u5173\u300C\u5C0F\u884C\u661F\u5E26\u300D"
    },
    {
      "id": "swift",
      "name": "\u8702\u9E1F Swift",
      "role": "\u9AD8\u901F\u6E38\u51FB",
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
        "bulletSpeed": 1e3,
        "splashRadius": 0,
        "splashFactor": 0,
        "pierce": 1
      },
      "skill": {
        "id": "decoy",
        "name": "\u6B8B\u5F71\u8BF1\u9975",
        "cooldown": 10,
        "duration": 4,
        "description": "\u91CA\u653E\u8BF1\u9975\u5438\u5F15\u654C\u65B9\u706B\u529B",
        "params": {
          "decoyCount": 2,
          "decoyHp": 20
        }
      },
      "unlockText": "\u901A\u5173\u300C\u91D1\u661F\u8F68\u9053\u300D"
    },
    {
      "id": "thor",
      "name": "\u96F7\u9706 Thor",
      "role": "\u706B\u529B\u65D7\u8230",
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
        "name": "\u5BFC\u5F39\u9F50\u5C04",
        "cooldown": 12,
        "duration": 0,
        "description": "\u4E00\u6B21\u91CA\u653E 12 \u679A\u8FFD\u8E2A\u5F39",
        "params": {
          "missileCount": 12,
          "missileDamage": 25,
          "fireArcDegrees": 120,
          "missileCooldown": 6
        }
      },
      "unlockText": "\u901A\u5173\u300C\u6728\u661F\u8F68\u9053\u300D"
    },
    {
      "id": "shade",
      "name": "\u5E7D\u5F71 Shade",
      "role": "\u6F5C\u884C\u7A81\u51FB",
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
        "name": "\u76F8\u4F4D\u9690\u8EAB",
        "cooldown": 14,
        "duration": 3,
        "description": "3s \u9690\u5F62\uFF0C\u63A5\u89E6\u5373\u79D2\u6740\u654C\u4EBA",
        "params": {
          "contactDamage": 999
        }
      },
      "unlockText": "\u901A\u5173\u300C\u8FD1\u57DF\u661F\u533A\u300D"
    },
    {
      "id": "titan",
      "name": "\u6CF0\u5766 Titan",
      "role": "\u7EC8\u6781\u5821\u5792",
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
        "name": "\u6CF0\u5766\u4E4B\u58C1",
        "cooldown": 20,
        "duration": 5,
        "description": "\u5168\u5C4F\u62A4\u76FE 5s",
        "params": {
          "absorb": 150,
          "damageReduction": 0.5
        }
      },
      "unlockText": "\u901A\u5173\u300C\u94F6\u6CB3\u65CB\u81C2\u300D"
    }
  ]
};
var enemiesData = {
  "enemies": [
    {
      "id": "scout",
      "name": "\u4FA6\u5BDF\u5175 Scout",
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
      "name": "\u62E6\u622A\u8005 Interceptor",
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
      "name": "\u7A81\u51FB\u8005 Striker",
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
      "name": "\u70AE\u53F0 Turret",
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
      "name": "\u8702\u7FA4\u673A Swarmling",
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
      "name": "\u81EA\u7206\u866B Bomber",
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
      "name": "\u7CBE\u82F1\u62A4\u536B Elite",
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
      "fireInterval": 2,
      "weakPoint": "core",
      "firstAppear": "1-4",
      "assetVariant": "core"
    },
    {
      "id": "carrier",
      "name": "\u65E0\u4EBA\u673A\u6BCD\u8230 Carrier",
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
      "name": "\u9690\u5F62\u6E17\u900F\u8005 Phantom",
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
      "name": "\u865A\u7A7A\u541E\u566C\u8005 Devourer",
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
      "fireInterval": 3,
      "weakPoint": "core",
      "firstAppear": "void-1",
      "assetVariant": "void"
    },
    {
      "id": "warper",
      "name": "\u8DC3\u8FC1\u8005 Warper",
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
      "name": "\u6BCD\u5DE2 Seraph",
      "faction": "hive",
      "hp": 3500,
      "phaseThresholds": [
        0.7,
        0.4
      ],
      "pattern": "\u6247\u5F62 8 \u53D1\uFF0C\u5F39\u901F 280\uFF0C\u95F4\u9694 1.2s",
      "mechanics": "\u6BCF 6 s \u4EA7\u51FA 2 \u53EA\u8702\u7FA4\u673A\uFF1B\u5F31\u70B9\u5728\u8179\u90E8\uFF08\u9700\u7ED5\u540E\uFF0C\u547D\u4E2D\u500D\u7387 \xD72\uFF09",
      "stageId": "1-5",
      "weakPoint": "core",
      "assetVariant": "hive"
    },
    {
      "id": "magmion",
      "name": "\u7194\u5CA9\u5DE8\u4EBA Magmion",
      "faction": "core",
      "hp": 3850,
      "phaseThresholds": [
        0.7,
        0.4
      ],
      "pattern": "\u843D\u77F3 3 \u53D1\uFF08\u629B\u7269\u7EBF\uFF0C\u4F24\u5BB3 18\uFF09+ \u73AF\u5F62 12 \u53D1",
      "mechanics": "\u80CC\u90E8\u6563\u70ED\u53E3\u4E3A\u5F31\u70B9\uFF0C\u547D\u4E2D\u500D\u7387 \xD72\uFF1B\u843D\u5730\u51B2\u51FB\u6CE2\u6709 0.8 s \u9884\u8B66",
      "stageId": "1-8",
      "weakPoint": "armor",
      "assetVariant": "hive"
    },
    {
      "id": "archon",
      "name": "\u673A\u68B0\u6CF0\u5766 Archon",
      "faction": "core",
      "hp": 5500,
      "phaseThresholds": [
        0.75,
        0.5,
        0.25
      ],
      "pattern": "\u73AF\u7ED5\u6FC0\u5149\u70AE\u5854 4 \u5EA7\uFF08\u6301\u7EED\u626B\u5C04\uFF09",
      "mechanics": "\u4E09\u5C42\u62A4\u76FE\u8282\u70B9\u9700\u9010\u4E2A\u51FB\u7834\uFF0C\u8282\u70B9 HP 400\uFF0C\u51FB\u7834\u540E\u5168\u5C4F\u5F39\u5E55 0.6 s \u9884\u8B66",
      "stageId": "near-3",
      "weakPoint": "core",
      "assetVariant": "hive"
    },
    {
      "id": "nyx",
      "name": "\u566C\u661F\u8005 Nyx",
      "faction": "void",
      "hp": 7800,
      "phaseThresholds": [
        0.7,
        0.4
      ],
      "pattern": "\u9ED1\u6D1E\u5F39\u5E55\uFF08\u87BA\u65CB 16 \u53D1\uFF09+ \u7A7A\u95F4\u541E\u566C",
      "mechanics": "\u73A9\u5BB6\u88AB\u5438\u5165\u65F6\u6301\u7EED\u6389\u8840\uFF0C\u9700\u53CD\u5411\u51B2\u523A\u6323\u8131",
      "stageId": "galaxy-3",
      "weakPoint": "core",
      "assetVariant": "hive"
    },
    {
      "id": "omega",
      "name": "\u7EC8\u7109\u9020\u7269 Omega",
      "faction": "void",
      "hp": 11050,
      "phaseThresholds": [
        0.75,
        0.5,
        0.25
      ],
      "pattern": "\u53EC\u5524 + \u6FC0\u5149 + \u62A4\u76FE\u5168\u673A\u5236\u6DF7\u5408",
      "mechanics": "\u6BCF\u9636\u6BB5\u65B0\u589E\u4E00\u79CD\u673A\u5236\uFF0C\u9636\u6BB5\u5207\u6362\u6709 1 s \u65E0\u654C + \u6F14\u51FA",
      "stageId": "void-8",
      "weakPoint": "core",
      "assetVariant": "hive"
    }
  ]
};
var stagesData = {
  "stages": [
    {
      "id": "1-1",
      "name": "\u91D1\u661F\u8F68\u9053",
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
      "name": "\u786B\u5316\u7269\u4E91",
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
      "name": "\u9668\u77F3\u8D70\u5ECA",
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
      "name": "\u8702\u5DE2\u6BCD\u4F53",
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
      "name": "\u5C0F\u884C\u661F\u5E26",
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
      "name": "\u8F68\u9053\u94BB\u63A2",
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
      "name": "\u6728\u661F\u5F15\u529B\u4E95",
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
      "name": "\u5DE8\u884C\u661F\u4E4B\u6012",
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
      "name": "\u6D77\u738B\u661F\u8FB9\u5883",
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
      "name": "\u6DF1\u7A7A\u4E4B\u95E8",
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
    }
  ]
};
var difficultyData = {
  "difficulty": [
    { "key": "solar_1_2", "hpMultiplier": 1, "damageMultiplier": 1, "bulletSpeedMultiplier": 1, "countMultiplier": 1, "expectedDuration": 105 },
    { "key": "solar_3_4", "hpMultiplier": 1.15, "damageMultiplier": 1.1, "bulletSpeedMultiplier": 1.05, "countMultiplier": 1.15, "expectedDuration": 115 },
    { "key": "boss_1_5", "hpMultiplier": 1, "damageMultiplier": 1.1, "bulletSpeedMultiplier": 1.05, "countMultiplier": 1, "expectedDuration": 60 },
    { "key": "solar_6_7", "hpMultiplier": 1.35, "damageMultiplier": 1.25, "bulletSpeedMultiplier": 1.1, "countMultiplier": 1.3, "expectedDuration": 125 },
    { "key": "boss_1_8", "hpMultiplier": 1.15, "damageMultiplier": 1.25, "bulletSpeedMultiplier": 1.1, "countMultiplier": 1, "expectedDuration": 60 },
    { "key": "solar_9_10", "hpMultiplier": 1.6, "damageMultiplier": 1.4, "bulletSpeedMultiplier": 1.15, "countMultiplier": 1.5, "expectedDuration": 135 },
    { "key": "near", "hpMultiplier": 2, "damageMultiplier": 1.7, "bulletSpeedMultiplier": 1.25, "countMultiplier": 1.7, "expectedDuration": 145 },
    { "key": "galaxy", "hpMultiplier": 3.2, "damageMultiplier": 2.4, "bulletSpeedMultiplier": 1.4, "countMultiplier": 2.2, "expectedDuration": 155 },
    { "key": "void", "hpMultiplier": 5, "damageMultiplier": 3.2, "bulletSpeedMultiplier": 1.55, "countMultiplier": 2.8, "expectedDuration": 165 }
  ],
  "playerDpsGrowth": [
    { "stageRange": "1-1~1-3", "multiplier": 1, "source": "\u4EC5\u4E3B\u8230\uFF08MVP\uFF09" },
    { "stageRange": "1-4~1-5", "multiplier": 1.4, "source": "\u50DA\u8230\u4E0A\u7EBF\uFF08+40%\uFF09" },
    { "stageRange": "1-6~1-10", "multiplier": 1.8, "source": "\u6539\u88C5\u69FD + \u8230\u8239\u5347\u7EA7" },
    { "stageRange": "near", "multiplier": 2, "source": "\u5347\u7EA7 + \u6539\u88C5 + \u50DA\u8230\u6EE1\u914D" },
    { "stageRange": "galaxy", "multiplier": 2.6, "source": "\u5347\u7EA7 + \u6539\u88C5 + \u50DA\u8230\u6EE1\u914D" },
    { "stageRange": "void", "multiplier": 3.4, "source": "\u5347\u7EA7 + \u6539\u88C5 + \u50DA\u8230\u6EE1\u914D" }
  ]
};
var dropsData = {
  "drops": {
    "normal": [
      { "chance": 0.08, "item": "energy", "amount": [1, 1] },
      { "chance": 0.12, "item": "ammo", "amount": [3, 3] },
      { "chance": 0.3, "item": "star_coin", "amount": [8, 20] }
    ],
    "elite": [
      { "chance": 1, "item": "shield_module", "amount": [1, 1] },
      { "chance": 1, "item": "star_coin", "amount": [200, 400] },
      { "chance": 1, "item": "material", "amount": [1, 1] }
    ],
    "boss": [
      { "chance": 1, "item": "star_coin", "amount": [3e3, 5e3] },
      { "chance": 1, "item": "crystal", "amount": [2, 5] },
      { "chance": 1, "item": "shield_module", "amount": [3, 5] },
      { "chance": 1, "item": "blueprint", "amount": [1, 1] }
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
};
var economyData = {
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
    { "stageId": "1-10", "starCoin": 5e3, "alloy": 660, "crystal": 6, "skinShard": 8 }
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
    "starCoin": "\u661F\u5E01\uFF08\u5173\u5361\u6389\u843D\uFF09",
    "alloy": "\u5408\u91D1\u6750\u6599\uFF08\u5347\u7EA7/\u6539\u88C5\uFF09",
    "crystal": "\u7A00\u6709\u6676\u4F53\uFF08\u7A81\u7834/\u9650\u5B9A\u8230\uFF09",
    "skinShard": "\u76AE\u80A4\u788E\u7247\uFF08\u6389\u843D\u96C6\u9F50\u5151\u6362\uFF09"
  }
};

// src/config/index.ts
var ConfigError = class extends Error {
  constructor(message) {
    super(`\u914D\u7F6E\u6821\u9A8C\u5931\u8D25: ${message}`);
    this.name = "ConfigError";
  }
};
var VALID_OBJECTIVE_TYPES = [
  "exterminate",
  "escort",
  "hold",
  "extract",
  "traverse"
];
function validate(config) {
  for (const ship of config.ships.values()) {
    if (ship.armor <= 0) throw new ConfigError(`\u8230\u8239 ${ship.id} \u88C5\u7532\u5FC5\u987B\u4E3A\u6B63`);
    if (ship.mainGun.interval <= 0) {
      throw new ConfigError(`\u8230\u8239 ${ship.id} \u4E3B\u70AE\u95F4\u9694\u5FC5\u987B\u4E3A\u6B63`);
    }
    const dps = ship.mainGun.pellets * ship.mainGun.damage / ship.mainGun.interval;
    if (dps <= 0) throw new ConfigError(`\u8230\u8239 ${ship.id} DPS \u8BA1\u7B97\u4E3A 0`);
  }
  for (const enemy of config.enemies.values()) {
    if (enemy.hp <= 0) throw new ConfigError(`\u654C\u8230 ${enemy.id} HP \u5FC5\u987B\u4E3A\u6B63`);
    if (enemy.firePattern !== "none" && enemy.bulletSpeed === null) {
      throw new ConfigError(`\u654C\u8230 ${enemy.id} \u6709\u5F00\u706B\u6A21\u5F0F\u4F46\u672A\u914D\u7F6E\u5F39\u901F`);
    }
  }
  const bossStageIds = /* @__PURE__ */ new Set();
  for (const boss of config.bosses.values()) {
    bossStageIds.add(boss.stageId);
  }
  for (const stage of config.stages.values()) {
    if (!VALID_OBJECTIVE_TYPES.includes(stage.objective.type)) {
      throw new ConfigError(`\u5173\u5361 ${stage.id} \u76EE\u6807\u7C7B\u578B\u975E\u6CD5: ${stage.objective.type}`);
    }
    if (!config.difficulty.has(stage.difficultyKey)) {
      throw new ConfigError(`\u5173\u5361 ${stage.id} \u5F15\u7528\u4E86\u4E0D\u5B58\u5728\u7684\u96BE\u5EA6\u5C42\u7EA7 ${stage.difficultyKey}`);
    }
    if (stage.waves.length === 0) {
      throw new ConfigError(`\u5173\u5361 ${stage.id} \u6CA1\u6709\u914D\u7F6E\u6CE2\u6B21`);
    }
    const hasBossWave = stage.waves.some((w) => w.kind === "boss");
    if (hasBossWave !== stage.hasBoss) {
      throw new ConfigError(`\u5173\u5361 ${stage.id} \u7684 hasBoss \u6807\u8BB0\u4E0E\u6CE2\u6B21\u8868\u4E0D\u4E00\u81F4`);
    }
    if (hasBossWave && !bossStageIds.has(stage.id)) {
      throw new ConfigError(`\u5173\u5361 ${stage.id} \u6807\u8BB0\u4E3A Boss \u5173\u4F46\u7F3A\u5C11 Boss \u914D\u7F6E`);
    }
    if (stage.objective.type === "extract" && stage.timeLimit === null) {
      throw new ConfigError(`\u5173\u5361 ${stage.id} \u4E3A\u64A4\u79BB\u5173\u4F46\u672A\u914D\u7F6E\u5012\u8BA1\u65F6`);
    }
  }
  for (const [stageId] of config.firstClearRewards) {
    if (!config.stages.has(stageId)) {
      throw new ConfigError(`\u5956\u52B1\u914D\u7F6E\u5F15\u7528\u4E86\u4E0D\u5B58\u5728\u7684\u5173\u5361 ${stageId}`);
    }
  }
}
var cached = null;
function loadConfig() {
  if (cached) return cached;
  const shipsFile = shipsData;
  const enemiesFile = enemiesData;
  const stagesFile = stagesData;
  const difficultyFile = difficultyData;
  const dropsFile = dropsData;
  const economyFile = economyData;
  const config = {
    ships: new Map(shipsFile.ships.map((s) => [s.id, s])),
    enemies: new Map(enemiesFile.enemies.map((e) => [e.id, e])),
    bosses: new Map(enemiesFile.bosses.map((b) => [b.id, b])),
    stages: new Map(stagesFile.stages.map((s) => [s.id, s])),
    stageOrder: stagesFile.stages.map((s) => s.id),
    difficulty: new Map(difficultyFile.difficulty.map((d) => [d.key, d])),
    playerDpsGrowth: difficultyFile.playerDpsGrowth,
    drops: dropsFile.drops,
    energyGain: dropsFile.energyGain,
    energy: dropsFile.energy,
    ammo: dropsFile.ammo,
    skill: dropsFile.skill,
    targetUnitAttack: dropsFile.targetUnitAttack,
    sweep: dropsFile.sweep,
    firstClearRewards: new Map(
      economyFile.stageFirstClearRewards.map((r) => [r.stageId, r])
    ),
    repeatRewards: new Map(economyFile.repeatRewards.map((r) => [r.stageId, r])),
    currencies: economyFile.currencies
  };
  validate(config);
  cached = config;
  return config;
}
function getDifficulty(config, stage) {
  const d = config.difficulty.get(stage.difficultyKey);
  if (!d) throw new ConfigError(`\u7F3A\u5C11\u96BE\u5EA6\u914D\u7F6E ${stage.difficultyKey}`);
  return d;
}
function getTargetUnitConfig(config, stage) {
  const p = stage.objective.params;
  if (stage.objective.type === "escort") {
    return {
      hp: Number(p.escortHp ?? 400),
      shield: Number(p.escortShield ?? 150),
      shieldRegen: 10,
      speed: Number(p.escortSpeed ?? 140),
      radius: 26
    };
  }
  if (stage.objective.type === "hold") {
    return {
      hp: Number(p.outpostHp ?? 500),
      shield: Number(p.outpostShield ?? 200),
      shieldRegen: 5,
      speed: 0,
      radius: 40
    };
  }
  return null;
}

// src/core/types.ts
var SCREEN = {
  width: 1080,
  height: 1920,
  /** 玩家活动区上边界（其上方为敌机活动区） */
  playerAreaTop: 768,
  /** 玩家活动区下边界 */
  playerAreaBottom: 1856
};
var PLAYER_START_RATIO = 0.7;
var ENEMY_SPAWN_Y = -80;
var ENEMY_EXIT_Y = 2040;
var GLOBAL = {
  playerRadius: 14,
  enemyBulletMinSpawnDistance: 120,
  hitInvincibleDuration: 1,
  grazeExtraDistance: 18,
  weakPointDamageMultiplier: 2,
  hitStopDuration: 0.06,
  /** 走位损耗系数：Boss 战实际有效输出占比（由模拟实测反推，PRD 附录 A.5） */
  bossEffectiveOutputRatio: 0.5,
  /**
   * 同屏敌方弹幕上限（PRD §7.3 预算 300 发）
   * 超过上限时敌人暂停开火，避免弹幕无限累积淹没屏幕。
   * 这是弹幕类游戏的核心手感约束：屏幕上永远要留有可躲避的空隙。
   */
  maxEnemyBullets: 300,
  /** 同屏敌人上限（PRD §7.3 预算 120 个） */
  maxEnemies: 120
};

// src/core/battle/pool.ts
var ActiveList = class {
  items = [];
  /** 活跃实体数缓存 */
  aliveCount = 0;
  add(item) {
    this.items.push(item);
    if (item.alive) this.aliveCount += 1;
  }
  /** 遍历全部（调用方自行跳过 alive=false） */
  forEach(fn) {
    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i];
      if (item.alive) fn(item);
    }
  }
  /** 移除已失效对象（每帧末尾调用一次） */
  compact() {
    let write = 0;
    let alive = 0;
    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i];
      if (item.alive) {
        this.items[write++] = item;
        alive += 1;
      }
    }
    this.items.length = write;
    this.aliveCount = alive;
  }
  get size() {
    return this.items.length;
  }
  /** 活跃对象数（O(1)） */
  countAlive() {
    return this.aliveCount;
  }
  clear() {
    this.items.length = 0;
    this.aliveCount = 0;
  }
};

// src/core/battle/entities.ts
function createPlayerStats() {
  return {
    kills: 0,
    eliteKills: 0,
    bossKills: 0,
    graze: 0,
    maxCombo: 0,
    combo: 0,
    damageTaken: 0,
    skillUses: 0
  };
}

// src/core/battle/math.ts
function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}
function clampToRect(p, rect) {
  return {
    x: clamp(p.x, rect.x, rect.x + rect.w),
    y: clamp(p.y, rect.y, rect.y + rect.h)
  };
}
function distanceSq(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}
function circlesOverlap(ax, ay, ar, bx, by, br) {
  const r = ar + br;
  return distanceSq({ x: ax, y: ay }, { x: bx, y: by }) <= r * r;
}
var PLAYER_AREA = {
  x: 0,
  y: SCREEN.playerAreaTop,
  w: SCREEN.width,
  h: SCREEN.playerAreaBottom - SCREEN.playerAreaTop
};
var ENEMY_SPAWN_BAND = {
  x: -60,
  y: -120,
  w: SCREEN.width + 120,
  h: 120
};
function pathPosition(kind, t, startX, startY, endX, endY) {
  switch (kind) {
    case "straight_dive": {
      const tt = Math.min(1, t);
      return { x: startX + (endX - startX) * tt, y: startY + (endY - startY) * tt };
    }
    case "arc": {
      const midX = (startX + endX) / 2;
      const midY = (startY + endY) / 2;
      const offset = Math.abs(endX - startX) * 0.25 + 60;
      const ctrl = { x: midX + offset, y: midY };
      const u = 1 - t;
      return {
        x: u * u * startX + 2 * u * t * ctrl.x + t * t * endX,
        y: u * u * startY + 2 * u * t * ctrl.y + t * t * endY
      };
    }
    case "side_cut": {
      const u = 1 - t;
      const ctrl = { x: endX + (startX - endX) * 0.3, y: startY };
      return {
        x: u * u * startX + 2 * u * t * ctrl.x + t * t * endX,
        y: u * u * startY + 2 * u * t * ctrl.y + t * t * endY
      };
    }
    case "flank": {
      const u = 1 - t;
      const ctrl = { x: endX + 200, y: endY - 300 };
      return {
        x: u * u * startX + 2 * u * t * ctrl.x + t * t * endX,
        y: u * u * startY + 2 * u * t * ctrl.y + t * t * endY
      };
    }
    case "hover":
    default: {
      const drift = Math.sin(t * Math.PI * 4) * 30;
      return {
        x: startX + (endX - startX) * t + drift,
        y: startY + (endY - startY) * t
      };
    }
  }
}
var Rng = class {
  state;
  constructor(seed = 1) {
    this.state = seed >>> 0 || 1;
  }
  /** [0, 1) */
  next() {
    let x = this.state;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    this.state = x >>> 0;
    return this.state / 4294967296;
  }
  /** [min, max) */
  range(min, max) {
    return min + this.next() * (max - min);
  }
  /** [min, max] 整数 */
  int(min, max) {
    return Math.floor(this.range(min, max + 1));
  }
  pick(arr) {
    return arr[Math.floor(this.next() * arr.length)];
  }
};

// src/core/battle/world.ts
var nextEntityId = 1;
var BattleWorld = class {
  player;
  enemies = new ActiveList();
  playerBullets = new ActiveList();
  enemyBullets = new ActiveList();
  pickups = new ActiveList();
  /** 目标单位（护送/防守） */
  targetUnit;
  /** 波次状态 */
  waveIndex = 0;
  waveTimer = 0;
  entryTimers = [];
  /** 关卡计时 */
  elapsed = 0;
  timeRemaining;
  /** 穿越关纵向推进进度 0→1（PRD §5.4.5） */
  traverseProgress = 0;
  traverseStartY = 0;
  /** 穿越关分段推进：需依次穿越的段数 */
  traverseSegments = 1;
  traverseSegment = 0;
  /** 穿越关走廊顶部 y */
  corridorTopY = 0;
  /** 撤离关撤离区 y（玩家抵达此高度即通关，PRD §5.4.4） */
  extractZoneY = EXTRACT_ZONE_Y;
  /** 当前段的计时器 */
  segmentTimer = 0;
  /** 闸门判定半径：该范围内有存活敌人时闸门关闭（逻辑像素） */
  gateCheckRadius = 220;
  /** 敌人布点的段轮转游标 */
  enemyGateCursor = 0;
  /** 闸门锚点：各段终点附近的敌人布点 y */
  gateAnchorY() {
    const segmentHeight = (this.traverseStartY - this.corridorTopY) / Math.max(1, this.traverseSegments);
    const segment = this.enemyGateCursor % Math.max(1, this.traverseSegments);
    this.enemyGateCursor += 1;
    return this.traverseStartY - segmentHeight * (segment + 1);
  }
  /** 弹幕走廊参数（推进类关卡） */
  corridorTimer = 0;
  corridorInterval = 0.55;
  corridorLaneCount = 5;
  /** 撤离关风压推力 */
  windPush = 0;
  /** 撤离关：击破精英回补的时间（秒） */
  eliteKillTimeBonus = 0;
  /** 敌人攻击目标单位的参数（间隔/伤害），来自配置表 */
  targetUnitAttack = { interval: 0.5, damage: 20 };
  /** 事件队列（表现层每帧消费） */
  events = [];
  /** 是否已结束 */
  finished = false;
  outcome = null;
  /** 命中停顿剩余时间 */
  hitStopTimer = 0;
  rng;
  opts;
  stage;
  constructor(opts) {
    this.opts = opts;
    this.stage = opts.stage;
    this.rng = new Rng(opts.rngSeed ?? 12345);
    this.windPush = opts.windPush ?? 0;
    this.eliteKillTimeBonus = opts.eliteKillTimeBonus ?? 0;
    this.targetUnitAttack = opts.targetUnitAttack ?? { interval: 0.5, damage: 20 };
    this.timeRemaining = opts.timeLimit;
    const ship = opts.ship;
    this.player = {
      kind: "player",
      alive: true,
      x: SCREEN.width / 2,
      y: PLAYER_AREA.y + PLAYER_AREA.h * PLAYER_START_RATIO,
      vx: 0,
      vy: 0,
      hp: ship.armor,
      maxHp: ship.armor,
      shield: ship.shield,
      maxShield: ship.shield,
      armor: ship.armor,
      speed: ship.speed,
      radius: ship.radius,
      fireTimer: 0,
      fireInterval: ship.mainGun.interval,
      skillCooldown: 0,
      skillDuration: 0,
      skillActive: false,
      invincibleTimer: 0,
      noDamageTimer: 0,
      energy: 100,
      maxEnergy: 100,
      ammo: 20,
      stats: createPlayerStats()
    };
    this.targetUnit = opts.targetUnit ?? null;
    this.traverseStartY = this.player.y;
    const corridorInterval = Number(
      this.stage.objective.params.corridorInterval ?? 0
    );
    if (corridorInterval > 0) {
      this.corridorInterval = corridorInterval;
      this.corridorLaneCount = Number(
        this.stage.objective.params.corridorLanes ?? 5
      );
      this.corridorTimer = 0;
    } else {
      this.corridorInterval = Infinity;
    }
    if (this.stage.objective.type === "traverse" || this.stage.objective.type === "extract") {
      this.traverseSegments = Number(
        this.stage.objective.params.segments ?? 1
      );
      this.corridorTopY = Number(this.stage.objective.params.corridorTopY ?? 60);
    }
    if (this.stage.objective.type === "extract") {
      this.extractZoneY = Number(
        this.stage.objective.params.extractZoneY ?? EXTRACT_ZONE_Y
      );
      this.traverseSegments = Number(
        this.stage.objective.params.segments ?? 1
      );
      this.gateCheckRadius = Number(
        this.stage.objective.params.gateRadius ?? 220
      );
    }
  }
  /** 事件出队 */
  drainEvents() {
    if (this.events.length === 0) return EMPTY_EVENTS;
    const out = this.events.slice();
    this.events.length = 0;
    return out;
  }
  /** 主更新 */
  update(dt, input2) {
    if (this.finished) return;
    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= dt;
      return;
    }
    this.elapsed += dt;
    if (this.timeRemaining !== null) {
      this.timeRemaining -= dt;
      if (this.timeRemaining <= 0) {
        this.timeRemaining = 0;
        this.fail("timeout");
        return;
      }
    }
    this.updatePlayer(dt, input2);
    this.updateWaves(dt);
    this.updateEnemies(dt);
    this.updatePlayerBullets(dt);
    this.updateEnemyBullets(dt);
    this.updatePickups(dt);
    if (this.targetUnit) this.updateTargetUnit(dt);
    this.checkCollisions(dt);
    this.checkOutcome();
    if (!this.player.alive && !this.finished) {
      this.fail("player_dead");
    }
    this.enemies.compact();
    this.playerBullets.compact();
    this.enemyBullets.compact();
    this.pickups.compact();
  }
  // ── 玩家 ──────────────────────────────────────────────
  updatePlayer(dt, input2) {
    const p = this.player;
    if (input2.moveX !== 0 || input2.moveY !== 0) {
      const len = Math.hypot(input2.moveX, input2.moveY) || 1;
      const nx = input2.moveX / len;
      const ny = input2.moveY / len;
      const targetVx = nx * p.speed;
      const targetVy = ny * p.speed;
      const accel = Math.min(1, dt * 12);
      p.vx += (targetVx - p.vx) * accel;
      p.vy += (targetVy - p.vy) * accel;
    } else {
      const decel = Math.min(1, dt * 10);
      p.vx -= p.vx * decel;
      p.vy -= p.vy * decel;
    }
    if (this.windPush !== 0) {
      p.vy += this.windPush * dt;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (this.stage.objective.type === "traverse" || this.stage.objective.type === "extract") {
      this.segmentTimer += dt;
      const segmentHeight = (this.traverseStartY - this.corridorTopY) / this.traverseSegments;
      const segmentEndY = this.traverseStartY - segmentHeight * (this.traverseSegment + 1);
      if (p.y <= segmentEndY) {
        let blocked = false;
        this.enemies.forEach((e) => {
          if (!e.alive) return;
          if (e.gateSegment === this.traverseSegment) blocked = true;
        });
        if (blocked) {
          p.y = segmentEndY + 8;
          p.vy = 0;
        } else {
          this.traverseSegment += 1;
          if (this.traverseSegment >= this.traverseSegments) {
            this.traverseProgress = 1;
          }
          this.segmentTimer = 0;
        }
      }
      this.traverseProgress = Math.min(
        1,
        this.traverseSegment / this.traverseSegments
      );
    }
    const isVerticalStage = this.stage.objective.type === "traverse" || this.stage.objective.type === "extract";
    const bounds = isVerticalStage ? { x: 0, y: 0, w: SCREEN.width, h: SCREEN.height - 200 } : PLAYER_AREA;
    const clamped = clampToRect({ x: p.x, y: p.y }, bounds);
    if (clamped.x !== p.x) p.vx = 0;
    if (clamped.y !== p.y) p.vy = 0;
    p.x = clamped.x;
    p.y = clamped.y;
    if (p.invincibleTimer > 0) p.invincibleTimer -= dt;
    if (p.skillCooldown > 0) p.skillCooldown -= dt;
    if (p.skillDuration > 0) {
      p.skillDuration -= dt;
      if (p.skillDuration <= 0) {
        p.skillDuration = 0;
        p.skillActive = false;
      }
    }
    if (p.noDamageTimer > 0) p.noDamageTimer -= dt;
    const ship = this.opts.ship;
    if (p.shield < p.maxShield && p.noDamageTimer <= 0 && p.noDamageTimer > -ship.shieldRegenDelay) {
      p.shield = Math.min(p.maxShield, p.shield + ship.shieldRegen * dt);
    }
    p.energy = Math.min(p.maxEnergy, p.energy + 6 * dt);
    p.fireTimer -= dt;
    if (p.fireTimer <= 0) {
      this.firePlayerGun();
      p.fireTimer += p.fireInterval;
      if (p.fireTimer < 0) p.fireTimer = 0;
    }
    this.updateBulletCorridor(dt);
  }
  /** 弹幕走廊：在玩家推进路径前方持续生成弹幕 */
  updateBulletCorridor(dt) {
    const type = this.stage.objective.type;
    if (type !== "traverse" && type !== "extract") return;
    this.corridorTimer -= dt;
    if (this.corridorTimer > 0) return;
    this.corridorTimer = this.corridorInterval;
    const aheadY = Math.max(60, this.player.y - 420);
    const lanes = this.corridorLaneCount;
    for (let i = 0; i < lanes; i++) {
      const gapLane = Math.floor(this.rng.next() * lanes);
      if (i === gapLane) continue;
      const laneWidth = SCREEN.width / lanes;
      const x = laneWidth * (i + 0.5) + this.rng.range(-20, 20);
      const bullet = {
        kind: "enemyBullet",
        alive: true,
        x,
        y: aheadY,
        vx: 0,
        vy: 220 * this.opts.enemyBulletSpeedMultiplier,
        radius: 12,
        damage: Math.round(10 * this.opts.enemyDamageMultiplier),
        gravity: 0,
        life: 8
      };
      this.enemyBullets.add(bullet);
    }
  }
  /** 玩家开火 */
  firePlayerGun() {
    const p = this.player;
    const gun = this.opts.ship.mainGun;
    const muzzleY = p.y - p.radius;
    for (let i = 0; i < gun.pellets; i++) {
      const offsetX = (i - (gun.pellets - 1) / 2) * 14;
      const bullet = {
        kind: "playerBullet",
        alive: true,
        x: p.x + offsetX,
        y: muzzleY,
        vx: 0,
        vy: -gun.bulletSpeed,
        radius: 6,
        damage: gun.damage,
        pierce: gun.pierce,
        hitIds: /* @__PURE__ */ new Set(),
        splashRadius: gun.splashRadius,
        splashFactor: gun.splashFactor,
        homingTarget: 0,
        homingTurn: 0,
        life: 3
      };
      this.playerBullets.add(bullet);
    }
    this.events.push({ type: "shoot", x: p.x, y: muzzleY });
  }
  /** 释放技能 */
  activateSkill() {
    const p = this.player;
    if (p.skillCooldown > 0 || !p.alive) return false;
    const skill = this.opts.ship.skill;
    p.skillCooldown = skill.cooldown;
    p.skillDuration = skill.duration;
    p.skillActive = skill.duration > 0;
    p.stats.skillUses += 1;
    if (skill.id === "phase_dash") {
      p.invincibleTimer = Math.max(p.invincibleTimer, skill.duration);
      p.vx = 0;
      p.vy = -(skill.params.dashSpeed ?? 600);
    } else if (skill.id === "shield_expand" || skill.id === "titan_wall") {
      const absorb = skill.params.absorb ?? skill.params.absorbRatio ? skill.params.absorb ?? Math.round(p.maxHp * (skill.params.absorbRatio ?? 0)) : 0;
      p.shield = Math.min(p.maxShield * 2, p.shield + absorb);
      p.invincibleTimer = Math.max(p.invincibleTimer, skill.duration * 0.2);
    } else if (skill.id === "phase_cloak") {
      p.invincibleTimer = Math.max(p.invincibleTimer, skill.duration);
    }
    this.events.push({ type: "skillActivated", skillId: skill.id });
    return true;
  }
  // ── 波次与生成 ────────────────────────────────────────
  updateWaves(dt) {
    const waves = this.stage.waves;
    if (this.waveIndex >= waves.length) return;
    this.waveTimer += dt;
    const wave = waves[this.waveIndex];
    if (this.entryTimers.length === 0) {
      for (const entry of wave.entries) {
        const typeId = entry.enemyType ?? this.resolveEnemyType(wave.kind);
        if (typeId === "boss") {
          this.entryTimers.push({
            time: entry.delay,
            spawned: 0,
            total: 1,
            config: null,
            path: entry.path ?? "hover",
            interval: entry.interval,
            isBoss: true
          });
          continue;
        }
        const cfg = this.opts.enemyConfigs.get(typeId);
        if (!cfg) continue;
        this.entryTimers.push({
          time: entry.delay,
          spawned: 0,
          total: Math.max(1, Math.round(entry.count * this.opts.enemyCountMultiplier)),
          config: cfg,
          path: entry.path ?? cfg.path,
          interval: entry.interval,
          isBoss: false
        });
      }
      if (this.entryTimers.length === 0) {
        this.advanceWave();
        return;
      }
    }
    let allDone = true;
    for (const et of this.entryTimers) {
      if (et.spawned >= et.total) continue;
      allDone = false;
      if (this.waveTimer >= et.time + et.spawned * et.interval) {
        if (et.isBoss) {
          const bossId = this.bossIdForStage();
          if (bossId) this.spawnBoss(bossId);
        } else {
          if (this.enemies.countAlive() >= GLOBAL.maxEnemies) {
            continue;
          }
          this.spawnEnemy(et.config, et.path);
        }
        et.spawned += 1;
      }
    }
    if (allDone && this.enemies.countAlive() === 0) {
      this.advanceWave();
    }
  }
  /** 当前关卡对应的 Boss ID */
  bossIdForStage() {
    for (const [id, boss] of this.opts.bossConfigs ?? []) {
      if (boss.stageId === this.stage.id) return id;
    }
    return null;
  }
  /** 本波结束，推进到下一波 */
  advanceWave() {
    this.entryTimers = [];
    this.waveIndex += 1;
    this.waveTimer = 0;
  }
  /**
   * 波次内敌类型映射
   * PRD：波次条目可显式指定 enemyType；未指定时按波次类型使用默认池。
   */
  resolveEnemyType(waveKind) {
    if (waveKind === "elite") return "elite";
    if (waveKind === "boss") return "boss";
    const pool = this.trashTypePool;
    const idx = this.trashTypeCursor % pool.length;
    this.trashTypeCursor += 1;
    return pool[idx];
  }
  /** 普通波次敌类型池（按 PRD §4.2 的威胁递进排列） */
  trashTypePool = ["scout", "interceptor", "swarmling", "striker", "turret"];
  trashTypeCursor = 0;
  spawnEnemy(cfg, path) {
    const hp = Math.round(cfg.hp * this.opts.enemyHpMultiplier);
    const shield = Math.round(cfg.shield * this.opts.enemyHpMultiplier);
    const playerX = this.player.x;
    const spread = path === "straight_dive" ? 220 : 320;
    const ambushRadius = Number(
      this.stage.objective.params.ambushRadius ?? 0
    );
    const isAmbush = ambushRadius > 0;
    const startX = isAmbush ? playerX + this.rng.range(-70, 70) : playerX + this.rng.range(-spread, spread);
    const endX = path === "side_cut" ? this.rng.range(-200, SCREEN.width + 200) : startX;
    const startY = isAmbush ? this.gateAnchorY() + this.rng.range(-160, 160) : ENEMY_SPAWN_Y;
    const endY = path === "hover" ? this.rng.range(SCREEN.playerAreaTop - 200, SCREEN.playerAreaTop + 260) : isAmbush ? this.gateAnchorY() : ENEMY_EXIT_Y;
    const effectivePath = isAmbush ? "hover" : path;
    const enemy = {
      kind: "enemy",
      alive: true,
      id: nextEntityId++,
      typeId: cfg.id,
      x: startX,
      y: startY,
      hp,
      maxHp: hp,
      shield,
      radius: cfg.radius,
      speed: cfg.speed,
      pathT: 0,
      pathKind: effectivePath,
      pathStart: { x: startX, y: startY },
      pathEnd: { x: endX, y: endY },
      vx: 0,
      vy: 0,
      fireTimer: cfg.fireInterval * 0.5,
      fireInterval: cfg.fireInterval,
      fireCount: cfg.fireCount,
      firePattern: cfg.firePattern,
      bulletSpeed: (cfg.bulletSpeed ?? 0) * this.opts.enemyBulletSpeedMultiplier,
      bulletDamage: Math.round(cfg.bulletDamage * this.opts.enemyDamageMultiplier),
      contactDamage: Math.round(cfg.contactDamage * this.opts.enemyDamageMultiplier),
      behavior: cfg.behavior,
      behaviorTimer: 0,
      stealth: false,
      stealthTimer: 0,
      warnTimer: 0,
      warnDuration: 0,
      score: cfg.score,
      elite: cfg.score >= 500,
      phase: 0,
      phaseThresholds: [],
      summonTimer: 0,
      gateSegment: isAmbush ? this.enemyGateCursor % Math.max(1, this.traverseSegments) : -1,
      lifetime: 0,
      maxLifetime: cfg.speed > 0 ? 30 : 18
    };
    this.enemies.add(enemy);
  }
  /** 生成 Boss（多阶段、悬停不移动，PRD 附录 A.5） */
  spawnBoss(bossId) {
    const boss = this.opts.bossConfigs?.get(bossId);
    if (!boss) return;
    const hp = this.opts.bossHp ?? boss.hp;
    const centerX = SCREEN.width / 2;
    const enemy = {
      kind: "enemy",
      alive: true,
      id: nextEntityId++,
      typeId: boss.id,
      x: centerX,
      y: 400,
      hp,
      maxHp: hp,
      shield: 0,
      radius: 60,
      speed: 0,
      pathT: 1,
      pathKind: "hover",
      pathStart: { x: centerX, y: 400 },
      pathEnd: { x: centerX, y: 400 },
      vx: 0,
      vy: 0,
      fireTimer: 1.2,
      fireInterval: 1.2,
      fireCount: 8,
      firePattern: "fan",
      bulletSpeed: 280 * this.opts.enemyBulletSpeedMultiplier,
      bulletDamage: Math.round(12 * this.opts.enemyDamageMultiplier),
      contactDamage: Math.round(30 * this.opts.enemyDamageMultiplier),
      behavior: "boss",
      behaviorTimer: 0,
      stealth: false,
      stealthTimer: 0,
      warnTimer: 0,
      warnDuration: 0,
      score: 5e3,
      elite: true,
      phase: 0,
      phaseThresholds: [...boss.phaseThresholds],
      summonTimer: 0,
      gateSegment: -1,
      lifetime: 0,
      maxLifetime: 300
    };
    this.enemies.add(enemy);
  }
  // ── 敌人 ──────────────────────────────────────────────
  updateEnemies(dt) {
    const p = this.player;
    this.enemies.forEach((e) => {
      if (e.typeId === "phantom") {
        e.stealthTimer += dt;
        const d = Math.hypot(p.x - e.x, p.y - e.y);
        if (d < 260) e.stealth = false;
        else e.stealth = true;
      }
      if (e.typeId === "bomber") {
        const d = Math.hypot(p.x - e.x, p.y - e.y);
        if (d < 320) {
          e.warnTimer += dt;
          e.warnDuration = 0.8;
        }
      }
      const dist = Math.hypot(e.pathEnd.x - e.pathStart.x, e.pathEnd.y - e.pathStart.y);
      const step = e.speed * dt / Math.max(1, dist);
      e.pathT = Math.min(1, e.pathT + step);
      const prev = { x: e.x, y: e.y };
      if (e.pathT >= 1 && e.pathKind !== "hover") {
        e.y += e.speed * dt;
        e.vx = 0;
        e.vy = e.speed;
      } else {
        const pos = pathPosition(
          e.pathKind,
          e.pathT,
          e.pathStart.x,
          e.pathStart.y,
          e.pathEnd.x,
          e.pathEnd.y
        );
        e.x = pos.x;
        e.y = pos.y;
        e.vx = (e.x - prev.x) / Math.max(dt, 1e-4);
        e.vy = (e.y - prev.y) / Math.max(dt, 1e-4);
      }
      if (e.pathKind === "hover" && e.pathT >= 1) {
        e.x = e.pathEnd.x;
        e.y = e.pathEnd.y;
        e.vx = 0;
        e.vy = 0;
      }
      if (e.y > SCREEN.height + 150 || e.x < -250 || e.x > SCREEN.width + 250) {
        e.alive = false;
        return;
      }
      e.lifetime += dt;
      if (e.lifetime >= e.maxLifetime) {
        e.alive = false;
        return;
      }
      if (e.firePattern !== "none" && e.bulletSpeed > 0) {
        e.fireTimer -= dt;
        if (e.fireTimer <= 0) {
          this.enemyFire(e);
          e.fireTimer += e.fireInterval;
          if (e.fireTimer < 0) e.fireTimer = 0;
        }
      }
    });
  }
  /** 敌人开火 */
  enemyFire(e) {
    const p = this.player;
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const baseAngle = Math.atan2(dy, dx) * 180 / Math.PI;
    const count = Math.max(1, e.fireCount);
    if (this.enemyBullets.countAlive() + count > GLOBAL.maxEnemyBullets) {
      return;
    }
    for (let i = 0; i < count; i++) {
      let angle = baseAngle;
      if (e.firePattern === "spread") {
        angle += (i - (count - 1) / 2) * 14;
      } else if (e.firePattern === "fan") {
        angle += (i - (count - 1) / 2) * 22;
      } else if (e.firePattern === "ring") {
        angle = i / count * 360;
      }
      const rad = angle * Math.PI / 180;
      const bullet = {
        kind: "enemyBullet",
        alive: true,
        x: e.x,
        y: e.y,
        vx: Math.cos(rad) * e.bulletSpeed,
        vy: Math.sin(rad) * e.bulletSpeed,
        radius: 10,
        damage: e.bulletDamage,
        gravity: 0,
        life: 6
      };
      this.enemyBullets.add(bullet);
    }
    this.events.push({ type: "enemyShoot", x: e.x, y: e.y });
  }
  // ── 子弹 ──────────────────────────────────────────────
  updatePlayerBullets(dt) {
    this.playerBullets.forEach((b) => {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0 || b.y < -40 || b.x < -60 || b.x > SCREEN.width + 60) {
        b.alive = false;
      }
    });
  }
  updateEnemyBullets(dt) {
    this.enemyBullets.forEach((b) => {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.gravity !== 0) b.vy += b.gravity * dt;
      b.life -= dt;
      if (b.life <= 0 || b.y < -60 || b.y > SCREEN.height + 60 || b.x < -80 || b.x > SCREEN.width + 80) {
        b.alive = false;
      }
    });
  }
  updatePickups(dt) {
    this.pickups.forEach((pu) => {
      pu.x += pu.vx * dt;
      pu.y += pu.vy * dt;
      pu.vx *= 1 - Math.min(1, dt * 2);
      pu.vy *= 1 - Math.min(1, dt * 2);
    });
  }
  // ── 目标单位 ──────────────────────────────────────────
  updateTargetUnit(dt) {
    const t = this.targetUnit;
    if (!t || !t.alive) return;
    if (t.unitType === "escort") {
      t.pathT = Math.min(1, t.pathT + t.speed * dt / 1920);
      const pos = pathPosition("straight_dive", t.pathT, SCREEN.width / 2, 1400, SCREEN.width / 2, 200);
      t.x = pos.x;
      t.y = pos.y;
    }
    if (t.noDamageTimer > 0) t.noDamageTimer -= dt;
    if (t.shield < t.maxShield && t.noDamageTimer <= 0) {
      t.shield = Math.min(t.maxShield, t.shield + t.shieldRegen * dt);
    }
  }
  // ── 碰撞与伤害 ────────────────────────────────────────
  checkCollisions(dt) {
    const p = this.player;
    this.playerBullets.forEach((b) => {
      this.enemies.forEach((e) => {
        if (!b.alive || !e.alive) return;
        if (b.hitIds.has(e.id)) return;
        if (!circlesOverlap(b.x, b.y, b.radius, e.x, e.y, e.radius)) return;
        const weak = this.isWeakPoint(b, e);
        const damage = b.damage * (weak ? GLOBAL.weakPointDamageMultiplier : 1);
        this.damageEnemy(e, damage, weak);
        b.hitIds.add(e.id);
        if (b.pierce > 1) {
          b.pierce -= 1;
        } else {
          b.alive = false;
        }
        if (b.splashRadius > 0) {
          this.enemies.forEach((other) => {
            if (other.id === e.id || !other.alive) return;
            if (distanceSq({ x: b.x, y: b.y }, { x: other.x, y: other.y }) <= b.splashRadius ** 2) {
              this.damageEnemy(other, b.damage * b.splashFactor, false);
            }
          });
        }
      });
    });
    if (p.alive && p.invincibleTimer <= 0) {
      this.enemyBullets.forEach((b) => {
        if (!b.alive || !p.alive) return;
        if (!circlesOverlap(b.x, b.y, b.radius, p.x, p.y, p.radius)) return;
        this.damagePlayer(b.damage);
        b.alive = false;
      });
      this.enemies.forEach((e) => {
        if (!e.alive || !p.alive) return;
        if (e.stealth) return;
        if (circlesOverlap(e.x, e.y, e.radius, p.x, p.y, p.radius)) {
          this.damagePlayer(e.contactDamage);
          if (e.typeId === "bomber") {
            this.damageEnemy(e, e.hp + e.shield, false);
          }
        }
      });
    }
    if (p.alive) {
      this.enemyBullets.forEach((b) => {
        if (!b.alive) return;
        const grazeDist = p.radius + b.radius + GLOBAL.grazeExtraDistance;
        const d2 = distanceSq({ x: b.x, y: b.y }, { x: p.x, y: p.y });
        if (d2 <= grazeDist * grazeDist && d2 > (p.radius + b.radius) ** 2) {
          p.stats.graze += 1;
          p.stats.combo += 1;
          if (p.stats.combo > p.stats.maxCombo) p.stats.maxCombo = p.stats.combo;
          this.events.push({ type: "graze", x: b.x, y: b.y });
        }
      });
    }
    if (p.alive) {
      this.pickups.forEach((pu) => {
        if (!pu.alive) return;
        if (circlesOverlap(pu.x, pu.y, pu.radius, p.x, p.y, p.radius + 12)) {
          this.applyPickup(pu);
          pu.alive = false;
        }
      });
    }
    if (this.targetUnit && this.targetUnit.alive) {
      const t = this.targetUnit;
      const targetProb = Number(
        this.stage.objective.params.targetAttackProb ?? 0.5
      );
      const { interval, damage } = this.targetUnitAttack;
      this.enemies.forEach((e) => {
        if (!e.alive) return;
        const d = Math.hypot(e.x - t.x, e.y - t.y);
        if (d > e.radius + t.radius + 20) return;
        if (this.rng.next() > targetProb) return;
        e.behaviorTimer += dt;
        if (e.behaviorTimer >= interval) {
          e.behaviorTimer = 0;
          this.damageTargetUnit(damage);
        }
      });
    }
  }
  /** 弱点判定：命中敌人的弱点部位 */
  isWeakPoint(bullet, enemy) {
    const dx = bullet.x - enemy.x;
    const dy = bullet.y - enemy.y;
    const backX = enemy.x - enemy.vx * 0.02;
    const backY = enemy.y - enemy.vy * 0.02;
    const d = Math.hypot(bullet.x - backX, bullet.y - backY);
    return d <= enemy.radius * 0.8 && Math.hypot(dx, dy) > 0;
  }
  damageEnemy(e, damage, weak) {
    if (e.shield > 0) {
      const absorbed = Math.min(e.shield, damage);
      e.shield -= absorbed;
      damage -= absorbed;
    }
    if (damage > 0) {
      e.hp -= damage;
    }
    this.events.push({ type: "enemyHit", x: e.x, y: e.y, damage, weak });
    if (e.phaseThresholds.length > 0) {
      const ratio = e.hp / e.maxHp;
      const nextPhase = e.phaseThresholds.findIndex((t) => ratio <= t);
      if (nextPhase >= 0 && nextPhase + 1 > e.phase) {
        e.phase = nextPhase + 1;
        this.events.push({ type: "phaseChanged", phase: e.phase });
        this.hitStopTimer = GLOBAL.hitStopDuration;
      }
    }
    if (e.hp <= 0) {
      e.alive = false;
      const isBoss = e.phaseThresholds.length > 0;
      this.player.stats.kills += 1;
      if (isBoss) {
        this.player.stats.bossKills += 1;
      } else if (e.elite) {
        this.player.stats.eliteKills += 1;
      }
      this.player.stats.combo += 1;
      if (this.player.stats.combo > this.player.stats.maxCombo) {
        this.player.stats.maxCombo = this.player.stats.combo;
      }
      this.events.push({
        type: "enemyKilled",
        x: e.x,
        y: e.y,
        kind: isBoss ? "boss" : e.elite ? "elite" : "enemy"
      });
      this.spawnDrops(e);
      if (this.eliteKillTimeBonus && e.elite) {
        if (this.timeRemaining !== null) {
          this.timeRemaining = Math.min(
            this.opts.timeLimit ?? this.timeRemaining,
            this.timeRemaining + this.eliteKillTimeBonus
          );
        }
      }
    }
  }
  damagePlayer(damage) {
    const p = this.player;
    if (!p.alive || p.invincibleTimer > 0) return;
    let dmg = damage;
    const skill = this.opts.ship.skill;
    if (p.skillActive && (skill.id === "shield_expand" || skill.id === "titan_wall")) {
      dmg *= 1 - (skill.params.damageReduction ?? 0);
    }
    if (p.shield > 0) {
      const absorbed = Math.min(p.shield, dmg);
      p.shield -= absorbed;
      dmg -= absorbed;
    }
    if (dmg > 0) {
      p.hp -= dmg;
      p.stats.damageTaken += dmg;
    }
    p.noDamageTimer = 1e-3;
    p.invincibleTimer = GLOBAL.hitInvincibleDuration;
    p.stats.combo = 0;
    this.events.push({ type: "playerHit", x: p.x, y: p.y, damage });
    if (p.hp <= 0) {
      p.hp = 0;
      p.alive = false;
      this.events.push({ type: "playerDead" });
      this.fail("player_dead");
    }
  }
  damageTargetUnit(damage) {
    const t = this.targetUnit;
    if (!t || !t.alive) return;
    if (t.shield > 0) {
      const absorbed = Math.min(t.shield, damage);
      t.shield -= absorbed;
      damage -= absorbed;
    }
    if (damage > 0) t.hp -= damage;
    t.noDamageTimer = 1e-3;
    this.events.push({ type: "targetUnitHit", x: t.x, y: t.y, hp: t.hp });
    if (t.hp <= 0) {
      t.hp = 0;
      t.alive = false;
      this.events.push({ type: "targetUnitDead" });
      this.fail("target_dead");
    }
  }
  applyPickup(pu) {
    const p = this.player;
    switch (pu.item) {
      case "energy":
        p.energy = Math.min(p.maxEnergy, p.energy + pu.amount);
        break;
      case "ammo":
        p.ammo = Math.min(40, p.ammo + pu.amount);
        break;
      case "shield_module":
        p.shield = Math.min(p.maxShield, p.shield + 20);
        break;
      case "star_coin":
      case "material":
      case "skin_shard":
      case "crystal":
      case "blueprint":
        break;
      default:
        break;
    }
    this.events.push({ type: "pickup", item: pu.item, amount: pu.amount });
  }
  spawnDrops(e) {
    const cfg = this.opts.enemyConfigs.get(e.typeId);
    if (!cfg) return;
    const pick = (item, amount) => {
      const pu = {
        kind: "pickup",
        alive: true,
        x: e.x,
        y: e.y,
        vx: this.rng.range(-40, 40),
        vy: this.rng.range(-40, 40),
        radius: 12,
        item,
        amount
      };
      this.pickups.add(pu);
    };
    if (e.elite) {
      pick("shield_module", 1);
      if (this.rng.next() < 0.5) pick("star_coin", this.rng.int(200, 400));
    } else if (this.rng.next() < 0.12) {
      pick("ammo", 3);
    } else if (this.rng.next() < 0.08) {
      pick("energy", 1);
    } else if (this.rng.next() < 0.3) {
      pick("star_coin", this.rng.int(8, 20));
    }
  }
  // ── 结束判定 ──────────────────────────────────────────
  checkOutcome() {
    if (this.finished) return;
    const allWavesDone = this.waveIndex >= this.stage.waves.length;
    const noEnemies = this.enemies.countAlive() === 0;
    const type = this.stage.objective.type;
    if (type === "traverse") {
      if (this.traverseProgress >= 1) this.succeed();
      return;
    }
    if (type === "extract") {
      if (this.player.y <= this.extractZoneY) this.succeed();
      return;
    }
    if (allWavesDone && noEnemies) {
      if (type === "exterminate") {
        this.succeed();
      } else if (type === "escort") {
        if (this.targetUnit && this.targetUnit.pathT >= 1) this.succeed();
      } else if (type === "hold") {
        if (this.targetUnit && this.targetUnit.alive) this.succeed();
      }
    }
  }
  succeed() {
    this.finished = true;
    this.outcome = this.buildOutcome(true);
  }
  fail(reason) {
    if (this.finished) return;
    this.finished = true;
    this.outcome = this.buildOutcome(false, reason);
  }
  buildOutcome(victory, failReason) {
    const p = this.player;
    return {
      victory,
      failReason,
      elapsed: this.elapsed,
      kills: p.stats.kills,
      eliteKills: p.stats.eliteKills,
      bossKills: p.stats.bossKills,
      graze: p.stats.graze,
      maxCombo: p.stats.maxCombo,
      damageTaken: p.stats.damageTaken,
      targetHpRatio: this.targetUnit && this.targetUnit.maxHp > 0 ? Math.max(0, this.targetUnit.hp / this.targetUnit.maxHp) : void 0,
      timeRemaining: this.timeRemaining ?? void 0
    };
  }
};
var EMPTY_EVENTS = [];
var EXTRACT_ZONE_Y = 260;

// src/core/score/index.ts
var SCORE = {
  normalKill: 100,
  eliteKill: 500,
  bossKill: 5e3,
  grazePerHit: 10,
  comboPerTen: 50,
  timeBonusPerSecond: 5,
  starBonus: 1e3
};
function calculateStageScore(outcome, starCount) {
  const normalKills = Math.max(
    0,
    outcome.kills - outcome.eliteKills - outcome.bossKills
  );
  const killScore = normalKills * SCORE.normalKill + outcome.eliteKills * SCORE.eliteKill + outcome.bossKills * SCORE.bossKill;
  const grazeScore = outcome.graze * SCORE.grazePerHit;
  const comboScore = Math.floor(outcome.maxCombo / 10) * SCORE.comboPerTen;
  const timeScore = Math.max(0, Math.round(outcome.elapsed)) * SCORE.timeBonusPerSecond;
  const starBonus = starCount * SCORE.starBonus;
  return {
    killScore,
    grazeScore,
    comboScore,
    timeScore,
    starBonus,
    total: killScore + grazeScore + comboScore + timeScore + starBonus
  };
}
function evaluateStars(stage, context) {
  const conditions = stage.starConditions.map((condition) => {
    const { actual, required, met } = evaluateCondition(condition, context);
    return { condition, met, actual, required };
  });
  let stars = 0;
  for (const c of conditions) {
    if (!c.met) break;
    stars += 1;
  }
  stars = Math.min(3, stars);
  return { stars, conditions };
}
function evaluateCondition(condition, ctx2) {
  switch (condition.type) {
    case "clear":
      return { actual: ctx2.victory ? 1 : 0, required: 1, met: ctx2.victory };
    case "time_under":
      return {
        actual: Math.round(ctx2.elapsed),
        required: condition.value,
        met: ctx2.elapsed <= condition.value
      };
    case "low_damage": {
      const ratio = ctx2.maxHp > 0 ? ctx2.damageTaken / ctx2.maxHp : 1;
      return {
        actual: Number(ratio.toFixed(3)),
        required: condition.value,
        met: ratio <= condition.value
      };
    }
    case "no_damage":
      return {
        actual: ctx2.damageTaken,
        required: 0,
        met: ctx2.damageTaken <= condition.value
      };
    case "graze_over":
      return {
        actual: ctx2.graze,
        required: condition.value,
        met: ctx2.graze >= condition.value
      };
    case "escort_hp_above":
    case "outpost_hp_above": {
      const ratio = ctx2.targetHpRatio ?? 0;
      return {
        actual: Number(ratio.toFixed(3)),
        required: condition.value,
        met: ratio >= condition.value
      };
    }
    case "time_remaining_over":
      return {
        actual: Math.round(ctx2.timeRemaining ?? 0),
        required: condition.value,
        met: (ctx2.timeRemaining ?? 0) >= condition.value
      };
    default:
      return { actual: 0, required: condition.value, met: false };
  }
}
function calculateTotalScore(bestScores) {
  return Object.values(bestScores).reduce((sum, v) => sum + v, 0);
}

// src/core/stage/runner.ts
var BRIEFING_DURATION = 10;
var StageRunner = class {
  stage;
  shipId;
  world = null;
  phase = "briefing";
  briefingTimer = BRIEFING_DURATION;
  result = null;
  constructor(stageId, shipId, rngSeed) {
    const config = loadConfig();
    const stage = config.stages.get(stageId);
    if (!stage) throw new Error(`\u5173\u5361\u4E0D\u5B58\u5728: ${stageId}`);
    this.stage = stage;
    this.shipId = shipId;
    this.rngSeed = rngSeed;
  }
  rngSeed;
  /** 当前阶段 */
  get currentPhase() {
    return this.phase;
  }
  /** 战斗世界（过场结束后创建） */
  get battleWorld() {
    return this.world;
  }
  /** 结算结果（结束后可用） */
  get stageResult() {
    return this.result;
  }
  /** 剩余过场时间 */
  get briefingRemaining() {
    return Math.max(0, this.briefingTimer);
  }
  /**
   * 更新一帧
   * @param dt 秒
   * @param input 战斗输入
   */
  update(dt, input2) {
    if (this.phase === "briefing") {
      this.briefingTimer -= dt;
      if (this.briefingTimer <= 0) {
        this.startCombat();
      }
      return;
    }
    if (this.phase === "combat" && this.world) {
      this.world.update(dt, input2);
      if (this.world.finished) {
        this.finish();
      }
    }
  }
  /** 跳过过场 */
  skipBriefing() {
    if (this.phase === "briefing") {
      this.briefingTimer = 0;
      this.startCombat();
    }
  }
  /** 开始战斗 */
  startCombat() {
    const config = loadConfig();
    const diff = getDifficulty(config, this.stage);
    const ship = config.ships.get(this.shipId);
    if (!ship) throw new Error(`\u8230\u8239\u4E0D\u5B58\u5728: ${this.shipId}`);
    const unitCfg = getTargetUnitConfig(config, this.stage);
    let targetUnit;
    if (unitCfg) {
      targetUnit = {
        kind: "targetUnit",
        alive: true,
        x: SCREEN.width / 2,
        y: this.stage.objective.type === "escort" ? 1400 : 700,
        hp: unitCfg.hp,
        maxHp: unitCfg.hp,
        shield: unitCfg.shield,
        maxShield: unitCfg.shield,
        radius: unitCfg.radius,
        speed: unitCfg.speed,
        pathT: 0,
        unitType: this.stage.objective.type === "escort" ? "escort" : "hold",
        noDamageTimer: 0,
        shieldRegen: unitCfg.shieldRegen,
        shieldRegenDelay: 2
      };
    }
    this.world = new BattleWorld({
      ship,
      stage: this.stage,
      enemyConfigs: config.enemies,
      bossConfigs: config.bosses,
      enemyHpMultiplier: diff.hpMultiplier,
      enemyDamageMultiplier: diff.damageMultiplier,
      enemyBulletSpeedMultiplier: diff.bulletSpeedMultiplier,
      enemyCountMultiplier: diff.countMultiplier,
      targetUnit,
      targetUnitAttack: config.targetUnitAttack,
      timeLimit: this.stage.timeLimit,
      windPush: Number(this.stage.objective.params.windPushSpeed ?? 0),
      eliteKillTimeBonus: Number(
        this.stage.objective.params.eliteKillTimeBonus ?? 0
      ),
      rngSeed: this.rngSeed
    });
    this.phase = "combat";
  }
  /** 结束并结算 */
  finish() {
    if (!this.world || !this.world.outcome) return;
    const outcome = this.world.outcome;
    const ship = loadConfig().ships.get(this.shipId);
    const stars = evaluateStars(this.stage, {
      victory: outcome.victory,
      score: 0,
      elapsed: outcome.elapsed,
      damageTaken: outcome.damageTaken,
      maxHp: ship.armor + ship.shield,
      graze: outcome.graze,
      targetHpRatio: outcome.targetHpRatio,
      timeRemaining: outcome.timeRemaining
    });
    const score = calculateStageScore(outcome, stars.stars);
    const config = loadConfig();
    const firstClear = config.firstClearRewards.get(this.stage.id);
    const firstClearRewards = outcome.victory && firstClear ? {
      starCoin: firstClear.starCoin,
      alloy: firstClear.alloy,
      crystal: firstClear.crystal,
      skinShard: firstClear.skinShard
    } : void 0;
    this.phase = outcome.victory ? "cleared" : "failed";
    this.result = {
      stageId: this.stage.id,
      victory: outcome.victory,
      failReason: outcome.failReason,
      outcome,
      stars,
      score,
      firstClearRewards
    };
  }
  /** 释放技能（战斗中） */
  activateSkill() {
    return this.world?.activateSkill() ?? false;
  }
};

// src/ui/screens.ts
var ScreenManager = class {
  current = "loading";
  stack = [];
  ctx = {};
  listeners = /* @__PURE__ */ new Set();
  /** 当前界面 */
  get screen() {
    return this.current;
  }
  /** 当前上下文 */
  get context() {
    return this.ctx;
  }
  /** 导航栈深度 */
  get depth() {
    return this.stack.length;
  }
  /** 订阅界面变化 */
  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
  /** 切换界面（压栈，支持返回） */
  navigate(screen, context = {}) {
    this.stack.push(this.current);
    this.current = screen;
    this.ctx = { ...context, previous: this.current === "loading" ? void 0 : this.stack[this.stack.length - 1] };
    this.notify();
  }
  /** 替换当前界面（不压栈） */
  replace(screen, context = {}) {
    this.current = screen;
    this.ctx = context;
    this.notify();
  }
  /** 返回上一界面 */
  back() {
    const prev = this.stack.pop();
    if (!prev) return false;
    this.current = prev;
    this.ctx = { ...this.ctx, previous: void 0 };
    this.notify();
    return true;
  }
  /** 重置到主菜单 */
  reset() {
    this.stack = [];
    this.current = "main_menu";
    this.ctx = {};
    this.notify();
  }
  notify() {
    for (const fn of this.listeners) {
      fn(this.current, this.ctx);
    }
  }
};
function computeUnlockedStages(clearedStages, allStageIds) {
  const cleared = new Set(clearedStages);
  const unlocked = /* @__PURE__ */ new Set();
  for (const id of allStageIds) {
    if (unlocked.has(id)) continue;
    unlocked.add(id);
    if (!cleared.has(id)) break;
  }
  return unlocked;
}
function computeUnlockedShips(clearedStages) {
  const cleared = new Set(clearedStages);
  const unlocked = /* @__PURE__ */ new Set(["falcon"]);
  if (cleared.has("1-5")) unlocked.add("anvil");
  if (cleared.has("1-1")) unlocked.add("swift");
  if (cleared.has("1-7")) unlocked.add("thor");
  if (cleared.has("near-1")) unlocked.add("shade");
  if (cleared.has("galaxy-1")) unlocked.add("titan");
  return unlocked;
}
function listShips() {
  return ["falcon", "anvil", "swift", "thor", "shade", "titan"];
}

// src/ui/view-models.ts
var OBJECTIVE_LABELS = {
  exterminate: {
    label: "\u6B7C\u706D",
    description: "\u6E05\u7A7A\u5168\u90E8\u6CE2\u6B21\u3002\u6218\u6597\u5BC6\u5EA6\u6700\u9AD8\uFF0C\u65E0\u989D\u5916\u76EE\u6807\u3002",
    icon: "icon_objective_common_01"
  },
  escort: {
    label: "\u62A4\u9001",
    description: "\u4FDD\u62A4\u8FD0\u8F93\u8230\u62B5\u8FBE\u7EC8\u70B9\u3002\u9700\u540C\u65F6\u9632\u5B88\u4E0E\u63A8\u8FDB\u3002",
    icon: "icon_objective_common_01"
  },
  hold: {
    label: "\u636E\u70B9\u9632\u5B88",
    description: "\u5B88\u4F4F\u5750\u6807\u70B9\u4E0D\u88AB\u6467\u6BC1\u3002\u9700\u56DE\u9632\uFF0C\u8003\u9A8C\u6E05\u573A\u6548\u7387\u3002",
    icon: "icon_objective_common_01"
  },
  extract: {
    label: "\u9650\u65F6\u64A4\u79BB",
    description: "\u5728\u5012\u8BA1\u65F6\u5185\u8131\u79BB\u5305\u56F4\u3002\u5F3A\u5236\u4F4D\u79FB\uFF0C\u8282\u594F\u7D27\u51D1\u3002",
    icon: "icon_objective_common_01"
  },
  traverse: {
    label: "\u7A7F\u8D8A",
    description: "\u7A7F\u8D8A\u9AD8\u5BC6\u5EA6\u5F39\u5E55\u8D70\u5ECA\u3002\u504F\u95EA\u907F\uFF0C\u8BC4\u661F\u770B\u64E6\u5F39\u3002",
    icon: "icon_objective_common_01"
  }
};
var REGION_LABELS = {
  solar: "\u592A\u9633\u7CFB",
  near: "\u8FD1\u57DF\u661F\u533A",
  galaxy: "\u94F6\u6CB3\u7CFB",
  void: "\u6DF1\u7A7A"
};
function buildShipyard(save2) {
  const config = loadConfig();
  const cleared = new Set(
    Object.entries(save2.stages).filter(([, p]) => p.cleared).map(([id]) => id)
  );
  const unlocked = computeUnlockedShips(cleared);
  const selected = save2.selectedShip ?? "falcon";
  const ships = listShips().map((id) => {
    const cfg = config.ships.get(id);
    if (!cfg) throw new Error(`\u7F3A\u5C11\u8230\u8239\u914D\u7F6E: ${id}`);
    const dps = cfg.mainGun.pellets * cfg.mainGun.damage / cfg.mainGun.interval;
    const isUnlocked = unlocked.has(id);
    return {
      id,
      name: cfg.name,
      role: cfg.role,
      unlocked: isUnlocked,
      lockHint: isUnlocked ? void 0 : cfg.unlockText,
      selected: id === selected,
      equippedSkin: save2.ships[id]?.equippedSkin ?? "default",
      stats: {
        durability: cfg.armor + cfg.shield,
        armor: cfg.armor,
        shield: cfg.shield,
        speed: cfg.speed,
        dps: Math.round(dps * 10) / 10,
        skillCooldown: cfg.skill.cooldown
      },
      skill: {
        id: cfg.skill.id,
        name: cfg.skill.name,
        description: cfg.skill.description,
        cooldown: cfg.skill.cooldown
      }
    };
  });
  return {
    ships,
    selectedShipId: selected,
    unlockedCount: unlocked.size
  };
}
function describeStarCondition(condition) {
  switch (condition.type) {
    case "clear":
      return { label: "\u2605", description: "\u5B8C\u6210\u5173\u5361" };
    case "time_under":
      return { label: "\u2605\u2605", description: `\u7528\u65F6 \u2264 ${condition.value} \u79D2` };
    case "low_damage":
      return {
        label: "\u2605\u2605",
        description: `\u627F\u53D7\u4F24\u5BB3 \u2264 ${Math.round(condition.value * 100)}% \u6700\u5927\u751F\u547D`
      };
    case "no_damage":
      return { label: "\u2605\u2605", description: "\u65E0\u4F24\u901A\u5173" };
    case "graze_over":
      return { label: "\u2605\u2605\u2605", description: `\u64E6\u5F39 \u2265 ${condition.value} \u6B21` };
    case "escort_hp_above":
      return {
        label: "\u2605\u2605",
        description: `\u8FD0\u8F93\u8230\u5269\u4F59 HP \u2265 ${Math.round(condition.value * 100)}%`
      };
    case "outpost_hp_above":
      return {
        label: "\u2605\u2605",
        description: `\u636E\u70B9\u5269\u4F59 HP \u2265 ${Math.round(condition.value * 100)}%`
      };
    case "time_remaining_over":
      return {
        label: "\u2605\u2605",
        description: `\u5269\u4F59\u65F6\u95F4 \u2265 ${condition.value} \u79D2`
      };
    default:
      return { label: "", description: condition.type };
  }
}
function buildStageSummary(stageId, save2) {
  const config = loadConfig();
  const stage = config.stages.get(stageId);
  if (!stage) return null;
  const progress = save2.stages[stageId] ?? {
    stars: 0,
    bestScore: 0,
    bestTime: 0,
    cleared: false,
    sweepCount: 0
  };
  const clearedStages = Object.entries(save2.stages).filter(([, p]) => p.cleared).map(([id]) => id);
  const unlocked = computeUnlockedStages(clearedStages, config.stageOrder);
  const enemyNames = [];
  const seen = /* @__PURE__ */ new Set();
  for (const wave of stage.waves) {
    for (const entry of wave.entries) {
      const id = entry.enemyType ?? "scout";
      if (seen.has(id)) continue;
      seen.add(id);
      const cfg = config.enemies.get(id);
      enemyNames.push(cfg?.name ?? id);
    }
  }
  const objMeta = OBJECTIVE_LABELS[stage.objective.type];
  return {
    id: stage.id,
    name: stage.name,
    region: stage.region,
    regionLabel: REGION_LABELS[stage.region] ?? stage.region,
    unlocked: unlocked.has(stage.id),
    cleared: progress.cleared,
    stars: progress.stars,
    bestScore: progress.bestScore,
    bestTime: progress.bestTime,
    objective: {
      type: stage.objective.type,
      label: objMeta.label,
      description: objMeta.description
    },
    waveCount: stage.waves.length,
    enemyNames,
    hasBoss: stage.hasBoss,
    timeLimit: stage.timeLimit,
    starConditions: stage.starConditions.map(describeStarCondition)
  };
}
function buildStageBriefing(stageId, save2) {
  const config = loadConfig();
  const summary = buildStageSummary(stageId, save2);
  if (!summary) throw new Error(`\u5173\u5361\u4E0D\u5B58\u5728: ${stageId}`);
  const cleared = Object.entries(save2.stages).filter(([, p]) => p.cleared).map(([id]) => id);
  const unlockedShips = computeUnlockedShips(cleared);
  const recommendation = {
    exterminate: ["falcon", "anvil"],
    traverse: ["swift", "falcon"],
    escort: ["anvil", "falcon"],
    hold: ["anvil", "falcon"],
    extract: ["swift", "falcon"]
  };
  const recommended = (recommendation[summary.objective.type] ?? ["falcon"]).filter(
    (id) => unlockedShips.has(id)
  );
  const stage = config.stages.get(stageId);
  return {
    ...summary,
    recommendedShipIds: recommended.length ? recommended : ["falcon"],
    difficultyKey: stage.difficultyKey,
    /** 敌人总数（含难度系数） */
    totalEnemies: stage.waves.reduce(
      (sum, w) => sum + w.entries.reduce(
        (s, e) => s + Math.round(e.count * (config.difficulty.get(stage.difficultyKey)?.countMultiplier ?? 1)),
        0
      ),
      0
    )
  };
}
function buildMainMenu(save2) {
  const config = loadConfig();
  const clearedStages = Object.entries(save2.stages).filter(([, p]) => p.cleared).map(([id]) => id);
  const unlocked = computeUnlockedStages(clearedStages, config.stageOrder);
  const unlockedShips = computeUnlockedShips(clearedStages);
  let nextStage = null;
  for (const id of config.stageOrder) {
    if (!unlocked.has(id)) break;
    if (!save2.stages[id]?.cleared) {
      nextStage = buildStageSummary(id, save2);
      break;
    }
  }
  const shipyard = buildShipyard(save2);
  const currentShip = shipyard.ships.find((s) => s.id === save2.selectedShip) ?? shipyard.ships[0] ?? null;
  return {
    playerName: "\u6307\u6325\u5B98",
    totalScore: calculateTotalScore(
      Object.fromEntries(
        Object.entries(save2.stages).map(([id, p]) => [id, p.bestScore])
      )
    ),
    totalStars: Object.values(save2.stages).reduce((s, p) => s + p.stars, 0),
    clearedStages: clearedStages.length,
    totalStages: config.stageOrder.length,
    currencies: { ...save2.currencies },
    currentShip,
    nextStage,
    pendingShipUnlocks: listShips().length - unlockedShips.size
  };
}
function buildResult(stageId, outcome, stars, score, save2, record, firstClearRewards) {
  const config = loadConfig();
  const stage = config.stages.get(stageId);
  const progress = save2.stages[stageId];
  const failMessages = {
    player_dead: "\u4E3B\u8230\u635F\u6BC1\uFF0C\u4EFB\u52A1\u5931\u8D25",
    target_dead: "\u76EE\u6807\u5355\u4F4D\u88AB\u6467\u6BC1\uFF0C\u4EFB\u52A1\u5931\u8D25",
    timeout: "\u672A\u80FD\u53CA\u65F6\u64A4\u79BB\uFF0C\u4EFB\u52A1\u5931\u8D25"
  };
  return {
    victory: outcome.victory,
    failMessage: outcome.victory ? void 0 : failMessages[outcome.failReason ?? "player_dead"],
    stageId,
    stageName: stage?.name ?? stageId,
    stars: {
      value: stars.stars,
      max: 3,
      details: stars.conditions.map((c) => {
        const desc = describeStarCondition(c.condition);
        return {
          label: desc.label,
          description: desc.description,
          met: c.met,
          actual: formatConditionValue(c.condition.type, c.actual),
          required: formatConditionValue(c.condition.type, c.required)
        };
      })
    },
    score,
    stats: {
      kills: outcome.kills,
      eliteKills: outcome.eliteKills,
      bossKills: outcome.bossKills,
      graze: outcome.graze,
      maxCombo: outcome.maxCombo,
      damageTaken: Math.round(outcome.damageTaken),
      elapsed: Math.round(outcome.elapsed)
    },
    rewards: outcome.victory ? firstClearRewards ?? null : null,
    isFirstClear: record.isFirstClear,
    newRecords: {
      score: record.newBestScore,
      time: record.newBestTime
    },
    ...progress ? {} : {}
  };
}
function formatConditionValue(type, value) {
  switch (type) {
    case "low_damage":
    case "escort_hp_above":
    case "outpost_hp_above":
      return `${Math.round(value * 100)}%`;
    case "time_under":
    case "time_remaining_over":
      return `${Math.round(value)} \u79D2`;
    default:
      return String(Math.round(value));
  }
}
function buildCollection(save2) {
  const config = loadConfig();
  const collectedEnemies = new Set(save2.collection.enemies);
  const collectedBosses = new Set(save2.collection.bosses);
  const enemies = [...config.enemies.values()].map((e) => ({
    id: e.id,
    name: e.name,
    collected: collectedEnemies.has(e.id),
    hp: e.hp,
    behavior: e.behavior
  }));
  const bosses = [...config.bosses.values()].map((b) => ({
    id: b.id,
    name: b.name,
    collected: collectedBosses.has(b.id),
    hp: b.hp,
    mechanics: b.mechanics
  }));
  return {
    enemies,
    bosses,
    counts: {
      enemies: {
        collected: collectedEnemies.size,
        total: enemies.length
      },
      bosses: {
        collected: collectedBosses.size,
        total: bosses.length
      },
      skins: {
        collected: save2.collection.skins.length,
        total: 0
      }
    }
  };
}

// src/ui/app-flow.ts
var GameSession = class {
  screens = new ScreenManager();
  save;
  runner = null;
  pendingResult = null;
  listeners = /* @__PURE__ */ new Set();
  constructor(save2) {
    this.save = save2;
    this.screens.subscribe((screen, context) => {
      this.emit({ type: "screenChanged", screen, context });
    });
  }
  /** 订阅会话事件 */
  on(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
  emit(e) {
    for (const fn of this.listeners) fn(e);
  }
  /** 当前存档快照 */
  get snapshot() {
    return this.save.snapshot;
  }
  /** 当前关卡运行器 */
  get currentRunner() {
    return this.runner;
  }
  // ── 启动流程 ──────────────────────────────────────────
  /**
   * 启动初始化
   * 恢复会话 → 跳到主菜单
   */
  async initialize(restoreSession) {
    this.screens.replace("loading");
    if (restoreSession) {
      try {
        await restoreSession();
      } catch {
      }
    }
    this.screens.navigate("main_menu");
  }
  // ── 各界面数据入口 ────────────────────────────────────
  /** 主菜单数据 */
  mainMenu() {
    return buildMainMenu(this.save.snapshot);
  }
  /** 舰船坞数据 */
  shipyard() {
    return buildShipyard(this.save.snapshot);
  }
  /** 关卡准备数据 */
  briefing(stageId) {
    return buildStageBriefing(stageId, this.save.snapshot);
  }
  /** 图鉴数据 */
  collection() {
    return buildCollection(this.save.snapshot);
  }
  // ── 导航 ──────────────────────────────────────────────
  /** 进入舰船坞 */
  openShipyard() {
    this.screens.navigate("shipyard");
  }
  /** 选择舰船并返回 */
  selectShip(shipId) {
    const vm = this.shipyard();
    const ship = vm.ships.find((s) => s.id === shipId);
    if (!ship || !ship.unlocked) return false;
    this.save.mutate((data) => {
      data.selectedShip = shipId;
      if (!data.ships[shipId]) {
        data.ships[shipId] = {
          unlocked: true,
          equippedSkin: "default",
          modules: [],
          level: 1
        };
      }
    });
    this.emit({ type: "shipSelected", shipId });
    return true;
  }
  /** 进入关卡准备页 */
  openBriefing(stageId) {
    const vm = this.briefing(stageId);
    if (!vm.unlocked) return false;
    this.screens.navigate("stage_briefing", {
      stageId,
      shipId: this.save.snapshot.selectedShip
    });
    return true;
  }
  /** 进入星系地图 */
  openStageMap() {
    this.screens.navigate("stage_map");
  }
  // ── 战斗 ──────────────────────────────────────────────
  /**
   * 开始战斗
   * 进入 battle 界面并创建关卡运行器
   */
  startBattle(stageId, shipId) {
    const config = loadConfig();
    if (!config.stages.has(stageId)) return false;
    const ship = shipId ?? this.save.snapshot.selectedShip;
    if (!config.ships.has(ship)) return false;
    this.runner = new StageRunner(stageId, ship);
    this.screens.navigate("battle", { stageId, shipId: ship });
    return true;
  }
  /**
   * 跳过出击过场
   * 表现层播放完过场动画后调用；也可由玩家主动跳过
   */
  skipBriefing() {
    this.runner?.skipBriefing();
  }
  /**
   * 推进一帧
   * @param dt 秒
   * @param input 战斗输入
   */
  update(dt, input2) {
    const runner = this.runner;
    if (!runner) return;
    runner.update(dt, input2);
    if (input2.skillPressed && runner.currentPhase === "combat") {
      runner.activateSkill();
    }
    if ((runner.currentPhase === "cleared" || runner.currentPhase === "failed") && runner.stageResult) {
      this.finishBattle();
    }
  }
  /** 结束战斗并结算入账 */
  finishBattle() {
    const runner = this.runner;
    const result = runner?.stageResult;
    if (!runner || !result) return;
    const outcome = result.outcome;
    const record = this.save.recordClear(result.stageId, {
      stars: result.stars.stars,
      score: result.score.total,
      time: Math.round(outcome.elapsed)
    });
    let granted = null;
    if (result.victory && record.isFirstClear && result.firstClearRewards) {
      this.save.addCurrency(result.firstClearRewards);
      granted = { ...result.firstClearRewards };
    }
    const config = loadConfig();
    const collectedEnemies = new Set(this.save.snapshot.collection.enemies);
    const collectedBosses = new Set(this.save.snapshot.collection.bosses);
    const stage = config.stages.get(result.stageId);
    if (stage) {
      for (const wave of stage.waves) {
        for (const entry of wave.entries) {
          const typeId = entry.enemyType;
          if (!typeId || typeId === "boss") continue;
          if (outcome.kills > 0) collectedEnemies.add(typeId);
        }
      }
      if (outcome.bossKills > 0) {
        for (const boss of config.bosses.values()) {
          if (boss.stageId === result.stageId) collectedBosses.add(boss.id);
        }
      }
    }
    this.save.mutate((data) => {
      data.collection.enemies = [...collectedEnemies];
      data.collection.bosses = [...collectedBosses];
    });
    const unlockedStages = this.computeUnlockedStages();
    for (const id of unlockedStages) {
      if (!this.save.snapshot.stages[id]) {
        this.save.mutate((data) => {
          data.stages[id] = {
            stars: 0,
            bestScore: 0,
            bestTime: 0,
            cleared: false,
            sweepCount: 0
          };
        });
        this.emit({ type: "unlocked", kind: "stage", id });
      }
    }
    const unlockedShips = this.computeUnlockedShips();
    for (const id of unlockedShips) {
      if (!this.save.snapshot.ships[id]) {
        this.save.unlockShip(id);
        this.emit({ type: "unlocked", kind: "ship", id });
      }
    }
    const viewModel = buildResult(
      result.stageId,
      outcome,
      result.stars,
      result.score,
      this.save.snapshot,
      record,
      result.firstClearRewards
    );
    this.pendingResult = viewModel;
    if (granted) {
      this.emit({ type: "rewardGranted", rewards: granted });
    }
    this.emit({ type: "stageFinished", result: viewModel });
    this.screens.navigate("result", { stageId: result.stageId });
    this.runner = null;
  }
  /** 上一次结算的结果 */
  get lastResult() {
    return this.pendingResult;
  }
  // ── 结算页操作 ────────────────────────────────────────
  /** 再来一局 */
  retry() {
    const stageId = this.screens.context.stageId;
    if (!stageId) return;
    this.pendingResult = null;
    this.startBattle(stageId);
  }
  /** 返回主菜单 */
  backToMenu() {
    this.pendingResult = null;
    this.runner = null;
    this.screens.reset();
  }
  // ── 解锁计算 ──────────────────────────────────────────
  /** 当前已解锁的关卡 */
  computeUnlockedStages() {
    const config = loadConfig();
    const cleared = Object.entries(this.save.snapshot.stages).filter(([, p]) => p.cleared).map(([id]) => id);
    return computeUnlockedStages(cleared, config.stageOrder);
  }
  /** 当前已解锁的舰船 */
  computeUnlockedShips() {
    const cleared = Object.entries(this.save.snapshot.stages).filter(([, p]) => p.cleared).map(([id]) => id);
    return computeUnlockedShips(cleared);
  }
};

// src/core/save/index.ts
var SAVE_SCHEMA_VERSION = 1;
function createDefaultSave() {
  return {
    schema_version: SAVE_SCHEMA_VERSION,
    stages: {},
    ships: {},
    selectedShip: "falcon",
    escorts: [],
    currencies: {
      starCoin: 0,
      alloy: 0,
      crystal: 0,
      skinShard: 0,
      sweepTicket: 0
    },
    collection: {
      enemies: [],
      bosses: [],
      skins: []
    },
    settings: {
      quality: "high",
      maxFps: 60,
      vibration: true,
      musicVolume: 0.7,
      sfxVolume: 0.9,
      alarmVolume: 0.8,
      leftHanded: false,
      aimAssist: 0
    },
    redeemHistory: [],
    updatedAt: Date.now()
  };
}
var MIGRATIONS = {
  // 示例：v0 → v1 补全新增字段
  0: (data) => ({
    ...createDefaultSave(),
    ...data,
    schema_version: 1,
    currencies: {
      ...createDefaultSave().currencies,
      ...data.currencies ?? {}
    },
    settings: {
      ...createDefaultSave().settings,
      ...data.settings ?? {}
    }
  })
};
function migrate(data) {
  let current = data;
  let guard = 0;
  while (current.schema_version < SAVE_SCHEMA_VERSION && guard < 100) {
    const migration = MIGRATIONS[current.schema_version];
    if (!migration) break;
    current = migration(current);
    guard += 1;
  }
  current.schema_version = SAVE_SCHEMA_VERSION;
  return current;
}
var SaveManager = class {
  key;
  storage;
  data;
  constructor(storage, key = "starwars.save.v1") {
    this.storage = storage;
    this.key = key;
    this.data = this.load();
  }
  /** 从存储读取并迁移 */
  load() {
    const raw = this.storage.read(this.key);
    if (!raw) return createDefaultSave();
    try {
      const parsed = JSON.parse(raw);
      return migrate(parsed);
    } catch {
      return createDefaultSave();
    }
  }
  /** 立即写盘 */
  flush() {
    this.data.updatedAt = Date.now();
    this.storage.write(this.key, JSON.stringify(this.data));
  }
  /** 只读访问 */
  get snapshot() {
    return this.data;
  }
  /** 修改并写盘 */
  mutate(fn) {
    fn(this.data);
    this.flush();
  }
  /** 获取关卡进度（未通关时返回默认值） */
  getStage(stageId) {
    return this.data.stages[stageId] ?? {
      stars: 0,
      bestScore: 0,
      bestTime: 0,
      cleared: false,
      sweepCount: 0
    };
  }
  /**
   * 记录一次通关结果
   * PRD §6.4 / §11.4：只保留历史最优，防止刷分
   */
  recordClear(stageId, result) {
    const prev = this.getStage(stageId);
    const isFirstClear = !prev.cleared;
    const newBestScore = result.score > prev.bestScore;
    const newBestTime = prev.bestTime === 0 || result.time < prev.bestTime;
    this.mutate((data) => {
      const cur = data.stages[stageId] ?? {
        stars: 0,
        bestScore: 0,
        bestTime: 0,
        cleared: false,
        sweepCount: 0
      };
      data.stages[stageId] = {
        stars: Math.max(cur.stars, result.stars),
        bestScore: Math.max(cur.bestScore, result.score),
        bestTime: newBestTime ? result.time : cur.bestTime,
        cleared: true,
        sweepCount: cur.sweepCount
      };
    });
    return { isFirstClear, newBestScore, newBestTime };
  }
  /** 增加货币 */
  addCurrency(rewards) {
    this.mutate((data) => {
      for (const [key, amount] of Object.entries(rewards)) {
        if (amount === void 0) continue;
        const k = key;
        data.currencies[k] += amount;
      }
    });
  }
  /** 解锁舰船 */
  unlockShip(shipId) {
    this.mutate((data) => {
      if (!data.ships[shipId]) {
        data.ships[shipId] = {
          unlocked: true,
          equippedSkin: "default",
          modules: [],
          level: 1
        };
      }
    });
  }
  /** 是否已解锁 */
  isShipUnlocked(shipId) {
    return data_get(this.data, shipId);
  }
  /** 记录兑换历史 */
  addRedeemHistory(code, rewards) {
    this.mutate((data) => {
      data.redeemHistory.unshift({
        code,
        rewards,
        timestamp: Date.now()
      });
      if (data.redeemHistory.length > 50) {
        data.redeemHistory.length = 50;
      }
    });
  }
  /** 收集图鉴 */
  collect(type, id) {
    this.mutate((data) => {
      const list = data.collection[type];
      if (!list.includes(id)) list.push(id);
    });
  }
};
function data_get(data, shipId) {
  return data.ships[shipId]?.unlocked ?? false;
}

// src/ui/cocos-contract.ts
var ASSET_PATHS = {
  /** 玩家舰船贴图（变体：battle / idle / hit / 涂装名） */
  playerShip: (shipId, variant = "battle") => `resources/ships/player_${shipId}_${variant}_01`,
  /** 敌舰贴图（变体：common / core / void） */
  enemyShip: (enemyId, variant = "common") => `resources/ships/enemy_${enemyId}_${variant}_01`,
  /** Boss 贴图（变体：hive / core / void） */
  boss: (bossId, variant = "hive") => `resources/ships/boss_${bossId}_${variant}_01`,
  /** 弹幕贴图（id 已含归属与类型，如 player_laser / enemy_direct） */
  bullet: (id) => `resources/bullets/bullet_${id}_01`,
  /** 特效 */
  effect: (id) => `resources/effects/effect_${id}_01`,
  /** 拾取物 */
  pickup: (id, variant = "common") => `resources/pickups/pickup_${id}_${variant}_01`,
  /** 场景背景（layer：far / mid / near，对应视差 1/2/3 层） */
  background: (location2, layer) => `resources/backgrounds/bg_${location2}_${layer}_01`,
  /** UI 元件（id 如 logo / button / panel / battle / main_menu） */
  ui: (id, variant = "default") => `resources/ui/ui_${id}_${variant}_01`,
  /** 图标 */
  icon: (id, variant = "common") => `resources/ui/icon_${id}_${variant}_01`,
  /**
   * 音频资源路径
   * @param fileName 完整文件名（含前缀与序号，如 `sfx_ui_click.01`、`bgm_solar_battle`）
   */
  audio: (fileName) => `resources/audio/${fileName}`
};

// web/effects.ts
var Effects = class {
  list = [];
  shake = { time: 0, duration: 0, strength: 0 };
  /** 顿帧剩余时间（秒），期间逻辑暂停但演出继续 */
  hitStop = 0;
  /** 触发玩家死亡爆炸 */
  playerDeath(x, y) {
    this.list.push({
      kind: "player_death",
      x,
      y,
      age: 0,
      duration: 1.1,
      scale: 0.6,
      endScale: 3.2,
      variant: 1
    });
    this.addShake(0.55, 26);
    this.hitStop = 0.18;
  }
  /** 触发敌人被击破 */
  enemyDeath(x, y) {
    this.list.push({
      kind: "enemy_death",
      x,
      y,
      age: 0,
      duration: 0.42,
      scale: 0.4,
      endScale: 1.5,
      variant: 0
    });
  }
  /** 触发命中火花 */
  hit(x, y) {
    this.list.push({
      kind: "hit",
      x,
      y,
      age: 0,
      duration: 0.22,
      scale: 0.5,
      endScale: 1.1,
      variant: 2
    });
  }
  /** 添加屏幕震动 */
  addShake(duration, strength) {
    if (strength > this.shake.strength || this.shake.time <= 0) {
      this.shake = { time: duration, duration, strength };
    }
  }
  /** 更新演出（每帧调用） */
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const e = this.list[i];
      e.age += dt;
      if (e.age >= e.duration) this.list.splice(i, 1);
    }
    if (this.shake.time > 0) {
      this.shake.time -= dt;
      if (this.shake.time <= 0) this.shake.strength = 0;
    }
    if (this.hitStop > 0) {
      this.hitStop -= dt;
      if (this.hitStop < 0) this.hitStop = 0;
    }
  }
  /** 当前特效列表 */
  get effects() {
    return this.list;
  }
  /** 是否正在播放玩家死亡演出 */
  get playerDying() {
    return this.list.some((e) => e.kind === "player_death");
  }
  /** 屏幕震动偏移（逻辑像素） */
  shakeOffset(time) {
    if (this.shake.time <= 0 || this.shake.strength <= 0) {
      return { x: 0, y: 0 };
    }
    const decay = this.shake.time / this.shake.duration;
    const amp = this.shake.strength * decay * decay;
    return {
      x: Math.sin(time * 47.3) * amp,
      y: Math.cos(time * 61.7) * amp
    };
  }
  /** 清理 */
  clear() {
    this.list.length = 0;
    this.shake = { time: 0, duration: 0, strength: 0 };
    this.hitStop = 0;
  }
};
var EFFECT_COLORS = [
  // 0 普通爆炸：橙黄
  { core: "rgba(255, 236, 150, 0.95)", edge: "rgba(255, 138, 32, 0.85)" },
  // 1 玩家爆炸：青白 + 深蓝
  { core: "rgba(226, 248, 255, 0.95)", edge: "rgba(76, 224, 255, 0.9)" },
  // 2 命中火花：白黄
  { core: "rgba(255, 255, 255, 0.95)", edge: "rgba(255, 214, 102, 0.9)" }
];

// web/router.ts
var WebRouter = class {
  screens = /* @__PURE__ */ new Map();
  current = "main_menu";
  constructor() {
    this.register("main_menu", "main-menu");
    this.register("stage_map", "stage-map");
    this.register("stage_briefing", "stage-briefing");
    this.register("shipyard", "shipyard");
    this.register("collection", "collection");
    this.register("battle", "game-stage");
  }
  /** 注册界面元素 */
  register(screen, elementId) {
    const root = document.getElementById(elementId);
    if (!root) throw new Error(`\u754C\u9762\u5143\u7D20\u4E0D\u5B58\u5728: #${elementId}`);
    this.screens.set(screen, { root });
  }
  /** 当前界面 */
  get screen() {
    return this.current;
  }
  /**
   * 切换界面
   * @param screen 目标界面
   */
  show(screen) {
    for (const [key, el] of this.screens) {
      el.root.classList.toggle("hidden", key !== screen);
    }
    this.current = screen;
  }
  /** 是否处于指定界面 */
  is(screen) {
    return this.current === screen;
  }
  /** 取得界面内的元素 */
  el(screen, selector) {
    const root = this.screens.get(screen)?.root;
    return root?.querySelector(selector) ?? null;
  }
};
function renderStageList(container, stages, onPick) {
  container.textContent = "";
  for (const s of stages) {
    const item = document.createElement("div");
    item.className = "stage-item";
    if (!s.unlocked) item.classList.add("locked");
    if (s.hasBoss) item.classList.add("boss");
    item.dataset.stageId = s.id;
    const no = document.createElement("div");
    no.className = "stage-no";
    no.textContent = s.unlocked ? s.id.replace(/^[a-z]+-/, "") : "\u{1F512}";
    item.appendChild(no);
    const info = document.createElement("div");
    info.className = "stage-info";
    const name = document.createElement("div");
    name.className = "stage-name";
    name.textContent = s.unlocked ? s.name : "\u672A\u89E3\u9501";
    info.appendChild(name);
    const meta = document.createElement("div");
    meta.className = "stage-meta";
    const objTag = document.createElement("span");
    objTag.className = `tag ${s.objective.type}`;
    objTag.textContent = s.objective.label;
    meta.appendChild(objTag);
    if (s.hasBoss) {
      const bossTag = document.createElement("span");
      bossTag.className = "tag boss-tag";
      bossTag.textContent = "BOSS";
      meta.appendChild(bossTag);
    }
    if (s.timeLimit !== null) {
      const limitTag = document.createElement("span");
      limitTag.textContent = `\u9650\u65F6 ${s.timeLimit}s`;
      meta.appendChild(limitTag);
    }
    const waveTag = document.createElement("span");
    waveTag.textContent = `${s.waveCount} \u6CE2`;
    meta.appendChild(waveTag);
    info.appendChild(meta);
    item.appendChild(info);
    const stars = document.createElement("div");
    stars.className = "stage-stars";
    for (let i = 0; i < 3; i++) {
      const star = document.createElement("span");
      if (i < s.stars) {
        star.textContent = "\u2605";
      } else {
        star.textContent = "\u2606";
        star.className = "off";
      }
      stars.appendChild(star);
    }
    item.appendChild(stars);
    if (s.unlocked) {
      item.addEventListener("click", () => onPick(s.id));
    }
    container.appendChild(item);
  }
}
function renderShipList(container, ships, selectedId, onPick) {
  container.textContent = "";
  for (const s of ships) {
    const item = document.createElement("div");
    item.className = "ship-item";
    if (!s.unlocked) item.classList.add("locked");
    if (s.id === selectedId) item.classList.add("selected");
    item.dataset.shipId = s.id;
    const icon = document.createElement("div");
    icon.className = "ship-icon";
    icon.dataset.shipId = s.id;
    item.appendChild(icon);
    const info = document.createElement("div");
    info.className = "ship-info";
    const name = document.createElement("div");
    name.className = "ship-name";
    name.textContent = s.unlocked ? s.name : `???\u3000\uFF08${s.lockHint ?? ""}\uFF09`;
    info.appendChild(name);
    const stats = document.createElement("div");
    stats.className = "ship-stats";
    if (s.unlocked) {
      const addStat = (label, value) => {
        const span = document.createElement("span");
        span.appendChild(document.createTextNode(label + " "));
        const b = document.createElement("b");
        b.textContent = String(value);
        span.appendChild(b);
        stats.appendChild(span);
      };
      addStat("\u627F\u4F24", s.stats.durability);
      addStat("\u79FB\u901F", s.stats.speed);
      addStat("DPS", s.stats.dps);
      addStat("\u6280\u80FD", s.skill.name);
    } else {
      stats.textContent = s.lockHint ?? "";
    }
    info.appendChild(stats);
    item.appendChild(info);
    if (s.unlocked) {
      const mark = document.createElement("div");
      mark.className = "ship-mark";
      mark.textContent = s.id === selectedId ? "\u25B6" : "";
      item.appendChild(mark);
      item.addEventListener("click", () => onPick(s.id));
    }
    container.appendChild(item);
  }
}
function renderCollection(container, enemies, bosses) {
  container.textContent = "";
  const add = (id, name, collected, hp, isBoss) => {
    const item = document.createElement("div");
    item.className = "coll-item";
    if (!collected) item.classList.add("locked");
    const icon = document.createElement("div");
    icon.className = "coll-icon";
    icon.dataset.enemyId = id;
    item.appendChild(icon);
    const nameEl = document.createElement("span");
    nameEl.className = "coll-name";
    nameEl.textContent = collected ? name : "???";
    item.appendChild(nameEl);
    if (isBoss) {
      const tag = document.createElement("span");
      tag.className = "tag boss-tag";
      tag.textContent = "BOSS";
      item.appendChild(tag);
    }
    const hpEl = document.createElement("span");
    hpEl.className = "coll-hp";
    hpEl.textContent = collected ? `HP ${hp}` : "";
    item.appendChild(hpEl);
    container.appendChild(item);
  };
  for (const b of bosses) add(b.id, b.name, b.collected, b.hp, true);
  for (const e of enemies) add(e.id, e.name, e.collected, e.hp, false);
}

// web/main.ts
var canvas = document.getElementById("game");
var ctx = canvas.getContext("2d");
var WebStorage = class {
  read(key) {
    return localStorage.getItem(key);
  }
  write(key, value) {
    localStorage.setItem(key, value);
  }
  remove(key) {
    localStorage.removeItem(key);
  }
};
var save = new SaveManager(new WebStorage());
var session = new GameSession(save);
var input = { moveX: 0, moveY: 0, skillPressed: false };
var dragging = false;
var dragAnchor = { x: 0, y: 0 };
var dragCurrent = { x: 0, y: 0 };
function toLogical(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (clientX - rect.left) / rect.width * SCREEN.width,
    y: (clientY - rect.top) / rect.height * SCREEN.height
  };
}
canvas.addEventListener("pointerdown", (e) => {
  canvas.setPointerCapture(e.pointerId);
  dragging = true;
  dragAnchor = toLogical(e.clientX, e.clientY);
  dragCurrent = dragAnchor;
});
canvas.addEventListener("pointermove", (e) => {
  if (!dragging) return;
  dragCurrent = toLogical(e.clientX, e.clientY);
});
var endDrag = () => {
  dragging = false;
};
canvas.addEventListener("pointerup", endDrag);
canvas.addEventListener("pointercancel", endDrag);
canvas.addEventListener("pointerleave", endDrag);
var skillBtn = document.getElementById("skill");
skillBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  input.skillPressed = true;
});
var keys = /* @__PURE__ */ new Set();
window.addEventListener("keydown", (e) => {
  keys.add(e.key.toLowerCase());
  if (e.key === " ") {
    e.preventDefault();
    input.skillPressed = true;
  }
});
window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
var effects = new Effects();
var pendingResult = null;
var previousEnemyIds = /* @__PURE__ */ new Set();
var previousPlayerAlive = true;
var images = /* @__PURE__ */ new Map();
async function loadImage(path) {
  const cached2 = images.get(path);
  if (cached2) return cached2;
  const ext = await resolveImage(path);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      images.set(path, img);
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = path + ext;
  });
}
var RES = ASSET_PATHS;
var IMAGE_EXT = [".png", ".jpg", ".jpeg", ".webp"];
var extCache = /* @__PURE__ */ new Map();
var manifestPromise = null;
function imageExt(path) {
  return extCache.get(path) ?? ".png";
}
async function loadManifest() {
  if (!manifestPromise) {
    manifestPromise = fetch("./resources/MANIFEST.json").then((r) => r.ok ? r.json() : { assets: [] }).then((data) => {
      const map = /* @__PURE__ */ new Map();
      for (const a of data.assets ?? []) {
        const ext = a.file.slice(a.path.replace(/^resources\//, "").length);
        map.set(a.path, ext);
      }
      return map;
    }).catch(() => /* @__PURE__ */ new Map());
  }
  return manifestPromise;
}
async function resolveImage(path) {
  const cached2 = extCache.get(path);
  if (cached2) return cached2;
  const manifest = await loadManifest();
  const fromManifest = manifest.get(path);
  if (fromManifest) {
    extCache.set(path, fromManifest);
    return fromManifest;
  }
  for (const ext of IMAGE_EXT) {
    const resp = await fetch(path + ext, { method: "HEAD" });
    if (resp.ok) {
      extCache.set(path, ext);
      return ext;
    }
  }
  extCache.set(path, ".png");
  return ".png";
}
var audioCtx = new AudioContext();
var bgmGain = audioCtx.createGain();
bgmGain.gain.value = 0.4;
bgmGain.connect(audioCtx.destination);
var bgmSource = null;
var bgmBuffer = null;
async function loadAudio(file) {
  try {
    const resp = await fetch(RES.audio(file));
    if (!resp.ok) return null;
    return await audioCtx.decodeAudioData(await resp.arrayBuffer());
  } catch {
    return null;
  }
}
function playBgm(file) {
  void (async () => {
    if (!bgmBuffer || bgmBuffer !== void 0) {
    }
    const buffer = await loadAudio(file);
    if (!buffer) return;
    bgmBuffer = buffer;
    bgmSource?.stop();
    bgmSource = audioCtx.createBufferSource();
    bgmSource.buffer = buffer;
    bgmSource.loop = true;
    bgmSource.connect(bgmGain);
    bgmSource.start();
  })();
}
function playSfx(file, volume = 0.5) {
  void (async () => {
    const buffer = await loadAudio(file);
    if (!buffer) return;
    const src = audioCtx.createBufferSource();
    src.buffer = buffer;
    const gain = audioCtx.createGain();
    gain.gain.value = volume;
    src.connect(gain);
    gain.connect(audioCtx.destination);
    src.start();
  })();
}
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = canvas.getBoundingClientRect();
  const ratio = rect.width > 0 ? rect.width / SCREEN.width : 0;
  const cssWidth = rect.width > 0 ? rect.width : SCREEN.width * 0.4;
  const cssHeight = rect.height > 0 ? rect.height : SCREEN.height * 0.4;
  canvas.width = Math.floor(cssWidth * dpr);
  canvas.height = Math.floor(cssHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  void ratio;
}
window.addEventListener("resize", resize);
var canvasObserver = new ResizeObserver(() => resize());
canvasObserver.observe(canvas);
resize();
function cx(x) {
  return x / SCREEN.width * cssW();
}
function cy(y) {
  return y / SCREEN.height * cssH();
}
function cssW() {
  const w = canvas.getBoundingClientRect().width;
  return w > 0 ? w : canvas.width / Math.min(window.devicePixelRatio || 1, 2);
}
function cssH() {
  const h = canvas.getBoundingClientRect().height;
  return h > 0 ? h : canvas.height / Math.min(window.devicePixelRatio || 1, 2);
}
function drawSprite(img, x, y, size) {
  if (!img || !img.complete || img.naturalWidth === 0) {
    ctx.fillStyle = "rgba(120,180,255,0.5)";
    ctx.fillRect(cx(x) - size / 2, cy(y) - size / 2, size, size);
    return;
  }
  const scale = size / Math.max(img.naturalWidth, img.naturalHeight);
  const w = img.naturalWidth * scale;
  const h = img.naturalHeight * scale;
  ctx.drawImage(img, cx(x) - w / 2, cy(y) - h / 2, w, h);
}
function drawCircle(x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx(x), cy(y), r, 0, Math.PI * 2);
  ctx.fill();
}
var backgroundLocation = "venus";
var bgLayers = [];
async function loadBackgrounds() {
  const loc = session.snapshot ? backgroundLocation : backgroundLocation;
  bgLayers = await Promise.all(
    ["far", "mid", "near"].map((l) => loadImage(RES.background(loc, l)))
  );
}
var enemyImages = /* @__PURE__ */ new Map();
function enemyVariantOf(typeId) {
  const cfg = loadConfig();
  const e = cfg.enemies.get(typeId);
  return e?.assetVariant ?? "common";
}
function enemyImage(typeId) {
  if (enemyImages.has(typeId)) return enemyImages.get(typeId);
  const path = typeId === "seraph" ? RES.boss(typeId, "hive") : RES.enemyShip(typeId, enemyVariantOf(typeId));
  const img = images.get(path) ?? null;
  enemyImages.set(typeId, img);
  return img;
}
async function preload() {
  const config = loadConfig();
  const paths = /* @__PURE__ */ new Set();
  for (const ship of config.ships.values()) {
    paths.add(RES.playerShip(ship.id, "battle"));
  }
  for (const enemy of config.enemies.values()) {
    const variant = enemy.assetVariant ?? "common";
    paths.add(RES.enemyShip(enemy.id, variant));
  }
  paths.add(RES.boss("seraph", "hive"));
  for (const b of ["player_laser", "enemy_direct", "enemy_spread", "player_missile"]) {
    paths.add(RES.bullet(b));
  }
  for (const e of ["explode_small", "explode_mid", "hit_spark"]) {
    paths.add(RES.effect(e));
  }
  for (const p of ["energy", "coin"]) {
    paths.add(RES.pickup(p));
  }
  await Promise.all([...paths].map((p) => loadImage(p)));
  await loadBackgrounds();
}
var FIXED_STEP = 1 / 60;
var accumulator = 0;
var lastTime = performance.now();
var lastSfx = { shot: 0, hit: 0, death: 0 };
function updateInput() {
  if (dragging) {
    const dx = dragCurrent.x - dragAnchor.x;
    const dy = dragCurrent.y - dragAnchor.y;
    const len = Math.hypot(dx, dy);
    const maxDrag = 220;
    if (len > 0) {
      const clamped = Math.min(len, maxDrag);
      input.moveX = dx / len * (clamped / maxDrag);
      input.moveY = dy / len * (clamped / maxDrag);
    } else {
      input.moveX = 0;
      input.moveY = 0;
    }
  } else {
    input.moveX = 0;
    input.moveY = 0;
  }
  if (keys.has("a") || keys.has("arrowleft")) input.moveX = -1;
  if (keys.has("d") || keys.has("arrowright")) input.moveX = 1;
  if (keys.has("w") || keys.has("arrowup")) input.moveY = -1;
  if (keys.has("s") || keys.has("arrowdown")) input.moveY = 1;
}
function render(world) {
  const w = cssW();
  const h = cssH();
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#050a18";
  ctx.fillRect(0, 0, w, h);
  const layerAlpha = [0.6, 0.8, 0.35];
  const layerSpeed = [4, 8, 16];
  bgLayers.forEach((img, i) => {
    if (!img) return;
    const scroll = (world?.elapsed ?? 0) * layerSpeed[i];
    const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    const offset = -(scroll % 220 / 220) * 60 * (i + 1);
    ctx.globalAlpha = layerAlpha[i];
    ctx.drawImage(img, (w - dw) / 2, offset, dw, dh);
    ctx.globalAlpha = 1;
  });
  for (const e of effects.effects) {
    const t2 = e.age / e.duration;
    const scale = e.scale + (e.endScale - e.scale) * t2;
    const alpha = t2 < 0.25 ? t2 / 0.25 : 1 - (t2 - 0.25) / 0.75;
    const colors = EFFECT_COLORS[e.variant] ?? EFFECT_COLORS[0];
    const radius = (e.kind === "hit" ? 26 : 60) * scale;
    const g = ctx.createRadialGradient(
      cx(e.x),
      cy(e.y),
      0,
      cx(e.x),
      cy(e.y),
      radius
    );
    g.addColorStop(0, colors.core);
    g.addColorStop(0.45, colors.edge);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx(e.x), cy(e.y), radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (!world) return;
  const t = world.targetUnit;
  if (t && t.alive) {
    drawCircle(t.x, t.y, t.radius * 0.8, "rgba(80,220,255,0.55)");
    ctx.strokeStyle = "#4ce0ff";
    ctx.lineWidth = 2;
    ctx.strokeRect(cx(t.x) - 24, cy(t.y) - 24, 48, 48);
  }
  world.enemyBullets.forEach((b) => {
    drawCircle(b.x, b.y, b.radius * 0.7, "#ff5ce0");
  });
  world.playerBullets.forEach((b) => {
    ctx.fillStyle = "#7fe8ff";
    ctx.fillRect(cx(b.x) - 3, cy(b.y) - 12, 6, 24);
  });
  world.pickups.forEach((p2) => {
    drawCircle(p2.x, p2.y, 10, "#7dff8a");
  });
  world.enemies.forEach((e) => {
    const img = enemyImage(e.typeId);
    const size = e.typeId === "seraph" ? 180 : e.radius * 3.4;
    drawSprite(img ?? void 0, e.x, e.y, size);
    const ratio = Math.max(0, e.hp / e.maxHp);
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillRect(cx(e.x) - 22, cy(e.y) - size / 2 - 8, 44, 4);
    ctx.fillStyle = "#ff4a4a";
    ctx.fillRect(cx(e.x) - 22, cy(e.y) - size / 2 - 8, 44 * ratio, 4);
  });
  const p = world.player;
  if (p.alive) {
    const shipImg = images.get(RES.playerShip(session.snapshot.selectedShip, "battle"));
    drawSprite(shipImg ?? void 0, p.x, p.y, p.radius * 3.2);
    if (p.invincibleTimer > 0) {
      ctx.globalAlpha = 0.5;
      drawSprite(shipImg ?? void 0, p.x, p.y, p.radius * 3.2);
      ctx.globalAlpha = 1;
    }
  }
  const now = performance.now();
  if (world.playerBullets.countAlive() > 0 && now - lastSfx.shot > 120) {
    lastSfx.shot = now;
    playSfx("sfx_player_shot.01.ogg", 0.25);
  }
  ctx.restore();
}
function detectEvents(world) {
  if (!world) {
    previousPlayerAlive = true;
    previousEnemyIds.clear();
    return;
  }
  if (previousPlayerAlive && !world.player.alive) {
    effects.playerDeath(world.player.x, world.player.y);
    playSfx("sfx_explode_mid.01.ogg", 0.8);
  }
  previousPlayerAlive = world.player.alive;
  const currentIds = /* @__PURE__ */ new Set();
  world.enemies.forEach((e) => {
    currentIds.add(e.id);
    if (!previousEnemyIds.has(e.id)) {
      if (e.hp < e.maxHp * 0.9) {
        effects.enemyDeath(e.x, e.y);
        playSfx("sfx_enemy_death.01.ogg", 0.35);
      }
    }
  });
  previousEnemyIds = currentIds;
}
function updateHud(world) {
  const hp = document.getElementById("hp");
  const hpFill = document.getElementById("hp-fill");
  const info = document.getElementById("info");
  const timer = document.getElementById("timer");
  const skill = document.getElementById("skill");
  if (!world) {
    hp.textContent = "\u2014";
    hpFill.style.width = "0%";
    info.textContent = "\u70B9\u51FB\u300C\u5F00\u59CB\u6218\u6597\u300D\u8FDB\u5165";
    timer.textContent = "";
    return;
  }
  const p = world.player;
  const ratio = Math.max(0, p.hp / p.maxHp);
  hp.textContent = `${Math.ceil(p.hp)} / ${p.maxHp}`;
  hpFill.style.width = `${ratio * 100}%`;
  hpFill.style.background = ratio > 0.5 ? "#4ade80" : ratio > 0.25 ? "#fbbf24" : "#ef4444";
  const parts = [
    `\u51FB\u6740 ${p.stats.kills}`,
    `\u64E6\u5F39 ${p.stats.graze}`,
    `\u8FDE\u51FB ${p.stats.combo}`,
    `${world.elapsed.toFixed(1)}s`
  ];
  if (world.timeRemaining !== null) {
    parts.push(`\u5012\u8BA1\u65F6 ${world.timeRemaining.toFixed(1)}s`);
    timer.textContent = world.timeRemaining.toFixed(0);
    timer.style.color = world.timeRemaining <= 15 ? "#ef4444" : "#e2e8f0";
  } else {
    timer.textContent = "";
  }
  info.textContent = parts.join("\u3000");
  const ready = p.skillCooldown <= 0;
  skill.disabled = !ready;
  skill.textContent = ready ? "\u6280\u80FD (\u7A7A\u683C)" : `\u6280\u80FD ${p.skillCooldown.toFixed(1)}s`;
}
function frame(now) {
  const dt = Math.min((now - lastTime) / 1e3, 0.25);
  lastTime = now;
  updateInput();
  const worldBefore = session.currentRunner?.battleWorld ?? null;
  detectEvents(worldBefore);
  if (effects.hitStop > 0) {
    effects.update(dt);
  } else {
    accumulator += dt;
    let steps = 0;
    while (accumulator >= FIXED_STEP && steps < 5) {
      session.update(FIXED_STEP, input);
      input.skillPressed = false;
      accumulator -= FIXED_STEP;
      steps += 1;
    }
    effects.update(dt);
  }
  const world = session.currentRunner?.battleWorld ?? null;
  render(world, now / 1e3);
  updateHud(world);
  requestAnimationFrame(frame);
}
var resultOverlay = document.getElementById("result-overlay");
var resultTitle = document.getElementById("result-title");
var resultReason = document.getElementById("result-reason");
var resultConditions = document.getElementById("result-conditions");
var resultReward = document.getElementById("result-reward");
var starNodes = Array.from(
  document.querySelectorAll("#result-stars .star")
);
function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}
function showResult(vm) {
  resultTitle.textContent = vm.victory ? "\u4EFB\u52A1\u5B8C\u6210" : "\u4EFB\u52A1\u5931\u8D25";
  resultTitle.className = vm.victory ? "win" : "fail";
  resultReason.textContent = vm.failMessage ?? "";
  starNodes.forEach((node, i) => {
    const lit = i < vm.stars.value;
    node.classList.toggle("lit", lit);
    node.classList.remove("pop");
    if (lit) {
      void node.offsetWidth;
      setTimeout(() => node.classList.add("pop"), i * 140);
    }
  });
  const met = vm.stars.details.filter((d) => d.met).length;
  resultConditions.textContent = `${met}/${vm.stars.details.length} \u9879\u6761\u4EF6\u8FBE\u6210` + (vm.stars.details.length ? "\u3000" + vm.stars.details.map((d) => `${d.met ? "\u2713" : "\u2717"} ${d.description}`).join("\u3000") : "");
  setText("score-kill", String(vm.score.killScore));
  setText("score-graze", String(vm.score.grazeScore));
  setText("score-combo", String(vm.score.comboScore));
  setText("score-time", String(vm.score.timeScore));
  setText("score-star", String(vm.score.starBonus));
  setText("score-total", String(vm.score.total));
  setText("stat-time", `${vm.stats.elapsed}s`);
  setText("stat-kill", String(vm.stats.kills));
  setText("stat-graze", String(vm.stats.graze));
  setText("stat-damage", String(vm.stats.damageTaken));
  if (vm.rewards) {
    resultReward.classList.remove("hidden");
    setText("reward-coin", `+${vm.rewards.starCoin}`);
    setText("reward-alloy", `+${vm.rewards.alloy}`);
    setText("reward-crystal", `+${vm.rewards.crystal}`);
  } else {
    resultReward.classList.add("hidden");
  }
  resultOverlay.classList.remove("hidden");
}
function hideResult() {
  resultOverlay.classList.add("hidden");
}
var router = new WebRouter();
var currentStageId = "";
function renderMainMenu() {
  const vm = session.mainMenu();
  const set = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.textContent = v;
  };
  set("menu-player-name", vm.playerName);
  set("menu-progress", `${vm.clearedStages}/${vm.totalStages}`);
  set("menu-coin", String(vm.currencies.starCoin));
  set("menu-alloy", String(vm.currencies.alloy));
  set("menu-crystal", String(vm.currencies.crystal));
  set("menu-shard", String(vm.currencies.skinShard));
}
function renderStageMap() {
  const config = loadConfig();
  const container = document.getElementById("stage-list");
  if (!container) return;
  const summaries = config.stageOrder.map((id) => buildStageSummary(id, save.snapshot)).filter((s) => s !== null);
  renderStageList(container, summaries, (stageId) => {
    currentStageId = stageId;
    openBriefing(stageId);
  });
  const region = document.getElementById("map-region");
  if (region) {
    const first = summaries.find((s) => s.unlocked);
    region.textContent = first?.regionLabel ?? "\u592A\u9633\u7CFB";
  }
}
function renderBriefing(stageId) {
  const vm = session.briefing(stageId);
  const set = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.textContent = v;
  };
  set("brief-title", vm.name);
  set("brief-region", vm.regionLabel);
  set("brief-objective", vm.objective.label);
  set("brief-objective-desc", vm.objective.description);
  set("brief-waves", `${vm.waveCount} \u6CE2 \xB7 ${vm.totalEnemies} \u654C`);
  set("brief-enemies", vm.enemyNames.join(" / "));
  set(
    "brief-conditions",
    vm.starConditions.map((c) => `${c.label} ${c.description}`).join("\u3000|\u3000")
  );
  set(
    "brief-record",
    vm.bestScore > 0 ? `\u6700\u4F73 ${"\u2605".repeat(vm.stars)}\u3000${vm.bestScore} \u5206\u3000${vm.bestTime}s` : "\u5C1A\u672A\u901A\u5173"
  );
  const shipContainer = document.getElementById("ship-list");
  if (shipContainer) {
    renderShipList(
      shipContainer,
      session.shipyard().ships,
      save.snapshot.selectedShip,
      (shipId) => {
        session.selectShip(shipId);
        renderBriefing(stageId);
      }
    );
    applyShipIcons();
  }
}
function renderShipyard() {
  const vm = session.shipyard();
  const container = document.getElementById("yard-list");
  if (!container) return;
  renderShipList(container, vm.ships, vm.selectedShipId, (shipId) => {
    session.selectShip(shipId);
    renderShipyard();
  });
  applyShipIcons();
  const count = document.getElementById("yard-count");
  if (count) count.textContent = `\u5DF2\u89E3\u9501 ${vm.unlockedCount}/6`;
}
function renderCollectionScreen() {
  const vm = session.collection();
  const container = document.getElementById("coll-list");
  if (!container) return;
  renderCollection(container, vm.enemies, vm.bosses);
  applyEnemyIcons();
  const count = document.getElementById("coll-count");
  if (count) {
    count.textContent = `\u654C\u8230 ${vm.counts.enemies.collected}/${vm.counts.enemies.total}\u3000Boss ${vm.counts.bosses.collected}/${vm.counts.bosses.total}`;
  }
}
function openStageMap() {
  router.show("stage_map");
  renderStageMap();
}
function openBriefing(stageId) {
  currentStageId = stageId;
  router.show("stage_briefing");
  renderBriefing(stageId);
}
function openMainMenu() {
  router.show("main_menu");
  renderMainMenu();
}
function openShipyard() {
  router.show("shipyard");
  renderShipyard();
}
function openCollection() {
  router.show("collection");
  renderCollectionScreen();
}
function startBattle() {
  if (!currentStageId) {
    openStageMap();
    return;
  }
  router.show("battle");
  requestAnimationFrame(resize);
  session.startBattle(currentStageId);
  session.skipBriefing();
  playBgm("bgm_solar_battle.ogg");
  applyShipIcons();
}
function applyShipIcons() {
  const config = loadConfig();
  for (const el of document.querySelectorAll(".ship-icon[data-ship-id]")) {
    const shipId = el.dataset.shipId;
    const ship = config.ships.get(shipId);
    if (!ship) continue;
    const path = RES.playerShip(shipId, "battle");
    el.style.backgroundImage = `url(${path}${imageExt(path)})`;
  }
}
function applyEnemyIcons() {
  const config = loadConfig();
  for (const el of document.querySelectorAll(".coll-icon[data-enemy-id]")) {
    const id = el.dataset.enemyId;
    const enemy = config.enemies.get(id);
    const variant = enemy?.assetVariant ?? "common";
    const path = RES.enemyShip(id, variant);
    el.style.backgroundImage = `url(${path}${imageExt(path)})`;
  }
}
window.__starWarsDebug = () => {
  const world = session.currentRunner?.battleWorld ?? null;
  return {
    player: world ? { x: world.player.x, y: world.player.y, canvasY: cy(world.player.y) } : { x: 0, y: 0, canvasY: 0 },
    enemies: world ? (() => {
      const list = [];
      world.enemies.forEach((e) => {
        list.push({ x: e.x, y: e.y, canvasY: cy(e.y) });
      });
      return list;
    })() : [],
    canvas: {
      cssW: cssW(),
      cssH: cssH(),
      w: canvas.width,
      h: canvas.height,
      dpr: Math.min(window.devicePixelRatio || 1, 2)
    }
  };
};
window.__starWarsSetTime = (seconds) => {
  const world = session.currentRunner?.battleWorld;
  if (!world) return;
  world.timeRemaining = seconds;
};
window.__starWarsKill = () => {
  const world = session.currentRunner?.battleWorld;
  if (!world) return;
  world.player.shield = 0;
  world.player.invincibleTimer = 0;
  world.player.hp = 0;
  world.player.alive = false;
};
async function boot() {
  await session.initialize();
  await preload();
  document.getElementById("btn-play").addEventListener("click", openStageMap);
  document.getElementById("btn-shipyard").addEventListener("click", openShipyard);
  document.getElementById("btn-collection").addEventListener("click", openCollection);
  document.getElementById("btn-map-back").addEventListener("click", openMainMenu);
  document.getElementById("btn-brief-back").addEventListener("click", openStageMap);
  document.getElementById("btn-yard-back").addEventListener("click", openMainMenu);
  document.getElementById("btn-coll-back").addEventListener("click", openMainMenu);
  document.getElementById("btn-reset").addEventListener("click", () => {
    localStorage.clear();
    location.reload();
  });
  document.getElementById("btn-start").addEventListener("click", startBattle);
  document.getElementById("btn-quit").addEventListener("click", () => {
    session.backToMenu();
    openMainMenu();
  });
  session.on((e) => {
    if (e.type !== "stageFinished") return;
    const vm = e.result;
    const delay = vm.victory ? 500 : 1200;
    pendingResult = vm;
    setTimeout(() => {
      if (pendingResult === vm) {
        showResult(vm);
      }
    }, delay);
  });
  document.getElementById("btn-retry").addEventListener("click", () => {
    hideResult();
    effects.clear();
    startBattle();
  });
  document.getElementById("btn-home").addEventListener("click", () => {
    hideResult();
    effects.clear();
    session.backToMenu();
    openMainMenu();
  });
  openMainMenu();
  applyShipIcons();
  applyEnemyIcons();
  requestAnimationFrame(frame);
}
void boot();
//# sourceMappingURL=app.js.map
