import { describe, expect, it } from 'vitest';
import {
  BOARD_LABELS,
  buildBoardQuery,
  computeRank,
  computeScoreUpperBound,
  trimBoard,
  validateScore,
} from '../src/core/leaderboard/index.ts';
import type { LeaderboardEntry } from '../src/platform/index.ts';

function entry(
  rank: number,
  userId: string,
  score: number,
  opts: Partial<LeaderboardEntry> = {},
): LeaderboardEntry {
  return {
    rank,
    userId,
    displayName: `玩家${userId}`,
    score,
    stars: 3,
    isSelf: false,
    ...opts,
  };
}

describe('榜单类型（PRD §11.2）', () => {
  it('覆盖 6 种榜单（V6.0 B 新增 endless）', () => {
    expect(Object.keys(BOARD_LABELS).sort()).toEqual([
      'endless',
      'high_score',
      'progress',
      'region',
      'speed_run',
      'total_score',
    ]);
  });

  it('每种榜单都有中文名与说明', () => {
    for (const info of Object.values(BOARD_LABELS)) {
      expect(info.label.length).toBeGreaterThan(0);
      expect(info.description.length).toBeGreaterThan(0);
    }
  });

  it('查询参数按类型构造', () => {
    expect(buildBoardQuery('high_score', '1-1')).toEqual({
      type: 'high_score',
      stageId: '1-1',
    });
    expect(buildBoardQuery('region', undefined, 'solar')).toEqual({
      type: 'region',
      region: 'solar',
    });
    expect(buildBoardQuery('region', undefined, 'near')).toEqual({
      type: 'region',
      region: 'near',
    });
    expect(buildBoardQuery('total_score')).toEqual({ type: 'total_score' });
  });
});

describe('防刷分校验（PRD §11.4）', () => {
  const bound = { maxScore: 100000, minElapsed: 10 };

  it('正常成绩通过', () => {
    const r = validateScore(
      {
        stageId: '1-1', score: 5000, stars: 3, elapsed: 60,
        kills: 20, graze: 30, shipId: 'falcon',
      },
      bound,
    );
    expect(r.valid).toBe(true);
  });

  it('分数超过理论上限被拦截', () => {
    const r = validateScore(
      {
        stageId: '1-1', score: 999999, stars: 3, elapsed: 60,
        kills: 20, graze: 30, shipId: 'falcon',
      },
      bound,
    );
    expect(r.valid).toBe(false);
    expect(r.error).toContain('上限');
  });

  it('用时低于理论下限被拦截', () => {
    const r = validateScore(
      {
        stageId: '1-1', score: 5000, stars: 3, elapsed: 1,
        kills: 20, graze: 30, shipId: 'falcon',
      },
      bound,
    );
    expect(r.valid).toBe(false);
    expect(r.error).toContain('下限');
  });

  it('负分与非法用时被拦截', () => {
    expect(
      validateScore(
        {
          stageId: '1-1', score: -1, stars: 3, elapsed: 60,
          kills: 0, graze: 0, shipId: 'falcon',
        },
        bound,
      ).valid,
    ).toBe(false);
    expect(
      validateScore(
        {
          stageId: '1-1', score: 100, stars: 3, elapsed: 0,
          kills: 0, graze: 0, shipId: 'falcon',
        },
        bound,
      ).valid,
    ).toBe(false);
  });

  it('星级越界被拦截', () => {
    expect(
      validateScore(
        {
          stageId: '1-1', score: 100, stars: 9, elapsed: 60,
          kills: 0, graze: 0, shipId: 'falcon',
        },
        bound,
      ).valid,
    ).toBe(false);
  });
});

describe('理论分上限计算（PRD §6.4）', () => {
  it('按得分公式累加', () => {
    const rules = {
      normalKill: 100,
      eliteKill: 500,
      bossKill: 5000,
      grazePerHit: 10,
      comboPerTen: 50,
      timeBonusPerSecond: 5,
      starBonus: 1000,
    };
    const bound = computeScoreUpperBound(30, 100, 50, 120, 3, rules);
    // 30*100 + 100*10 + 5*50 + 120*5 + 3*1000
    expect(bound).toBe(3000 + 1000 + 250 + 600 + 3000);
  });
});

describe('榜单展示裁剪（PRD §11.4）', () => {
  it('只展示前 100 名（无自己时）', () => {
    const entries = Array.from({ length: 150 }, (_, i) => entry(i + 1, `u${i}`, 150 - i));
    const shown = trimBoard(entries, null);
    expect(shown).toHaveLength(100);
  });

  it('自己在榜外时补上自己的上下文', () => {
    const entries = Array.from({ length: 150 }, (_, i) => entry(i + 1, `u${i}`, 150 - i));
    entries.push(entry(151, 'me', 10));
    const shown = trimBoard(entries, 'me');
    // 前 100 + 自己前后各 3 名
    expect(shown.length).toBeGreaterThan(100);
    expect(shown.some((e) => e.userId === 'me')).toBe(true);
  });

  it('自己在榜内时补齐其后的上下文', () => {
    const entries = Array.from({ length: 150 }, (_, i) => entry(i + 1, `u${i}`, 150 - i));
    entries[49] = entry(50, 'me', 100);
    const shown = trimBoard(entries, 'me');
    expect(shown.some((e) => e.userId === 'me')).toBe(true);
    expect(shown.length).toBeGreaterThanOrEqual(100);
  });

  it('空榜返回空数组', () => {
    expect(trimBoard([], 'me')).toEqual([]);
  });
});

describe('个人排名', () => {
  it('按位置计算排名', () => {
    const entries = [entry(1, 'a', 300), entry(2, 'b', 200), entry(3, 'me', 100)];
    expect(computeRank(entries, 'me')).toBe(3);
  });

  it('不在榜返回 null', () => {
    const entries = [entry(1, 'a', 300)];
    expect(computeRank(entries, 'me')).toBeNull();
  });
});
