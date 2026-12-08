import {readFile} from "node:fs/promises";
import {createRequire} from "node:module";
import path from "node:path";
import {fileURLToPath} from "node:url";

const require = createRequire(import.meta.url);
const {JSDOM, VirtualConsole} = require("D:/WorkBuddy/siyuan-plugin/siyuan-plugin-BlockBar/node_modules/jsdom");
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const target = path.resolve(root, process.argv[2] || "dist");
const js = await readFile(path.join(target, "index.js"), "utf8");
const en = JSON.parse(await readFile(path.join(target, "i18n/en.json"), "utf8"));
const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>',
    {url: "http://localhost/", pretendToBeVisual: true, virtualConsole: new VirtualConsole()});
const win = dom.window;
for (const key of ["window", "document", "HTMLElement", "Element", "Node", "NodeFilter", "Event", "CustomEvent",
    "MutationObserver", "SVGElement", "DOMParser"]) globalThis[key] = win[key];
globalThis.matchMedia = () => ({matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}});
win.matchMedia = globalThis.matchMedia;
globalThis.AbortController = win.AbortController;
globalThis.AbortSignal = win.AbortSignal;
win.ResizeObserver = class {observe() {} unobserve() {} disconnect() {}};
globalThis.ResizeObserver = win.ResizeObserver;
Object.defineProperty(win.HTMLImageElement.prototype, "naturalWidth", {get: () => 1200});
Object.defineProperty(win.HTMLImageElement.prototype, "naturalHeight", {get: () => 800});
const srcDesc = Object.getOwnPropertyDescriptor(win.HTMLImageElement.prototype, "src");
Object.defineProperty(win.HTMLImageElement.prototype, "src", {
    configurable: true,
    get() {return srcDesc.get.call(this);},
    set(value) {srcDesc.set.call(this, value); setTimeout(() => this.dispatchEvent(new win.Event("load")), 0);},
});
win.Element.prototype.getBoundingClientRect = function () {
    const stage = this.classList?.contains("annot-root") || this.classList?.contains("annot-stage") ||
        this.classList?.contains("annot-svg");
    return {x: 0, y: 0, left: 0, top: 0, right: stage ? 1000 : 0, bottom: stage ? 700 : 0,
        width: stage ? 1000 : 0, height: stage ? 700 : 0, toJSON() {}};
};
class FakeDialog {
    constructor(options) {
        this.options = options;
        this.element = win.document.createElement("div");
        this.element.innerHTML = `<div class="b3-dialog__scrim"></div><div class="b3-dialog__container ${options.containerClassName || ""}">`
            + `<div class="b3-dialog__header">${options.title || ""}</div><div class="b3-dialog__body">${options.content || ""}</div></div>`;
        win.document.body.append(this.element);
        options.bind?.call(this, this.element);
    }
    destroy() {this.element.remove(); this.options.destroyCallback?.();}
}
const listeners = new Map();
class FakePlugin {
    constructor(options) {
        Object.assign(this, options);
        this.data = {};
        this.eventBus = {on: (type, cb) => listeners.set(type, cb), off: (type) => listeners.delete(type)};
    }
    async loadData(name) {return this.data[name] ?? null;}
    async saveData(name, data) {this.data[name] = data;}
}
const messages = [];
const mainMenu = [];
win.siyuan = {
    config: {appearance: {mode: 1}}, languages: {plugin: "en"},
    menus: {menu: {element: win.document.createElement("div"), addItem: (item) => mainMenu.push(item), append() {}}},
};
const moduleObj = {exports: {}};
new Function("require", "module", "exports", js)((key) => key === "siyuan" ? {
    Plugin: FakePlugin, Dialog: FakeDialog, getFrontend: () => "desktop",
    showMessage: (message) => messages.push(String(message)), insertContent() {},
} : {}, moduleObj, moduleObj.exports);
const PluginClass = moduleObj.exports.default || moduleObj.exports;
const plugin = new PluginClass({app: {}, name: "siyuan-plugin-annotate", i18n: en});
await plugin.onload();

const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
const files = new Map();
const putFailures = new Map();
let attrFailure = false;
let updateFailure = false;
let forceCollision = false;
let timeoutMode = false;
let putGate = null;
globalThis.XMLSerializer = win.XMLSerializer;
globalThis.Image = class {set src(value) {this._src = value; setTimeout(() => this.onload?.(), 0);} get src() {return this._src;}};
win.HTMLCanvasElement.prototype.getContext = () => ({drawImage() {}, fillRect() {}, fillStyle: ""});
win.HTMLCanvasElement.prototype.toBlob = function (callback) {callback(new Blob([PNG], {type: "image/png"}));};
globalThis.fetch = async (url, options = {}) => {
    const endpoint = String(url);
    if (endpoint.startsWith("/assets/")) {
        const data = files.get(`data${endpoint}`);
        return new Response(data || PNG, {status: 200, headers: {"Content-Type": "image/png"}});
    }
    if (timeoutMode) {
        return new Promise((resolve, reject) => {
            options.signal?.addEventListener("abort", () => reject(new win.DOMException("aborted", "AbortError")), {once: true});
        });
    }
    if (endpoint === "/api/file/getFile") {
        const filePath = JSON.parse(options.body).path;
        if (forceCollision && filePath.startsWith("data/assets/alloc-annot")) {
            return new Response(PNG, {headers: {"Content-Type": "image/png"}});
        }
        const data = files.get(filePath);
        if (data === undefined) return new Response(JSON.stringify({code: 404, msg: "missing"}),
            {headers: {"Content-Type": "application/json"}});
        return new Response(data, {headers: {"Content-Type": "image/png"}});
    }
    if (endpoint === "/api/file/putFile") {
        if (putGate) await putGate;
        const form = options.body;
        const filePath = form.get("path");
        const failures = putFailures.get(filePath) || 0;
        if (failures > 0) {
            putFailures.set(filePath, failures - 1);
            return new Response(JSON.stringify({code: -1, msg: ""}), {headers: {"Content-Type": "application/json"}});
        }
        files.set(filePath, Buffer.from(await form.get("file").arrayBuffer()));
        return new Response(JSON.stringify({code: 0, msg: ""}), {headers: {"Content-Type": "application/json"}});
    }
    if (endpoint === "/api/file/renameFile") {
        const {path: filePath, newPath} = JSON.parse(options.body);
        if (files.has(newPath)) {
            return new Response(JSON.stringify({code: -1, msg: "path already exists"}), {status: 409});
        }
        const data = files.get(filePath);
        if (data === undefined) {
            return new Response(JSON.stringify({code: -1, msg: "missing source"}), {status: 404});
        }
        files.set(newPath, data);
        files.delete(filePath);
        return new Response(JSON.stringify({code: 0}), {headers: {"Content-Type": "application/json"}});
    }
    if (endpoint === "/api/asset/findAssetReferences") {
        return new Response(JSON.stringify({
            code: 0,
            data: {references: [], skippedNotebooks: [], unavailableAttributeViews: []},
        }), {headers: {"Content-Type": "application/json"}});
    }
    if (endpoint === "/api/file/removeFile") {
        files.delete(JSON.parse(options.body).path);
        return new Response(JSON.stringify({code: 0}), {headers: {"Content-Type": "application/json"}});
    }
    if (endpoint === "/api/attr/getBlockAttrs") {
        if (attrFailure) return new Response(JSON.stringify({code: -1, msg: ""}), {headers: {"Content-Type": "application/json"}});
        return new Response(JSON.stringify({code: 0, data: {id: JSON.parse(options.body).id}}),
            {headers: {"Content-Type": "application/json"}});
    }
    if (endpoint === "/api/attr/setBlockAttrs") return new Response(JSON.stringify({code: 0}), {headers: {"Content-Type": "application/json"}});
    if (endpoint === "/api/block/updateBlock") {
        return new Response(JSON.stringify(updateFailure ? {code: -1, msg: ""} : {code: 0}),
            {headers: {"Content-Type": "application/json"}});
    }
    if (endpoint === "/api/asset/removeUnusedAsset") {
        return new Response(JSON.stringify({code: 0}), {headers: {"Content-Type": "application/json"}});
    }
    return new Response(JSON.stringify({code: 0, data: []}), {headers: {"Content-Type": "application/json"}});
};

let sequence = 0;
async function open(asset, bytes = "ORIGINAL") {
    const id = `block-EN-${++sequence}`;
    files.set(`data/${asset}`, bytes);
    const block = win.document.createElement("div");
    block.setAttribute("data-node-id", id);
    block.setAttribute("data-type", "NodeParagraph");
    block.innerHTML = `<span data-type="img"><img data-src="${asset}" src="${asset}"></span><span>Keep text</span>`;
    win.document.body.append(block);
    listeners.get("open-menu-image")?.({detail: {protyle: {}, element: block.querySelector('[data-type="img"]'),
        menu: {addItem() {}, addSeparator() {}}}});
    mainMenu.at(-1)?.click();
    await new Promise((resolve) => setTimeout(resolve, 60));
    return block;
}
async function save() {
    messages.length = 0;
    win.document.querySelector('[data-action="save"]')?.dispatchEvent(new win.MouseEvent("click", {bubbles: true}));
    await new Promise((resolve) => setTimeout(resolve, 300));
    return messages.at(-1) || "";
}
async function close(block) {
    win.document.querySelector('[data-action="close"]')?.dispatchEvent(new win.MouseEvent("click", {bubbles: true}));
    await new Promise((resolve) => setTimeout(resolve, 20));
    block.remove();
}
let failed = 0;
function check(name, message, expected) {
    const ok = message.includes(expected) && !/[\u4e00-\u9fff]/.test(message);
    console.log(`${ok ? "PASS" : "FAIL"}  ${name}  [${message}]`);
    if (!ok) failed++;
}

let block = await open("assets/en-write.png", PNG);
putFailures.set("data/assets/en-write.png", 1);
check("英文写入失败", await save(), en["err.writeFileBare"].replace("{path}", "data/assets/en-write.png"));
await close(block);

block = await open("assets/en-attrs.jpg");
attrFailure = true;
const attrMessage = await save();
attrFailure = false;
check("英文属性读取失败", attrMessage, en["err.readBlockAttrs"]);
await close(block);

block = await open("assets/en-update.jpg");
updateFailure = true;
const updateMessage = await save();
updateFailure = false;
check("英文换链失败", updateMessage, en["err.updateBlockBare"]);
await close(block);

block = await open("assets/en-restore.png", PNG);
putFailures.set("data/assets/en-restore.png", 2);
check("英文原图恢复失败", await save(), en["err.restoreFailed"]);
await close(block);

block = await open("assets/alloc.jpg");
forceCollision = true;
const allocMessage = await save();
forceCollision = false;
check("英文文件名分配失败", allocMessage, en["err.allocateAssetPath"]);
await close(block);

block = await open("assets/en-timeout.png", PNG);
const nativeSetTimeout = globalThis.setTimeout;
globalThis.setTimeout = (callback, delay, ...args) => nativeSetTimeout(callback,
    delay === 30000 || delay === 120000 ? 0 : delay, ...args);
timeoutMode = true;
const timeoutMessage = await save();
timeoutMode = false;
globalThis.setTimeout = nativeSetTimeout;
check("英文请求超时", timeoutMessage, en["err.requestTimeout"]);
await close(block);

function crc32(bytes) {
    let crc = 0xffffffff;
    for (const byte of bytes) {
        crc ^= byte;
        for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    }
    return (crc ^ 0xffffffff) >>> 0;
}
function pngChunk(type, data) {
    const name = Buffer.from(type, "ascii");
    const out = Buffer.alloc(12 + data.length);
    out.writeUInt32BE(data.length, 0);
    name.copy(out, 4);
    data.copy(out, 8);
    out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
    return out;
}
const corruptText = Buffer.from("siyuan-plugin-annotate\0{not-json", "utf8");
const iend = PNG.length - 12;
const corrupt = Buffer.concat([PNG.subarray(0, iend), pngChunk("tEXt", corruptText), PNG.subarray(iend)]);
block = await open("assets/en-corrupt.png", corrupt);
check("英文损坏工程阻止保存", await save(), en["status.saveBlocked"]);
await close(block);

block = await open("assets/en-saving.png", PNG);
let release;
putGate = new Promise((resolve) => {release = resolve;});
messages.length = 0;
win.document.querySelector('[data-action="save"]')?.dispatchEvent(new win.MouseEvent("click", {bubbles: true}));
await new Promise((resolve) => setTimeout(resolve, 100));
const savingText = win.document.querySelector('[data-role="message"]')?.textContent || "";
const savingOk = savingText.includes(en["status.saving"]) && !/[\u4e00-\u9fff]/.test(savingText);
console.log(`${savingOk ? "PASS" : "FAIL"}  英文保存中状态  [${savingText}]`);
if (!savingOk) failed++;
putGate = null;
release();
await new Promise((resolve) => setTimeout(resolve, 300));
await close(block);

await plugin.onunload();
console.log(`\n英文保存失败分支：${failed ? "失败" : "全部通过"}`);
process.exit(failed ? 1 : 0);
