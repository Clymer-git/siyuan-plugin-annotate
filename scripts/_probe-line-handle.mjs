/**
 * 折线顶点控制点尺寸核对：画一个矩形、再画一条折线，
 * 量两者的圆点半径（图片单位 + 屏幕像素），应当一致。
 *
 * 用法：先起带调试端口的 Edge，再 node scripts/_probe-line-handle.mjs
 */
import http from "node:http";
import {readFile} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const distDir = path.join(root, "dist");
const harnessFile = path.join(root, "scripts", "browser-harness.html");
const dayFile = "D:/WorkBuddy/siyuan-plugin/siyuan-src/siyuan-master/app/appearance/themes/daylight/theme.css";

const server = http.createServer(async (req, res) => {
    try {
        const url = (req.url || "/").split("?")[0];
        if (url === "/" || url === "/index.html") {
            res.setHeader("Content-Type", "text/html; charset=utf-8");
            res.end(await readFile(harnessFile));
        } else if (url === "/index.js") {
            res.setHeader("Content-Type", "text/javascript; charset=utf-8");
            res.end(await readFile(path.join(distDir, "index.js")));
        } else if (url === "/index.css") {
            res.setHeader("Content-Type", "text/css; charset=utf-8");
            res.end(await readFile(path.join(distDir, "index.css")));
        } else if (url === "/theme.css") {
            res.setHeader("Content-Type", "text/css; charset=utf-8");
            res.end(await readFile(dayFile));
        } else {
            res.statusCode = 404;
            res.end("not found");
        }
    } catch (error) { res.statusCode = 500; res.end(String(error)); }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const port = server.address().port;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const targets = await (await fetch("http://127.0.0.1:9222/json/list")).json();
const page = targets.find((t) => t.type === "page");
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
let nextId = 0;
const pending = new Map();
ws.onmessage = (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
        const {resolve, reject} = pending.get(message.id);
        pending.delete(message.id);
        if (message.error) reject(new Error(JSON.stringify(message.error)));
        else resolve(message.result);
    }
};
const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, {resolve, reject});
    ws.send(JSON.stringify({id, method, params}));
});
const evaluate = async (expression) => {
    const result = await send("Runtime.evaluate", {expression, returnByValue: true, awaitPromise: true});
    if (result.exceptionDetails) {
        throw new Error(result.exceptionDetails.text + " :: " +
            String(result.exceptionDetails.exception?.description || ""));
    }
    return result.result?.value;
};

await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", {width: 1440, height: 900, deviceScaleFactor: 1, mobile: false});
await send("Page.navigate", {url: `http://127.0.0.1:${port}/?r=${Date.now()}`});
for (let i = 0; i < 90; i++) {
    if (await evaluate("window.__ready === true")) break;
    await sleep(100);
}
await sleep(400);

const draw = async (code) => {
    await evaluate(`(() => {
        const svg = document.querySelector('[data-role="svg"]');
        const rect = svg.getBoundingClientRect();
        const w = Number(svg.getAttribute('width')) || 1024;
        const h = Number(svg.getAttribute('height')) || 1024;
        const at = (x, y) => ({clientX: rect.left + x / w * rect.width, clientY: rect.top + y / h * rect.height});
        const fire = (type, p) => {
            const hit = document.elementFromPoint(p.clientX, p.clientY) || svg;
            hit.dispatchEvent(new PointerEvent(type, {bubbles: true, cancelable: true,
                pointerId: 1, pointerType: 'mouse', button: 0, buttons: 1,
                clientX: p.clientX, clientY: p.clientY}));
        };
        ${code}
        return true;
    })()`);
    await sleep(350);
};

// 1) 矩形：量角点圆
await draw(`
    document.querySelector('button[data-tool="rect"]').click();
    fire('pointerdown', at(300, 260));
    fire('pointermove', at(500, 380));
    fire('pointerup', at(700, 520));
`);
const rectProbe = await evaluate(`(() => {
    const el = document.querySelector('[data-role="handles"] [data-handle="resize:se"] circle:last-of-type');
    if (!el) return null;
    const box = el.getBoundingClientRect();
    return {r: Number(el.getAttribute("r")), css: Math.round(box.width * 10) / 10};
})()`);

// 2) 折线：拖一条直线出来
await draw(`
    document.querySelector('button[data-tool="line"]').click();
    fire('pointerdown', at(320, 620));
    fire('pointermove', at(420, 660));
    fire('pointerup', at(560, 700));
`);
const lineProbe = await evaluate(`(() => {
    const nodes = Array.from(document.querySelectorAll('[data-role="handles"] [data-handle^="point:"]'));
    return nodes.map((g) => {
        const circle = g.querySelector("circle:last-of-type");
        const box = circle.getBoundingClientRect();
        return {r: Number(circle.getAttribute("r")), css: Math.round(box.width * 10) / 10};
    });
})()`);

const shot = await send("Page.captureScreenshot", {format: "png", clip: {x: 200, y: 150, width: 800, height: 620, scale: 1}});
const {writeFile} = await import("node:fs/promises");
await writeFile(path.join(root, "_preview", "line-handle.png"), Buffer.from(shot.data, "base64"));

console.log("矩形角点圆:", rectProbe);
console.log("折线顶点圆:", lineProbe);
const same = lineProbe.length > 0 && rectProbe &&
    lineProbe.every((p) => Math.abs(p.r - rectProbe.r) < 0.01 && Math.abs(p.css - rectProbe.css) < 0.6);
console.log(same ? "一致：折线顶点与矩形角点同尺寸" : "不一致：折线顶点仍偏大或偏小");
await send("Page.captureScreenshot", {format: "png"}).catch(() => {});
server.close();
process.exit(same ? 0 : 1);
