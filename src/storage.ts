/**
 * 统一的配置存储层。
 *
 * 以前各模块直接写 localStorage —— 数据落在浏览器的 WebStorage 里，
 * 工作空间的 `data/storage/petal/siyuan-plugin-annotate/data.json` 里什么都看不到，
 * 换设备 / 清缓存就丢。
 *
 * 现在统一走思源插件官方的 saveData / loadData：
 * - 启动时由插件把读到的对象灌进来（hydrate）
 * - 普通配置读写用同步接口（readItem / writeItem），内部是内存缓存 + 防抖落盘
 * - 清理队列等不能容忍丢失窗口的数据可在 writeItem 后立即调用 flushStorage
 * - 落盘一次写整个对象，写进 petal 目录下的 data.json
 */

type Flush = (payload: Record<string, string>) => void | Promise<void>;

let flush: Flush | null = null;
let cache: Record<string, string> = {};
let timer: ReturnType<typeof setTimeout> | null = null;
let dirty = false;
let revision = 0;
let writing: Promise<void> = Promise.resolve();
const FLUSH_DELAY = 300;

/** 插件启动时接入官方 API；payload 里带着上次存下的所有键值 */
export function attachStorage(persisted: unknown, save: Flush): void {
    flush = save;
    cache = {};
    dirty = false;
    revision = 0;
    if (!persisted || typeof persisted !== "object") return;
    for (const [key, value] of Object.entries(persisted as Record<string, unknown>)) {
        if (typeof value === "string") {
            cache[key] = value;
        } else if (value !== undefined && value !== null) {
            // 允许直接存对象，读的时候统一成字符串
            cache[key] = JSON.stringify(value);
        }
    }
}

/** 读：先看内存缓存，没有就退回老版本留在 localStorage 里的数据（平滑迁移） */
export function readItem(key: string): string | null {
    if (Object.prototype.hasOwnProperty.call(cache, key)) return cache[key];
    try {
        return localStorage.getItem(key);
    } catch {
        return null;
    }
}

/** 写：内存立刻生效，磁盘防抖落盘；不依赖调用方 await */
export function writeItem(key: string, value: string): void {
    cache[key] = value;
    dirty = true;
    revision++;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
        timer = null;
        void safeFlush();
    }, FLUSH_DELAY);
}

/** 老 localStorage 里的键（迁移用）；没有就返回空对象 */
function legacySnapshot(): Record<string, string> {
    const out: Record<string, string> = {};
    try {
        for (let i = 0; i < localStorage.length; i += 1) {
            const key = localStorage.key(i);
            if (!key || !key.startsWith(PREFIX)) continue;
            const value = localStorage.getItem(key);
            if (value !== null && cache[key] === undefined) out[key] = value;
        }
    } catch {
        // 隐私模式没有 localStorage，忽略
    }
    return out;
}

export const PREFIX = "siyuan-plugin-annotate";

/** 立刻落盘（关闭编辑器等时机调用，避免最后一次改动丢在防抖窗口里） */
export async function flushStorage(): Promise<void> {
    if (timer) {
        clearTimeout(timer);
        timer = null;
    }
    await safeFlush();
    await writing;
}

/** 没有改动时不重写整份配置，避免启动读取失败后覆盖原文件。 */
function safeFlush(): Promise<void> {
    if (!dirty) return writing;
    const version = revision;
    const payload = {...cache, ...legacySnapshot()};
    writing = writing.then(async () => {
        try {
            await flush?.(payload);
            if (revision === version) dirty = false;
        } catch (error) {
            dirty = true;
            console.warn("勾画阁·猫抓：配置保存失败，将在下次修改或卸载时重试", error);
        }
    });
    return writing;
}
