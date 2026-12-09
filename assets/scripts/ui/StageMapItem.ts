/**
 * 关卡地图条目组件（从 StageMapView.ts 拆分）
 *
 * Cocos 3.x 要求一个脚本文件只定义一个 Component。
 */
import { _decorator, Component, Node, Label, Sprite } from 'cc';
import type { StageSummary } from '../../../src/ui/view-models.ts';

const { ccclass, property } = _decorator;

/** 关卡条目 */
@ccclass('StageMapItem')
export class StageMapItem extends Component {
  @property(Label) numberLabel: Label | null = null;
  @property(Label) nameLabel: Label | null = null;
  @property(Label) tagLabel: Label | null = null;
  @property(Node) bossTagNode: Node | null = null;
  @property(Node) timeTagNode: Node | null = null;
  @property(Label) timeTagLabel: Label | null = null;
  @property(Label) waveLabel: Label | null = null;
  @property([Node]) starNodes: Node[] = [];
  @property(Node) lockNode: Node | null = null;

  /** 绑定的关卡 ID */
  stageId = '';

  /** 绑定数据 */
  bind(stage: StageSummary): void {
    this.stageId = stage.id;

    if (this.numberLabel) {
      this.numberLabel.string = stage.unlocked
        ? stage.event
          ? '限'
          : stage.id.replace(/^[a-z]+-/, '')
        : '锁';
    }
    if (this.nameLabel) {
      this.nameLabel.string = stage.unlocked
        ? stage.event
            ? `${stage.event.eventName} · ${stage.name}`
            : stage.name
        : '未解锁';
    }
    if (this.tagLabel) {
      this.tagLabel.string = stage.event
        ? `活动关卡 · 奖励 ${stage.event.limitMaterial}×${stage.event.limitMaterialAmount}`
        : stage.objective.label;
    }
    if (this.bossTagNode) this.bossTagNode.active = stage.hasBoss;
    if (this.timeTagNode) this.timeTagNode.active = stage.timeLimit !== null;
    if (this.timeTagLabel && stage.timeLimit !== null) {
      this.timeTagLabel.string = `限时 ${stage.timeLimit}s`;
    }
    if (this.waveLabel) {
      this.waveLabel.string = `${stage.waveCount} 波`;
    }

    // 星级
    this.starNodes.forEach((node, i) => {
      const sprite = node.getComponent(Sprite);
      if (!sprite) return;
      sprite.color =
        i < stage.stars
          ? { r: 251, g: 191, b: 36, a: 255 }
          : { r: 42, g: 53, b: 80, a: 255 };
    });

    // 锁定
    if (this.lockNode) this.lockNode.active = !stage.unlocked;
  }
}
