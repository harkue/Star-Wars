/**
 * 战斗 HUD 组件
 * PRD §8：战斗 HUD（生命条、护盾条、技能 CD、波次进度、倒计时、得分）。
 *
 * 数据来源为纯逻辑层的 BattleWorld 状态，HUD 只负责显示。
 */
import { _decorator, Component, Node, Label, Sprite, ProgressBar } from 'cc';
import { COLORS } from './design-tokens';

const { ccclass, property } = _decorator;

/** HUD 数据（与 src/ui/cocos-contract.ts 的 HudState 对应） */
export interface HudData {
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  energy: number;
  maxEnergy: number;
  ammo: number;
  skillCooldown: number;
  wavesRemaining: number;
  wavesTotal: number;
  timeRemaining: number | null;
  objectiveProgress: number;
  targetHpRatio: number | null;
  kills: number;
  graze: number;
  score: number;
}

@ccclass('HudView')
export class HudView extends Component {
  // ── 血条 ──
  @property(ProgressBar) hpBar: ProgressBar | null = null;
  @property(ProgressBar) shieldBar: ProgressBar | null = null;
  @property(ProgressBar) energyBar: ProgressBar | null = null;

  // ── 数值文本 ──
  @property(Label) hpLabel: Label | null = null;
  @property(Label) ammoLabel: Label | null = null;
  @property(Label) scoreLabel: Label | null = null;
  @property(Label) killLabel: Label | null = null;
  @property(Label) grazeLabel: Label | null = null;
  @property(Label) timerLabel: Label | null = null;
  @property(Label) waveLabel: Label | null = null;
  @property(Label) objectiveLabel: Label | null = null;

  // ── 技能 ──
  @property(Node) skillButton: Node | null = null;
  @property(ProgressBar) skillCooldownBar: ProgressBar | null = null;

  // ── 警告横幅 ──
  @property(Node) lowHpWarning: Node | null = null;
  @property(Node) timerWarning: Node | null = null;

  // ── Boss 血条（#90） ──
  @property(ProgressBar) bossBar: ProgressBar | null = null;
  @property(Label) bossLabel: Label | null = null;
  /** Boss 当前血量比例 0→1，null 表示本关无 Boss（隐藏血条） */
  bossRatio: number | null = null;
  /** Boss 显示名（默认按 typeId） */
  bossName: string = 'BOSS';

  /** 技能冷却总时长（用于计算冷却进度条） */
  private skillCooldownTotal = 8;

  /** 设置 Boss 血条数据（由 GameApp.syncRender 每帧更新） */
  setBossData(ratio: number | null, name?: string): void {
    this.bossRatio = ratio;
    if (name) this.bossName = name;
    if (ratio === null) {
      if (this.bossBar) this.bossBar.node.active = false;
      if (this.bossLabel) this.bossLabel.node.active = false;
      return;
    }
    if (this.bossBar) {
      this.bossBar.node.active = true;
      this.bossBar.progress = ratio;
    }
    if (this.bossLabel) {
      this.bossLabel.node.active = true;
      this.bossLabel.string = this.bossName;
    }
  }

  /** 更新 HUD */
  updateHud(data: HudData | null): void {
    if (!data) {
      this.node.active = false;
      return;
    }
    this.node.active = true;

    // 血条
    if (this.hpBar) {
      this.hpBar.progress = data.maxHp > 0 ? data.hp / data.maxHp : 0;
    }
    if (this.shieldBar) {
      this.shieldBar.progress = data.maxShield > 0 ? data.shield / data.maxShield : 0;
    }
    if (this.energyBar) {
      this.energyBar.progress = data.maxEnergy > 0 ? data.energy / data.maxEnergy : 0;
    }

    // 数值
    if (this.hpLabel) {
      this.hpLabel.string = `${Math.ceil(data.hp)}/${data.maxHp}`;
    }
    if (this.ammoLabel) {
      this.ammoLabel.string = String(data.ammo);
    }
    if (this.scoreLabel) {
      this.scoreLabel.string = data.score.toLocaleString();
    }
    if (this.killLabel) {
      this.killLabel.string = String(data.kills);
    }
    if (this.grazeLabel) {
      this.grazeLabel.string = String(data.graze);
    }

    // 倒计时（撤离关）
    if (this.timerLabel) {
      if (data.timeRemaining === null) {
        this.timerLabel.node.active = false;
      } else {
        this.timerLabel.node.active = true;
        const t = Math.max(0, Math.ceil(data.timeRemaining));
        this.timerLabel.string = `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
      }
    }

    // 波次进度（V4.0 F3：无尽模式 total=0 → 只显示已达波数）
    if (this.waveLabel) {
      const endless = data.wavesTotal === 0;
      this.waveLabel.node.active = endless || data.wavesTotal > 0;
      if (endless) {
        this.waveLabel.string = `${data.wavesRemaining}`;
        // 无尽模式波数用弱化色，与标准模式区分
        this.waveLabel.color = { r: 127, g: 146, b: 173, a: 255 }; // COLORS.MUTED
      } else if (data.wavesTotal > 0) {
        this.waveLabel.string = `${data.wavesRemaining}/${data.wavesTotal}`;
        this.waveLabel.color = { r: 219, g: 231, b: 245, a: 255 }; // COLORS.TEXT
      }
    }

    // 目标进度（护送/防守/撤离）
    if (this.objectiveLabel) {
      const hasObjective =
        data.targetHpRatio !== null || data.objectiveProgress > 0;
      this.objectiveLabel.node.active = hasObjective;
      if (data.targetHpRatio !== null) {
        this.objectiveLabel.string = `目标 ${Math.round(data.targetHpRatio * 100)}%`;
      } else {
        this.objectiveLabel.string = `${Math.round(data.objectiveProgress * 100)}%`;
      }
    }

    // 技能冷却
    if (this.skillCooldownBar) {
      const ready = data.skillCooldown <= 0;
      this.skillCooldownBar.progress = ready
        ? 1
        : 1 - data.skillCooldown / this.skillCooldownTotal;
    }
    if (this.skillButton) {
      const sprite = this.skillButton.getComponent(Sprite);
      if (sprite) {
        // 冷却中变灰
        const ready = data.skillCooldown <= 0;
        sprite.color = ready
          ? { r: 255, g: 255, b: 255, a: 255 }
          : { r: 120, g: 120, b: 120, a: 255 };
      }
    }

    // 警告
    if (this.lowHpWarning) {
      const ratio = data.maxHp > 0 ? data.hp / data.maxHp : 1;
      this.lowHpWarning.active = ratio <= 0.3;
    }
    if (this.timerWarning) {
      this.timerWarning.active =
        data.timeRemaining !== null && data.timeRemaining <= 15;
    }
  }

  /** 设置技能冷却总时长（切换舰型时调用） */
  setSkillCooldownTotal(seconds: number): void {
    this.skillCooldownTotal = Math.max(1, seconds);
  }
}
