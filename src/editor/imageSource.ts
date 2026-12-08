const EMBED_MIME: Record<string, string> = {
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    jfif: "image/jpeg",
    gif: "image/gif",
    webp: "image/webp",
};

function assetExtension(path: string): string {
    const clean = (path || "").split("?")[0].split("#")[0];
    const name = clean.split("/").pop() || "";
    const index = name.lastIndexOf(".");
    return index < 0 ? "" : name.slice(index + 1).toLowerCase();
}

/** 能直接保留原始字节的图片格式；其它格式保存前需要先画成 PNG。 */
export function embeddableMime(path: string): string | null {
    return EMBED_MIME[assetExtension(path)] ?? null;
}

function bytesToBase64(bytes: Uint8Array): string {
    if (typeof btoa === "function") {
        let binary = "";
        const chunk = 0x8000;
        for (let i = 0; i < bytes.length; i += chunk) {
            binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
        }
        return btoa(binary);
    }
    const table = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let out = "";
    for (let i = 0; i < bytes.length; i += 3) {
        const a = bytes[i];
        const b = bytes[i + 1];
        const c = bytes[i + 2];
        out += table[a >> 2];
        out += table[((a & 3) << 4) | ((b ?? 0) >> 4)];
        out += b === undefined ? "=" : table[((b & 15) << 2) | ((c ?? 0) >> 6)];
        out += c === undefined ? "=" : table[c & 63];
    }
    return out;
}

/** 把原始图片字节包装成可嵌入 PNG 工程数据的 data URL。 */
export function bytesToDataUrl(bytes: Uint8Array, mime: string): string {
    return `data:${mime};base64,${bytesToBase64(bytes)}`;
}
