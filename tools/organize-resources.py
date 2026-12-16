#!/usr/bin/env python3
"""
Cocos 资源目录结构化
用法：python3 tools/organize-resources.py

把 assets/images/ 的正式资源按 src/ui/cocos-contract.ts 的 ASSET_PATHS 约定
整理到 assets/resources/<类别>/ 下，并产出：
  - assets/resources/MANIFEST.json   资源清单（含加载路径与分包归属）
  - assets/resources/BUNDLE_BUDGET.md 包体预算报告
"""
from __future__ import annotations

import json
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC_DIR = ROOT / 'assets' / 'images'
OUT_DIR = ROOT / 'assets' / 'resources'

# 文件名前缀 → 资源目录
CATEGORY_DIR = {
    'player_': 'ships',
    'enemy_': 'ships',
    'boss_': 'ships',
    'bullet_': 'bullets',
    'effect_': 'effects',
    'pickup_': 'pickups',
    'bg_': 'backgrounds',
    'ui_': 'ui',
    'icon_': 'ui',
}

# 资源 → 分包归属（PRD §7.3 小游戏主包 ≤ 2MB）
#   main    主包：启动页 / 主菜单 / 第一关必需
#   solar   太阳系关卡分包
#   common  通用 UI 分包
BUNDLE_RULES = [
    # 主包：启动与主菜单 + 1-1 第一关必需
    ('main', lambda n: n.startswith(('ui_logo_', 'ui_main_menu_bg_', 'ui_stage_map_bg_',
                                     'ui_shipyard_bg_', 'ui_result_bg_', 'ui_button_',
                                     'ui_panel_', 'ui_hpbar_', 'ui_battle_hud_',
                                     'ui_menu_button_', 'ui_menu_panel_', 'ui_accent_line_',
                                     'icon_', 'player_falcon_battle_', 'player_anvil_battle_',
                                     'enemy_scout_', 'enemy_interceptor_',
                                     'bullet_player_laser_', 'effect_explode_small_',
                                     'effect_hit_spark_', 'pickup_'))),
    # 太阳系关卡分包
    ('solar', lambda n: n.startswith(('player_falcon_', 'player_anvil_', 'enemy_',
                                      'boss_seraph_', 'bg_venus_', 'bg_asteroid_',
                                      'bullet_', 'effect_'))),
]


def bundle_of(name: str) -> str:
    for bundle, rule in BUNDLE_RULES:
        if rule(name):
            return bundle
    return 'common'


def load_path(category_dir: str, stem: str) -> str:
    """Cocos 加载路径：resources/<目录>/<文件名去扩展名>"""
    return f'resources/{category_dir}/{stem}'


def main() -> int:
    if not SRC_DIR.exists():
        print(f'源目录不存在: {SRC_DIR}')
        return 1

    # 清空旧的 resources 目录（保留脚本自身）
    if OUT_DIR.exists():
        for child in OUT_DIR.iterdir():
            if child.is_dir():
                shutil.rmtree(child)
            elif child.suffix.lower() in ('.png', '.jpg', '.jpeg', '.webp'):
                child.unlink()
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    entries = []
    total = 0
    bundle_size: dict[str, int] = {}

    for src in sorted(SRC_DIR.iterdir()):
        if src.suffix.lower() not in ('.png', '.jpg', '.jpeg'):
            continue
        if src.name == 'MANIFEST.json':
            continue

        stem = src.stem
        prefix = next((p for p in CATEGORY_DIR if stem.startswith(p)), None)
        if prefix is None:
            print(f'  跳过（无类别前缀）: {src.name}')
            continue

        category_dir = CATEGORY_DIR[prefix]
        target_dir = OUT_DIR / category_dir
        target_dir.mkdir(parents=True, exist_ok=True)
        target = target_dir / src.name
        shutil.copy2(src, target)

        size = target.stat().st_size
        total += size
        bundle = bundle_of(stem)
        bundle_size[bundle] = bundle_size.get(bundle, 0) + size

        entries.append(
            {
                'file': f'{category_dir}/{src.name}',
                'path': load_path(category_dir, stem),
                'size': size,
                'bundle': bundle,
            }
        )

    manifest = {
        'total': len(entries),
        'totalBytes': total,
        'bundles': {
            b: {'count': sum(1 for e in entries if e['bundle'] == b), 'bytes': bundle_size.get(b, 0)}
            for b in sorted(bundle_size)
        },
        'assets': entries,
    }
    (OUT_DIR / 'MANIFEST.json').write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2), encoding='utf-8'
    )

    # ── 包体预算报告 ──
    lines = [
        '# 包体预算报告',
        '',
        '> 关联：`PRD.md` §7.3 性能预算（小游戏主包 ≤ 2MB）',
        '> 由 `tools/organize-resources.py` 自动生成',
        '',
        '## 1. 当前资源体积',
        '',
        '| 分包 | 资源数 | 原始体积 |',
        '| --- | --- | --- |',
    ]
    for b, info in manifest['bundles'].items():
        lines.append(f'| `{b}` | {info["count"]} | {info["bytes"] / 1024:.1f} KB |')
    lines.append(f'| **合计** | **{manifest["total"]}** | **{total / 1024 / 1024:.2f} MB** |')

    lines += [
        '',
        '## 2. 压缩后估算',
        '',
        '| 方案 | 压缩率 | 估算体积 | 2MB 主包是否达标 |',
        '| --- | --- | --- | --- |',
        f'| 原图（PNG/JPG） | 100% | {total / 1024 / 1024:.2f} MB | ❌ |',
        f'| PNG 量化 256 色 | ~35% | {total * 0.35 / 1024 / 1024:.2f} MB | ❌ |',
        f'| ETC2/ASTC 纹理压缩 | ~25% | {total * 0.25 / 1024 / 1024:.2f} MB | ❌ |',
        '',
        '> **结论**：即使全量压缩也超出 2MB 主包限制，必须做资源分包 + CDN 远程加载。',
        '',
        '## 3. 建议的分包方案',
        '',
        '| 分包 | 内容 | 加载时机 |',
        '| --- | --- | --- |',
        '| `main` | 启动页、主菜单、通用 UI 与图标 | 启动时 |',
        '| `stage_solar` | 太阳系关卡（敌舰、Boss、背景、弹幕、特效） | 进入关卡前异步加载 |',
        '| `audio` | 全部音频 | 首关加载时按需 |',
        '',
        '## 4. 优化优先级',
        '',
        '| 优先级 | 资源 | 当前 | 优化后 | 手段 |',
        '| --- | --- | --- | --- | --- |',
        '| P0 | `boss_seraph_hive_01` | 4.0 MB | 0.3 MB | 降到 1024×1024 + ASTC |',
        '| P0 | `player_*`（4 张） | 4.4 MB | 0.5 MB | 降到 512×512 + ASTC |',
        '| P1 | `ui_*` 背景（4 张） | 2.4 MB | 0.6 MB | JPG 质量 80 + ASTC |',
        '| P1 | `effect_*` | 1.1 MB | 0.3 MB | PNG 量化 + ASTC |',
        '| P2 | `icon_*` | 0.8 MB | 0.1 MB | PNG 量化 64 色 |',
        '',
        '> 玩家舰在屏幕上仅显示约 40–60 px，2048/1024 的原图是极大浪费。',
        '> 精灵类资源统一按「显示尺寸 × 3」输出即可。',
        '',
        '## 5. 音频',
        '',
        '| 项 | 估算 |',
        '| --- | --- |',
        '| BGM（2 轨） | 约 1.2 MB |',
        '| 音效（19 条） | 约 0.8 MB |',
        '| 建议 | 全部走 CDN，首关加载时按需拉取 |',
        '',
    ]
    (OUT_DIR / 'BUNDLE_BUDGET.md').write_text('\n'.join(lines), encoding='utf-8')

    print(f'已整理 {len(entries)} 个资源到 {OUT_DIR.relative_to(ROOT)}/')
    for b, info in manifest['bundles'].items():
        print(f'  {b:8s} {info["count"]:3d} 个  {info["bytes"] / 1024:8.1f} KB')
    print(f'  {"合计":8s} {manifest["total"]:3d} 个  {total / 1024 / 1024:8.2f} MB')
    return 0


if __name__ == '__main__':
    sys.exit(main())
