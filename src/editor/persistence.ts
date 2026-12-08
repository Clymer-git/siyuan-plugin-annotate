/**
 * PNG 工程数据的场景迁移 + 扁平 PNG 合成。
 *
 * 场景迁移负责补齐早期 PNG 中缺失的画布和样式字段。
 * 扁平 PNG 按画布尺寸建离屏 Canvas，先用画布矩阵绘制底图，再叠上对象层，
 * 得到与编辑器所见一致的成品。
 */

import {tr} from "../i18n";
import {createCanvas} from "./canvas";
import {inlineFontVars} from "./fonts";
import {
    SCENE_VERSION,
    type AnnotScene, type AnnotObject, type CanvasState, type NumberGeometry,
} from "../types";
import {normalizeNumberBubble} from "./presets";
import {defaultPointerTip} from "./shapes";

/**
 * 早期 PNG 工程数据升级到当前场景版本。
 * v1 没有 canvas 字段，当时「画布 = 原图」，按这个假设补齐即可。
 */
export function normalizeScene(raw: AnnotScene | null): AnnotScene | null {
    if (!raw || !Array.isArray(raw.objects)) return null;
    if (typeof raw.version === "number" && raw.version > SCENE_VERSION) return null;
    const scene = raw as AnnotScene;
    const naturalWidth = Number(scene.imageWidth) || 0;
    const naturalHeight = Number(scene.imageHeight) || 0;
    if (scene.canvas) {
        const c = scene.canvas;
        const matrix = c.matrix;
        if (![c.width, c.height, c.naturalWidth, c.naturalHeight].every((value) =>
            value === undefined || (typeof value === "number" && Number.isFinite(value) && value >= 0))) return null;
        if (!matrix || ![matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f].every(Number.isFinite)) return null;
    }
    for (const object of scene.objects as AnnotObject[]) {
        if (!object || typeof object.type !== "string" || !object.geometry || !object.style ||
            typeof object.geometry !== "object" || typeof object.style !== "object") return null;
    }
    if (!scene.canvas || !scene.canvas.width) {
        scene.canvas = createCanvas(naturalWidth, naturalHeight);
    }
    if (scene.canvas.background === undefined) scene.canvas.background = null;
    for (const object of scene.objects as AnnotObject[]) {
        // 老场景里可能存着「定位气泡但没尖头」的序号（早期切样式不补数据），
        // 打开时补一个默认尖头，否则渲染只能画成一个圆
        if (object.type === "number" && normalizeNumberBubble((object.geometry as NumberGeometry).bubble) === "pointer") {
            const n = object.geometry as NumberGeometry;
            if (!n.tip || !Number.isFinite(n.tip.x) || !Number.isFinite(n.tip.y)) {
                n.tip = defaultPointerTip(n);
                n.leader = false;
            }
            // 填充色 == 描边色 是「实心圆切过来时把主色写进填充」留下的脏数据，
            // 那样圆内和尖头糊成一块、看不出是个气泡，这里统一清回默认白底
            if (object.style.fillColor === object.style.color) object.style.fillColor = undefined;
        }
        if (object.type !== "text") continue;
        if (object.style.textStrokeEnabled === undefined) {
            object.style.textStrokeEnabled = true;
            object.style.textStrokeColor = "#FFFFFF";
            object.style.textStrokeWidth = 2;
        }
    }
    scene.version = SCENE_VERSION;
    return scene;
}

const MAX_CANVAS_SIDE = 16_384;
const MAX_CANVAS_PIXELS = 64 * 1024 * 1024;

export function assertCanvasSize(width: number, height: number): void {
    if (!Number.isFinite(width) || !Number.isFinite(height) || width < 1 || height < 1 ||
        width > MAX_CANVAS_SIDE || height > MAX_CANVAS_SIDE || width * height > MAX_CANVAS_PIXELS) {
        throw new Error(tr("err.canvasTooLarge", "图片尺寸过大，当前设备无法安全导出；请缩小画布后重试"));
    }
}

/**
 * 把「底图（含旋转/裁切）+ 当前对象层」合成为一张扁平 PNG。
 * 复用编辑器已经渲染好的 SVG 对象层，保证导出与屏幕所见一致；
 * 手柄 / 选中框在 overlay 层，不参与导出。
 */
export async function exportFlatCanvas(
    baseImage: HTMLImageElement,
    objectLayer: SVGGElement,
    canvas: CanvasState,
    /** 用户上传字体的 @font-face 规则；空串表示这次没有要用内嵌字体的文字 */
    fontCss = "",
): Promise<HTMLCanvasElement> {
    const width = Math.max(1, Math.round(canvas.width));
    const height = Math.max(1, Math.round(canvas.height));
    assertCanvasSize(width, height);

    const output = document.createElement("canvas");
    output.width = width;
    output.height = height;
    const ctx = output.getContext("2d");
    if (!ctx) throw new Error(tr("err.canvasExport", "当前环境不支持 Canvas，无法导出图片"));

    // 0) 画布底色（扩展出来的留白用；透明时跳过）
    if (canvas.background) {
        ctx.fillStyle = canvas.background;
        ctx.fillRect(0, 0, width, height);
    }

    // 1) 底图：直接按画布矩阵绘制，旋转 90° / 裁切 / 四周留白都在这里生效
    const m = canvas.matrix;
    if (typeof ctx.setTransform === "function") ctx.setTransform(m.a, m.b, m.c, m.d, m.e, m.f);
    ctx.drawImage(baseImage, 0, 0, canvas.naturalWidth || width, canvas.naturalHeight || height);
    if (typeof ctx.setTransform === "function") ctx.setTransform(1, 0, 0, 1, 0, 0);

    // 2) 对象层：单独栅格化成透明 SVG 再叠上去
    // 独立 SVG 里读不到思源的 CSS 变量，只把字体变量解析成真实字体栈；
    // 用户选的固定字体（楷体 / 等宽 / 衬线）原样保留，否则一保存字体就会被冲掉
    const objectsMarkup = inlineFontVars(new XMLSerializer().serializeToString(objectLayer));
    // 上传的字体不在系统里，独立 SVG 读不到页面注册的字体，
    // 必须把字体数据以 @font-face 内嵌进这张临时 SVG，导出才会用对字形
    const fontBlock = fontCss
        ? `<defs><style type="text/css"><![CDATA[${fontCss}]]></style></defs>`
        : "";
    const svgMarkup =
        `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
        fontBlock +
        objectsMarkup +
        `</svg>`;
    const svgUrl = URL.createObjectURL(new Blob([svgMarkup], {type: "image/svg+xml;charset=utf-8"}));
    try {
        const image = new Image();
        await new Promise<void>((resolve, reject) => {
            image.onload = () => resolve();
            image.onerror = () => reject(new Error(tr("err.compose", "标注合成失败")));
            image.src = svgUrl;
        });
        ctx.drawImage(image, 0, 0, width, height);
    } finally {
        URL.revokeObjectURL(svgUrl);
    }

    return output;
}

export async function exportFlatPng(
    baseImage: HTMLImageElement,
    objectLayer: SVGGElement,
    canvas: CanvasState,
    fontCss = "",
): Promise<Blob> {
    const output = await exportFlatCanvas(baseImage, objectLayer, canvas, fontCss);
    return await new Promise<Blob>((resolve, reject) => {
        output.toBlob((blob) => blob ? resolve(blob) : reject(new Error(tr("err.png", "PNG 生成失败"))), "image/png");
    });
}
