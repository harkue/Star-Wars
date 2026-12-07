import { afterEach, describe, expect, it, vi } from 'vitest';
import { pullSave, pushSave } from '../src/core/save/cloud-sync.ts';
import { createDefaultSave, SAVE_SCHEMA_VERSION } from '../src/core/save/index.ts';

/** mock fetch 的辅助：按状态码与响应体返回 */
function mockFetch(
  status: number,
  body: unknown,
  impl?: (url: string, init: RequestInit) => Response,
): void {
  vi.stubGlobal('fetch', vi.fn((url: string, init: RequestInit = {}) => {
    if (impl) return Promise.resolve(impl(url, init));
    return Promise.resolve(new Response(JSON.stringify(body), { status }));
  }));
}

describe('云存档同步（#62，PRD §14）', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('pushSave 成功上传（带 token 与 JSON 体）', async () => {
    let captured: RequestInit | undefined;
    let capturedUrl = '';
    mockFetch(200, { ok: true, updatedAt: 123 }, (url, init) => {
      capturedUrl = url;
      captured = init;
      return new Response(JSON.stringify({ ok: true, updatedAt: 123 }), { status: 200 });
    });
    const save = createDefaultSave();
    const r = await pushSave('/api/save', save, 'tok_1');
    expect(r.ok).toBe(true);
    expect(capturedUrl).toBe('/api/save');
    expect((captured?.headers as Record<string, string>).Authorization).toBe('Bearer tok_1');
    expect(JSON.parse(String(captured?.body)).schema_version).toBe(SAVE_SCHEMA_VERSION);
  });

  it('pushSave 服务端 409（云端较新）时返回 serverUpdatedAt', async () => {
    mockFetch(409, { ok: false, error: '云端存档较新', serverUpdatedAt: 999 });
    const r = await pushSave('/api/save', createDefaultSave(), null);
    expect(r.ok).toBe(false);
    expect(r.serverUpdatedAt).toBe(999);
  });

  it('pullSave 成功返回云端存档', async () => {
    const remote = createDefaultSave();
    remote.updatedAt = 42;
    mockFetch(200, { ok: true, save: remote, updatedAt: 42 });
    const r = await pullSave('/api/save', 'tok');
    expect(r.ok).toBe(true);
    expect(r.save?.updatedAt).toBe(42);
  });

  it('pullSave 云端无档（404）静默降级', async () => {
    mockFetch(404, { ok: false, error: '暂无云存档' });
    const r = await pullSave('/api/save', 'tok');
    expect(r.ok).toBe(false);
    expect(r.save).toBeUndefined();
  });

  it('网络异常（离线/超时）不影响调用方', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline'))));
    const r = await pushSave('/api/save', createDefaultSave(), null);
    expect(r.ok).toBe(false);
    expect(r.error).toBe('offline');
  });

  it('无 token 时不带 Authorization 头', async () => {
    let headers: Record<string, string> = {};
    mockFetch(200, { ok: true }, (_url, init) => {
      headers = init.headers as Record<string, string>;
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    });
    await pushSave('/api/save', createDefaultSave(), null);
    expect(headers.Authorization).toBeUndefined();
  });
});
