/**
 * Cocos 端设计 Token（与 Web 端 web/style.css :root 对齐）
 *
 * 双端视觉一致性策略：
 * - Web 端以 CSS 自定义属性为主；Cocos 端以本文件 TS 常量为唯一视觉来源
 * - 新增/修改 View 组件时，颜色/字号/间距/圆角一律引用本文件，禁止硬编码字面量
 * - 数值与 Web 端 :root 同步维护（见 web/style.css L11-58）
 *
 * 命名约定：
 * - 色彩：C（主色系）/ S（成功绿）/ D（危险红）/ W（警示琥珀）
 * - 字号：FONT_SIZE_*
 * - 间距：SPACING_*（4px 基准阶梯）
 * - 圆角：RADIUS_*
 * - 阴影：SHADOW_*（描述符，Cocos 用 Graphics 阴影近似）
 */

/* ── 色彩语义（对齐 Web :root） ───────────────────────── */

export const COLORS = {
  /** 主背景 */
  BG: '#050a18',
  /** 面板底色 */
  PANEL: 'rgba(12,22,44,0.92)',
  /** 卡片底色 */
  PANEL_CARD: 'rgba(10,22,44,0.72)',
  /** 卡片 hover */
  PANEL_CARD_HOVER: 'rgba(18,40,74,0.85)',
  /** 边框 */
  BORDER: 'rgba(90,180,255,0.35)',
  /** 弱化边框 */
  BORDER_SOFT: 'rgba(90,180,255,0.16)',
  /** hover 边框 */
  BORDER_HOVER: 'rgba(120,200,255,0.6)',
  /** 主色（青蓝） */
  CYAN: '#4ce0ff',
  /** 主色弱化 */
  CYAN_DIM: 'rgba(76,224,255,0.12)',
  /** 主色辉光 */
  CYAN_GLOW: 'rgba(76,224,255,0.35)',
  /** 正文 */
  TEXT: '#dbe7f5',
  /** 强正文 */
  TEXT_STRONG: '#f0f7ff',
  /** 弱化文本 */
  MUTED: '#7f92ad',
  /** 成功 */
  GREEN: '#4ade80',
  /** 危险 */
  RED: '#ef4444',
  /** 危险（浅） */
  RED_LIGHT: '#f87171',
  /** 警示 */
  AMBER: '#fbbf24',
  /** 粉色强调（无尽/签到类） */
  PINK: '#f472b6',
  /** 紫色强调（图鉴/成就类） */
  VIOLET: '#a78bfa',
  /** 石板色（设置类） */
  SLATE: '#94a3b8',
} as const;

/* ── 字号阶梯（对齐 Web :root） ───────────────────────── */

export const FONT_SIZE = {
  /** 辅助标签 */
  XS: 10,
  /** 正文小字 */
  SM: 12,
  /** 正文 */
  MD: 14,
  /** 标题小 */
  LG: 16,
  /** 标题 */
  XL: 18,
  /** 大标题 */
  XXL: 22,
} as const;

/* ── 间距阶梯（4px 基准，对齐 Web :root） ─────────────── */

export const SPACING = {
  /** 4px */
  S1: 4,
  /** 8px */
  S2: 8,
  /** 12px */
  S3: 12,
  /** 16px */
  S4: 16,
  /** 20px */
  S5: 20,
  /** 24px */
  S6: 24,
} as const;

/* ── 圆角阶梯（对齐 Web :root） ───────────────────────── */

export const RADIUS = {
  /** 小圆角（芯片/小按钮） */
  SM: 6,
  /** 中圆角（输入框/小卡片） */
  MD: 9,
  /** 大圆角（面板/卡片） */
  LG: 12,
  /** 超大圆角（主面板） */
  XL: 14,
  /** 胶囊 */
  PILL: 999,
} as const;

/* ── 阴影（Cocos 用 Graphics 阴影近似） ───────────────── */

export const SHADOW = {
  /** 卡片阴影 */
  CARD: 'rgba(0,0,0,0.4)',
  /** 面板阴影 */
  PANEL: 'rgba(0,0,0,0.6)',
  /** 焦点辉光（主色） */
  FOCUS: 'rgba(76,224,255,0.35)',
} as const;

/* ── 常用快捷导出（View 组件直接引用） ───────────────── */

/** 结算面板背景色（同 COLORS.PANEL） */
export const PANEL_BG = COLORS.PANEL;

/** 按钮主色（同 COLORS.CYAN） */
export const BUTTON_PRIMARY = COLORS.CYAN;

/** 按钮危险色（同 COLORS.RED_LIGHT） */
export const BUTTON_DANGER = COLORS.RED_LIGHT;
