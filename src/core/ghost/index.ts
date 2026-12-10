/**
 * 好友幽灵竞速（V4.0 F4）
 *
 * PRD §19 F4：幽灵 = 好友最佳成绩的轨迹回放（位置/开火/技能按时间轴记录）。
 * 玩家闯关时同屏显示半透明幽灵，结束对比用时/得分。
 *
 * 本模块为纯逻辑层：录制器采集 BattleWorld 的位置/事件流为紧凑可序列化数据，
 * 回放采样供表现层（Web Canvas / Cocos Node）叠加渲染。
 */
import type { BattleEvent } from '../battle/world.ts';

/** 轨迹采样点（玩家位置，时间轴） */
export interface GhostSample {
  /** 时间轴（秒，对齐 world.elapsed） */
  t: number;
  x: number;
  y: number;
}

/** 轨迹事件（开火/技能，按时间轴） */
export interface GhostEvent {
  /** 时间轴（秒） */
  t: number;
  kind: 'shoot' | 'skill';
  /** 事件坐标（开火位置） */
  x?: number;
  y?: number;
  skillId?: string;
}

/** 幽灵回放数据（紧凑、可 JSON 序列化） */
export interface GhostReplay {
  /** 来源关卡 */
  stageId: string;
  /** 舰型（表现层选幽灵贴图） */
  shipId: string;
  /** 该成绩用时（秒） */
  elapsed: number;
  /** 该成绩得分 */
  score: number;
  /** 位置采样（降采样） */
  samples: GhostSample[];
  /** 开火/技能事件 */
  events: GhostEvent[];
}

/** 采样间隔（秒）：0.1s 兼顾流畅度与存档体积 */
const DEFAULT_INTERVAL = 0.1;

/** 单场采样点上限（防超长战斗膨胀存档；超出后位置不再记录） */
const MAX_SAMPLES = 1200;

/**
 * 幽灵录制器
 * 每帧调用 record()：位置按间隔降采样，事件按对象身份去重后按时间轴记录。
 * 不消费 BattleEvent 队列（表现层仍可正常 drain），仅旁路读取。
 */
export class GhostRecorder {
  private readonly samples: GhostSample[] = [];
  private readonly events: GhostEvent[] = [];
  private readonly seenEvents = new Set<BattleEvent>();
  private lastSampleT = -Infinity;

  constructor(private readonly interval = DEFAULT_INTERVAL) {}

  /** 每帧记录（世界快照：elapsed / player / events） */
  record(world: {
    elapsed: number;
    player: { x: number; y: number };
    events: BattleEvent[];
  }): void {
    for (const ev of world.events) {
      if (this.seenEvents.has(ev)) continue;
      this.seenEvents.add(ev);
      if (ev.type === 'shoot') {
        this.events.push({ t: world.elapsed, kind: 'shoot', x: ev.x, y: ev.y });
      } else if (ev.type === 'skillActivated') {
        this.events.push({ t: world.elapsed, kind: 'skill', skillId: ev.skillId });
      }
    }
    if (world.elapsed - this.lastSampleT >= this.interval) {
      this.lastSampleT = world.elapsed;
      if (this.samples.length < MAX_SAMPLES) {
        this.samples.push({ t: world.elapsed, x: world.player.x, y: world.player.y });
      }
    }
  }

  /** 结算封存为回放数据 */
  finish(
    stageId: string,
    shipId: string,
    result: { elapsed: number; score: number },
  ): GhostReplay {
    return {
      stageId,
      shipId,
      elapsed: Math.round(result.elapsed),
      score: result.score,
      samples: this.samples,
      events: this.events,
    };
  }
}

/** 回放 t 时刻位置（线性插值；越界取端点；无样本返回 null） */
export function sampleGhostAt(
  replay: GhostReplay,
  t: number,
): { x: number; y: number } | null {
  const s = replay.samples;
  if (s.length === 0) return null;
  if (t <= s[0]!.t) return { x: s[0]!.x, y: s[0]!.y };
  for (let i = 1; i < s.length; i++) {
    const b = s[i]!;
    if (t <= b.t) {
      const a = s[i - 1]!;
      const span = b.t - a.t || 1;
      const k = (t - a.t) / span;
      return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
    }
  }
  const last = s[s.length - 1]!;
  return { x: last.x, y: last.y };
}

/** 回放 t 时刻（含）之前应呈现的事件（表现层同步幽灵开火/技能） */
export function ghostEventsUpTo(replay: GhostReplay, t: number): GhostEvent[] {
  return replay.events.filter((e) => e.t <= t);
}

/**
 * 幽灵事件播放器（表现层辅助）
 *
 * 按时间轴推进回放事件游标：每次 advance(now) 返回自上次调用以来
 * 新跨过的事件（开火/技能），供表现层播放枪口闪光、技能环等演出。
 * 切换回放（换对手/重开）时用 setReplay 重置游标。
 */
export class GhostEventPlayer {
  private replay: GhostReplay | null = null;
  private cursor = 0;
  private lastT = 0;

  /** 设置/切换回放（null 清除并重置游标） */
  setReplay(replay: GhostReplay | null): void {
    this.replay = replay;
    this.cursor = 0;
    this.lastT = 0;
  }

  /** 当前回放 */
  get current(): GhostReplay | null {
    return this.replay;
  }

  /**
   * 推进到 now 时刻，返回新跨过的事件
   *
   * 时间回退（重开/跳关）时重置游标，避免重复播放；
   * 同一事件只触发一次。
   */
  advance(now: number): GhostEvent[] {
    if (!this.replay) return [];
    if (now < this.lastT) {
      // 时间回退：重置游标从头开始
      this.cursor = 0;
      this.lastT = 0;
    }
    this.lastT = now;
    const events = this.replay.events;
    const fired: GhostEvent[] = [];
    while (this.cursor < events.length) {
      const ev = events[this.cursor]!;
      if (ev.t > now) break;
      fired.push(ev);
      this.cursor += 1;
    }
    return fired;
  }
}
