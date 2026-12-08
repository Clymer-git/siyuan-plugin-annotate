/**
 * 英文界面审查：在 jsdom 里用英文语言包启动编辑器，逐个打开界面，
 * 把「整棵树里还残留中文」的文本节点与属性全部列出来。
 *
 * 用法：node scripts/audit-i18n.mjs [dist] [mobile]
 * mobile 会伪造 390px 窄屏 + 粗指针，真正切到移动端布局审查。
 * 退出码 1 表示仍有残留，输出会指明具体文案与所在元素。
 */
import {readFile} from "node:fs/promises";
import {createRequire} from "node:module";
import path from "node:path";
import {fileURLToPath} from "node:url";

const require = createRequire(import.meta.url);
const {JSDOM, VirtualConsole} = require("D:/WorkBuddy/siyuan-plugin/siyuan-plugin-BlockBar/node_modules/jsdom");
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const target = path.resolve(root, process.argv[2] || "dist");
const frontend = process.argv[3] === "mobile" ? "mobile" : "desktop";
const js = (await readFile(path.join(target, "index.js"))).toString("utf8");
const en = JSON.parse((await readFile(path.join(target, "i18n/en.json"))).toString("utf8"));

const virtualConsole = new VirtualConsole();
const dom = new JSDOM('<!doctype html><html data-theme-mode="dark"><head></head><body></body></html>',
    {url: "http://localhost/", pretendToBeVisual: true, virtualConsole});
const win = dom.window;

for (const key of ["window", "document", "HTMLElement", "Element", "Node", "NodeFilter", "Event",
    "CustomEvent", "MutationObserver", "SVGElement", "DOMParser"]) {
    globalThis[key] = win[key];
}
const noop = () => {};
// 移动端布局由 isMobileRuntime() 判定（粗指针或窄屏），jsdom 默认 1024px 宽、
// 指针也不是 coarse，会把 mobile 参数跑成桌面布局，所以这里一并伪造
if (frontend === "mobile") Object.defineProperty(win, "innerWidth", {configurable: true, value: 390});
globalThis.matchMedia = (query) => ({
    matches: frontend === "mobile" && /coarse/.test(String(query)),
    addEventListener: noop, removeEventListener: noop, addListener: noop, removeListener: noop,
});
win.matchMedia = globalThis.matchMedia;
globalThis.AbortController = win.AbortController;
globalThis.AbortSignal = win.AbortSignal;
win.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
globalThis.ResizeObserver = win.ResizeObserver;

Object.defineProperty(win.HTMLImageElement.prototype, "naturalWidth", {configurable: true, get: () => 1200});
Object.defineProperty(win.HTMLImageElement.prototype, "naturalHeight", {configurable: true, get: () => 800});
const srcDesc = Object.getOwnPropertyDescriptor(win.HTMLImageElement.prototype, "src");
if (srcDesc?.set) {
    Object.defineProperty(win.HTMLImageElement.prototype, "src", {
        configurable: true,
        get() { return srcDesc.get.call(this); },
        set(v) { srcDesc.set.call(this, v); setTimeout(() => this.dispatchEvent(new win.Event("load")), 0); },
    });
}

class FakeDialog {
    constructor(options) {
        this.options = options;
        this.element = win.document.createElement("div");
        this.element.className = "b3-dialog";
        const scrim = win.document.createElement("div");
        scrim.className = "b3-dialog__scrim";
        const container = win.document.createElement("div");
        container.className = `b3-dialog__container ${options.containerClassName || ""}`;
        container.style.width = options.width || "";
        container.style.height = options.height || "";
        container.innerHTML = `<div class="b3-dialog__header">${options.title || ""}</div>`
            + `<div class="b3-dialog__body">${options.content || ""}</div>`;
        this.element.append(scrim, container);
        win.document.body.append(this.element);
        options.bind?.call(this, this.element);
    }
    destroy() { this.element.remove(); this.options.destroyCallback?.(); }
}
class FakePlugin {
    constructor(options) {
        Object.assign(this, options);
        this.i18n = options.i18n || {};
        this.data = {};
        this.eventBus = {
            on: (type, cb) => listeners.set(type, cb),
            off: (type) => listeners.delete(type),
            once: (type, cb) => listeners.set(type, cb),
        };
    }
    async loadData(name) { return this.data[name] ?? null; }
    async saveData(name, data) { this.data[name] = data; }
}
const listeners = new Map();
win.siyuan = {
    config: {appearance: {mode: 1, modeOS: false}},
    languages: {plugin: "en"},
    menus: {menu: {element: win.document.createElement("div"), addItem: () => win.document.createElement("button"), append: noop}},
};
win.getFrontend = () => frontend;
const moduleObj = {exports: {}};
new Function("require", "module", "exports", js)(
    (key) => (key === "siyuan" ? {
        Plugin: FakePlugin,
        Dialog: FakeDialog,
        getFrontend: () => frontend,
        showMessage: noop,
        insertContent: noop,
    } : {}),
    moduleObj, moduleObj.exports,
);
const PluginClass = moduleObj.exports.default || moduleObj.exports;

const tick = (ms = 12) => new Promise((r) => setTimeout(r, ms));
const plugin = new PluginClass({app: {}, name: "siyuan-plugin-annotate", i18n: en});
await plugin.onload();

// 打开编辑器：右键菜单里那一项
const fakeImg = {getAttribute: (n) => (n === "data-src" ? "assets/demo.png" : "assets/demo.png")};
const fakeBlock = {getAttribute: () => "202611080000000-abcdefg"};
const item = {label: "x", click: null};
const mainMenu = [];
win.siyuan.menus.menu.addItem = (entry) => { mainMenu.push(entry); return win.document.createElement("button"); };
listeners.get("open-menu-image")?.({
    detail: {
        protyle: {},
        element: {querySelector: (s) => (s === "img" ? fakeImg : null), closest: (s) => (s === "[data-node-id]" ? fakeBlock : null)},
        menu: {addItem: noop, addSeparator: noop},
    },
});
mainMenu.at(-1)?.click();
await tick(60);

const q = (sel) => win.document.querySelector(sel);
const click = (sel) => { q(sel)?.dispatchEvent(new win.MouseEvent("click", {bubbles: true})); };

/**
 * 允许保留中文的两处：编号格式里的「中文数字」示例。
 * 它是这项格式的样子示意（就像阿拉伯数字那档显示 1），翻成英文反而看不出是什么格式。
 */
const INTENTIONAL = new Set(["一", "Chinese numerals (一, 二, 三)"]);

const findings = new Map(); // 文案 -> 出现位置说明
function audit(label) {
    const scope = q(".annot-root");
    if (!scope) return;
    const text = win.document.createTreeWalker(scope, win.NodeFilter.SHOW_TEXT);
    while (text.nextNode()) {
        const node = text.currentNode;
        const value = (node.nodeValue || "").trim();
        if (!value || !/[\u4e00-\u9fff]/.test(value)) continue;
        const host = node.parentElement;
        const trace = `${host?.tagName.toLowerCase()}.${(host?.className || "").toString().split(" ")[0] || ""}`;
        if (INTENTIONAL.has(value)) continue;
        if (!findings.has(value)) findings.set(value, `${label} → ${trace}`);
    }
    for (const attr of ["title", "aria-label", "placeholder"]) {
        for (const el of scope.querySelectorAll(`[${attr}]`)) {
            const value = el.getAttribute(attr) || "";
            if (!value || !/[\u4e00-\u9fff]/.test(value)) continue;
            const trace = `${el.tagName.toLowerCase()}.${(el.className || "").toString().split(" ")[0] || ""}`;
            if (INTENTIONAL.has(value)) continue;
            if (!findings.has(value)) findings.set(value, `${label} → ${trace}[${attr}]`);
        }
    }
}

audit("初始");

const rootEl = () => q(".annot-root");
const fire = (el) => el?.dispatchEvent(new win.MouseEvent("click", {bubbles: true}));

// ---- 逐个工具：先点工具，再把这条悬浮条上的每个动作按钮都点一遍 ----
const TOOL_ACTIONS = [
    "arrow-type-toggle", "arrow-type-pick", "arrow-style-pick", "arrow-rounded",
    "line-round", "highlight-mode", "measure-mode", "measure-unit-pick", "measure-head",
    "measure-ticks", "magnifier-shape", "magnifier-zoom", "spotlight-shape", "spotlight-color",
    "text-mode", "text-color", "text-color-custom", "font-pop", "font-pick",
    "number-format-toggle", "number-style-toggle", "number-bubble", "number-color",
    "number-leader", "number-round-toggle", "corner-picker-toggle", "corner-radius-pick",
    "align-mode", "align-op", "smart-select", "settings",
    "mobile-props", "mobile-color", "mobile-select",
];
const tools = Array.from(rootEl().querySelectorAll("[data-tool], [data-canvas-op]"));
for (const btn of tools) {
    fire(btn);
    await tick(30);
    const name = btn.getAttribute("data-tool") || btn.getAttribute("data-canvas-op");
    audit(`工具 ${name}`);
    for (const action of TOOL_ACTIONS) {
        const targets = Array.from(rootEl().querySelectorAll(`[data-action="${action}"]`));
        for (const target of targets.slice(0, 8)) {
            try {
                fire(target);
                await tick(25);
                audit(`${name} · ${action}`);
            } catch (error) {
                audit(`${name} · ${action}（异常）`);
            }
        }
    }
}

// ---- 移动端底部通用栏与顶部气泡里的碎片按钮 ----
for (const chip of Array.from(rootEl().querySelectorAll(".annot-mobile-chip, .annot-mobile-swatch"))) {
    try {
        fire(chip);
        await tick(20);
        audit(`移动端底栏 ${chip.getAttribute("data-preset") || ""}`);
    } catch (error) { /* 忽略单个按钮的异常 */ }
}

// ---- 取色弹窗（顶栏主色那颗自定义球）----
fire(q('[data-action="color-pop-toggle"]'));
await tick(50);
audit("取色弹窗");
for (const act of ["color-save", "color-preset-apply", "color-preset-remove", "color-pop-close"]) {
    fire(q(`[data-action="${act}"]`));
    await tick(25);
    audit(`取色弹窗 · ${act}`);
}
fire(q('[data-action="color-pop-toggle"]'));
await tick(40);

// ---- 快捷键面板 ----
fire(q('[data-action="help"]'));
await tick(40);
audit("快捷键面板");
fire(q('[data-action="close-help"]'));
await tick(20);

// ---- 预设编辑：把每一档都点开 ----
fire(q('[data-action="settings"]'));
await tick(40);
audit("预设编辑");
const presets = Array.from(rootEl().querySelectorAll("[data-preset]"));
const seen = new Set();
for (const slot of presets) {
    const key = slot.getAttribute("data-preset");
    if (seen.has(key)) continue;
    seen.add(key);
    const target = rootEl().querySelector(`[data-preset="${key}"][data-index="1"]`)
        ?? rootEl().querySelector(`[data-preset="${key}"]`);
    fire(target);
    await tick(35);
    audit(`预设小窗 ${key}`);
}
fire(q('[data-action="preset-cancel"]'));
await tick(30);

// ---- 裁剪 ----
fire(q('[data-tool="select"]'));
await tick(20);
fire(q('[data-action="crop-enter"]'));
await tick(40);
audit("裁剪");
for (const target of Array.from(rootEl().querySelectorAll('[data-action="crop-ratio"]'))) {
    fire(target);
    await tick(20);
    audit("裁剪 · 比例");
}
fire(q('[data-action="crop-cancel"]'));
await tick(30);

// ---- 扩展画布 ----
fire(q('[data-role="imagebar"] [data-canvas-op="extend"]'));
await tick(60);
audit("扩展画布");
for (const target of Array.from(rootEl().querySelectorAll('[data-action="bg-pick"]'))) {
    fire(target);
    await tick(25);
    audit("扩展画布 · 底色");
}
// 底色里的「自定义颜色」是一颗没有 data-action 的色块，点开才建色轮
fire(rootEl().querySelector('[data-role="bg-custom1"]'));
await tick(60);
audit("扩展画布 · 自定义底色");
for (const target of Array.from(rootEl().querySelectorAll('[data-role="extend-bgs"] .annot-bg'))) {
    fire(target);
    await tick(20);
    audit("扩展画布 · 底色槽位");
}

const rows = [...findings.entries()].sort((a, b) => a[0].length - b[0].length);
console.log(`\n[${frontend}] 英文环境下残留中文：${rows.length} 条\n`);
for (const [text, where] of rows) console.log(`  ${where}\n    ${text}`);
process.exit(rows.length ? 1 : 0);
