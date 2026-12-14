import { describe, expect, it } from 'vitest';
import { loadConfig, getTargetUnitConfig } from '../src/config/index.ts';

/**
 * 配置表一致性测试
 * 校验 config/*.json 与 PRD 附录 A 数值基线表一致，
 * 防止配置被误改后悄悄偏离设计。
 */
describe('配置表加载', () => {
  const config = loadConfig();

  it('全部配置表加载成功且通过结构校验', () => {
    expect(config.ships.size).toBe(6);
    expect(config.enemies.size).toBe(16);
    expect(config.bosses.size).toBe(6);
    // 44 个线性关卡 + 1 个无尽模式锚点（不计入 stageOrder）
    expect(config.stages.size).toBe(45);
    expect(config.stageOrder).toHaveLength(44);
    expect(config.difficulty.size).toBeGreaterThan(0);
  });

  it('关卡顺序与 PRD §5.5 / §5.7 一致', () => {
    expect(config.stageOrder).toEqual([
      '1-1', '1-2', '1-3', '1-4', '1-5',
      '1-6', '1-7', '1-8', '1-9', '1-10',
      'near-1', 'near-2', 'near-3', 'near-4', 'near-5',
      'near-6', 'near-7', 'near-8', 'near-9',
      'galaxy-1', 'galaxy-2', 'galaxy-3', 'galaxy-4', 'galaxy-5',
      'galaxy-6', 'galaxy-7', 'galaxy-8', 'galaxy-9',
      'void-1', 'void-2', 'void-3', 'void-4',
      'void-5', 'void-6', 'void-7', 'void-8',
      'beyond-1', 'beyond-2', 'beyond-3', 'beyond-4',
      'beyond-5', 'beyond-6', 'beyond-7', 'beyond-8',
    ]);
  });

  it('近域 9 关使用专属难度键并覆盖 3 个背景地点', () => {
    const nearStages = [...config.stages.values()].filter((s) => s.region === 'near');
    expect(nearStages.map((s) => s.id)).toEqual([
      'near-1', 'near-2', 'near-3', 'near-4', 'near-5',
      'near-6', 'near-7', 'near-8', 'near-9',
    ]);
    for (const [i, stage] of nearStages.entries()) {
      // 按关卡拆分难度键（#67：期望时长对齐 PRD §5.8 各目标类型）
      expect(stage.difficultyKey, stage.id).toBe(`near_${i + 1}`);
      expect(config.difficulty.has(stage.difficultyKey), stage.id).toBe(true);
      expect(stage.waves.length, stage.id).toBeGreaterThan(0);
      expect(stage.starConditions.length, stage.id).toBe(3);
    }
    expect(new Set(nearStages.map((s) => s.backgroundLocation))).toEqual(
      new Set(['centauri', 'cygnus', 'orion']),
    );
  });

  it('near-3 为 Archon Boss 关', () => {
    const stage = config.stages.get('near-3')!;
    expect(stage.hasBoss).toBe(true);
    expect(stage.waves.some((w) => w.kind === 'boss')).toBe(true);
    expect(config.bosses.get('archon')!.stageId).toBe('near-3');
  });

  it('幽影解锁文案与 near-1 规则一致', () => {
    expect(config.ships.get('shade')!.unlockText).toContain('半人马前哨');
  });
});

describe('舰船数值与附录 A.2 一致', () => {
  const config = loadConfig();

  const expected: Record<string, { armor: number; shield: number; speed: number; dps: number }> = {
    falcon: { armor: 100, shield: 40, speed: 420, dps: 100 },
    anvil: { armor: 180, shield: 80, speed: 280, dps: 66.7 },
    swift: { armor: 70, shield: 25, speed: 620, dps: 133.3 },
    thor: { armor: 120, shield: 55, speed: 300, dps: 100 },
    shade: { armor: 60, shield: 20, speed: 520, dps: 140 },
    titan: { armor: 260, shield: 120, speed: 200, dps: 112.5 },
  };

  for (const [id, exp] of Object.entries(expected)) {
    it(`${id} 数值匹配附录 A.2`, () => {
      const ship = config.ships.get(id)!;
      expect(ship.armor).toBe(exp.armor);
      expect(ship.shield).toBe(exp.shield);
      expect(ship.speed).toBe(exp.speed);
      const dps = (ship.mainGun.pellets * ship.mainGun.damage) / ship.mainGun.interval;
      expect(dps).toBeCloseTo(exp.dps, 1);
    });
  }

  it('容错与移速整体强负相关（PRD 附录 A.2 设计校验）', () => {
    const ships = [...config.ships.values()].map((s) => ({
      id: s.id,
      total: s.armor + s.shield,
      speed: s.speed,
    }));

    // 最脆的两艘必须也是最快的两艘
    const byTank = [...ships].sort((a, b) => a.total - b.total);
    const bySpeed = [...ships].sort((a, b) => b.speed - a.speed);
    expect(new Set(byTank.slice(0, 2).map((s) => s.id))).toEqual(
      new Set(bySpeed.slice(0, 2).map((s) => s.id)),
    );

    // 容错最高的必须是最慢的
    expect(byTank[byTank.length - 1]!.id).toBe(bySpeed[bySpeed.length - 1]!.id);

    // 整体呈强负相关：Spearman 秩相关 ≤ -0.8
    const rank = (vals: number[]): number[] => {
      const order = vals.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
      const r = new Array<number>(vals.length).fill(0);
      order.forEach((o, pos) => (r[o.i] = pos + 1));
      return r;
    };
    const rt = rank(ships.map((s) => s.total));
    const rs = rank(ships.map((s) => s.speed));
    const n = ships.length;
    const d2 = rt.reduce((acc, r, i) => acc + (r - rs[i]!) ** 2, 0);
    const rho = 1 - (6 * d2) / (n * (n * n - 1));
    expect(rho).toBeLessThanOrEqual(-0.8);
  });
});

describe('敌舰数值与附录 A.4 一致', () => {
  const config = loadConfig();

  const expected: Record<string, { hp: number; shield: number; score: number }> = {
    scout: { hp: 30, shield: 0, score: 100 },
    interceptor: { hp: 45, shield: 0, score: 100 },
    striker: { hp: 90, shield: 0, score: 100 },
    turret: { hp: 120, shield: 40, score: 100 },
    swarmling: { hp: 20, shield: 0, score: 100 },
    bomber: { hp: 50, shield: 0, score: 100 },
    elite: { hp: 400, shield: 200, score: 500 },
    carrier: { hp: 800, shield: 100, score: 500 },
    phantom: { hp: 120, shield: 0, score: 500 },
    devourer: { hp: 600, shield: 300, score: 500 },
    warper: { hp: 180, shield: 0, score: 500 },
  };

  for (const [id, exp] of Object.entries(expected)) {
    it(`${id} 数值匹配附录 A.4`, () => {
      const enemy = config.enemies.get(id)!;
      expect(enemy.hp).toBe(exp.hp);
      expect(enemy.shield).toBe(exp.shield);
      expect(enemy.score).toBe(exp.score);
    });
  }

  it('普通敌舰击杀分为 100，精英类为 500，精英小 Boss 为 1500（PRD §6.4）', () => {
    for (const enemy of config.enemies.values()) {
      const isElite = ['elite', 'carrier', 'phantom', 'devourer', 'warper'].includes(
        enemy.id,
      );
      const isEliteBoss = enemy.id === 'elite_boss';
      // V5.0：撕裂者为深空高威胁普通敌舰，击杀分 300
      // V7.0：界外 echo / warpless 为高威胁普通敌舰（420 / 480），echo_shard 为低分碎片（80）
      const highThreat: Record<string, number> = { ripper: 300, echo: 420, echo_shard: 80, warpless: 480 };
      const score = highThreat[enemy.id] ?? (isEliteBoss ? 1500 : isElite ? 500 : 100);
      expect(enemy.score).toBe(score);
    }
  });
});

describe('Boss 数值与附录 A.5 一致', () => {
  const config = loadConfig();

  const expected: Record<string, number> = {
    seraph: 3500,
    magmion: 3850,
    archon: 5500,
    nyx: 2500,
    omega: 11050,
  };

  for (const [id, hp] of Object.entries(expected)) {
    it(`${id} HP 匹配附录 A.5`, () => {
      expect(config.bosses.get(id)!.hp).toBe(hp);
    });
  }

  it('Boss 阶段阈值递减', () => {
    for (const boss of config.bosses.values()) {
      const t = boss.phaseThresholds;
      for (let i = 1; i < t.length; i++) {
        expect(t[i]!).toBeLessThan(t[i - 1]!);
      }
    }
  });
});

describe('目标单位数值与附录 A.4.1 一致', () => {
  const config = loadConfig();

  it('护送运输舰 HP 400 / 盾 150', () => {
    const stage = config.stages.get('1-6')!;
    const unit = getTargetUnitConfig(config, stage)!;
    expect(unit.hp).toBe(400);
    expect(unit.shield).toBe(150);
    expect(unit.speed).toBe(140);
  });

  it('据点 HP 500 / 盾 200', () => {
    const stage = config.stages.get('1-9')!;
    const unit = getTargetUnitConfig(config, stage)!;
    expect(unit.hp).toBe(500);
    expect(unit.shield).toBe(200);
    expect(unit.speed).toBe(0);
  });
});

describe('经济数值与附录 A.6 对标一致', () => {
  const config = loadConfig();

  it('太阳系 10 关首通星币合计 ≈ 29,000', () => {
    let total = 0;
    for (const stageId of config.stageOrder) {
      const stage = config.stages.get(stageId)!;
      if (stage.region !== 'solar') continue;
      total += config.firstClearRewards.get(stageId)!.starCoin;
    }
    expect(total).toBeGreaterThan(28000);
    expect(total).toBeLessThan(30000);
  });

  it('VIP666 档位（30,000）≈ 太阳系首通产出', () => {
    let total = 0;
    for (const stageId of config.stageOrder) {
      const stage = config.stages.get(stageId)!;
      if (stage.region !== 'solar') continue;
      total += config.firstClearRewards.get(stageId)!.starCoin;
    }
    // 偏差应在 ±5% 内（PRD 附录 A.6 校验表）
    expect(Math.abs(30000 - total) / total).toBeLessThan(0.05);
  });

  it('近域 9 关首通星币线性递增且合计 88,200', () => {
    const nearIds = config.stageOrder.filter(
      (id) => config.stages.get(id)!.region === 'near',
    );
    const rewards = nearIds.map((id) => config.firstClearRewards.get(id)!.starCoin);
    expect(rewards).toEqual([6000, 6950, 7900, 8850, 9800, 10750, 11700, 12650, 13600]);
    expect(rewards.reduce((a, b) => a + b, 0)).toBe(88200);
  });

  it('VIP888 档位（88,000）≈ 近域首通产出', () => {
    let total = 0;
    for (const stageId of config.stageOrder) {
      const stage = config.stages.get(stageId)!;
      if (stage.region !== 'near') continue;
      total += config.firstClearRewards.get(stageId)!.starCoin;
    }
    expect(Math.abs(88000 - total) / total).toBeLessThan(0.05);
  });
});

describe('关卡目标类型覆盖 PRD §5.3', () => {
  const config = loadConfig();

  it('5 种关卡目标类型 + 无尽模式均有实现', () => {
    const types = new Set([...config.stages.values()].map((s) => s.objective.type));
    expect(types).toEqual(
      new Set(['exterminate', 'escort', 'hold', 'extract', 'traverse', 'endless']),
    );
  });

  it('无尽锚点关卡不计入线性关卡顺序（stageOrder）', () => {
    expect(config.stageOrder).not.toContain('endless');
    expect(config.stages.has('endless')).toBe(true);
  });

  it('MVP 范围（1-1 ~ 1-5）只含歼灭/穿越/Boss', () => {
    for (const id of ['1-1', '1-2', '1-3', '1-4', '1-5']) {
      const stage = config.stages.get(id)!;
      const ok = ['exterminate', 'traverse'].includes(stage.objective.type);
      expect(ok, `${id} 的目标类型 ${stage.objective.type} 不应在 MVP 范围`).toBe(true);
    }
  });

  it('1-5 为 Boss 关且有 Boss 波次', () => {
    const stage = config.stages.get('1-5')!;
    expect(stage.hasBoss).toBe(true);
    expect(stage.waves.some((w) => w.kind === 'boss')).toBe(true);
  });

  it('撤离关配置了倒计时', () => {
    const stage = config.stages.get('1-10')!;
    expect(stage.timeLimit).toBe(120);
  });
});
