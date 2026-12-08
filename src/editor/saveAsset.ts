import {
    getFileBlob, getFileBlobIfExists, putFile, removeFile, removeUnusedAsset, renameFile,
    verifyFileBytes,
} from "../platform";
import {tr} from "../i18n";

const TEMP_DIR = "data/storage/petal/siyuan-plugin-annotate/tmp";

function throwIfAborted(signal?: AbortSignal): void {
    if (signal?.aborted) throw new DOMException("保存已取消", "AbortError");
}

function randomToken(): string {
    const bytes = new Uint8Array(4);
    if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bytes);
    else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    return Array.from(bytes, (value) => value.toString(16).padStart(2, "0")).join("");
}

function numberedPath(path: string, token: string): string {
    return path.replace(/\.(png|webp)$/i, `-${token}.$1`);
}

/** 优先使用固定名字；已存在时另起独立名字，避免覆盖同块其他图片的成品。 */
export async function allocateImageAssetPath(
    preferred: string,
    signal?: AbortSignal,
): Promise<string> {
    let candidate = preferred;
    for (let attempt = 0; attempt < 12; attempt++) {
        throwIfAborted(signal);
        const blob = await getFileBlobIfExists(`data/${candidate}`, signal);
        if (!blob) return candidate;
        candidate = numberedPath(preferred, randomToken());
    }
    throw new Error(tr("err.allocateAssetPath", "无法分配不冲突的图片文件名，请重试"));
}

async function removeTemp(path: string): Promise<void> {
    try {
        await removeFile(path);
    } catch (error) {
        console.warn("清理临时图片失败", path, error);
    }
}

/**
 * 同路径覆盖前保留旧字节，写入后逐字节校验并在失败时恢复。
 * 新资源先写临时文件，再由内核以“目标不得存在”的重命名落位，消除并发同名覆盖。
 */
export async function commitImageFile(
    current: string,
    assetPath: string,
    packed: Uint8Array,
    signal?: AbortSignal,
): Promise<void> {
    const samePath = current === assetPath;
    const previous = samePath ? await getFileBlob(`data/${current}`, signal) : null;
    const webp = /\.webp$/i.test(assetPath);
    const extension = webp ? "webp" : "png";
    const blob = new Blob([new Uint8Array(packed)], {type: webp ? "image/webp" : "image/png"});
    let tempPath = "";
    let committed = false;
    try {
        if (samePath) {
            await putFile(`data/${assetPath}`, blob, assetPath.split("/").pop() || `image.${extension}`, signal);
        } else {
            tempPath = `${TEMP_DIR}/${randomToken()}.${extension}`;
            await putFile(tempPath, blob, `annot-saving.${extension}`, signal);
            throwIfAborted(signal);
            await renameFile(tempPath, `data/${assetPath}`, signal);
            tempPath = "";
            committed = true;
        }
        await verifyFileBytes(`data/${assetPath}`, packed, signal);
    } catch (error) {
        if (samePath && previous) {
            try {
                await putFile(`data/${current}`, previous, current.split("/").pop() || `image.${extension}`);
                await verifyFileBytes(`data/${current}`, new Uint8Array(await previous.arrayBuffer()));
            } catch (restoreError) {
                console.error("恢复原图片失败", current, restoreError);
                throw new Error(tr("err.restoreFailed",
                    "保存失败，自动恢复原图也未成功；原图字节仍保留在本次编辑现场，请立即重试"));
            }
        } else if (committed) {
            try {
                await removeUnusedAsset(assetPath);
            } catch (cleanupError) {
                console.warn("清理未完成的新图片失败", assetPath, cleanupError);
            }
        }
        throw error;
    } finally {
        if (tempPath) void removeTemp(tempPath);
    }
}
