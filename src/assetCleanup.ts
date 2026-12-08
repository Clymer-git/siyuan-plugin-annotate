import {removeUnusedAsset} from "./platform";
import {flushStorage, readItem, writeItem} from "./storage";

const QUEUE_KEY = "siyuan-plugin-annotate:pending-unused-assets";
export const AUTO_CLEANUP_STORAGE_KEY = "siyuan-plugin-annotate:auto-cleanup-old-assets";
const RETRY_DELAYS = [0, 1000, 3000];

export function isAutoCleanupEnabled(): boolean {
    return readItem(AUTO_CLEANUP_STORAGE_KEY) !== "false";
}

const running = new Set<string>();
const rerun = new Set<string>();

function readQueue(): string[] {
    try {
        const value = JSON.parse(readItem(QUEUE_KEY) || "[]");
        if (!Array.isArray(value)) return [];
        return [...new Set(value.filter((path): path is string =>
            typeof path === "string" && /^assets\/[^?]+\.[^/]+$/i.test(path)))];
    } catch {
        return [];
    }
}

function writeQueue(paths: string[]): void {
    writeItem(QUEUE_KEY, JSON.stringify([...new Set(paths)]));
    // 换名/崩溃前必须保住待办，不能只等 300ms 防抖落盘
    void flushStorage();
}

function removeFromQueue(assetPath: string): void {
    writeQueue(readQueue().filter((path) => path !== assetPath));
}

const wait = (delay: number) => new Promise((resolve) => setTimeout(resolve, delay));

async function run(assetPath: string): Promise<void> {
    if (running.has(assetPath)) {
        rerun.add(assetPath);
        return;
    }
    running.add(assetPath);
    let removed = false;
    let keepPending = false;
    let lastError: unknown = null;
    try {
        for (let attempt = 0; attempt < RETRY_DELAYS.length; attempt++) {
            await wait(RETRY_DELAYS[attempt]);
            try {
                removed = await removeUnusedAsset(assetPath);
                lastError = null;
            } catch (error) {
                lastError = error;
            }
            if (removed) break;
        }
        if (!removed) {
            keepPending = true;
            console.warn("旧原图暂时保留：仍被引用或清理暂未成功", assetPath, lastError || "");
        }
    } finally {
        // 暂时失败时保留待办，插件下次启动或其它保存再次涉及该路径时继续尝试。
        if (!keepPending) removeFromQueue(assetPath);
        running.delete(assetPath);
        if (rerun.delete(assetPath)) scheduleUnusedAssetCleanup(assetPath);
    }
}

export function scheduleUnusedAssetCleanup(assetPath: string): void {
    if (!assetPath || !isAutoCleanupEnabled()) return;
    const queue = readQueue();
    if (!queue.includes(assetPath)) writeQueue([...queue, assetPath]);
    void run(assetPath);
}

export function resumeUnusedAssetCleanups(): void {
    if (!isAutoCleanupEnabled()) return;
    for (const assetPath of readQueue()) void run(assetPath);
}
