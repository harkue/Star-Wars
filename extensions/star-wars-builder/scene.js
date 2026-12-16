/**
 * 场景脚本（Scene Script）
 *
 * 与项目脚本（assets/ 下的脚本）具有相同环境，**可以 require('cc')**，
 * 因此能直接操作引擎 API 创建节点、组件与预制体。
 *
 * 扩展主进程通过 execute-scene-script 调度到这里。
 * 注意：IPC 传输的数据必须是纯 JSON，这里只传字符串与数字。
 */
'use strict';

const { Node, UITransform, director } = require('cc');

/** 当前场景 */
function currentScene() {
  return director.getScene();
}

/** 在父节点下创建子节点（x/y 可选，缺省 0） */
function createNode(name, width, height, parentUuid, x = 0, y = 0) {
  const node = new Node(name);
  node.addComponent(UITransform).setContentSize(width, height);
  node.setPosition(x, y, 0);

  if (parentUuid) {
    const parent = findNodeByUuid(parentUuid);
    if (!parent) throw new Error(`找不到父节点: ${parentUuid}`);
    parent.addChild(node);
  } else {
    const scene = currentScene();
    if (!scene) throw new Error('当前没有打开的场景');
    scene.addChild(node);
  }
  return node.uuid;
}

/** 按 uuid 查找节点 */
function findNodeByUuid(uuid) {
  const scene = currentScene();
  if (!scene) return null;
  let found = null;
  scene.walk((node) => {
    if (node.uuid === uuid) {
      found = node;
      return false; // 中断遍历
    }
    return true;
  });
  return found;
}

/** 按名字查找节点 */
function findNodeByName(name, parentUuid) {
  const parent = parentUuid ? findNodeByUuid(parentUuid) : currentScene();
  if (!parent) return null;
  return parent.getChildByName(name);
}

/** 按 uuid 查找组件（场景里序列化的是 comp.uuid） */
function findComponentByUuid(uuid) {
  const scene = currentScene();
  if (!scene) return null;
  let found = null;
  scene.walk((node) => {
    for (const comp of node.components) {
      if (comp.uuid === uuid) {
        found = comp;
        return false;
      }
    }
    return true;
  });
  return found;
}

/**
 * 把 IPC 传来的引用描述解析成真实场景对象。
 * - { nodeUuid } → Node
 * - { nodeUuid, componentName } → 该节点上的组件
 * - 裸 UUID 字符串 → 先按节点 uuid、再按组件 uuid 查找
 * - 其他值（如 'daily'）原样返回
 */
function resolveReference(value) {
  if (Array.isArray(value)) return value.map(resolveReference);
  if (value && typeof value === 'object' && typeof value.nodeUuid === 'string') {
    const node = findNodeByUuid(value.nodeUuid);
    if (!node) return value;
    return value.componentName ? node.getComponent(value.componentName) ?? value : node;
  }
  if (typeof value !== 'string') return value;
  return findNodeByUuid(value) ?? findComponentByUuid(value) ?? value;
}

/** 给节点添加组件（内置组件与自定义脚本都按 @ccclass 类名添加） */
function attachComponent(nodeUuid, componentName) {
  const node = findNodeByUuid(nodeUuid);
  if (!node) throw new Error(`找不到节点: ${nodeUuid}`);
  if (!componentName) throw new Error('缺少组件类名');

  const comp = node.addComponent(componentName);
  if (!comp) throw new Error(`组件添加失败: ${componentName}`);
  if (comp.__changed__) comp.__changed__ = true;
  return comp.uuid ?? true;
}

/** 设置组件属性（引用必须解析为真实 Node/Component，不能写裸 UUID 字符串） */
function setProperty(nodeUuid, componentName, propName, value) {
  const node = findNodeByUuid(nodeUuid);
  if (!node) throw new Error(`找不到节点: ${nodeUuid}`);
  const comp = node.getComponent(componentName);
  if (!comp) throw new Error(`节点上没有组件: ${componentName}`);
  comp[propName] = resolveReference(value);
  if (comp.__changed__) comp.__changed__ = true;
  return true;
}

/** 保存预制体（用编辑器 cce API 写出真实 .prefab 资源） */
async function savePrefab(nodeUuid, url) {
  const node = findNodeByUuid(nodeUuid);
  if (!node) throw new Error(`找不到节点: ${nodeUuid}`);

  const cce = globalThis.cce;
  if (!cce?.Prefab?.createPrefabAssetFromNode) {
    throw new Error('当前编辑器不支持 cce.Prefab.createPrefabAssetFromNode');
  }
  let assetUuid;
  try {
    assetUuid = await cce.Prefab.createPrefabAssetFromNode(nodeUuid, url);
  } catch (err) {
    // Creator 3.8.8 写出 prefab 后替换节点引用时会抛 instantiate 错误，
    // 资源文件已经生成，这里按成功处理以免中断后续模板。
    if (!String(err).includes('instantiate method for given asset do not implemented')) {
      throw err;
    }
  }
  return { url, uuid: assetUuid ?? null };
}

exports.load = function () {
  console.log('[star-wars-builder] 场景脚本已加载');
};

exports.unload = function () {
  console.log('[star-wars-builder] 场景脚本已卸载');
};

/**
 * 场景脚本的消息方法
 * 每个方法的参数直接来自扩展传入的 args 数组
 */
exports.methods = {
  // 注意：execute-scene-script 会把 options.args 展开成多个参数传入，
  // 因此这里每个方法都按位置接收参数，而不是接收一个数组。

  /** 创建根节点 */
  'create-root'(name, width, height) {
    return createNode(name, width, height, null);
  },

  /** 在父节点下创建子节点（x/y 可选） */
  'create-child'(parentUuid, name, width, height, x = 0, y = 0) {
    return createNode(name, width, height, parentUuid, x, y);
  },

  /** 按名字查找子节点 */
  'find-child'(parentUuid, name) {
    const node = findNodeByName(name, parentUuid);
    return node ? node.uuid : null;
  },

  /** 添加脚本组件（componentName 即 @ccclass 名称） */
  'add-component'(nodeUuid, componentName) {
    return attachComponent(nodeUuid, componentName);
  },

  /** 添加内置组件（AudioSource 等） */
  'add-builtin-component'(nodeUuid, componentName) {
    return attachComponent(nodeUuid, componentName);
  },

  /** 设置组件属性 */
  'set-property'(nodeUuid, componentName, propName, value) {
    return setProperty(nodeUuid, componentName, propName, value);
  },

  /** 保存预制体 */
  async 'save-prefab'(nodeUuid, url) {
    return savePrefab(nodeUuid, url);
  },

  /** 列出当前场景的所有节点（用于验证搭建结果） */
  'list-nodes'() {
    const scene = currentScene();
    if (!scene) return [];
    const result = [];
    scene.walk((node) => {
      result.push({
        name: node.name,
        uuid: node.uuid,
        children: node.children.length,
        components: node.components.length,
      });
    });
    return result;
  },
};
