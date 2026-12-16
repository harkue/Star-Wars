#!/usr/bin/env python3
"""
美术资源后处理
用法：python3 tools/process-assets.py

处理 AI 生成的原始图（assets/images/generated/）→ 规范资源（assets/images/）：
  1. 抠白底 → 真透明 PNG
  2. 自动裁剪到内容边界
  3. 等比缩放到 PRD §7.5 规定尺寸
  4. 重命名为 §7.5 规范：类别_对象_变体_序号
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parent.parent
SRC_DIR = ROOT / 'assets' / 'images' / 'generated'
OUT_DIR = ROOT / 'assets' / 'images'

# 原始文件名 → (规范文件名, 目标边长, 处理类别)
# 处理类别：
#   sprite  精灵：抠底 + 裁剪 + 等比缩放（留 8% 边距）
#   icon    图标：抠底 + 裁剪 + 方形画布居中（占 80%）
#   ui      UI 元件：抠底 + 裁剪 + 等比缩放
#   opaque  不抠底（背景 / 应用图标）：直接缩放铺满
# 精灵类目标边长按「屏幕显示尺寸 × 3」设定，避免原图过大浪费包体
# （PRD §7.3 包体预算：玩家舰 4.4MB、Boss 4.0MB 是主要浪费）
MAPPING: dict[str, tuple[str, int, str]] = {
    # ── 玩家舰船（类别_player，对象_舰型，变体_姿态/涂装）──
    'falcon_battle':      ('player_falcon_battle_01', 256, 'sprite'),
    'falcon_idle':        ('player_falcon_idle_01', 256, 'sprite'),
    'falcon_hit':         ('player_falcon_hit_01', 256, 'sprite'),
    'falcon_blue_white':  ('player_falcon_blue_01', 256, 'sprite'),
    'anvil_battle':       ('player_anvil_battle_01', 256, 'sprite'),
    'anvil_idle':         ('player_anvil_idle_01', 256, 'sprite'),
    'anvil_dark_red':     ('player_anvil_dark_01', 256, 'sprite'),
    'anvil_hit':         ('player_anvil_hit_01', 256, 'sprite'),
    'falcon_victory':    ('player_falcon_victory_01', 256, 'sprite'),
    'anvil_victory':     ('player_anvil_victory_01', 256, 'sprite'),
    'bomber':            ('enemy_bomber_common_01', 192, 'sprite'),
    'elite':             ('enemy_elite_core_01', 192, 'sprite'),
    # elite_boss 源自 elite 船体的衍生贴图（tools 内一次性生成，无 generated 源图）：
    # 船体放大 1.08 + 暖橙警示光环 + 金色中枢核心，Boss 层级与 elite 区分
    'elite_boss':        ('enemy_elite_boss_core_01', 192, 'sprite'),
    'phantom':           ('enemy_phantom_core_01', 192, 'sprite'),
    'carrier':           ('enemy_carrier_core_01', 192, 'sprite'),
    'devourer':          ('enemy_devourer_void_01', 192, 'sprite'),
    # ── 敌方单位 ──
    'scout':              ('enemy_scout_common_01', 192, 'sprite'),
    'interceptor':        ('enemy_interceptor_common_01', 192, 'sprite'),
    'striker':            ('enemy_striker_common_01', 192, 'sprite'),
    'turret':             ('enemy_turret_common_01', 192, 'sprite'),
    'swarmling':          ('enemy_swarmling_common_01', 192, 'sprite'),
    'seraph_boss':        ('boss_seraph_hive_01', 512, 'sprite'),
    # V7.0 界外敌舰/Boss：程序化衍生贴图（同 elite_boss，无 generated 源图）
    'echo':               ('enemy_echo_void_01', 192, 'sprite'),
    'echo_shard':         ('enemy_echo_shard_void_01', 192, 'sprite'),
    'warpless':           ('enemy_warpless_void_01', 192, 'sprite'),
    'abyss_boss':         ('boss_abyss_hive_01', 256, 'sprite'),
    # ── 弹幕 ──
    'bullet_player_laser':    ('bullet_player_laser_01', 256, 'sprite'),
    'bullet_enemy_direct':   ('bullet_enemy_direct_01', 256, 'sprite'),
    'bullet_enemy_spread':   ('bullet_enemy_spread_01', 256, 'sprite'),
    'bullet_player_missile': ('bullet_player_missile_01', 256, 'sprite'),
    # ── 特效 ──
    'explode_small':      ('effect_explode_small_01', 256, 'sprite'),
    'explode_mid':        ('effect_explode_mid_01', 256, 'sprite'),
    'effect_hit_spark':   ('effect_hit_spark_01', 256, 'sprite'),
    'effect_shield_break':('effect_shield_break_01', 256, 'sprite'),
    'effect_engine_trail':('effect_engine_trail_01', 256, 'sprite'),
    # ── 拾取物 ──
    'pickup_energy':      ('pickup_energy_common_01', 128, 'sprite'),
    'pickup_coin':        ('pickup_coin_common_01', 128, 'sprite'),
    # ── 图标 ──
    'icon_hp':            ('icon_hp_common_01', 256, 'icon'),
    'icon_shield':        ('icon_shield_common_01', 256, 'icon'),
    'icon_coin':          ('icon_coin_common_01', 256, 'icon'),
    'icon_alloy':         ('icon_alloy_common_01', 256, 'icon'),
    'icon_crystal':       ('icon_crystal_common_01', 256, 'icon'),
    'icon_skill':         ('icon_skill_common_01', 256, 'icon'),
    'icon_star':          ('icon_star_common_01', 256, 'icon'),
    'icon_stage_type':    ('icon_objective_common_01', 256, 'icon'),
    'icon_ammo':          ('icon_ammo_common_01', 256, 'icon'),
    # ── UI 元件 ──
    'ui_logo':            ('ui_logo_main_01', 512, 'icon'),
    'ui_button':          ('ui_button_default_01', 512, 'ui'),
    'ui_panel':           ('ui_panel_default_01', 512, 'ui'),
    'ui_hp_bar':          ('ui_hpbar_default_01', 512, 'ui'),
    'ui_battle_hud':      ('ui_battle_hud_01', 512, 'ui'),
    'menu_button':       ('ui_menu_button_01', 512, 'ui'),
    'menu_panel':        ('ui_menu_panel_01', 512, 'ui'),
    'accent_line':       ('ui_accent_line_01', 512, 'ui'),
    # ── 背景（不抠底）──
    'bg_venus_far':       ('bg_venus_far_01', 1920, 'opaque'),
    'bg_venus_mid':       ('bg_venus_mid_01', 1920, 'opaque'),
    'bg_venus_near':      ('bg_venus_near_01', 1920, 'opaque'),
    'bg_asteroid_far':    ('bg_asteroid_far_01', 1920, 'opaque'),
    'bg_asteroid_mid':    ('bg_asteroid_mid_01', 1920, 'opaque'),
    'bg_asteroid_near':   ('bg_asteroid_near_01', 1920, 'opaque'),
    'ui_main_menu_bg':    ('ui_main_menu_bg_01', 1920, 'opaque'),
    'ui_stage_map_bg':    ('ui_stage_map_bg_01', 1920, 'opaque'),
    'ui_shipyard_bg':     ('ui_shipyard_bg_01', 1920, 'opaque'),
    'ui_result_bg':       ('ui_result_bg_01', 1920, 'opaque'),
    'icon_app_1024':      ('icon_app_1024_01', 1024, 'opaque'),
    # ── 第二批：未解锁玩家舰 / 其余 Boss / 全部背景 / 拾取物 / 应用图标 ──
    'swift_battle':       ('player_swift_battle_01', 256, 'sprite'),
    'swift_idle':         ('player_swift_idle_01', 256, 'sprite'),
    'swift_hit':          ('player_swift_hit_01', 256, 'sprite'),
    'thor_battle':        ('player_thor_battle_01', 256, 'sprite'),
    'thor_idle':          ('player_thor_idle_01', 256, 'sprite'),
    'thor_hit':           ('player_thor_hit_01', 256, 'sprite'),
    'shade_battle':       ('player_shade_battle_01', 256, 'sprite'),
    'shade_idle':         ('player_shade_idle_01', 256, 'sprite'),
    'shade_hit':          ('player_shade_hit_01', 256, 'sprite'),
    'titan_battle':       ('player_titan_battle_01', 256, 'sprite'),
    'titan_idle':         ('player_titan_idle_01', 256, 'sprite'),
    'titan_hit':          ('player_titan_hit_01', 256, 'sprite'),
    'warper':             ('enemy_warper_common_01', 192, 'sprite'),
    'magmion_boss':       ('boss_magmion_hive_01', 512, 'sprite'),
    'archon_boss':        ('boss_archon_hive_01', 512, 'sprite'),
    'nyx_boss':           ('boss_nyx_hive_01', 512, 'sprite'),
    'omega_boss':         ('boss_omega_hive_01', 512, 'sprite'),
    'bg_jupiter_far':     ('bg_jupiter_far_01', 1920, 'opaque'),
    'bg_jupiter_mid':     ('bg_jupiter_mid_01', 1920, 'opaque'),
    'bg_jupiter_near':    ('bg_jupiter_near_01', 1920, 'opaque'),
    'bg_neptune_far':     ('bg_neptune_far_01', 1920, 'opaque'),
    'bg_neptune_mid':     ('bg_neptune_mid_01', 1920, 'opaque'),
    'bg_neptune_near':    ('bg_neptune_near_01', 1920, 'opaque'),
    'bg_centauri_far':    ('bg_centauri_far_01', 1920, 'opaque'),
    'bg_centauri_mid':    ('bg_centauri_mid_01', 1920, 'opaque'),
    'bg_centauri_near':   ('bg_centauri_near_01', 1920, 'opaque'),
    'bg_cygnus_far':      ('bg_cygnus_far_01', 1920, 'opaque'),
    'bg_cygnus_mid':      ('bg_cygnus_mid_01', 1920, 'opaque'),
    'bg_cygnus_near':     ('bg_cygnus_near_01', 1920, 'opaque'),
    'bg_orion_far':       ('bg_orion_far_01', 1920, 'opaque'),
    'bg_orion_mid':       ('bg_orion_mid_01', 1920, 'opaque'),
    'bg_orion_near':      ('bg_orion_near_01', 1920, 'opaque'),
    'pickup_ammo':        ('pickup_ammo_common_01', 128, 'sprite'),
    'pickup_shield_module': ('pickup_shield_module_common_01', 128, 'sprite'),
    'pickup_crystal':     ('pickup_crystal_common_01', 128, 'sprite'),
    'pickup_skin_shard':   ('pickup_skin_shard_common_01', 128, 'sprite'),
    'explode_boss':       ('effect_explode_boss_01', 256, 'sprite'),
    'app_icon_512':       ('icon_app_512_01', 512, 'opaque'),
    'app_icon_180':       ('icon_app_180_01', 256, 'opaque'),
    'app_icon_120':       ('icon_app_120_01', 128, 'opaque'),
    'app_icon_76':        ('icon_app_76_01', 128, 'opaque'),
    # ── 技能图标（PRD §3.2 六舰技能；V1.0 优化批次）──
    'phase_dash':         ('icon_phase_dash_common_01', 256, 'icon'),
    'shield_expand':      ('icon_shield_expand_common_01', 256, 'icon'),
    'decoy':              ('icon_decoy_common_01', 256, 'icon'),
    'missile_salvo':      ('icon_missile_salvo_common_01', 256, 'icon'),
    'phase_cloak':        ('icon_phase_cloak_common_01', 256, 'icon'),
    'titan_wall':         ('icon_titan_wall_common_01', 256, 'icon'),

}


def key_white(img: Image.Image) -> Image.Image:
    """抠白底 → 真透明，并做去白边（颜色去污染）。"""
    import numpy as np

    img = img.convert('RGBA')
    arr = np.asarray(img).astype(np.float32)
    rgb = arr[:, :, :3]
    alpha = arr[:, :, 3]

    # alpha 依据与白色的最小通道距离
    mn = rgb.min(axis=2)
    a = 255.0 - mn
    # 软阈值：<18 全透明，18–58 渐变，>58 全不透明
    a = np.clip((a - 18.0) / 40.0, 0.0, 1.0) * 255.0

    # 去白边：c' = c - (255 - c) * (255 - a) / 255
    f = ((255.0 - a) / 255.0)[:, :, None]
    out_rgb = np.clip(rgb - (255.0 - rgb) * f, 0, 255)

    result = np.dstack([out_rgb, a[:, :, None]]).astype(np.uint8)
    return Image.fromarray(result, 'RGBA')


def key_white_edge(img: Image.Image, tol: int = 24) -> Image.Image:
    """边缘连通白底去除（图标专用）。

    与 key_white 的逐像素阈值不同：只把「与图像边界连通的近白区域」变透明，
    保留图标内部的白色高光/闪电细节不被误抠成洞。
    """
    import numpy as np
    from collections import deque

    img = img.convert('RGBA')
    arr = np.asarray(img).astype(np.int16)
    h, w = arr.shape[:2]
    mn = arr[:, :, :3].min(axis=2)
    near_white = mn >= 255 - tol  # 近白像素候选

    visited = np.zeros((h, w), dtype=bool)
    queue: deque[tuple[int, int]] = deque()
    for x in range(w):
        for y in (0, h - 1):
            if near_white[y, x] and not visited[y, x]:
                visited[y, x] = True
                queue.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if near_white[y, x] and not visited[y, x]:
                visited[y, x] = True
                queue.append((y, x))
    while queue:
        y, x = queue.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and near_white[ny, nx] and not visited[ny, nx]:
                visited[ny, nx] = True
                queue.append((ny, nx))

    alpha = np.where(visited, 0, arr[:, :, 3]).astype(np.uint8)
    out = arr[:, :, :3].astype(np.uint8)
    result = np.dstack([out, alpha])
    return Image.fromarray(result, 'RGBA')


def crop_to_content(img: Image.Image, pad_ratio: float = 0.04) -> Image.Image:
    """裁剪到非透明内容边界，并留少量边距。"""
    bbox = img.split()[3].getbbox()
    if not bbox:
        return img
    x0, y0, x1, y1 = bbox
    w, h = x1 - x0, y1 - y0
    pad = int(max(w, h) * pad_ratio)
    x0 = max(0, x0 - pad)
    y0 = max(0, y0 - pad)
    x1 = min(img.width, x1 + pad)
    y1 = min(img.height, y1 + pad)
    return img.crop((x0, y0, x1, y1))


def fit_into(img: Image.Image, size: int, margin: float) -> Image.Image:
    """等比缩放到 size×size 的透明画布中（留 margin 比例空白）。"""
    canvas = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    inner = max(1, int(size * (1 - margin)))
    ratio = inner / max(img.width, img.height)
    nw = max(1, int(img.width * ratio))
    nh = max(1, int(img.height * ratio))
    resized = img.resize((nw, nh), Image.LANCZOS)
    canvas.paste(resized, ((size - nw) // 2, (size - nh) // 2), resized)
    return canvas


def fit_rect(img: Image.Image, width: int, height: int) -> Image.Image:
    """缩放铺满指定尺寸（背景用，保持比例后居中裁切）。"""
    ratio = max(width / img.width, height / img.height)
    nw = max(1, int(img.width * ratio))
    nh = max(1, int(img.height * ratio))
    resized = img.resize((nw, nh), Image.LANCZOS)
    left = (nw - width) // 2
    top = (nh - height) // 2
    return resized.crop((left, top, left + width, top + height))


def main() -> int:
    if not SRC_DIR.exists():
        print(f'源目录不存在: {SRC_DIR}')
        return 1

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    processed = 0
    skipped: list[str] = []

    for src in sorted(SRC_DIR.iterdir()):
        if src.suffix.lower() not in ('.png', '.jpg', '.jpeg', '.webp'):
            continue
        key = src.stem
        if key not in MAPPING:
            skipped.append(key)
            continue

        name, size, kind = MAPPING[key]
        img = Image.open(src)

        if kind == 'opaque':
            # 背景类按游戏实际分辨率输出（竖屏 1080×1920，PRD §6.5）
            w, h = (1080, 1920) if size >= 1920 else (size, size)
            out = fit_rect(img.convert('RGB'), w, h)
            out_path = OUT_DIR / f'{name}.jpg'
            out.save(out_path, 'JPEG', quality=80, optimize=True, progressive=True)
        else:
            # 图标走边缘连通抠底，保留内部白色高光；其余逐像素抠白底
            img = key_white_edge(img) if kind == 'icon' else key_white(img)
            img = crop_to_content(img)
            if kind == 'icon':
                out = fit_into(img, size, 0.12)
            elif kind == 'ui':
                # UI 元件：等比缩放到最大边 = size，保持透明
                ratio = size / max(img.width, img.height)
                nw = max(1, int(img.width * ratio))
                nh = max(1, int(img.height * ratio))
                out = img.resize((nw, nh), Image.LANCZOS)
            else:
                out = fit_into(img, size, 0.08)
            out_path = OUT_DIR / f'{name}.png'
            # 量化到 256 色索引 PNG，体积可降到原来的 30-40%
            q = out.convert('RGBA')
            alpha = q.split()[3]
            rgb = q.convert('RGB')
            pal = rgb.quantize(colors=255, method=Image.MEDIANCUT)
            pal = pal.convert('RGBA')
            pal.putalpha(alpha)
            pal.save(out_path, 'PNG', optimize=True)

        processed += 1
        print(f'  {src.name:32s} → {out_path.name:38s} {out.size[0]}×{out.size[1]}')

    print(f'\n处理完成：{processed} 个资源')
    if skipped:
        print(f'未在映射表中（需补充）：{", ".join(skipped)}')

    # 写一份映射记录，便于追溯
    (OUT_DIR / 'MANIFEST.json').write_text(
        json.dumps(
            {
                'processed': processed,
                'mapping': {k: v[0] for k, v in MAPPING.items()},
            },
            ensure_ascii=False,
            indent=2,
        ),
        encoding='utf-8',
    )
    return 0


if __name__ == '__main__':
    sys.exit(main())
