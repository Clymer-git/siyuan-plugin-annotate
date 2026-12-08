import {simd} from "wasm-feature-detect";
import {initEmscriptenModule} from "@jsquash/webp/utils";
import webpEncoder from "@jsquash/webp/codec/enc/webp_enc";
import webpEncoderSimd from "@jsquash/webp/codec/enc/webp_enc_simd";
import webpWasmUrl from "@jsquash/webp/codec/enc/webp_enc.wasm?url";
import webpSimdWasmUrl from "@jsquash/webp/codec/enc/webp_enc_simd.wasm?url";
import type {WebPModule} from "@jsquash/webp/codec/enc/webp_enc";
import WebPEncoderWorker from "./webpEncoder.worker?worker&inline";
import {webpEncodeOptions} from "./webpOptions";
import {tr} from "../i18n";
import {assertCanvasSize} from "./persistence";
import {bytesToDataUrl} from "./imageSource";
import type {ImageBase} from "./imagePackage";

let encoderPromise: Promise<WebPModule> | null = null;

interface WebPWorkerResponse {
    id: number;
    buffer?: ArrayBuffer;
    error?: string;
}

interface PendingWebPEncode {
    resolve: (bytes: Uint8Array) => void;
    reject: (error: Error) => void;
    timeout: ReturnType<typeof setTimeout>;
    signal?: AbortSignal;
    abort: () => void;
}

const WEBP_WORKER_TIMEOUT = 120_000;
let webpWorker: Worker | null = null;
let nextWebPRequestId = 1;
const pendingWebPEncodes = new Map<number, PendingWebPEncode>();

function abortError(): DOMException {
    return new DOMException("保存已取消", "AbortError");
}

function throwIfAborted(signal?: AbortSignal): void {
    if (signal?.aborted) throw abortError();
}

function dataUrlMime(dataUrl: string): string {
    return /^data:([^;,]+)/i.exec(dataUrl)?.[1]?.toLowerCase() || "";
}

function canvasFor(image: HTMLImageElement, width: number, height: number): HTMLCanvasElement {
    assertCanvasSize(width, height);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", {willReadFrequently: true});
    if (!context) throw new Error(tr("err.canvasExport", "当前环境不支持 Canvas，无法导出图片"));
    context.drawImage(image, 0, 0, width, height);
    return canvas;
}

function pngHasAlphaChannel(dataUrl: string): boolean {
    if (dataUrlMime(dataUrl) !== "image/png") return false;
    try {
        const separator = dataUrl.indexOf(",");
        if (separator < 0) return false;
        const header = atob(dataUrl.slice(separator + 1, separator + 37));
        const colorType = header.charCodeAt(25);
        return colorType === 4 || colorType === 6;
    } catch {
        return false;
    }
}

/** 透明或颜色较少时按截图做无损；无法读取像素时保守选择无损。 */
function useLosslessWebp(image: HTMLImageElement, base: ImageBase, signal?: AbortSignal): boolean {
    try {
        const sourceWidth = image.naturalWidth || base.width;
        const sourceHeight = image.naturalHeight || base.height;
        const scale = Math.min(1, 256 / Math.max(sourceWidth, sourceHeight));
        const width = Math.max(1, Math.round(sourceWidth * scale));
        const height = Math.max(1, Math.round(sourceHeight * scale));
        const canvas = canvasFor(image, width, height);
        const pixels = canvas.getContext("2d")?.getImageData(0, 0, width, height).data;
        if (!pixels) return true;
        const colors = new Set<number>();
        let rich = false;
        for (let i = 0; i < pixels.length; i += 4) {
            if (pixels[i + 3] < 255) return true;
            if (!rich) {
                colors.add((pixels[i] << 16) | (pixels[i + 1] << 8) | pixels[i + 2]);
                if (colors.size > 2048) rich = true;
            }
        }
        throwIfAborted(signal);
        return pngHasAlphaChannel(base.dataUrl) || !rich;
    } catch (error) {
        if (signal?.aborted) throw error;
        return true;
    }
}

async function getEncoder(signal?: AbortSignal): Promise<WebPModule> {
    let pending = encoderPromise;
    if (!pending) {
        pending = (async () => {
            const useSimd = await simd().catch(() => false);
            throwIfAborted(signal);
            const response = await fetch(useSimd ? webpSimdWasmUrl : webpWasmUrl, {signal});
            if (!response.ok) throw new Error(tr("err.webp", "WebP 图片生成失败"));
            const module = await WebAssembly.compile(await response.arrayBuffer());
            throwIfAborted(signal);
            const initialized = await initEmscriptenModule(useSimd ? webpEncoderSimd : webpEncoder, module);
            if (!initialized) throw new Error(tr("err.webp", "WebP 图片生成失败"));
            return initialized;
        })();
        encoderPromise = pending;
        void pending.catch(() => {
            if (encoderPromise === pending) encoderPromise = null;
        });
    }
    return pending;
}

function cleanupPending(id: number): void {
    const pending = pendingWebPEncodes.get(id);
    if (!pending) return;
    clearTimeout(pending.timeout);
    pending.signal?.removeEventListener("abort", pending.abort);
    pendingWebPEncodes.delete(id);
}

function resetWebPWorker(error: Error): void {
    webpWorker?.terminate();
    webpWorker = null;
    for (const pending of pendingWebPEncodes.values()) {
        clearTimeout(pending.timeout);
        pending.signal?.removeEventListener("abort", pending.abort);
        pending.reject(error);
    }
    pendingWebPEncodes.clear();
}

function getWebPWorker(): Worker {
    if (webpWorker) return webpWorker;
    const worker = new WebPEncoderWorker();
    worker.onmessage = (event: MessageEvent<WebPWorkerResponse>) => {
        const {id, buffer, error} = event.data;
        const pending = pendingWebPEncodes.get(id);
        if (!pending) return;
        cleanupPending(id);
        if (error || !buffer) {
            pending.reject(new Error(error || tr("err.webp", "WebP 图片生成失败")));
            return;
        }
        pending.resolve(new Uint8Array(buffer));
    };
    worker.onerror = (event) => {
        event.preventDefault();
        resetWebPWorker(new Error(event.message || tr("err.webp", "WebP 图片生成失败")));
    };
    worker.onmessageerror = () => resetWebPWorker(new Error(tr("err.webp", "WebP 图片生成失败")));
    webpWorker = worker;
    return worker;
}

function encodeInWorker(pixels: ImageData, lossless: boolean, signal?: AbortSignal): Promise<Uint8Array> {
    throwIfAborted(signal);
    const worker = getWebPWorker();
    const id = nextWebPRequestId++;
    const buffer = pixels.data.buffer as ArrayBuffer;
    return new Promise<Uint8Array>((resolve, reject) => {
        const abort = () => resetWebPWorker(abortError());
        const timeout = setTimeout(() => {
            resetWebPWorker(new Error(tr("err.webp", "WebP 图片生成失败")));
        }, WEBP_WORKER_TIMEOUT);
        pendingWebPEncodes.set(id, {resolve, reject, timeout, signal, abort});
        signal?.addEventListener("abort", abort, {once: true});
        try {
            worker.postMessage({id, pixels: buffer, width: pixels.width, height: pixels.height, lossless}, [buffer]);
        } catch (error) {
            resetWebPWorker(error instanceof Error ? error : new Error(String(error)));
        }
    });
}

async function encodeCanvasOnMainThread(
    canvas: HTMLCanvasElement,
    lossless: boolean,
    signal?: AbortSignal,
): Promise<Uint8Array> {
    throwIfAborted(signal);
    const context = canvas.getContext("2d", {willReadFrequently: true});
    if (!context) throw new Error(tr("err.canvasExport", "当前环境不支持 Canvas，无法导出图片"));
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
    const encoder = await getEncoder(signal);
    throwIfAborted(signal);
    const encoded = encoder.encode(pixels.data, pixels.width, pixels.height, webpEncodeOptions(lossless));
    throwIfAborted(signal);
    if (!encoded) throw new Error(tr("err.webp", "WebP 图片生成失败"));
    return new Uint8Array(encoded);
}

/** 优先在 Worker 中编码；Worker 不可用时仍用同一套 libwebp 参数，保证无损行为不变。 */
export async function encodeCanvasWebp(
    canvas: HTMLCanvasElement,
    lossless: boolean,
    signal?: AbortSignal,
): Promise<Uint8Array> {
    throwIfAborted(signal);
    const context = canvas.getContext("2d", {willReadFrequently: true});
    if (!context) throw new Error(tr("err.canvasExport", "当前环境不支持 Canvas，无法导出图片"));
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
    if (typeof Worker !== "undefined") {
        try {
            return await encodeInWorker(pixels, lossless, signal);
        } catch (error) {
            throwIfAborted(signal);
            console.warn("WebP Worker 编码失败，回退到主线程 libwebp", error);
        }
    }
    // Worker 接管后像素缓冲区已转移；回退时必须从 Canvas 重新取一份。
    return encodeCanvasOnMainThread(canvas, lossless, signal);
}

export function disposeWebPEncoder(): void {
    resetWebPWorker(new Error(tr("err.webp", "WebP 图片生成失败")));
    encoderPromise = null;
}

export interface SpaceBase {
    base: ImageBase;
    lossless: boolean;
}

/** 只在首次空间模式封装时转换底图；已有 WebP 与 GIF 原样复用。 */
export async function prepareSpaceBase(
    image: HTMLImageElement,
    source: ImageBase,
    signal?: AbortSignal,
): Promise<SpaceBase> {
    const lossless = useLosslessWebp(image, source, signal);
    const mime = dataUrlMime(source.dataUrl);
    if (mime === "image/webp" || mime === "image/gif") return {base: source, lossless};
    throwIfAborted(signal);
    const width = source.width || image.naturalWidth;
    const height = source.height || image.naturalHeight;
    const bytes = await encodeCanvasWebp(canvasFor(image, width, height), lossless, signal);
    return {
        base: {dataUrl: bytesToDataUrl(bytes, "image/webp"), width, height},
        lossless,
    };
}
