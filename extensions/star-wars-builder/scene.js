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

const { Node, UITransform, Sprite, Label, Prefab, Asset, director, Editor } = require('cc');

/** 当前场景 */
function currentScene() {
  return director.getScene();
}

/** 在父节点下创建子节点 */
function createNode(name, width, height, parentUuid) {
  const node = new Node(name);
  node.addComponent(UITransform).setContentSize(width, height);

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

/** 给节点添加组件（脚本用 uuid 定位） */
function attachComponent(nodeUuid, scriptUuid, componentName) {
  const node = findNodeByUuid(nodeUuid);
  if (!node) throw new Error(`找不到节点: ${nodeUuid}`);

  let comp = null;
  if (scriptUuid) {
    // 通过 uuid 动态加载脚本类并挂载
    const classRef = require(scriptUuid);
    const CompClass = classRef?.default ?? classRef;
    if (typeof CompClass !== 'function') {
      throw new Error(`脚本加载失败: ${scriptUuid}`);
    }
    comp = node.addComponent(CompClass);
  } else if (componentName) {
    comp = node.addComponent(componentName);
  }

  // 标记为脏，触发编辑器保存
  if (comp && comp.__changed__) comp.__changed__ = true;
  return comp ? comp.uuid ?? true : false;
}

/** 设置组件属性 */
function setProperty(nodeUuid, scriptUuid, propName, value) {
  const node = findNodeByUuid(nodeUuid);
  if (!node) throw new Error(`找不到节点: ${nodeUuid}`);
  const classRef = require(scriptUuid);
  const CompClass = classRef?.default ?? classRef;
  const comp = node.getComponent(CompClass);
  if (!comp) throw new Error('节点上没有该组件');
  comp[propName] = value;
  return true;
}

/** 保存预制体 */
function savePrefab(nodeUuid, url) {
  const node = findNodeByUuid(nodeUuid);
  if (!node) throw new Error(`找不到节点: ${nodeUuid}`);

  const prefab = new Prefab();
  prefab.data = node;

  // 通过编辑器 API 写入资产
  const project = require('project');
  const asset = new Asset('prefab', url);
  asset._nativeAsset = prefab;
  // Cocos 3.x 的 Prefab 保存需要走 asset-db，交给扩展主进程处理
  return { url, uuid: prefab.data?.uuid };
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
  /** 创建根节点 */
  'create-root'(args) {
    const [name, width, height] = args;
    return createNode(name, width, height, null);
  },

  /** 在父节点下创建子节点 */
  'create-child'(args) {
    const [parentUuid, name, width, height] = args;
    return createNode(name, width, height, parentUuid);
  },

  /** 按名字查找子节点 */
  'find-child'(args) {
    const [parentUuid, name] = args;
    const node = findNodeByName(name, parentUuid);
    return node ? node.uuid : null;
  },

  /** 添加脚本组件 */
  'add-component'(args) {
    const [nodeUuid, scriptUuid] = args;
    return attachComponent(nodeUuid, scriptUuid);
  },

  /** 添加内置组件（AudioSource 等） */
  'add-builtin-component'(args) {
    const [nodeUuid, componentName] = args;
    return attachComponent(nodeUuid, null, componentName);
  },

  /** 设置组件属性 */
  'set-property'(args) {
    const [nodeUuid, scriptUuid, propName, value] = args;
    return setProperty(nodeUuid, scriptUuid, propName, value);
  },

  /** 保存预制体 */
  'save-prefab'(args) {
    const [nodeUuid, url] = args;
    return savePrefab(nodeUuid, url);
  },

  /** 列出当前场景的所有节点（用于验证搭建结果） */
  'list-nodes'(args) {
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
