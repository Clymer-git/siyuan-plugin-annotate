import {readFile} from "node:fs/promises";
import {createRequire} from "node:module";
import path from "node:path";
import {fileURLToPath} from "node:url";

const require = createRequire(import.meta.url);
const {JSDOM, VirtualConsole} = require("D:/WorkBuddy/siyuan-plugin/siyuan-plugin-BlockBar/node_modules/jsdom");
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const target = path.resolve(root, process.argv[2] || "dist");
const js = await readFile(path.join(target, "index.js"), "utf8");
const queueKey = "siyuan-plugin-annotate:pending-unused-assets";
const autoCleanupKey = "siyuan-plugin-annotate:auto-cleanup-old-assets";
const pendingPath = "assets/restart-pending.jpg";
const dom = new JSDOM("<!doctype html><html><body></body></html>", {
    url: "http://localhost/", pretendToBeVisual: true, virtualConsole: new VirtualConsole(),
});
const win = dom.window;
for (const key of ["window", "document", "localStorage", "HTMLElement", "Element", "Node", "NodeFilter",
    "Event", "CustomEvent", "MutationObserver", "SVGElement", "DOMParser"]) globalThis[key] = win[key];
globalThis.matchMedia = () => ({matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}});
win.matchMedia = globalThis.matchMedia;
globalThis.AbortController = win.AbortController;
globalThis.AbortSignal = win.AbortSignal;

const listeners = new Map();
class FakePlugin {
    constructor(options) {
        Object.assign(this, options);
        this.i18n = options.i18n || {};
        this.data = {data: {[queueKey]: JSON.stringify([pendingPath, "not-an-asset"])}};
        this.eventBus = {
            on: (type, callback) => listeners.set(type, callback),
            off: (type) => listeners.delete(type),
            once: (type, callback) => listeners.set(type, callback),
        };
    }
    async loadData(name) { return this.data[name] ?? null; }
    async saveData(name, data) { this.data[name] = data; }
}
win.siyuan = {
    config: {appearance: {mode: 1}},
    languages: {plugin: "en"},
    menus: {menu: {element: win.document.createElement("div"), addItem() {}, append() {}}},
};
const moduleObj = {exports: {}};
new Function("require", "module", "exports", js)((key) => key === "siyuan" ? {
    Plugin: FakePlugin,
    Dialog: class {},
    getFrontend: () => "desktop",
    showMessage() {},
    insertContent() {},
} : {}, moduleObj, moduleObj.exports);

const requests = [];
let failuresRemaining = 0;
globalThis.fetch = async (url, options = {}) => {
    if (String(url) === "/api/asset/removeUnusedAsset") {
        requests.push(JSON.parse(options.body).path);
        if (failuresRemaining > 0) {
            failuresRemaining--;
            return new Response(JSON.stringify({code: -1, msg: "index not ready"}),
                {headers: {"Content-Type": "application/json"}});
        }
        return new Response(JSON.stringify({code: 0}), {headers: {"Content-Type": "application/json"}});
    }
    throw new Error(`Unexpected request: ${url}`);
};

const PluginClass = moduleObj.exports.default || moduleObj.exports;
const plugin = new PluginClass({app: {}, name: "siyuan-plugin-annotate", i18n: {}});
await plugin.onload();
await new Promise((resolve) => setTimeout(resolve, 30));
if (requests.length !== 1 || requests[0] !== pendingPath) {
    throw new Error(`启动后未准确恢复清理队列：${JSON.stringify(requests)}`);
}
const immediateQueue = plugin.data.data?.[queueKey];
if (immediateQueue !== "[]") throw new Error(`清理队列未即时落盘，仍等待防抖或卸载：${immediateQueue}`);
console.log("PASS  清理队列变更即时落盘，不依赖 300ms 防抖或插件卸载");
await plugin.onunload();
const persistedQueue = plugin.data.data?.[queueKey];
if (persistedQueue !== "[]") throw new Error(`清理成功后队列未持久化清空：${persistedQueue}`);
console.log("PASS  冷启动恢复待清理旧图，成功后持久化清空队列");

failuresRemaining = 3;
const failedPlugin = new PluginClass({app: {}, name: "siyuan-plugin-annotate", i18n: {}});
await failedPlugin.onload();
await new Promise((resolve) => setTimeout(resolve, 4500));
await failedPlugin.onunload();
const retainedQueue = failedPlugin.data.data?.[queueKey];
if (requests.length !== 4 || !retainedQueue?.includes(pendingPath)) {
    throw new Error(`暂时失败后未保留清理待办：requests=${requests.length}, queue=${retainedQueue}`);
}
console.log("PASS  本轮清理暂时失败后保留持久化待办");

const resumedPlugin = new PluginClass({app: {}, name: "siyuan-plugin-annotate", i18n: {}});
resumedPlugin.data = failedPlugin.data;
await resumedPlugin.onload();
await new Promise((resolve) => setTimeout(resolve, 30));
await resumedPlugin.onunload();
if (requests.length !== 5 || resumedPlugin.data.data?.[queueKey] !== "[]") {
    throw new Error(`再次启动未继续完成清理：requests=${requests.length}, queue=${resumedPlugin.data.data?.[queueKey]}`);
}
console.log("PASS  再次启动继续清理并在成功后清空待办");

const disabledPlugin = new PluginClass({app: {}, name: "siyuan-plugin-annotate", i18n: {}});
disabledPlugin.data = {data: {[queueKey]: JSON.stringify([pendingPath]), [autoCleanupKey]: "false"}};
const requestsBeforeDisabled = requests.length;
await disabledPlugin.onload();
await new Promise((resolve) => setTimeout(resolve, 30));
if (requests.length !== requestsBeforeDisabled ||
    disabledPlugin.data.data?.[queueKey] !== JSON.stringify([pendingPath])) {
    throw new Error("关闭自动清理后仍执行了后台清理或丢失待办");
}
await disabledPlugin.onunload();
console.log("PASS  关闭自动清理时不恢复执行队列，已有待办保留");
