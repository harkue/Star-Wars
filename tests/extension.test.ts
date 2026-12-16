import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Cocos 编辑器扩展结构校验
 *
 * 扩展无法在 Node 环境实际运行（需要 Cocos Creator 编辑器），
 * 但结构错误（缺文件、菜单路径不匹配、脚本路径不存在）会导致
 * 编辑器里菜单点不动，因此在这里做静态校验。
 */
const EXT_DIR = join(process.cwd(), 'extensions', 'star-wars-builder');

describe('编辑器扩展结构', () => {
  it('扩展目录与关键文件存在', () => {
    expect(existsSync(EXT_DIR)).toBe(true);
    expect(existsSync(join(EXT_DIR, 'package.json'))).toBe(true);
    expect(existsSync(join(EXT_DIR, 'main.js'))).toBe(true);
    expect(existsSync(join(EXT_DIR, 'scene.js'))).toBe(true);
  });

  it('package.json 声明了场景脚本与菜单', () => {
    const pkg = JSON.parse(readFileSync(join(EXT_DIR, 'package.json'), 'utf8'));
    expect(pkg.contributions).toBeDefined();
    expect(pkg.contributions.scene?.script).toBe('./scene.js');
    expect(Array.isArray(pkg.contributions.menu)).toBe(true);
    expect(pkg.contributions.menu.length).toBeGreaterThan(0);
  });

  it('菜单项指向扩展已实现的方法', () => {
    const pkg = JSON.parse(readFileSync(join(EXT_DIR, 'package.json'), 'utf8'));
    const main = readFileSync(join(EXT_DIR, 'main.js'), 'utf8');
    // 3.x 格式：contributions.menu 为扁平数组，message 即消息名
    const items = pkg.contributions.menu;
    expect(items.length).toBeGreaterThanOrEqual(3);
    for (const item of items) {
      expect(item.message, `菜单项 ${item.label} 缺少 message`).toBeTruthy();
      expect(main, `main.js 未实现方法 ${item.message}`).toContain(
        `'${item.message}'`,
      );
    }
  });

  it('消息已按 3.x 格式声明并指向 methods', () => {
    const pkg = JSON.parse(readFileSync(join(EXT_DIR, 'package.json'), 'utf8'));
    const main = readFileSync(join(EXT_DIR, 'main.js'), 'utf8');
    // 3.x 格式：messages 必须声明在 contributions 内
    expect(pkg.messages, 'messages 不能放在顶层，必须移入 contributions').toBeUndefined();
    expect(pkg.editor, '扩展需声明兼容的编辑器版本').toBeTruthy();
    for (const key of ['create-scene', 'create-prefabs', 'create-all']) {
      const msg = pkg.contributions.messages[key];
      expect(msg, `消息 ${key} 未声明`).toBeDefined();
      expect(Array.isArray(msg.methods), `消息 ${key} 缺少 methods`).toBe(true);
      for (const m of msg.methods) {
        expect(main, `main.js 未导出方法 ${m}`).toContain(`'${m}'`);
      }
    }
  });
});

describe('扩展引用的脚本与资源真实存在', () => {
  const main = readFileSync(join(EXT_DIR, 'main.js'), 'utf8');
  const scene = readFileSync(join(EXT_DIR, 'scene.js'), 'utf8');

  it('main.js 引用的脚本路径都存在', () => {
    const paths = [...main.matchAll(/'(db:\/\/assets\/[^']+\.ts)'/g)].map((m) => m[1]!);
    expect(paths.length).toBeGreaterThan(0);
    for (const p of paths) {
      const rel = p.replace('db://', '').replace(/^assets\//, 'assets/');
      expect(existsSync(join(process.cwd(), rel)), `脚本不存在: ${p}`).toBe(true);
    }
  });

  it('组件表的键名等于脚本的 @ccclass 名', () => {
    const entries = [
      ...main.matchAll(/^ {2}([A-Za-z]\w*): '(db:\/\/assets\/scripts\/[^']+\.ts)',/gm),
    ];
    expect(entries.length).toBeGreaterThan(0);
    for (const [, className, p] of entries) {
      const rel = p!.replace('db://', '');
      const source = readFileSync(join(process.cwd(), rel), 'utf8');
      expect(source, `${className} 与 @ccclass 名不一致`).toContain(
        `@ccclass('${className}')`,
      );
    }
  });

  it('场景脚本实现了 main.js 调用的全部方法', () => {
    const called = new Set<string>();
    for (const m of main.matchAll(/scene\('([a-z-]+)'/g)) called.add(m[1]!);
    expect(called.size).toBeGreaterThan(0);
    for (const method of called) {
      expect(scene, `scene.js 未实现方法 ${method}`).toContain(`'${method}'`);
    }
  });

  it('场景脚本能 require 引擎模块', () => {
    expect(scene).toContain("require('cc')");
  });

  it('场景脚本按展开参数接收 execute-scene-script 的 args', () => {
    expect(scene).not.toMatch(/'create-root'\(args\)/);
    expect(scene).toContain("'create-root'(name, width, height)");
    expect(scene).toContain("'save-prefab'(nodeUuid, url)");
  });

  it('预制体通过编辑器 cce API 写出真实资源', () => {
    expect(scene).toContain('cce.Prefab.createPrefabAssetFromNode');
  });

  it('资源刷新使用 asset-db 的合法消息', () => {
    expect(main).not.toContain("Editor.Message.send('assets'");
    // 3.8.8 单资源刷新是公开消息；全库 refresh 作为回退
    expect(main).toContain("Editor.Message.request('asset-db', 'refresh-asset'");
    expect(main).toContain("Editor.Message.send('asset-db', 'refresh')");
  });

  it('主场景通过默认模板写入而非不存在的 new-scene 消息', () => {
    expect(main).not.toContain("'new-scene'");
    expect(main).not.toContain("'create-asset'");
    expect(main).toContain('writeFileSync');
    expect(main).toContain("'open-scene'");
    expect(main).toContain("'query-uuid'");
    expect(
      existsSync(join(EXT_DIR, 'static', 'Main.scene.template')),
      '缺少 Main.scene 模板',
    ).toBe(true);
  });
});

describe('Cocos 脚本单组件约束', () => {
  it('每个脚本文件最多定义一个 @ccclass Component', () => {
    const dir = join(process.cwd(), 'assets', 'scripts');
    const files: string[] = [];
    const walk = (d: string): void => {
      for (const entry of readdirSync(d, { withFileTypes: true })) {
        const p = join(d, entry.name);
        if (entry.isDirectory()) walk(p);
        else if (entry.name.endsWith('.ts')) files.push(p);
      }
    };
    walk(dir);

    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const count = (readFileSync(file, 'utf8').match(/@ccclass/g) ?? []).length;
      expect(count, `${file} 定义了 ${count} 个 Component`).toBeLessThanOrEqual(1);
    }
  });
});

describe('扩展不依赖 Node 环境无法提供的能力', () => {
  const main = readFileSync(join(EXT_DIR, 'main.js'), 'utf8');

  it('主进程不直接 require cc（编辑器扩展环境无此模块）', () => {
    expect(main).not.toContain("require('cc')");
  });
});

describe('V5.0 诱饵节点接入扩展', () => {
  const main = readFileSync(join(EXT_DIR, 'main.js'), 'utf8');

  it('战斗层包含 DecoyRoot 子节点', () => {
    expect(main).toContain("'DecoyRoot'");
  });

  it('DecoyRoot 绑定到 BattleView.decoyTemplate', () => {
    expect(main).toContain("DecoyRoot: 'decoyTemplate'");
  });

  it('预制体表包含 DecoyTemplate', () => {
    expect(main).toContain("{ name: 'DecoyTemplate'");
  });
});

describe('V5.0 B2 舰船坞编队槽接入扩展', () => {
  const main = readFileSync(join(EXT_DIR, 'main.js'), 'utf8');

  it('舰船坞层创建三个编队槽节点', () => {
    expect(main).toContain("'FormationSlot_Left'");
    expect(main).toContain("'FormationSlot_Center'");
    expect(main).toContain("'FormationSlot_Right'");
  });

  it('编队槽绑定到 ShipyardView.formationSlots', () => {
    expect(main).toContain("'formationSlots'");
  });

  it('create-child 支持可选坐标参数', () => {
    const scene = readFileSync(join(EXT_DIR, 'scene.js'), 'utf8');
    expect(scene).toContain("'create-child'(parentUuid, name, width, height, x = 0, y = 0)");
  });
});

describe('Cocos 场景引用序列化', () => {
  const scenePath = join(process.cwd(), 'assets', 'scenes', 'Main.scene');
  const objects = JSON.parse(readFileSync(scenePath, 'utf8')) as Array<
    Record<string, any>
  >;

  it('业务属性里没有裸 UUID 字符串引用', () => {
    objects.forEach((obj, index) => {
      for (const [key, value] of Object.entries(obj)) {
        if (key.startsWith('_') || key === '__type__' || key === 'node') continue;
        expect(
          typeof value === 'string' && value.length >= 20,
          `对象 ${index} 的 ${key} 是裸 UUID 引用`,
        ).toBe(false);
      }
    });
  });

  it('GameApp.battleRoot 指向 BattleLayer，battleView 指向 BattleView 组件', () => {
    const gameApp = objects.find((obj) => String(obj.__type__).startsWith('a1521'));
    expect(gameApp).toBeDefined();
    const rootIndex = gameApp!.battleRoot.__id__ as number;
    const viewIndex = gameApp!.battleView.__id__ as number;
    expect(objects[rootIndex]).toBeDefined();
    expect(objects[viewIndex]).toBeDefined();
    expect(objects[rootIndex]!._name).toBe('BattleLayer');
    expect(String(objects[viewIndex]!.__type__).startsWith('76421')).toBe(true);
  });

  it('扩展把引用描述符解析成真实 Node/Component', () => {
    const main = readFileSync(join(EXT_DIR, 'main.js'), 'utf8');
    const scene = readFileSync(join(EXT_DIR, 'scene.js'), 'utf8');
    expect(main).toContain('componentRef(');
    expect(scene).toContain('function resolveReference');
    expect(scene).toContain('comp[propName] = resolveReference(value)');
  });
});

describe('Cocos 预览占位界面', () => {
  const source = readFileSync(
    join(process.cwd(), 'assets', 'scripts', 'ui', 'MainMenuView.ts'),
    'utf8',
  );

  it('未绑定真实 UI 时创建可见背景与标题', () => {
    expect(source).toContain('createPreviewPlaceholder');
    expect(source).toContain('PreviewTitle');
    expect(source).toContain('addComponent(Graphics)');
  });
});

describe('Cocos Node API 兼容 3.8', () => {
  const dir = join(process.cwd(), 'assets', 'scripts');
  const files: string[] = [];
  const walk = (d: string): void => {
    for (const entry of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, entry.name);
      if (entry.isDirectory()) walk(p);
      else if (entry.name.endsWith('.ts')) files.push(p);
    }
  };
  walk(dir);

  it('不使用 Creator 3.x 已移除的 Node.setActive()', () => {
    for (const file of files) {
      const source = readFileSync(file, 'utf8');
      expect(source, `${file} 仍在调用 setActive()`).not.toContain('.setActive(');
    }
  });
});
