/**
 * 思源平台适配层。
 * 依据 siyuan-master 的 Windows 端源码：
 * - app/src/menus/protyle.ts:1601  open-menu-image 只给 protyle / element
 * - app/src/asset/renderAssets.ts:79  图片是 <span data-type="img"> 内的 <img src="assets/...">
 * - app/src/protyle/util/hasClosest.ts:107  块 ID 来自最近的 [data-node-id]
 * - kernel/server/serve.go:1117   assets/xxx.png 通过 /assets/xxx.png 访问
 * - kernel/apicontract/file.go      /api/file/getFile、/api/file/putFile
 */

import {tr} from "./i18n";

const DEFAULT_TIMEOUT = 30_000;
const WRITE_TIMEOUT = 120_000;

async function fetchWithTimeout(input: string, init: RequestInit = {}, timeout = DEFAULT_TIMEOUT): Promise<Response> {
    const controller = new AbortController();
    const external = init.signal;
    const abort = () => controller.abort();
    if (external?.aborted) controller.abort();
    else external?.addEventListener("abort", abort, {once: true});
    let timedOut = false;
    const timer = setTimeout(() => {
        timedOut = true;
        controller.abort();
    }, timeout);
    try {
        return await fetch(input, {...init, signal: controller.signal});
    } catch (error) {
        if (timedOut) throw new Error(tr("err.requestTimeout", "请求超时，请检查思源是否仍在运行"));
        throw error;
    } finally {
        clearTimeout(timer);
        external?.removeEventListener("abort", abort);
    }
}

async function requireSuccess(response: Response, fallback: string): Promise<any> {
    if (!response.ok) throw new Error(`${fallback}（HTTP ${response.status}）`);
    let result: any;
    try {
        result = await response.json();
    } catch {
        throw new Error(fallback);
    }
    if (!result || result.code !== 0) throw new Error(result?.msg || fallback);
    return result;
}

/** 桌面端（含浏览器桌面版）：用鼠标 + 多栏布局 */
export function isDesktopFrontend(frontend: string): boolean {
    return frontend === "desktop" || frontend === "desktop-window" || frontend === "browser-desktop";
}

/** 移动端（Android / iOS / 手机浏览器）：用触摸 + 单栏布局 */
export function isMobileFrontend(frontend: string): boolean {
    return frontend === "mobile" || frontend === "browser-mobile";
}

/** 桌面端与移动端都支持；其它前端（如 iPad 分屏的特殊值）不注册事件 */
export function supportsFrontend(frontend: string): boolean {
    return isDesktopFrontend(frontend) || isMobileFrontend(frontend);
}

/**
 * 运行环境是不是触摸为主的窄屏。
 *
 * 不只看 getFrontend()：思源移动端 WebView 里 getFrontend() 也可能返回 mobile，
 * 但更稳的判断是「粗指针 + 窄屏」——这样平板、手机浏览器、桌面窗口缩窄都能各自合适。
 */
export function isMobileRuntime(): boolean {
    if (typeof window === "undefined" || typeof document === "undefined") return false;
    const coarse = typeof window.matchMedia === "function"
        && window.matchMedia("(pointer: coarse)").matches;
    // 有些宿主（含测试环境）拿不到 innerWidth，此时按桌面处理，避免误判成手机
    const width = window.innerWidth || document.documentElement?.clientWidth || 0;
    const narrow = width >= 320 && width < 720;
    return coarse || narrow;
}

/** 把 img 上的 src 归一化成思源资源路径 assets/xxx.png；非资源图返回空串 */
export function normalizeAssetPath(raw: string): string {
    if (!raw) return "";
    let value = raw.trim();
    // 去掉查询串，但保留扩展名
    const qIndex = value.indexOf("?");
    if (qIndex >= 0) value = value.slice(0, qIndex);
    value = value.replace(/\\/g, "/");
    value = value.replace(/^\/+/, "");
    if (value.startsWith("data/")) value = value.slice(5);
    const pos = value.indexOf("assets/");
    if (pos >= 0) value = value.slice(pos);
    if (!value.startsWith("assets/")) return "";
    return value;
}

/** 把笔记里的图片地址转成浏览器可直接用于 <img src> 的地址 */
export function resolveImageUrl(raw: string): string {
    const value = (raw || "").trim();
    if (!value) return "";
    if (/^(data:|blob:|https?:\/\/|file:\/\/)/i.test(value)) return value;
    let path = value.replace(/\\/g, "/").replace(/^\/+/, "");
    if (path.startsWith("data/")) path = path.slice(5);
    const pos = path.indexOf("assets/");
    if (pos >= 0) path = path.slice(pos);
    return "/" + path;
}

export interface ImageTarget {
    /** 笔记里的原始地址，如 assets/xxx.png */
    assetPath: string;
    /** 浏览器可加载地址 */
    url: string;
    /** 图片所在块 ID，保存换链和恢复场景时使用 */
    blockId: string;
    /** 打开图片菜单时所属的思源编辑器实例 */
    protyle: unknown;
    /**
     * 图片在笔记里的自定义显示宽度（用户在正文里拖过图片右下角）。
     * 思源把它存成图片的行内 IAL：`![](assets/x.png){: style="width: 300px;"}`。
     * 换图时必须把它带过去，否则「缩放过」的图片会弹回原始宽度（v0.9.1 修的）。
     */
    displayWidth: string;
    /** 图片的替代文字（非文件名时才带过去） */
    alt: string;
    /** 图片图注（思源的 <img data-title>），换图时随 markdown 一起带过去 */
    title: string;
    /**
     * 图片是不是「独占一个段落」（段落里除了这张图没有别的文字）。
     * 只有这种情况下才敢用 updateBlock 把段落内容换成新图片，
     * 否则会把同段落的文字一起冲掉，宁可只保存标注。
     */
    pureImage: boolean;
    /** 当前图片在块内图片序列中的位置，供图文混排时只替换这一张 */
    imageIndex: number;
    /** 打开时的正文块；保存前重新克隆，不改原 DOM */
    blockElement: HTMLElement | null;
}

/**
 * 统计块内的正文文字，用来判断图片是不是独占一段。
 * 克隆后移除图片自身 DOM，避免图注、拖拽点和更多按钮被误认为正文。
 * 测试替身可能没有 cloneNode，退回 textContent。
 */
function blockTextExcludingImage(block: HTMLElement | null): string {
    if (!block) return "";
    const clone = (block as unknown as {cloneNode?: (deep: boolean) => HTMLElement}).cloneNode;
    if (typeof clone !== "function") return block.textContent || "";
    try {
        const copy = clone.call(block, true);
        copy.querySelectorAll('[data-type="img"]').forEach((el) => el.remove());
        return copy.textContent || "";
    } catch {
        return block.textContent || "";
    }
}

/**
 * 读出图片的自定义显示宽度。
 *
 * 思源现在的做法（app/src/protyle/wysiwyg/index.ts:2094）：把宽度写在包着 <img> 的那个
 * span 的 style 上；旧的 3.1.15 以前可能写在 <img> 或 .img 容器上。三个位置都看一下，
 * 因为用户升级过来的老笔记什么写法都有可能。
 */
function imageDisplayWidth(img: Element): string {
    const pick = (el: HTMLElement | null): string => (el?.style?.width || "").trim();
    const inner = img.parentElement as HTMLElement | null;
    const box = (typeof img.closest === "function" ? img.closest('span[data-type="img"]') : null) as HTMLElement | null;
    const width = pick(inner) || pick(img as HTMLElement) || pick(box);
    if (width) return width;
    // 更老的写法是 width="300" 属性
    const attr = (img.getAttribute("width") || "").trim();
    return /^\d+(\.\d+)?$/.test(attr) ? `${attr}px` : "";
}

/** 图注 / 替代文字：只有真的写过内容（不是自动带的文件名）才值得带过去 */
function imageAltText(img: Element, assetPath: string): string {
    const alt = (img.getAttribute("alt") || "").trim();
    if (!alt) return "";
    // 有些场景会往 alt 里塞地址，那种不可能是图注，别当真
    if (/[/\\?]/.test(alt)) return "";
    const stem = (assetPath.split("/").pop() || "").replace(/\.[^.]+$/, "");
    return alt === stem ? "" : alt;
}

/**
 * 图注：思源存在 <img data-title>（app/src/protyle/render/imageTitle.ts），
 * markdown 里是 `![alt](src "图注")`。换图时要原样带过去，否则用户的图注会消失。
 */
function imageTitleText(img: Element): string {
    const title = (img.getAttribute("data-title") || img.getAttribute("title") || "").trim();
    if (!title) return "";
    // 塞进地址/链接的标题不算图注，别跟着换
    if (/^[/\\]*(assets|data|https?:)/i.test(title)) return "";
    return title;
}

/**
 * 从 open-menu-image 的 detail.element 解析图片信息。
 * 注意：detail 里没有 src 字段，也没有 blockId，必须自行向上找 [data-node-id]。
 */
export function readImageTarget(detail: any): ImageTarget | null {
    const element = detail?.element as HTMLElement | undefined | null;
    if (!element || typeof element.querySelector !== "function") return null;
    const img = element.querySelector("img");
    if (!img) return null;

    // 思源用 data-src 保存规范资源路径，src 可能带 ?v= 缓存串
    const raw = img.getAttribute("data-src") || img.getAttribute("src") || "";
    const assetPath = normalizeAssetPath(raw);
    const url = resolveImageUrl(raw);
    if (!url) return null;

    const block = element.closest("[data-node-id]") as HTMLElement | null;
    const blockId = block?.getAttribute("data-node-id") || "";
    // 图片本身没有文字，段落里还剩文字就说明是「图文混排」；
    // 另外只有段落能整段换成图片，列表项/表格单元格之类换了会破坏结构。
    const blockText = blockTextExcludingImage(block).replace(/[\s\u200b]+/g, "");
    const blockType = block?.getAttribute("data-type") || "";
    const images = typeof block?.querySelectorAll === "function"
        ? Array.from(block.querySelectorAll('[data-type="img"] img'))
        : [img];
    const imageIndex = Math.max(0, images.indexOf(img));
    const pureImage = images.length === 1 && blockText.length === 0 &&
        (blockType === "" || blockType === "NodeParagraph");

    return {
        assetPath, url, blockId,
        protyle: detail?.protyle ?? null,
        displayWidth: imageDisplayWidth(img),
        alt: imageAltText(img, assetPath),
        title: imageTitleText(img),
        pureImage, imageIndex, blockElement: block,
    };
}

/** 用公开 API 读取图片、字体等资源文件的二进制内容 */
export async function getFileBlobIfExists(path: string, signal?: AbortSignal): Promise<Blob | null> {
    const response = await fetchWithTimeout("/api/file/getFile", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({path}),
        signal,
    });
    if (response.status === 404) return null;
    if (!response.ok) {
        throw new Error(tr("err.readFile", "读取文件失败：{path}（HTTP {status}）",
            {path, status: response.status}));
    }
    if ((response.headers.get("Content-Type") || "").includes("application/json")) {
        let result: any;
        try {
            result = await response.json();
        } catch {
            throw new Error(tr("err.readFile", "读取文件失败：{path}", {path}));
        }
        const missing = result?.code === 404 || (result?.code === -1 &&
            /does not exist|no such file|not found|不存在|系统找不到|找不到指定/i.test(result?.msg || ""));
        if (missing) return null;
        throw new Error(result?.msg || tr("err.readFile", "读取文件失败：{path}", {path}));
    }
    const blob = await response.blob();
    if (!blob || blob.size === 0) {
        throw new Error(tr("err.emptyFile", "文件为空：{path}", {path}));
    }
    return blob;
}

export async function getFileBlob(path: string, signal?: AbortSignal): Promise<Blob> {
    const blob = await getFileBlobIfExists(path, signal);
    if (!blob) throw new Error(tr("err.emptyFile", "文件为空：{path}", {path}));
    return blob;
}

/** 用公开 API 写入文件（FormData 字段名以 kernel/apicontract/file.go 为准） */
export async function putFile(path: string, file: Blob, fileName: string, signal?: AbortSignal): Promise<void> {
    const form = new FormData();
    form.append("path", path);
    form.append("isDir", "false");
    form.append("modTime", String(Date.now()));
    form.append("file", file, fileName);
    const response = await fetchWithTimeout("/api/file/putFile", {method: "POST", body: form, signal}, WRITE_TIMEOUT);
    await requireSuccess(response, tr("err.writeFileBare", "写入文件失败：{path}", {path}));
}

/** 写入后重新读取并逐字节核对，避免把部分写入当成成功。 */
export async function verifyFileBytes(path: string, expected: Uint8Array, signal?: AbortSignal): Promise<void> {
    const actual = new Uint8Array(await (await getFileBlob(path, signal)).arrayBuffer());
    if (actual.length !== expected.length || actual.some((value, index) => value !== expected[index])) {
        throw new Error(tr("err.writeVerify", "文件写入校验失败：{path}", {path}));
    }
}

/** 列目录（字体目录用它读用户上传的字体文件） */
export interface DirEntry {
    name: string;
    isDir: boolean;
    updated?: number;
}

export async function readDir(path: string): Promise<DirEntry[]> {
    try {
        const response = await fetchWithTimeout("/api/file/readDir", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({path}),
        });
        if (!response.ok) return [];
        const payload = await response.json();
        return Array.isArray(payload?.data) ? payload.data as DirEntry[] : [];
    } catch {
        return [];
    }
}

export class AssetPathConflictError extends Error {
    constructor() {
        super(tr("err.assetPathConflict", "图片文件名刚刚被其它保存占用，将换名重试"));
        this.name = "AssetPathConflictError";
    }
}

/** 新资源通过重命名落位；内核保证目标已存在时拒绝，不会覆盖另一保存刚创建的文件。 */
export async function renameFile(path: string, newPath: string, signal?: AbortSignal): Promise<void> {
    const response = await fetchWithTimeout("/api/file/renameFile", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({path, newPath}),
        signal,
    }, WRITE_TIMEOUT);
    if (response.status === 409) throw new AssetPathConflictError();
    if (response.ok) {
        const result = await response.clone().json().catch(() => null);
        if (result?.code === 409) throw new AssetPathConflictError();
    }
    await requireSuccess(response, tr("err.renameFileBare", "移动图片文件失败：{path}", {path: newPath}));
}

/** 删除文件（用户移除自己上传的字体） */
export async function removeFile(path: string): Promise<void> {
    const response = await fetchWithTimeout("/api/file/removeFile", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({path}),
    });
    await requireSuccess(response, tr("err.deleteFileBare", "删除文件失败：{path}", {path}));
}

/** 让思源清理单个旧资源；仍被引用或本次业务清理失败时返回 false，不解析消息文案。 */
export async function removeUnusedAsset(assetPath: string): Promise<boolean> {
    const response = await fetchWithTimeout("/api/asset/removeUnusedAsset", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({path: assetPath}),
    });
    if (!response.ok) {
        throw new Error(tr("err.cleanupOldAssetHttp", "清理旧原图失败（HTTP {status}）",
            {status: response.status}));
    }
    const result = await response.json().catch(() => null);
    if (result?.code === 0) return true;
    return false;
}

/** 块属性（IAL）：`/api/attr/getBlockAttrs` 返回的扁平结构 */
export type BlockAttrs = Record<string, string>;

export async function getBlockAttrs(blockId: string, signal?: AbortSignal): Promise<BlockAttrs> {
    const response = await fetchWithTimeout("/api/attr/getBlockAttrs", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({id: blockId}),
        signal,
    });
    const result = await requireSuccess(response, tr("err.readBlockAttrs", "读取块属性失败，已停止换链"));
    const data = result?.data;
    if (!data || typeof data !== "object" || Array.isArray(data)) {
        throw new Error(tr("err.readBlockAttrs", "读取块属性失败，已停止换链"));
    }
    return data as BlockAttrs;
}

async function setBlockAttrs(blockId: string, attrs: BlockAttrs, signal?: AbortSignal): Promise<void> {
    const response = await fetchWithTimeout("/api/attr/setBlockAttrs", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({id: blockId, attrs}),
        signal,
    });
    await requireSuccess(response, tr("err.blockAttrsBare", "写回块属性失败"));
}

/** 换图时要原样带回的块属性（id / updated 由内核自己维护，不要碰） */
function restorableAttrs(attrs: BlockAttrs): BlockAttrs {
    const out: BlockAttrs = {};
    for (const [key, value] of Object.entries(attrs || {})) {
        if (key === "id" || key === "updated") continue;
        if (typeof value !== "string" || !value) continue;
        out[key] = value;
    }
    return out;
}

/**
 * 把某个块的内容换成一张图片（块 ID 保持不变）。
 *
 * 依据 kernel/api/block_op.go:636 与 kernel/model/block_update.go：/api/block/updateBlock
 * 接受 {id, data, dataType}，dataType 支持 markdown / dom；用 markdown 传 `![](...)`
 * 就是笔记里图片块本来的写法，内核会原地更新同一个块（IAL、块 ID 都保留）。
 *
 * 两个必须手动带过去的东西（v0.9.1）：
 * - **图片的显示宽度**：思源存成图片的行内 IAL `![](x.png){: style="width: 300px;"}`，
 *   而 updateBlock 是整段重新解析，不写就会丢 —— 用户会觉得「我缩过的图又变回默认大小了」；
 * - **块自身的属性**（居中、自定义属性等）：doUpdate 只补 id，其余 IAL 会一起丢，
 *   所以更新前后各取一次属性，把非 id/updated 的原样写回。
 */
async function updateBlockAndRestoreAttrs(
    blockId: string,
    dataType: "markdown" | "dom",
    data: string,
    before: BlockAttrs,
    signal?: AbortSignal,
): Promise<void> {
    const response = await fetchWithTimeout("/api/block/updateBlock", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({id: blockId, dataType, data}),
        signal,
    }, WRITE_TIMEOUT);
    await requireSuccess(response, tr("err.updateBlockBare", "更新笔记图片失败"));
    const restore = restorableAttrs(before);
    if (Object.keys(restore).length) await setBlockAttrs(blockId, restore, signal);
}

export async function replaceBlockImage(
    blockId: string,
    assetPath: string,
    options: {width?: string; alt?: string; title?: string} = {},
    signal?: AbortSignal,
): Promise<void> {
    const before = await getBlockAttrs(blockId, signal);
    const alt = (options.alt || "").replace(/[[\]\\]/g, "");
    const title = (options.title || "").replace(/"/g, "'").trim();
    const width = (options.width || "").trim();
    const ial = width ? `{: style="width: ${width};"}` : "";
    const data = `![${alt}](${assetPath}${title ? ` "${title}"` : ""})${ial}`;
    await updateBlockAndRestoreAttrs(blockId, "markdown", data, before, signal);
}

/** 图文混排：克隆正文块后只换当前 img，同段文字和其它图片原样保留。 */
export async function replaceInlineImage(target: ImageTarget, assetPath: string, signal?: AbortSignal): Promise<void> {
    if (!target.blockId || !target.blockElement) {
        throw new Error(tr("err.inlineBlockMissing", "找不到图片所在段落"));
    }
    const before = await getBlockAttrs(target.blockId, signal);
    const copy = target.blockElement.cloneNode(true) as HTMLElement;
    const images = Array.from(copy.querySelectorAll<HTMLImageElement>('[data-type="img"] img'));
    const img = images[target.imageIndex];
    if (!img) throw new Error(tr("err.inlineImageChanged", "正文图片位置已经变化，请关闭编辑器后重试"));
    const current = normalizeAssetPath(img.getAttribute("data-src") || img.getAttribute("src") || "");
    if (current !== target.assetPath) {
        throw new Error(tr("err.inlineImageChanged", "正文图片位置已经变化，请关闭编辑器后重试"));
    }
    img.setAttribute("data-src", assetPath);
    img.setAttribute("src", assetPath);
    img.removeAttribute("srcset");
    await updateBlockAndRestoreAttrs(target.blockId, "dom", copy.outerHTML, before, signal);
}

/**
 * 覆盖同名资源之后，让正文里的图片立刻重新加载。
 *
 * 关键点：**不能给 src 加 `?v=` 之类的缓存串**。
 * 思源双击看图时靠 `src.endsWith(资源路径)` 反查当前图片
 * （app/src/protyle/preview/image.ts），src 一旦带后缀就匹配不上，查看器会显示空白，
 * 只有重开文档才恢复 —— 这就是之前那个「保存后双击看图空白」的根因。
 *
 * 正确做法：先用 `fetch(..., {cache: "reload"})` 把覆盖后的文件重新灌进 HTTP 缓存，
 * 再把 img 的 src / data-src 重新指向同一个原始路径。URL 不变，缓存是新的，
 * 既立刻刷新又不破坏思源的图片定位。参考 siyuan-plugin-imgReEditor 的 assetImageRefresh.ts。
 */
export async function refreshImageSrc(assetPath: string): Promise<void> {
    if (typeof document === "undefined" || !assetPath) return;
    const clean = assetPath.split("?")[0];
    const images = [...document.querySelectorAll<HTMLImageElement>("img[data-src]")]
        .filter((img) => normalizeAssetPath(img.getAttribute("data-src") || "") === clean);
    if (!images.length) return;
    // 记下刷新前的 src：若期间用户换了图，就不要覆盖他的改动
    const snapshots = images.map((image) => ({image, src: image.getAttribute("src")}));

    try {
        // 重新拉一次原始 URL，让 HTTP 缓存拿到覆盖后的新内容。
        // 资源路径通常是不带前导斜杠的 `assets/xxx.png`，fetch 时补成绝对路径，
        // 免得相对当前编辑器所在的路由解析跑到别处去。
        const url = clean.startsWith("/") ? clean : `/${clean}`;
        const response = await fetchWithTimeout(url, {cache: "reload"}, 15_000);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        await response.arrayBuffer();
    } catch (error) {
        // 资源已经写成功了，刷新预览失败不该反过来把保存判成失败
        console.warn("刷新图片缓存失败", clean, error);
    }

    for (const {image, src} of snapshots) {
        if (image.getAttribute("src") !== src) continue;
        // 关键：src 已经是这个值时，「赋值同一个值」浏览器不会重新拉图（内存里那份还是旧的）。
        // 截图刚插入的图片正好是这种情况（src 本来就没带后缀），表现为「双击看图空白」。
        // 先把 src 摘掉、再挂回去，才算一次真正的重新加载。
        if (src === clean) image.removeAttribute("src");
        image.setAttribute("data-src", clean);
        image.setAttribute("src", clean);
    }
}
