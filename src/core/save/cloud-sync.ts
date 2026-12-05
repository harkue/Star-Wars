/**
 * 云存档同步（PRD §14）
 *
 * 策略：
 * - 核心玩法完全离线可玩；联网时在结算入账后上传、启动时拉取
 * - 时间戳仲裁：updatedAt 较新的一方为准（服务端在云端较新时拒绝旧档覆盖）
 * - 同步失败**静默降级**——绝不影响本地游玩（失败仅返回 ok:false）
 */
import type { SaveData } from './index.ts';

export interface CloudSaveResult {
  ok: boolean;
  /** pullSave 成功时返回云端存档 */
  save?: SaveData;
  serverUpdatedAt?: number;
  error?: string;
}

async function request(
  endpoint: string,
  token: string | null,
  init: RequestInit,
  timeoutMs: number,
): Promise<CloudSaveResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(endpoint, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init.headers ?? {}),
      },
      signal: controller.signal,
    });
    const data = (await resp.json().catch(() => ({}))) as Record<string, unknown>;
    if (!resp.ok) {
      return {
        ok: false,
        error: typeof data.error === 'string' ? data.error : `HTTP ${resp.status}`,
        serverUpdatedAt:
          typeof data.serverUpdatedAt === 'number' ? data.serverUpdatedAt : undefined,
      };
    }
    return data as unknown as CloudSaveResult;
  } catch (err) {
    // 离线/超时：静默降级，不影响主流程
    return { ok: false, error: err instanceof Error ? err.message : '网络异常' };
  } finally {
    clearTimeout(timer);
  }
}

/** 上传本地存档（结算入账后调用） */
export function pushSave(
  endpoint: string,
  save: SaveData,
  token: string | null,
  timeoutMs = 5000,
): Promise<CloudSaveResult> {
  return request(endpoint, token, {
    method: 'POST',
    body: JSON.stringify(save),
  }, timeoutMs);
}

/** 拉取云端存档（启动时调用；404 表示云端无档） */
export function pullSave(
  endpoint: string,
  token: string | null,
  timeoutMs = 5000,
): Promise<CloudSaveResult> {
  return request(endpoint, token, { method: 'GET' }, timeoutMs);
}
